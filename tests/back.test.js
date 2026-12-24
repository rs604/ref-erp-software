/* ============================================================
   THE BACK BUTTON, THE RELOAD, AND THE DRAWER THAT OPENS SHUT

   Three faults Raghbir found on his phone on 23 December:

     1  deep inside Busy Data, Back went to the ERP home screen and
        everything he was doing was gone. Every screen in the module was
        ONE history entry, so Back had nothing inside the page to go to
     2  he left the ERP open, used another app, came back, and the tab had
        reloaded itself onto the home screen. The URL never said which
        screen he was on, so a reload had nothing to land on
     3  tapping the hamburger showed Busy Data already expanded, pushing
        everything else down the list

   All three were in shared code -- nav.js, with busy.html and admin.html
   wired to it -- so this tests BOTH pages at BOTH widths. A fix that works
   on one page and not the other is not done.

   Run:  NODE_PATH=/opt/node22/lib/node_modules node tests/back.test.js
   ============================================================ */
'use strict';
const H = require('./harness');
const BUSY = require('./fixtures/busy-data.json');

const PHONE = { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESK  = { viewport: { width: 1360, height: 860 } };

const OWNER = {
  id: 'u-owner', name: 'Raghbir Singh', is_owner: true, roles: ['owner'],
  permissions: ['busy_data.view', 'busy_data.import'], must_change_password: false,
};
const HANDLERS = `{ 'me': function () { return { success: true }; } }`;

const results = [];
const record = (name, ok, detail) => results.push({ name, ok, detail: detail || '' });

/* ARRIVE THE WAY HE DOES: from somewhere else in the ERP. Opening the page
   cold leaves nothing behind it, and "Back leaves the module" cannot be
   told apart from "Back does nothing" without a page to go back TO. */
async function arrive(browser, server, opts, file, data) {
  const page = await browser.newPage(opts);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    if (/Failed to load resource/.test(m.text())) return;
    errors.push('console: ' + m.text());
  });
  await H.open(server, page, { file: 'submit.html', user: OWNER, handlers: HANDLERS,
                               data: data ? JSON.stringify(data) : '{}' });
  await page.waitForTimeout(900);
  /* Counted BEFORE the page is opened. How many entries a browser starts a
     tab with is the browser's business -- about:blank counts in Chromium and
     need not anywhere else -- so every number below is a DIFFERENCE. */
  const base = await page.evaluate(() => window.history.length);
  await page.goto(server.url + '/' + file, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1700);
  if (data) await page.waitForTimeout(400);
  return { page, errors, base };
}

/* EVERY READER SURVIVES BEING ON THE WRONG PAGE. When the back button is
   broken the browser leaves the ERP entirely, and a reader that throws on
   the missing title crashes the run instead of failing the one assertion
   that names the fault. Checked by breaking it on purpose. */
const histLen   = page => page.evaluate(() => window.history.length);
const titleNow  = page => page.evaluate(() => {
  const t = document.getElementById('pageTitle');
  return t ? t.textContent.trim() : '(not on an ERP screen at all)';
});
const activeNow = page => page.evaluate(() => {
  const a = document.querySelector('#refnav-host .refnav-item.active');
  return a ? a.textContent.trim() : null;
});
const drawerOpen = page => page.evaluate(() => {
  const sh = document.querySelector('.refnav-shell');
  return !!(sh && sh.classList.contains('refnav-on'));
});
const hashNow   = page => page.evaluate(() => window.location.hash);
const modulesNow = page => page.evaluate(() => [...document.querySelectorAll('#refnav-host [data-module]')].map(b => ({
  name: b.dataset.module,
  open: document.getElementById(b.dataset.toggle).classList.contains('open'),
  holds: b.classList.contains('holds-active'),
  dot: (() => { const d = b.querySelector('.refnav-dot'); return !!(d && d.getBoundingClientRect().height > 0); })(),
})));

/* The two screens of THIS page the menu can reach without leaving it. Read
   from the menu rather than written down here, so the list of screens stays
   in nav.js and nowhere else. */
const ownScreens = page => page.evaluate(() => [...document.querySelectorAll('#refnav-host button.refnav-item[data-view]')]
  .map(b => ({ view: b.dataset.view, firm: b.dataset.firm || null, label: b.textContent.trim() })));

(async () => {
  const server = await H.serve();
  const browser = await H.chromium.launch({ args: ['--no-sandbox'] });

  for (const [wname, opts] of [['phone 390px', PHONE], ['desk 1360px', DESK]]) {

    /* ================= busy.html ================= */
    {
      const { page, errors, base } = await arrive(browser, server, opts, 'busy.html', BUSY);
      const tag = ' — busy.html, ' + wname;

      const h0 = await histLen(page);
      record('the opening screen REPLACES, it does not add an entry' + tag,
        h0 === base + 1,
        `${base} entries before the page, ${h0} after — opening it should cost exactly the one ` +
        `entry the page itself is, and ${base + 2} would mean the first screen pushed as well`);
      record('and the address bar names the screen it opened on' + tag,
        /^#price/.test(await hashNow(page)), await hashNow(page));

      await H.go(page, 'reports', 'REF');
      const h1 = await histLen(page);
      record('a view change adds ONE entry, not none and not two' + tag,
        h1 === h0 + 1, `${h0} -> ${h1} after opening Reports`);

      await H.go(page, 'ledger', 'REF');
      const h2 = await histLen(page);
      record('and the next one adds exactly one more' + tag,
        h2 === h1 + 1, `${h1} -> ${h2} after opening Ledger`);

      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      const backTitle = await titleNow(page);
      const backActive = await activeNow(page);
      record('BACK MOVES ONE SCREEN BACK INSIDE THE MODULE, not out of the page' + tag,
        backTitle === 'Reports' && /^#reports/.test(await hashNow(page)),
        `title "${backTitle}" · hash ${await hashNow(page)}`);
      record('and the menu highlight moves with it — he can see where he is' + tag,
        backActive === 'Reports', `highlighted: ${backActive}`);

      /* A PANEL IS NOT A SCREEN. Nothing was pushed when it opened, so the
         browser has already spent an entry by the time the page hears about
         it; the entry is put back, and the screen does not change. */
      const beforePanel = await titleNow(page);
      await page.evaluate(() => {
        const b = document.querySelector('.refnav-open-btn');
        if (b) b.click();
      });
      await page.waitForTimeout(350);
      const wasOpen = await drawerOpen(page);
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      const afterPanel = { open: await drawerOpen(page), title: await titleNow(page) };
      record('BACK CLOSES AN OPEN PANEL and leaves the screen alone' + tag,
        wasOpen && !afterPanel.open && afterPanel.title === beforePanel,
        `drawer was ${wasOpen ? 'open' : 'SHUT'} · now ${afterPanel.open ? 'OPEN' : 'closed'} · screen "${afterPanel.title}", was "${beforePanel}"`);

      // Back again now moves a screen, because the panel is no longer open.
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      record('and the press after that moves a screen, so nothing was swallowed' + tag,
        await titleNow(page) === 'Price History', await titleNow(page));

      /* FROM THE FIRST SCREEN, BACK STILL LEAVES. Going back must never
         become a trap. */
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(900);
      const left = await page.evaluate(() => window.location.pathname);
      record('Back from the FIRST screen leaves the module — ONE press, not two' + tag,
        /submit\.html$/.test(left), `landed on ${left}`);

      await page.close();
      record('nothing threw while doing all of that' + tag, errors.length === 0, errors.join(' | '));
    }

    /* ---- the reload, and what it lands on ---- */
    {
      const { page, errors } = await arrive(browser, server, opts, 'busy.html', BUSY);
      const tag = ' — busy.html, ' + wname;

      await H.go(page, 'reports', 'RS');
      await page.waitForTimeout(500);
      const beforeReload = { title: await titleNow(page), firm: await page.evaluate(() => document.getElementById('firmChip').textContent.trim()) };

      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1800);
      const afterReload = { title: await titleNow(page), firm: await page.evaluate(() => document.getElementById('firmChip').textContent.trim()) };
      record('A RELOAD LANDS ON THE SAME SCREEN AND THE SAME FIRM' + tag,
        afterReload.title === beforeReload.title && afterReload.firm === beforeReload.firm &&
        afterReload.title === 'Reports' && afterReload.firm === 'RS',
        `before ${beforeReload.title}/${beforeReload.firm} · after ${afterReload.title}/${afterReload.firm}`);
      record('and the menu highlight came back with it' + tag,
        await activeNow(page) === 'Reports', await activeNow(page));

      /* THE SCROLL POSITION. Only meaningful on a screen long enough to
         scroll, so the test says how far it could scroll either way. */
      await H.go(page, 'price', 'RS');
      await page.waitForTimeout(700);
      const room = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      await page.evaluate(() => window.scrollTo(0, 220));
      await page.waitForTimeout(500);                 // past the 250ms throttle
      const kept = await page.evaluate(() => {
        try { return JSON.parse(sessionStorage.getItem('refnav.place.busy.html.u-owner') || 'null'); }
        catch (e) { return null; }
      });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2200);
      const y = await page.evaluate(() => window.scrollY);
      record('a reload restores the scroll position' + tag,
        room > 100 ? (kept && kept.y > 0 && y > 0) : (kept !== null && typeof kept.y === 'number'),
        `room to scroll ${room}px · remembered y ${kept ? kept.y : 'nothing'} · after the reload ${y}` +
        (room > 100 ? '' : ' (the screen is shorter than the window at this width, so there is nothing to restore)'));

      /* RESTORED FROM THE BROWSER'S OWN CACHE: nothing reloaded, so the
         screen is already right and redrawing it is a flash and a wasted
         round trip. Counted, not assumed. */
      const drawsBefore = await page.evaluate(() => window.__VIEW_RENDERS__);
      await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      await page.waitForTimeout(600);
      const drawsAfter = await page.evaluate(() => window.__VIEW_RENDERS__);
      record('pageshow from the browser cache does NOT re-render' + tag,
        drawsBefore === drawsAfter, `screen drawn ${drawsBefore} times, then ${drawsAfter}`);

      await page.close();
      record('nothing threw during the reload work' + tag, errors.length === 0, errors.join(' | '));
    }

    /* ================= admin.html ================= */
    {
      const { page, errors, base } = await arrive(browser, server, opts, 'admin.html', null);
      const tag = ' — admin.html, ' + wname;

      const h0 = await histLen(page);
      record('the opening screen REPLACES, it does not add an entry' + tag,
        h0 === base + 1,
        `${base} entries before the page, ${h0} after — opening it should cost exactly the one ` +
        `entry the page itself is`);

      /* NOT the screen it already opened on. Going to the screen you are on
         is deliberately not a history entry -- pressing Home twice should
         not cost two presses of Back to undo -- so a test that starts there
         would be measuring that instead. */
      const here = await page.evaluate(() => (window.location.hash || '').replace(/^#/, ''));
      const screens = (await ownScreens(page)).filter(s => s.view !== here);
      record('the menu reaches screens of this page without leaving it' + tag,
        screens.length >= 2, `on ${here} · can reach ` + screens.map(s => s.label).join(' · '));
      const a = screens[0], b = screens[1];

      await H.go(page, a.view, a.firm);
      const h1 = await histLen(page);
      record('a view change adds ONE entry, not none and not two' + tag,
        h1 === h0 + 1, `${h0} -> ${h1} after opening ${a.label}`);

      await H.go(page, b.view, b.firm);
      await page.waitForTimeout(400);
      const h2 = await histLen(page);
      record('and the next one adds exactly one more' + tag,
        h2 === h1 + 1, `${h1} -> ${h2} after opening ${b.label}`);

      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(700);
      record('BACK MOVES ONE SCREEN BACK INSIDE THE MODULE, not out of the page' + tag,
        (await hashNow(page)).indexOf(encodeURIComponent(a.view)) === 1,
        `hash ${await hashNow(page)}, wanted #${encodeURIComponent(a.view)}`);
      record('and the menu highlight moves with it' + tag,
        await activeNow(page) === a.label, `highlighted: ${await activeNow(page)}, wanted ${a.label}`);

      // The drawer is a panel: Back closes it and the screen stays put.
      const beforePanel = await activeNow(page);
      await page.evaluate(() => { const x = document.querySelector('.refnav-open-btn'); if (x) x.click(); });
      await page.waitForTimeout(350);
      const wasOpen = await drawerOpen(page);
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(700);
      const after = await drawerOpen(page);
      record('BACK CLOSES AN OPEN PANEL and leaves the screen alone' + tag,
        wasOpen && !after && await activeNow(page) === beforePanel,
        `drawer was ${wasOpen ? 'open' : 'SHUT'} · now ${after ? 'OPEN' : 'closed'} · screen ${await activeNow(page)}`);

      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(700);
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(900);
      record('Back from the FIRST screen leaves the module — ONE press, not two' + tag,
        /submit\.html$/.test(await page.evaluate(() => window.location.pathname)),
        await page.evaluate(() => window.location.pathname));

      await page.close();
      record('nothing threw while doing all of that' + tag, errors.length === 0, errors.join(' | '));
    }

    /* ---- the reload, on admin.html ---- */
    {
      const { page, errors } = await arrive(browser, server, opts, 'admin.html', null);
      const tag = ' — admin.html, ' + wname;
      const screens = await ownScreens(page);
      await H.go(page, screens[1].view, screens[1].firm);
      await page.waitForTimeout(500);
      const was = await activeNow(page);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1900);
      record('A RELOAD LANDS ON THE SAME SCREEN' + tag,
        await activeNow(page) === was, `before ${was} · after ${await activeNow(page)}`);
      const d0 = await page.evaluate(() => window.__VIEW_RENDERS__);
      await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      await page.waitForTimeout(600);
      record('pageshow from the browser cache does NOT re-render' + tag,
        d0 === await page.evaluate(() => window.__VIEW_RENDERS__),
        `screen drawn ${d0} times, then ${await page.evaluate(() => window.__VIEW_RENDERS__)}`);
      await page.close();
      record('nothing threw during the reload work' + tag, errors.length === 0, errors.join(' | '));
    }
  }

  /* ================= THE DRAWER, AND THE SIDEBAR =================
     The same markup, deliberately two different rules. The drawer opens with
     every module shut; the sidebar still shows the module he is in. */
  for (const file of ['busy.html', 'admin.html']) {
    const data = file === 'busy.html' ? BUSY : null;

    /* A screen that lives INSIDE a module -- which is what the dot and the
       open sidebar are about. Read from the menu, not written down here. */
    const firstInModule = page => page.evaluate(() => {
      const b = [...document.querySelectorAll('#refnav-host button.refnav-item[data-view]')]
        .find(x => x.closest('.refnav-children'));
      return b ? { view: b.dataset.view, firm: b.dataset.firm || null, label: b.textContent.trim() } : null;
    });

    {
      const { page, errors } = await arrive(browser, server, PHONE, file, data);
      const tag = ' — ' + file + ', phone 390px';

      const fresh = await modulesNow(page);
      record('the page is drawn with every module shut at a phone width' + tag,
        fresh.length >= 4 && fresh.every(m => !m.open),
        fresh.map(m => `${m.name} ${m.open ? 'OPEN' : 'shut'}`).join(' · '));

      /* Go somewhere inside a module the way he does -- which EXPANDS that
         module and leaves it expanded. That is the state the old build then
         showed him every time he tapped the hamburger, and the assertion
         below is the fix: shut at the moment the drawer opens, every time,
         not merely shut on a page that has just loaded. */
      const inMod = await firstInModule(page);
      if (inMod) { await H.go(page, inMod.view, inMod.firm); await page.waitForTimeout(600); }
      const after = await modulesNow(page);
      record('going into a module leaves it expanded — so the next check is not a free pass' + tag,
        after.filter(m => m.open).length === 1,
        `${inMod ? inMod.label : 'no screen inside a module'} · ` +
        after.map(m => `${m.name} ${m.open ? 'open' : 'shut'}`).join(' · '));

      await page.evaluate(() => { const b = document.querySelector('.refnav-open-btn'); if (b) b.click(); });
      await page.waitForTimeout(400);
      const mods = await modulesNow(page);
      record('THE PHONE DRAWER OPENS WITH EVERY MODULE COLLAPSED' + tag,
        mods.length >= 4 && mods.every(m => !m.open),
        mods.map(m => `${m.name} ${m.open ? 'OPEN' : 'shut'}`).join(' · '));

      const place = await page.evaluate(() => {
        const list = document.querySelector('.refnav-list');
        const active = document.querySelector('#refnav-host .refnav-item.active');
        return { top: (list ? list.scrollTop : 0) + document.getElementById('refnav-host').scrollTop,
                 active: active ? active.textContent.trim() : null };
      });
      record('and it is scrolled to the TOP, since nothing is expanded to scroll to' + tag,
        place.top === 0, `scrollTop ${place.top}`);
      record('THE ACTIVE SCREEN IS STILL MARKED while its module is shut' + tag,
        !!place.active && (!inMod || place.active === inMod.label),
        `marked: ${place.active}${inMod ? ', wanted ' + inMod.label : ''}`);
      const holder = mods.filter(m => m.holds);
      record('and the shut module holding it carries a visible dot, so he never hunts' + tag,
        holder.length === 1 && holder[0].dot,
        holder.length ? `${holder[0].name}, dot ${holder[0].dot ? 'shown' : 'MISSING'}` : 'no module is marked');

      // One module open at a time still holds once he opens one.
      await page.evaluate(() => { const b = document.querySelector('[data-module]'); if (b) b.click(); });
      await page.waitForTimeout(250);
      const one = await modulesNow(page);
      await page.evaluate(() => { const bs = [...document.querySelectorAll('[data-module]')]; if (bs[1]) bs[1].click(); });
      await page.waitForTimeout(250);
      const two = await modulesNow(page);
      record('opening a second module still shuts the first' + tag,
        one.filter(m => m.open).length === 1 && two.filter(m => m.open).length === 1 &&
        two[0].open === false && two[1].open === true,
        `first tap: ${one.filter(m => m.open).map(m => m.name).join(',')} · second: ${two.filter(m => m.open).map(m => m.name).join(',')}`);
      record('the dot disappears once that module is opened — the row inside says it' + tag,
        two.filter(m => m.open && m.dot).length === 0,
        two.map(m => `${m.name} open:${m.open} dot:${m.dot}`).join(' · '));

      await page.close();
      record('nothing threw in the drawer' + tag, errors.length === 0, errors.join(' | '));
    }

    {
      const { page, errors } = await arrive(browser, server, DESK, file, data);
      const tag = ' — ' + file + ', desk 1360px';
      const inMod = await firstInModule(page);
      if (inMod) { await H.go(page, inMod.view, inMod.firm); await page.waitForTimeout(600); }
      const mods = await modulesNow(page);
      const open = mods.filter(m => m.open);
      record('THE DESK SIDEBAR IS UNCHANGED — it still shows the module he is in' + tag,
        open.length === 1 && open[0].holds,
        `on ${inMod ? inMod.label : 'the opening screen'} · ` +
        mods.map(m => `${m.name} ${m.open ? 'open' : 'shut'}${m.holds ? ' (holds it)' : ''}`).join(' · '));
      record('and there is no hamburger at a desk width' + tag,
        await page.evaluate(() => {
          const b = document.querySelector('.refnav-open-btn');
          return !b || getComputedStyle(b).display === 'none';
        }));

      /* Dragging a desk window narrow and back again crosses the breakpoint.
         Each side keeps its own rule rather than the last one that was set. */
      await page.setViewportSize({ width: 390, height: 780 });
      await page.waitForTimeout(400);
      await page.evaluate(() => { const b = document.querySelector('.refnav-open-btn'); if (b) b.click(); });
      await page.waitForTimeout(350);
      const narrowed = await modulesNow(page);
      await page.setViewportSize({ width: 1360, height: 860 });
      await page.waitForTimeout(500);
      const widened = await modulesNow(page);
      record('narrowing collapses the drawer, widening puts the module back — neither rule leaks' + tag,
        narrowed.every(m => !m.open) && widened.filter(m => m.open).length === 1 &&
        widened.filter(m => m.open)[0].holds,
        `narrow: ${narrowed.filter(m => m.open).length} open · wide: ` +
        widened.map(m => `${m.name} ${m.open ? 'open' : 'shut'}`).join(' · '));

      await page.close();
      record('nothing threw in the sidebar' + tag, errors.length === 0, errors.join(' | '));
    }
  }

  /* ================= A PHONE IN PRIVATE MODE =================
     Storage throws on read AND on write. A menu that cannot be drawn
     because a preference could not be stored is a worse fault than a
     preference that is forgotten. */
  {
    const page = await browser.newPage(PHONE);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
    await page.addInitScript(() => {
      const bang = () => { throw new Error('storage is blocked'); };
      for (const name of ['localStorage', 'sessionStorage']) {
        try {
          const real = window[name];
          real.setItem = bang; real.getItem = bang; real.removeItem = bang;
        } catch (e) { /* already unreachable, which is the same test */ }
      }
    });
    await H.open(server, page, { file: 'busy.html', user: OWNER, handlers: HANDLERS, data: JSON.stringify(BUSY) });
    await page.waitForTimeout(1800);
    const drew = await page.evaluate(() => !!document.querySelector('#refnav-host .refnav-item'));
    await H.go(page, 'reports', 'REF');
    await page.waitForTimeout(500);
    const moved = await titleNow(page);
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
    const backTo = await titleNow(page);
    record('with storage blocked the menu still draws, the screen still changes, and Back still works',
      drew && moved === 'Reports' && backTo === 'Price History' && errors.length === 0,
      `menu ${drew ? 'drawn' : 'MISSING'} · went to "${moved}" · Back to "${backTo}" · ${errors.length ? errors.join(' | ') : 'no errors'}`);
    await page.close();
  }

  await browser.close();
  server.close();

  console.log('\nTHE BACK BUTTON, THE RELOAD, AND THE DRAWER THAT OPENS SHUT\n');
  let bad = 0;
  for (const r of results) {
    if (!r.ok) bad++;
    console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}`);
    if (r.detail) console.log(`        ${r.detail}`);
  }
  console.log(`\n${results.length - bad} of ${results.length} passed\n`);
  process.exit(bad ? 1 : 0);
})();
