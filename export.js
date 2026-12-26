/* ============================================================
   DOWNLOAD ANY LIST, WITH ITS COLOURS — export.js

   Asked for on 26 December: an Excel and a PDF button on every list
   screen in Busy Data, carrying the whole filtered list and not the page
   on screen, and carrying the COLOURS as real colours.

   WHY THIS FILE WRITES BOTH FORMATS BY HAND, WITH NO LIBRARY.

   The warning in the brief was exact: the common SheetJS community build
   cannot colour a cell. It writes a perfectly valid, completely
   colourless file and reports success — the one thing he asked for, lost
   silently. The alternatives either cost money or arrive from a CDN,
   and this ERP already had a page refuse to open because a library did
   not load that morning (docs, tests/check-page-set.js).

   An .xlsx is a ZIP of XML files and a PDF is a handful of numbered
   objects. Both are written here, from nothing, so:
     - there is no library that might quietly drop the fills
     - there is nothing to fetch, so a download works on a phone with a
       poor signal, and a test can read the bytes it produced
     - the colours are the SAME HEX as the screen, taken from the same
       place, because theme.css names them once

   THE COLOUR IS NEVER THE ONLY SIGNAL, in a file as on a screen. Every
   coloured row also carries its reason as a word in a plain column, so
   the file survives being printed in black and white or read by someone
   who cannot tell red from blue.
   ============================================================ */
(function () {
  'use strict';

  /* ---- the meanings, and their colours. The same hex as theme.css. ---- */
  var LOOK = {
    plain:  { font: '1A2229', fill: null,     word: '' },
    first:  { font: '1A5FB4', fill: 'E8F0FA', word: 'first' },
    dup:    { font: 'A13D33', fill: 'FBECEB', word: 'duplicate' },
    amber:  { font: 'B7791F', fill: 'FBF1DE', word: 'no HSN' },
    danger: { font: 'A13D33', fill: 'FBECEB', word: '' },
    rec:    { font: '2F7A52', fill: 'E7F3EC', word: 'Dr' },
    pay:    { font: 'B7791F', fill: 'FBF1DE', word: 'Cr' },
    grey:   { font: '5B6B7A', fill: 'EAEDF0', word: '' },
  };
  var LOOKS = Object.keys(LOOK);

  /* ================= a ZIP, stored, no compression =================
     An .xlsx reader accepts entries stored rather than deflated, and a
     deflate written by hand is a second thing that can be wrong. These
     files are a few hundred kilobytes at most. */
  var CRC = (function () {
    var t = new Int32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = -1;
    for (var i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  }
  function utf8(s) {
    if (window.TextEncoder) return new TextEncoder().encode(s);
    var out = [], i, c;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      if (c < 128) out.push(c);
      else if (c < 2048) out.push(192 | (c >> 6), 128 | (c & 63));
      else out.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63));
    }
    return new Uint8Array(out);
  }
  function zip(files) {
    var parts = [], central = [], offset = 0;
    function u16(n) { return [n & 255, (n >> 8) & 255]; }
    function u32(n) { return [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255]; }
    files.forEach(function (f) {
      var name = utf8(f.name), body = f.bytes, sum = crc32(body);
      var head = [].concat([80, 75, 3, 4], u16(20), u16(0), u16(0), u16(0), u16(0),
                           u32(sum), u32(body.length), u32(body.length),
                           u16(name.length), u16(0));
      parts.push(new Uint8Array(head), name, body);
      central.push([].concat([80, 75, 1, 2], u16(20), u16(20), u16(0), u16(0), u16(0), u16(0),
                             u32(sum), u32(body.length), u32(body.length),
                             u16(name.length), u16(0), u16(0), u16(0), u16(0),
                             u32(0), u32(offset)), name);
      offset += head.length + name.length + body.length;
    });
    var dir = [], dirLen = 0;
    for (var i = 0; i < central.length; i += 2) {
      dir.push(new Uint8Array(central[i]), central[i + 1]);
      dirLen += central[i].length + central[i + 1].length;
    }
    var end = [].concat([80, 75, 5, 6], u16(0), u16(0), u16(files.length), u16(files.length),
                        u32(dirLen), u32(offset), u16(0));
    var all = parts.concat(dir, [new Uint8Array(end)]);
    var total = all.reduce(function (n, p) { return n + p.length; }, 0);
    var out = new Uint8Array(total), at = 0;
    all.forEach(function (p) { out.set(p, at); at += p.length; });
    return out;
  }

  function xesc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      /* A control character is legal in a JavaScript string and illegal in
         XML: one in a party name would make the workbook unopenable, and
         the reader would blame the download rather than the data. */
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }
  function colName(n) {                       // 1 -> A, 27 -> AA
    var s = '';
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; }
    return s;
  }

  /* ================= THE WORKBOOK =================
     One sheet: the header block, a blank line, the column headings, then
     the rows. The headings are frozen, so scrolling a thousand rows still
     says which column is which. */
  /* The two styles that are not a LOOK. Worked out from the table rather
     than written down: a hard-coded 12 made the column headings come out
     amber the first time, because there are eight looks and two styles
     each. A real reader opening the file is what caught it. */
  function headXf()  { return LOOKS.length * 3; }
  function blockXf() { return LOOKS.length * 3 + 1; }

  function xlsx(spec) {
    var cols = spec.columns, rows = spec.rows || [];
    var head = headerLines(spec);
    var sheet = [], rn = 0;

    head.forEach(function (line) {
      rn++;
      sheet.push('<row r="' + rn + '">' + cell('A' + rn, blockXf(), line, 'text') + '</row>');
    });
    rn++;                                      // a blank line under the block
    var headRow = ++rn;
    sheet.push('<row r="' + headRow + '">' + cols.map(function (c, i) {
      return cell(colName(i + 1) + headRow, headXf(), c.label, 'text');
    }).join('') + '</row>');

    rows.forEach(function (r) {
      rn++;
      sheet.push('<row r="' + rn + '">' + cols.map(function (c, i) {
        var look = (r.looks && r.looks[c.key]) || r.look || 'plain';
        var kind = c.type === 'number' ? 1 : (c.type === 'date' ? 2 : 0);
        return cell(colName(i + 1) + rn, styleIndex(look, kind), r.cells[c.key], c.type);
      }).join('') + '</row>');
    });

    var sheetXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0" tabSelected="1">' +
      '<pane ySplit="' + headRow + '" topLeftCell="A' + (headRow + 1) +
      '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<cols>' + cols.map(function (c, i) {
        return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' +
               (c.w || 16) + '" customWidth="1"/>';
      }).join('') + '</cols>' +
      '<sheetData>' + sheet.join('') + '</sheetData></worksheet>';

    return new Blob([zip([
      { name: '[Content_Types].xml', bytes: utf8(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>') },
      { name: '_rels/.rels', bytes: utf8(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>') },
      { name: 'xl/workbook.xml', bytes: utf8(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets><sheet name="' + xesc(sheetName(spec)) + '" sheetId="1" r:id="rId1"/></sheets></workbook>') },
      { name: 'xl/_rels/workbook.xml.rels', bytes: utf8(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>') },
      { name: 'xl/styles.xml', bytes: utf8(styles()) },
      { name: 'xl/worksheets/sheet1.xml', bytes: utf8(sheetXml) },
    ])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function sheetName(spec) {
    // Excel refuses : \ / ? * [ ] and anything over 31 characters.
    return String(spec.title || 'List').replace(/[:\\\/?*\[\]]/g, ' ').slice(0, 31);
  }

  function cell(ref, s, v, type) {
    if (v === null || v === undefined || v === '') return '<c r="' + ref + '" s="' + s + '"/>';
    if (type === 'date') {
      var n = serial(v);
      return n === null
        ? '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t>' + xesc(v) + '</t></is></c>'
        : '<c r="' + ref + '" s="' + s + '"><v>' + n + '</v></c>';
    }
    if (type === 'number') {
      var n = Number(v);
      if (!isFinite(n)) return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t>' +
                               xesc(v) + '</t></is></c>';
      return '<c r="' + ref + '" s="' + s + '"><v>' + n + '</v></c>';
    }
    return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' +
           xesc(v) + '</t></is></c>';
  }

  /* The style table, built from LOOK so a colour is named once. For each
     look: a text cell and a number cell (two decimals, thousands). Then
     12 = the column heading, 13 = a line of the header block. */
  function styleIndex(look, kind) {        // kind: 0 text, 1 number, 2 date
    var i = LOOKS.indexOf(look);
    if (i < 0) i = 0;
    return i * 3 + kind;
  }
  /* A DATE MUST BE A DATE, NOT THE WORD FOR ONE.

     The first real workbook held "1 Jan 2025" as text. Sorted by that
     column, Excel puts 1 January above 2 February above 20 November --
     alphabetically, silently, and the list looks sorted. So the cell
     carries Excel's own day number and the column is formatted to show
     the date he is used to seeing. */
  function serial(v) {
    var d = (v instanceof Date) ? v : new Date(String(v));
    if (isNaN(d.getTime())) return null;
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) -
                       Date.UTC(1899, 11, 30)) / 86400000);
  }
  function styles() {
    var fonts = '', fills = '<fill><patternFill patternType="none"/></fill>' +
                            '<fill><patternFill patternType="gray125"/></fill>';
    var xf = '';
    LOOKS.forEach(function (k, i) {
      var L = LOOK[k];
      fonts += '<font><sz val="11"/><name val="Calibri"/>' +
               (k === 'plain' ? '' : '<b/>') +
               '<color rgb="FF' + L.font + '"/></font>';
      fills += L.fill
        ? '<fill><patternFill patternType="solid"><fgColor rgb="FF' + L.fill +
          '"/><bgColor indexed="64"/></patternFill></fill>'
        : '<fill><patternFill patternType="none"/></fill>';
      var f = ' fontId="' + i + '" fillId="' + (i + 2) + '" applyFont="1" applyFill="1"';
      xf += '<xf xfId="0"' + f + '/>' +
            '<xf xfId="0"' + f + ' numFmtId="4" applyNumberFormat="1"/>' +
            '<xf xfId="0"' + f + ' numFmtId="164" applyNumberFormat="1"/>';
    });
    // 12: the column heading. 13: a line of the header block.
    // 164: the date the way he reads it, d mmm yyyy.
    fonts += '<font><sz val="11"/><name val="Calibri"/><b/><color rgb="FFFFFFFF"/></font>' +
             '<font><sz val="11"/><name val="Calibri"/><color rgb="FF1A2229"/></font>';
    fills += '<fill><patternFill patternType="solid"><fgColor rgb="FF2D4A5E"/>' +
             '<bgColor indexed="64"/></patternFill></fill>';
    xf += '<xf xfId="0" fontId="' + LOOKS.length + '" fillId="' + (LOOKS.length + 2) +
          '" applyFont="1" applyFill="1"/>' +
          '<xf xfId="0" fontId="' + (LOOKS.length + 1) + '" fillId="0" applyFont="1"/>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="1"><numFmt numFmtId="164" formatCode="d\\ mmm\\ yyyy"/></numFmts>' +
      '<fonts count="' + (LOOKS.length + 2) + '">' + fonts + '</fonts>' +
      '<fills count="' + (LOOKS.length + 3) + '">' + fills + '</fills>' +
      '<borders count="1"><border/></borders>' +
      '<cellStyleXfs count="1"><xf/></cellStyleXfs>' +
      '<cellXfs count="' + (LOOKS.length * 3 + 2) + '">' + xf + '</cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '</styleSheet>';
  }

  /* ================= THE HEADER BLOCK =================
     Without it the file is unidentifiable in three months. */
  function headerLines(spec) {
    var when = (spec.made || new Date());
    var lines = [
      (spec.firmName || spec.firm) + ' — ' + spec.title,
      'Firm: ' + spec.firm + ' (' + (spec.firmName || spec.firm) + '). This file holds ' +
        'one firm only; REF and RS are never mixed.',
    ];
    (spec.filters || []).forEach(function (f) {
      lines.push(f[0] + ': ' + (f[1] === '' || f[1] === null || f[1] === undefined ? 'everything' : f[1]));
    });
    lines.push('Rows in this file: ' + (spec.rows || []).length +
      (spec.total && spec.total !== (spec.rows || []).length
        ? ' (of ' + spec.total + ' matching)' : ''));
    lines.push('Made on ' + when.toLocaleDateString('en-IN',
      { day: 'numeric', month: 'long', year: 'numeric' }) + ' at ' +
      when.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) +
      ' from the Busy data in the ERP. Busy is the record; this is a copy of it.');
    if (spec.legend) lines.push(spec.legend);
    return lines;
  }

  /* ================= THE PDF =================
     Landscape, because these tables are wide. The column widths are
     SCALED to the printable width, so a column cannot run off the edge:
     that is a property of the layout and not something to hope for.
     Headings repeat on every page and every page is numbered. */
  var W = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
           556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
           1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,
           667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
           333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,
           556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  /* Helvetica's own widths, so "does this fit" is measured rather than
     guessed. Bold is a little wider; 7% covers it with room to spare. */
  function textWidth(s, size, bold) {
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      w += (c >= 32 && c <= 126) ? W[c - 32] : 556;
    }
    return w / 1000 * size * (bold ? 1.07 : 1);
  }
  /* The base-14 fonts have no rupee sign and no en dash. Rather than ship
     a font file, the few characters this ERP actually produces are
     written out; anything else left would be a black box on the page. */
  function ascii(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/\u20B9/g, 'Rs ').replace(/[\u2012-\u2015]/g, '-')
      .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
      .replace(/\u00B7/g, '-').replace(/\u2026/g, '...')
      .replace(/[^\x20-\x7E]/g, '?');
  }
  function pesc(s) { return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
  /* A PDF IS READ, NOT ADDED UP, SO ITS NUMBERS ARE FORMATTED.
     The first real file showed 1200000 where the screen says 12,00,000.00,
     and a rate as 2662.3329. The workbook keeps the raw number, because a
     column of them has to be summable; the page gets the lakh-and-crore
     grouping Raghbir reads. */
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function dateWords(v) {
    var d = (v instanceof Date) ? v : new Date(String(v));
    if (isNaN(d.getTime())) return String(v);
    return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear();
  }
  var inrPdf = null;
  function num(v) {
    var n = Number(v);
    if (!isFinite(n)) return String(v);
    if (!inrPdf) {
      try {
        inrPdf = new Intl.NumberFormat('en-IN',
          { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      } catch (e) { inrPdf = { format: function (x) { return x.toFixed(2); } }; }
    }
    return inrPdf.format(n);
  }
  function fit(s, width, size, bold) {
    s = ascii(s);
    if (textWidth(s, size, bold) <= width) return s;
    while (s.length > 1 && textWidth(s + '...', size, bold) > width) s = s.slice(0, -1);
    return s + '...';
  }
  function rgb(hex) {
    return [parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255,
            parseInt(hex.slice(4, 6), 16) / 255].map(function (n) { return n.toFixed(3); }).join(' ');
  }

  function pdf(spec) {
    var PW = 842, PH = 595, M = 28;            // A4 landscape, in points
    var SZ = 8, LH = 13, cols = spec.columns, rows = spec.rows || [];
    var avail = PW - M * 2;
    var want = cols.map(function (c) { return (c.w || 16); });
    var sum = want.reduce(function (a, b) { return a + b; }, 0);
    // Scaled to the page: the columns always fit, whatever the screen's widths.
    var widths = want.map(function (w) { return w / sum * avail; });
    var xs = [], at = M;
    widths.forEach(function (w) { xs.push(at); at += w; });

    var head = headerLines(spec).map(function (l) { return ascii(l); });
    var pages = [], cur = null, y = 0;

    function startPage(withHead) {
      cur = [];
      pages.push(cur);
      y = PH - M;
      if (withHead) {
        cur.push('BT /F2 12 Tf ' + M + ' ' + (y - 10) + ' Td (' + pesc(head[0]) + ') Tj ET');
        y -= 26;
        head.slice(1).forEach(function (l) {
          cur.push('BT /F1 8 Tf ' + M + ' ' + (y - 8) + ' Td (' +
                   pesc(fit(l, avail, 8)) + ') Tj ET');
          y -= 11;
        });
        y -= 6;
      }
      // The column headings, on EVERY page.
      cur.push('0.176 0.290 0.369 rg ' + M + ' ' + (y - 14) + ' ' + avail + ' 14 re f');
      cols.forEach(function (c, i) {
        var lab = fit(c.label, widths[i] - 6, SZ, true);
        var lx = c.type === 'number'
          ? xs[i] + widths[i] - 3 - textWidth(lab, SZ, true)   // over its own figures
          : xs[i] + 3;
        cur.push('BT /F2 ' + SZ + ' Tf 1 1 1 rg ' + lx + ' ' + (y - 10.5) +
                 ' Td (' + pesc(lab) + ') Tj ET');
      });
      y -= 14;
    }

    startPage(true);
    rows.forEach(function (r) {
      if (y - LH < M + 16) startPage(false);
      var look = LOOK[r.look] || LOOK.plain;
      if (look.fill) {
        cur.push(rgb(look.fill) + ' rg ' + M + ' ' + (y - LH) + ' ' + avail + ' ' + LH + ' re f');
      }
      cols.forEach(function (c, i) {
        var lk = LOOK[(r.looks && r.looks[c.key])] || look;
        var v = r.cells[c.key];
        if (v === null || v === undefined || v === '') return;
        var s = fit(c.type === 'number' ? num(v)
                  : (c.type === 'date' ? dateWords(v) : String(v)), widths[i] - 6, SZ);
        var x = xs[i] + 3;
        if (c.type === 'number') x = xs[i] + widths[i] - 3 - textWidth(s, SZ);
        cur.push('BT /F1 ' + SZ + ' Tf ' + rgb(lk.font) + ' rg ' + x + ' ' + (y - 9.5) +
                 ' Td (' + pesc(s) + ') Tj ET');
      });
      cur.push('0.93 0.94 0.95 RG 0.4 w ' + M + ' ' + (y - LH) + ' m ' +
               (PW - M) + ' ' + (y - LH) + ' l S');
      y -= LH;
    });

    var n = pages.length;
    var objs = [], contents = [];
    pages.forEach(function (p, i) {
      p.push('BT /F1 7.5 Tf 0.42 0.46 0.52 rg ' + (PW - M - 70) + ' ' + (M - 10) +
             ' Td (' + pesc('Page ' + (i + 1) + ' of ' + n) + ') Tj ET');
      contents.push(p.join('\n'));
    });

    // 1 catalog · 2 pages · 3,4 fonts · then a page and a stream each
    var kids = [], body = [];
    contents.forEach(function (c, i) {
      var pageObj = 5 + i * 2, streamObj = pageObj + 1;
      kids.push(pageObj + ' 0 R');
      body.push(pageObj + ' 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + PW + ' ' + PH +
        ']/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ' + streamObj + ' 0 R>>endobj');
      body.push(streamObj + ' 0 obj<</Length ' + utf8(c).length + '>>stream\n' + c + '\nendstream endobj');
    });
    objs.push('1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj');
    objs.push('2 0 obj<</Type/Pages/Count ' + n + '/Kids[' + kids.join(' ') + ']>>endobj');
    objs.push('3 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>endobj');
    objs.push('4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>endobj');
    objs = objs.concat(body);

    var out = '%PDF-1.4\n', offsets = [];
    objs.forEach(function (o) { offsets.push(utf8(out).length); out += o + '\n'; });
    var xref = utf8(out).length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    offsets.forEach(function (o) {
      out += ('0000000000' + o).slice(-10) + ' 00000 n \n';
    });
    out += 'trailer<</Size ' + (objs.length + 1) + '/Root 1 0 R>>\nstartxref\n' + xref + '\n%%EOF';
    return new Blob([utf8(out)], { type: 'application/pdf' });
  }

  /* ================= HANDING IT OVER =================
     Straight to the phone's downloads and nowhere else. Nothing is
     written into a folder, so there is nothing for git to pick up. */
  function save(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    return name;
  }
  function fileName(spec, ext) {
    var d = spec.made || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return (spec.firm + '-' + String(spec.title).toLowerCase().replace(/[^a-z0-9]+/g, '-') +
            '-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
            '-' + p(d.getHours()) + p(d.getMinutes()) + '.' + ext).replace(/-+/g, '-');
  }

  window.REFX = {
    xlsx: xlsx, pdf: pdf, save: save, fileName: fileName,
    LOOK: LOOK, word: function (k) { return (LOOK[k] || LOOK.plain).word; },
  };
})();
