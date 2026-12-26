/* ============================================================
   DOWNLOAD ANY LIST, WITH ITS COLOURS — the named checks

   Asked for on 26 December. Every check in that list is here, and the
   two that matter most are not assertions about the page at all: the
   file is DOWNLOADED, SAVED, AND OPENED, and the colour is read back out
   of it with a real reader (openpyxl for the workbook, pdftotext and
   pypdf for the PDF). A test that only asked the page whether it had
   set a fill would pass against a library that drops every fill —
   which is exactly the failure the brief warned about.

   Every file a test produces is written to a scratch folder OUTSIDE the
   checkout. The last check in this file proves the working tree is
   still clean, so nothing a download made can reach git.

   Run:  NODE_PATH=/opt/node22/lib/node_modules node tests/download.test.js
   ============================================================ */
'use strict';
const H = require('./harness');
const DB = require('./fixtures/busy-data.json');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const OWNER = {
  id: 'u-owner', name: 'Raghbir Singh', is_owner: true, roles: ['owner'],
  permissions: ['busy_data.view', 'busy_data.import'], must_change_password: false,
};
const HANDLERS = `{ 'me': function () { return { success: true }; } }`;

/* OUTSIDE THE CHECKOUT, deliberately. The brief: the file never goes
   into the repo, not into tests/, not into fixtures/. It holds real
   customer names and prices in life, and this repository is public. */
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'ref-dl-'));

const results = [];
const record = (name, ok, detail) => results.push({ name, ok, detail: detail || '' });

/* ---- INVENTED ROWS. Not one line of this is real business data. ---- */
const ITEMS = {
  REF: [
    { item_code: '1201', item: 'TEST BEND', hsn: '84314390', unit: 'Pcs', unit_in_busy: 'Pcs',
      alt_unit: null, alt_unit_in_busy: null, tax_category: 'GST 18%', gst_rate: 18,
      busy_group: 'TEST GROUP', fy: '2026-27' },
    { item_code: '1207', item: 'TEST-BEND', hsn: '84314390', unit: 'Pcs', unit_in_busy: 'Pcs',
      alt_unit: null, alt_unit_in_busy: null, tax_category: 'GST 18%', gst_rate: 18,
      busy_group: 'TEST GROUP', fy: '2026-27' },
    { item_code: '1300', item: 'TEST SINGLETON', hsn: '84281020', unit: 'Pcs', unit_in_busy: 'Pcs',
      alt_unit: null, alt_unit_in_busy: null, tax_category: 'GST 18%', gst_rate: 18,
      busy_group: 'TEST GROUP', fy: '2026-27' },
    { item_code: '1202', item: 'TEST WIDGET', hsn: null, unit: 'Nos', unit_in_busy: 'Nos',
      alt_unit: null, alt_unit_in_busy: null, tax_category: 'GST 18%', gst_rate: 18,
      busy_group: 'TEST GROUP', fy: '2026-27' },
  ],
  RS: [
    { item_code: '2100', item: 'TEST RS ONLY', hsn: '73089090', unit: 'Kgs', unit_in_busy: 'Kgs',
      alt_unit: null, alt_unit_in_busy: null, tax_category: 'GST 18%', gst_rate: 18,
      busy_group: 'TEST GROUP', fy: '2026-27' },
  ],
};

/* The colours, as they are written in theme.css and in export.js. A test
   that let the file name its own colours would pass whatever it wrote. */
const BLUE_FILL = 'FFE8F0FA', RED_FILL = 'FFFBECEB', AMBER_FILL = 'FFFBF1DE';
const BLUE_FONT = 'FF1A5FB4', RED_FONT = 'FFA13D33';

/* Read the workbook with a real Excel reader, by HEADING, never by
   counting columns from the left. */
const PY = `
import json, sys, openpyxl, warnings
warnings.filterwarnings('ignore')
ws = openpyxl.load_workbook(sys.argv[1]).active
head_row = None
for r in range(1, ws.max_row + 1):
    if ws.cell(r, 1).value == sys.argv[2]:
        head_row = r
        break
heads = {}
if head_row:
    for c in range(1, ws.max_column + 1):
        v = ws.cell(head_row, c).value
        if v: heads[str(v)] = c
import datetime
def look(cell):
    f = cell.fill
    v = cell.value
    # A real date comes back as a datetime, which says the cell is not text.
    if isinstance(v, (datetime.datetime, datetime.date)): v = v.isoformat()
    return {'v': v,
            'fill': (str(f.fgColor.rgb) if f and f.patternType else None),
            'font': (str(cell.font.color.rgb) if cell.font and cell.font.color else None),
            'fmt': cell.number_format}
rows = []
if head_row:
    for r in range(head_row + 1, ws.max_row + 1):
        rows.append({h: look(ws.cell(r, c)) for h, c in heads.items()})
print(json.dumps({
  'sheet': ws.title,
  'block': [ws.cell(r, 1).value for r in range(1, (head_row or 1))],
  'heads': list(heads.keys()),
  'head_fill': (look(ws.cell(head_row, 1)) if head_row else None),
  'rows': rows,
  'freeze': ws.freeze_panes,
}))
`;
function readXlsx(file, firstHeading) {
  return JSON.parse(execFileSync('python3', ['-I', '-c', PY, file, firstHeading],
                                 { maxBuffer: 64 * 1024 * 1024 }).toString());
}

/* Catch the download the page hands to the phone and keep the bytes. */
async function grab(page, which, fmt) {
  const wait = page.waitForEvent('download', { timeout: 25000 });
  await page.click(`[data-dl="${which}"][data-fmt="${fmt}"]`);
  const dl = await wait;
  const file = path.join(OUT, `${which}-${fmt}-${Date.now()}.${fmt}`);
  await dl.saveAs(file);
  return { file, suggested: dl.suggestedFilename() };
}

(async () => {
  const server = await H.serve();
  const browser = await H.chromium.launch();

  /* ================= 1. BOTH BUTTONS, EVERY SCREEN ================= */
  {
    const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
    await H.open(server, page, { file: 'busy.html', user: OWNER, handlers: HANDLERS, data: JSON.stringify(DB) });
    await page.waitForSelector('#refnav-host .refnav-item[data-view="price"]', { state: 'attached', timeout: 15000 });

    // THE SEVEN SCREENS THE BRIEF NAMED, each one asked for separately.
    // Price History and Challans share one screen, as do Debtors and
    // Creditors, so the buttons live in one container for each pair --
    // but the test still walks to all seven, because what was asked for
    // is a download on all seven.
    const SCREENS = [
      ['price', 'dl-search', 'Price History'],
      ['challans', 'dl-search', 'Challans'],
      ['items', 'dl-items', 'Busy Items'],
      ['debtors', 'dl-bal', 'Debtors'],
      ['creditors', 'dl-bal', 'Creditors'],
      ['ledger', 'dl-ledger', 'Party ledger'],
      ['deleted', 'dl-deleted', 'Deleted rows'],
    ];
    for (const [view, id, label] of SCREENS) {
      await H.go(page, view, 'REF');
      await page.waitForTimeout(400);
      /* THE LEDGER IS THE ONE SCREEN WITH NOTHING ON IT UNTIL A PARTY IS
         NAMED -- it opens on a hint, not a list. The buttons sit with the
         list, so they appear when the list does. Picking a party here is
         not the test making itself easy: it is the only state in which
         that screen HAS a list to download. */
      if (view === 'ledger') {
        await page.evaluate(() => {
          const el = document.getElementById('lgParty');
          el.value = 'HINDON METAFORMS PVT.LTD';
          el.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await page.waitForTimeout(900);
      }
      const seen = await page.evaluate(i => {
        const el = document.getElementById(i);
        if (!el) return { there: false };
        const b = [...el.querySelectorAll('button')].map(x => x.textContent.trim());
        const vis = el.offsetParent !== null || el.getClientRects().length > 0;
        return { there: true, buttons: b, vis };
      }, id);
      record(`${label}: an Excel button and a PDF button, in the same place` +
             (view === 'ledger' ? ' (once a party is named)' : ''),
        seen.there && seen.vis && seen.buttons.includes('PDF') && seen.buttons.includes('Excel'),
        JSON.stringify(seen));
    }
    await page.close();
  }

  /* ========= 2. THE WHOLE LIST, NOT THE PAGE ON SCREEN ========= */
  {
    const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
    await H.open(server, page, { file: 'busy.html', user: OWNER, handlers: HANDLERS, data: JSON.stringify(DB) });
    await H.go(page, 'price', 'REF');
    await page.waitForTimeout(500);
    // The stub pages exactly as the database does, so a download that
    // asked for the page size would come back with 50 rows and no error.
    await page.evaluate(rows => {
      // The stub searches and pages the way the database does. Without the
      // query part, "it downloads what he filtered" would be checked
      // against a stub that filters nothing, and would pass on a download
      // that quietly ignored the search box.
      const hits = a => {
        const q = (a && a.p_query || '').toLowerCase();
        return !q ? rows : rows.filter(r =>
          JSON.stringify(r).toLowerCase().includes(q));
      };
      window.__TEST_DATA__['rpc:busy_search'] = a =>
        hits(a).slice(a.p_offset || 0, (a.p_offset || 0) + (a.p_limit || 50));
      window.__TEST_DATA__['rpc:busy_search_count'] = a => hits(a).length;
      window.__TEST_DATA__['rpc:busy_type_counts'] = a => {
        const by = {};
        hits(a).forEach(r => { by[r.doc_type] = (by[r.doc_type] || 0) + 1; });
        return Object.keys(by).sort().map(t => ({ doc_type: t, n: by[t] }));
      };
      document.querySelectorAll('#docChips .chip input').forEach(i => {
        if (!i.checked) { i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); }
      });
    }, DB['rpc:busy_search']);
    await page.waitForTimeout(800);

    const onScreen = await page.locator('#rows tr').count();
    const { file } = await grab(page, 'search', 'xlsx');
    const wb = readXlsx(file, 'Date');
    record('the screen is showing one page of 50', onScreen === 50, `${onScreen} rows on screen`);
    record('A FILTERED DOWNLOAD HOLDS EVERY MATCHING ROW, NOT THE PAGE',
      wb.rows.length === 200, `${wb.rows.length} rows in the file, ${onScreen} on screen`);

    // ---- 3. the header block names the firm, the filters, the count, the time
    const block = wb.block.filter(Boolean).join(' | ');
    record('the header block names the firm in full',
      /Raghbir Erectors/.test(block) && /Firm: REF/.test(block), block.slice(0, 90));
    record('the header block names the screen',
      /Price History/.test(block), block.slice(0, 60));
    record('the header block names the row count',
      /Rows in this file: 200/.test(block), block);
    record('the header block names the date and the time it was made',
      /Made on \d+ \w+ \d{4} at \d/.test(block), block);
    record('the header block lists the voucher types that were ticked',
      /Voucher types:/.test(block), block);

    /* ---- THE SEARCH TEXT IS CARRIED, AND SO IS EVERY ROW IT MATCHES.
       "pipe" is the brief's own example. It matches 80 of the fixture's
       200 rows, which is more than one page of 50 -- exactly the shape of
       the fault being guarded against. */
    const WANT = DB['rpc:busy_search']
      .filter(r => JSON.stringify(r).toLowerCase().includes('pipe')).length;
    await page.fill('#q', 'pipe');
    await page.waitForTimeout(1200);
    const g2 = await grab(page, 'search', 'xlsx');
    const wb2 = readXlsx(g2.file, 'Date');
    const b2 = wb2.block.filter(Boolean).join(' | ');
    record('the header block repeats the search he typed',
      /Search: pipe/.test(b2), b2.slice(0, 80));
    const shown2 = await page.locator('#rows tr').count();
    const every = wb2.rows.length > 0 && wb2.rows.every(r =>
      JSON.stringify(r).toLowerCase().includes('pipe'));
    record('and the file holds the rows that match it, all of them and only them',
      every && wb2.rows.length === WANT && WANT > shown2,
      `${wb2.rows.length} in the file · ${WANT} match · ${shown2} on screen`);
    record('the row count on screen agrees with the number in the file',
      new RegExp(WANT + ' rows found').test(await page.locator('#rowCount').textContent()),
      (await page.locator('#rowCount').textContent()).trim());
    /* A DATE MUST SORT AS A DATE. The first real workbook held the date
       as the words "1 Jan 2025"; sorted on that column Excel puts 1
       January above 2 February above 20 November, and the list looks
       sorted. openpyxl hands back a datetime only when the cell really
       holds one. */
    record('a date in the file is a real date, so sorting by it works',
      /^\d{4}-\d{2}-\d{2}/.test(String(wb2.rows[0].Date.v)) &&
      /mmm/.test(wb2.rows[0].Date.fmt),
      `${wb2.rows[0].Date.v} · ${wb2.rows[0].Date.fmt}`);
    record('the file is named for the firm and the screen',
      /^REF-price-history-\d{8}-\d{4}\.xlsx$/.test(g2.suggested), g2.suggested);

    // ---- 10. a big list says the number first
    const asked = [];
    page.on('dialog', async d => { asked.push(d.message()); await d.dismiss(); });
    // The screen is told, through the stub, that 40,000 rows match -- the
    // real shape of an unfiltered Price History, which holds 98,644 rows.
    await page.evaluate(() => {
      window.__TEST_DATA__['rpc:busy_type_counts'] =
        () => [{ doc_type: 'Sales Invoice', n: 40000 }];
      document.querySelectorAll('#docChips .chip input').forEach(i => {
        if (!i.checked) { i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); }
      });
      const el = document.getElementById('q');
      el.value = 'pipe';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(1200);
    let built = false;
    const once = () => { built = true; };
    page.on('download', once);
    await page.click('[data-dl="search"][data-fmt="xlsx"]');
    await page.waitForTimeout(1500);
    page.off('download', once);
    record('A LIST OF MORE THAN A FEW THOUSAND ROWS SAYS THE NUMBER FIRST',
      asked.length === 1 && /40,000 rows/.test(asked[0]), asked.join(' | ') || 'nothing was asked');
    record('AND CANCELLING IT BUILDS NOTHING -- no file is handed over',
      built === false, built ? 'a file was built anyway' : 'nothing was built');
    await page.close();
  }

  /* ====== 4-8. THE COLOURS, READ BACK OUT OF THE FILE ====== */
  {
    const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
    await H.open(server, page, { file: 'busy.html', user: OWNER, handlers: HANDLERS, data: JSON.stringify(DB) });
    await page.evaluate(items => {
      window.__ITEMS__ = items;
      window.__TEST_DATA__['rpc:busy_items_list'] =
        a => (window.__ITEMS__[(a && a.p_company) || 'REF'] || []);
    }, ITEMS);
    await H.go(page, 'items', 'REF');
    await page.waitForTimeout(1100);

    const { file } = await grab(page, 'items', 'xlsx');
    const wb = readXlsx(file, 'Item code');
    const by = {};
    wb.rows.forEach(r => { by[r['Item code'].v] = r; });

    record('the items file holds every item on the screen',
      wb.rows.length === 4, `${wb.rows.length} rows`);
    record('A DUPLICATE ROW IS RED WHEN THE FILE IS OPENED AND READ',
      by['1207'] && by['1207'].Item.fill === RED_FILL && by['1207'].Item.font === RED_FONT,
      by['1207'] && JSON.stringify(by['1207'].Item));
    record('THE FIRST OF A PAIR IS BLUE WHEN THE FILE IS OPENED AND READ',
      by['1201'] && by['1201'].Item.fill === BLUE_FILL && by['1201'].Item.font === BLUE_FONT,
      by['1201'] && JSON.stringify(by['1201'].Item));
    record('a row whose name is used once has no fill at all',
      by['1300'] && by['1300'].Item.fill === null,
      by['1300'] && JSON.stringify(by['1300'].Item));
    record('the colour is on the whole row, not only the name',
      by['1207'] && by['1207']['Item code'].fill === RED_FILL &&
      by['1207'].HSN.fill === RED_FILL, '');
    record('EVERY COLOURED ROW CARRIES ITS REASON AS A WORD',
      by['1201'] && /^first · 1 of 2$/.test(by['1201']['Duplicate name'].v) &&
      by['1207'] && /^duplicate · 2 of 2$/.test(by['1207']['Duplicate name'].v),
      JSON.stringify([by['1201'] && by['1201']['Duplicate name'].v,
                      by['1207'] && by['1207']['Duplicate name'].v]));
    record('a row with no duplicate says nothing in that column',
      by['1300'] && !by['1300']['Duplicate name'].v, '');
    record('no HSN is amber in the file AND says "no HSN" in words',
      by['1202'] && by['1202'].Item.fill === AMBER_FILL && /no HSN/.test(by['1202'].Flag.v),
      by['1202'] && JSON.stringify([by['1202'].Item.fill, by['1202'].Flag.v]));
    record('the legend in the header says red means second, not wrong',
      /SECOND, not wrong/.test(wb.block.filter(Boolean).join(' ')), '');
    record('the heading row is frozen, so a long list keeps its headings',
      /^A\d+$/.test(String(wb.freeze)), String(wb.freeze));

    /* ---- the other firm's list is the other firm's list ---- */
    await H.go(page, 'items', 'RS');
    await page.waitForTimeout(900);
    const rs = readXlsx((await grab(page, 'items', 'xlsx')).file, 'Item code');
    record('the RS file holds RS items and no REF item',
      rs.rows.length === 1 && rs.rows[0]['Item code'].v === '2100',
      JSON.stringify(rs.rows.map(r => r['Item code'].v)));
    record('and its header block says RS, not REF',
      /Firm: RS/.test(rs.block.filter(Boolean).join(' ')), '');
    record('nothing in the RS file is coloured, because RS has no duplicate',
      rs.rows.every(r => r.Item.fill === null), '');
    await page.close();
  }

  /* ============ 7. Dr AND Cr CARRY THEIR SIDES ============ */
  {
    const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
    await H.open(server, page, { file: 'busy.html', user: OWNER, handlers: HANDLERS, data: JSON.stringify(DB) });
    await H.go(page, 'debtors', 'REF');
    await page.waitForTimeout(1100);
    const wb = readXlsx((await grab(page, 'bal', 'xlsx')).file, 'Party');
    const dr = wb.rows.filter(r => r.Side.v === 'Dr');
    const cr = wb.rows.filter(r => r.Side.v === 'Cr');
    record('the debtors file holds both sides of the list',
      dr.length > 0 && cr.length > 0, `${dr.length} Dr · ${cr.length} Cr`);
    record('EVERY ROW SAYS Dr OR Cr IN A PLAIN COLUMN',
      wb.rows.every(r => ['Dr', 'Cr', 'nil'].indexOf(r.Side.v) !== -1), '');
    record('and says which way round it is, in words',
      dr.every(r => r['Which way'].v === 'they owe us') &&
      cr.every(r => r['Which way'].v === 'we owe them'), '');
    record('the two sides are coloured differently in the file',
      dr[0].Party.fill !== cr[0].Party.fill,
      `${dr[0].Party.fill} vs ${cr[0].Party.fill}`);
    record('the parties with nothing outstanding are in the file too, marked nil',
      wb.rows.some(r => r.Side.v === 'nil' && r['Which way'].v === 'nothing outstanding'), '');
    record('an amount is a NUMBER in the file, not text, so it can be added up',
      typeof wb.rows[0].Amount.v === 'number' && /#,##0.00/.test(wb.rows[0].Amount.fmt),
      `${typeof wb.rows[0].Amount.v} · ${wb.rows[0].Amount.fmt}`);
    record('the header block says which date the balance was asked for',
      /Balance as at/.test(wb.block.filter(Boolean).join(' ')), '');
    await page.close();
  }

  /* =============== 11. THE PDF IS READABLE =============== */
  {
    const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
    await H.open(server, page, { file: 'busy.html', user: OWNER, handlers: HANDLERS, data: JSON.stringify(DB) });
    await H.go(page, 'price', 'REF');
    await page.waitForTimeout(500);
    await page.evaluate(rows => {
      // The stub searches and pages the way the database does. Without the
      // query part, "it downloads what he filtered" would be checked
      // against a stub that filters nothing, and would pass on a download
      // that quietly ignored the search box.
      const hits = a => {
        const q = (a && a.p_query || '').toLowerCase();
        return !q ? rows : rows.filter(r =>
          JSON.stringify(r).toLowerCase().includes(q));
      };
      window.__TEST_DATA__['rpc:busy_search'] = a =>
        hits(a).slice(a.p_offset || 0, (a.p_offset || 0) + (a.p_limit || 50));
      window.__TEST_DATA__['rpc:busy_search_count'] = a => hits(a).length;
      window.__TEST_DATA__['rpc:busy_type_counts'] = a => {
        const by = {};
        hits(a).forEach(r => { by[r.doc_type] = (by[r.doc_type] || 0) + 1; });
        return Object.keys(by).sort().map(t => ({ doc_type: t, n: by[t] }));
      };
      document.querySelectorAll('#docChips .chip input').forEach(i => {
        if (!i.checked) { i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); }
      });
    }, DB['rpc:busy_search']);
    await page.waitForTimeout(800);
    const { file } = await grab(page, 'search', 'pdf');

    const pages = Number(execFileSync('python3', ['-I', '-c',
      'import sys,pypdf;print(len(pypdf.PdfReader(sys.argv[1]).pages))', file]).toString().trim());
    record('the PDF holds the whole list over several pages', pages >= 4, `${pages} pages`);

    const box = execFileSync('python3', ['-I', '-c',
      'import sys,pypdf;b=pypdf.PdfReader(sys.argv[1]).pages[0].mediabox;print(int(b.width),int(b.height))',
      file]).toString().trim();
    record('it is landscape, because these tables are wide',
      box === '842 595', box);

    const txt = n => execFileSync('pdftotext',
      ['-layout', '-f', String(n), '-l', String(n), file, '-']).toString();
    const p1 = txt(1), p2 = txt(2), last = txt(pages);
    record('page one carries the header block',
      /Raghbir Erectors/.test(p1) && /Rows in this file: 200/.test(p1) && /Made on /.test(p1), '');
    record('THE COLUMN HEADINGS REPEAT ON EVERY PAGE',
      /Vch No/.test(p1) && /Vch No/.test(p2) && /Vch No/.test(last), '');
    record('every page is numbered',
      /Page 1 of /.test(p1) && /Page 2 of /.test(p2) &&
      new RegExp('Page ' + pages + ' of ' + pages).test(last), '');

    /* COLUMNS THAT FIT IS A MEASUREMENT, NOT A HOPE. pdftotext reports
       where each word sits; nothing may start before the left margin or
       end past the right one. */
    const bbox = execFileSync('python3', ['-I', '-c', `
import sys, re, subprocess
x = subprocess.run(['pdftotext','-bbox','-f','1','-l','3',sys.argv[1],'-'],
                   capture_output=True, text=True).stdout
bad = []
for m in re.finditer(r'xMin="([\\d.]+)"[^>]*xMax="([\\d.]+)"', x):
    a, b = float(m.group(1)), float(m.group(2))
    if a < 27.0 or b > 815.0: bad.append((a, b))
print(len(bad), bad[:3])
`, file]).toString().trim();
    record('NOT ONE COLUMN RUNS OFF THE EDGE OF THE PAGE',
      bbox.startsWith('0 '), bbox);

    // the colours are in the PDF as well, as real marks on the page
    const items = await browser.newPage({ viewport: { width: 1360, height: 800 } });
    await H.open(server, items, { file: 'busy.html', user: OWNER, handlers: HANDLERS, data: JSON.stringify(DB) });
    await items.evaluate(list => {
      window.__ITEMS__ = list;
      window.__TEST_DATA__['rpc:busy_items_list'] =
        a => (window.__ITEMS__[(a && a.p_company) || 'REF'] || []);
    }, ITEMS);
    await H.go(items, 'items', 'REF');
    await items.waitForTimeout(1100);
    const ip = await grab(items, 'items', 'pdf');
    const raw = fs.readFileSync(ip.file, 'latin1');
    const red = '0.631 0.239 0.200 rg', blue = '0.102 0.373 0.706 rg';
    record('the duplicate row is red in the PDF too, as a colour and not a note',
      raw.includes(red) && raw.includes(blue), '');
    const itext = execFileSync('pdftotext', ['-layout', ip.file, '-']).toString();
    record('and the PDF repeats every colour as a word, the same as the workbook',
      /duplicate · 2 of 2|duplicate - 2 of 2/.test(itext) && /no HSN/.test(itext),
      itext.replace(/\s+/g, ' ').slice(0, 120));
    record('the rupee sign is written out rather than printed as a blank box',
      !/\uFFFD/.test(itext), '');
    await items.close();
    await page.close();
  }

  /* ====== 12. NOTHING A DOWNLOAD MADE CAN REACH GIT ====== */
  {
    const dirty = execFileSync('git', ['status', '--porcelain'],
      { cwd: H.ROOT }).toString().trim().split('\n').filter(Boolean);
    const stray = dirty.filter(l => /\.(xlsx|pdf|csv)\s*$/i.test(l));
    record('NO EXPORTED FILE IS ANYWHERE GIT CAN SEE IT',
      stray.length === 0, stray.join(' | ') || 'the working tree holds no .xlsx, .pdf or .csv');
    const ig = fs.readFileSync(path.join(H.ROOT, '.gitignore'), 'utf8');
    record('and .gitignore covers the pattern anyway, as a second lock',
      /\*\.xlsx/.test(ig) && /\*\.pdf/.test(ig), ig.replace(/\s+/g, ' ').slice(0, 120));
    record('every file this test made is outside the checkout',
      !OUT.startsWith(H.ROOT), OUT);
  }

  await browser.close();
  server.close();

  const pass = results.filter(r => r.ok).length;
  console.log('\nDownload any list, with its colours — 26 December\n');
  for (const r of results) {
    console.log((r.ok ? '  PASS  ' : '  FAIL  ') + r.name + (r.detail ? '\n           ' + r.detail : ''));
  }
  console.log(`\n${pass} of ${results.length} passed\n`);
  process.exit(pass === results.length ? 0 : 1);
})();
