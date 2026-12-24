/* ============================================================
   THE ERP'S NAVIGATION — one file, every page.

   Raghbir opened the ERP and found there was no way to get from one
   screen to another. index.html, submit.html and reset.html had no menu
   at all; admin.html and busy.html each had their own, written by hand,
   and neither could reach the other's screens. He had been reaching
   admin.html by bookmark for weeks, so nobody noticed.

   So: ONE definition of the menu, ONE piece of behaviour, loaded by
   every page. Adding a screen means adding a line to MENU below, and it
   appears everywhere at once. There is no second copy to forget.

   A page mounts it with:

     REFNav.mount({
       page:   'admin.html',        // which page this is
       user:   user,                // from REF.requireSession()
       onView: function (v) {...}   // switch to a view inside THIS page
     });

   A leaf that belongs to this page calls onView. A leaf that belongs to
   another page is a link to it. Same list either way, so a person never
   has to know which screen lives in which file.
   ============================================================ */
(function () {
  'use strict';

  /* ---- THE MENU, as locked in docs/11 ----------------------------------
     Order: Home · Busy Data · Masters · Purchase · Accounts · Production ·
     Reports · Settings, then a divider and OWNER ONLY.

     Busy Data sits second because it is what Raghbir opens most.

     HRMS is not in the docs/11 list, which was written before the salary
     sheet, the km tracker and the loans screen existed. They are live and
     used daily, so they are in the menu rather than unreachable. Worth
     Raghbir's decision: keep HRMS as its own module, or fold it in.

     built:false is a screen that does not exist yet. It is shown to
     EVERYONE, greyed and not clickable, because the shape of the ERP is
     worth seeing while it is being built. That is a different question
     from permission, which removes an entry altogether.                 */
  var MENU = [
    // Home is the DASHBOARD: approvals waiting, and the state of the
    // business -- what Raghbir looks at first thing. It is thin today and
    // fills in later; the menu points at it either way.
    { label: 'Home', icon: 'home', page: 'admin.html', view: 'home' },

    { label: 'Busy Data', icon: 'database', children: [
      { section: 'REF' },
      { label: 'Price History',  page: 'busy.html', view: 'price',    firm: 'REF', perm: 'busy_data.view' },
      { label: 'Challans',       page: 'busy.html', view: 'challans', firm: 'REF', perm: 'busy_data.view' },
      { label: 'Ledger',         page: 'busy.html', view: 'ledger',   firm: 'REF', perm: 'busy_data.view' },
      { label: 'Debtors',        page: 'busy.html', view: 'debtors',  firm: 'REF', perm: 'busy_data.view' },
      { label: 'Creditors',      page: 'busy.html', view: 'creditors',firm: 'REF', perm: 'busy_data.view' },
      { label: 'Items',          page: 'busy.html', view: 'items',    firm: 'REF', perm: 'busy_data.view' },
      { label: 'Reports',        page: 'busy.html', view: 'reports',  firm: 'REF', perm: 'busy_data.view' },
      { label: 'Deleted in Busy', page: 'busy.html', view: 'deleted', firm: 'REF', owner: true },
      { section: 'RS' },
      { label: 'Price History',  page: 'busy.html', view: 'price',    firm: 'RS', perm: 'busy_data.view' },
      { label: 'Challans',       page: 'busy.html', view: 'challans', firm: 'RS', perm: 'busy_data.view' },
      { label: 'Ledger',         page: 'busy.html', view: 'ledger',   firm: 'RS', perm: 'busy_data.view' },
      { label: 'Debtors',        page: 'busy.html', view: 'debtors',  firm: 'RS', perm: 'busy_data.view' },
      { label: 'Creditors',      page: 'busy.html', view: 'creditors',firm: 'RS', perm: 'busy_data.view' },
      { label: 'Items',          page: 'busy.html', view: 'items',    firm: 'RS', perm: 'busy_data.view' },
      { label: 'Reports',        page: 'busy.html', view: 'reports',  firm: 'RS', perm: 'busy_data.view' },
      { label: 'Deleted in Busy', page: 'busy.html', view: 'deleted', firm: 'RS', owner: true },
      { section: 'Loading' },
      { label: 'Load history',   page: 'busy.html', view: 'upload',   owner: true },
      { label: 'Download the uploader', page: 'busy.html', view: 'download', owner: true },
      { label: 'Setup instructions',    page: 'busy.html', view: 'setup',    owner: true },
    ] },

    { label: 'HRMS', icon: 'people', children: [
      { label: 'Km Tracker',        page: 'admin.html', view: 'km-tracker',        perm: 'km_tracker.view' },
      { label: 'Add a km reading',  page: 'submit.html',                            perm: 'km_tracker.submit' },
      { label: 'Salary Calculator', page: 'admin.html', view: 'salary-calculator', perm: 'payroll.view' },
      { label: 'Loans & Advances',  page: 'admin.html', view: 'loans-advances',    perm: 'loans_advances.view' },
    ] },

    { label: 'Masters', icon: 'box', children: [
      { label: 'Items',     built: false },
      { label: 'Units',     built: false },
      { label: 'Vendors',   page: 'admin.html', view: 'vendor-master',   perm: 'vendor_master.view' },
      { label: 'Customers', built: false },
      { label: 'Employees', page: 'admin.html', view: 'employee-master', perm: 'employee_master.view' },
    ] },

    { label: 'Purchase', icon: 'cart', children: [
      { label: 'Requests',  built: false },
      { label: 'Orders',    built: false },
      { label: 'Follow-up', built: false },
      { label: 'Approvals', built: false },
    ] },

    { label: 'Accounts', icon: 'rupee', children: [
      { label: 'Purchase invoices', built: false },
      { label: 'Payments',          built: false },
      { label: 'Advances',          built: false },
    ] },

    { label: 'Production', icon: 'factory', built: false },
    { label: 'Reports',    icon: 'chart',   built: false },

    { label: 'Settings', icon: 'gear', children: [
      { label: 'Users & permissions', page: 'admin.html', view: 'admin-panel',  perm: 'admin.users' },
      { label: 'HR dropdowns',        page: 'admin.html', view: 'hr-dropdowns', perm: 'employee_master.view' },
    ] },

    { divider: true, label: 'OWNER ONLY' },
    { label: 'Decisions', icon: 'book', page: 'admin.html', view: 'documentation', owner: true },
    { label: 'Checklist', icon: 'check', owner: true, built: false },
  ];

  /* One small set of icons, drawn once. A menu entry names one. */
  var ICONS = {
    home:     'M3 12l9-9 9 9M5 10v10h14V10',
    database: 'M3 5c0-1.1 4-2 9-2s9 .9 9 2v14c0 1.1-4 2-9 2s-9-.9-9-2zM3 5c0 1.1 4 2 9 2s9-.9 9-2M3 12c0 1.1 4 2 9 2s9-.9 9-2',
    people:   'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    box:      'M21 16V8l-9-5-9 5v8l9 5 9-5zM3.3 7.3L12 12l8.7-4.7M12 12v9',
    cart:     'M9 20a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM19 20a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6',
    rupee:    'M6 4h12M6 9h12M15 4c0 5-3 5-6 5l8 11',
    factory:  'M3 21h18M5 21V10l5 3V10l5 3V7l4 2v12',
    chart:    'M3 3v18h18M7 15l4-5 3 3 5-7',
    gear:     'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
    book:     'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z',
    check:    'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  };

  /* EVERY COLOUR HERE COMES FROM theme.css, the one palette the whole ERP
     is drawn from. The menu used to carry its own near-black -- #1a2229 --
     so it sat on every page looking like a different application while the
     rest of the ERP was steel blue. The hexes after the commas are what a
     browser falls back to if theme.css did not load, and nothing else. */
  var CSS = [
    '.refnav-shell { display:flex; min-height:100vh; }',
    '.refnav { width:var(--sidebar-w,232px); flex:0 0 var(--sidebar-w,232px);',
    '  background:var(--nav-bg,#1f3547); color:var(--nav-ink-bright,#fff);',
    '  display:flex; flex-direction:column; position:sticky; top:0; height:100vh; overflow-y:auto; }',
    '.refnav-brand { padding:18px 18px 14px; border-bottom:1px solid var(--nav-rule,rgba(255,255,255,.12)); }',
    '.refnav-brand .n { font-weight:700; font-size:16px; letter-spacing:1.5px; }',
    '.refnav-brand .t { font-size:12px; color:var(--nav-ink-dim,rgba(255,255,255,.45)); letter-spacing:1.4px; margin-top:2px; }',
    '.refnav-list { flex:1; padding:10px 8px; }',
    '.refnav-item { display:flex; align-items:center; gap:10px; width:100%;',
    '  background:none; border:0; border-left:3px solid transparent;',
    '  color:var(--nav-ink,rgba(255,255,255,.82)); font:inherit; font-size:13px;',
    '  text-align:left; padding:9px 10px; border-radius:6px; cursor:pointer; text-decoration:none; }',
    '.refnav-item:hover { background:var(--nav-hover,rgba(255,255,255,.09)); color:var(--nav-ink-bright,#fff); }',
    /* A ring of our own. Left to the browser it is rgb(229,151,0) on a dark
       background in Chromium -- all but identical to the amber edge that
       means "you are here", so opening the drawer showed two rows that both
       looked picked. White cannot be mistaken for the accent. */
    '.refnav-item:focus-visible { outline:2px solid var(--nav-ink-bright,#fff); outline-offset:-2px; }',
    '.refnav-item.active { background:var(--nav-active,rgba(255,255,255,.16));',
    '  color:var(--nav-ink-bright,#fff); font-weight:600; border-left-color:var(--nav-accent,#b7791f); }',
    '.refnav-item svg { width:17px; height:17px; flex:0 0 17px; }',
    /* THE DRAWER OPENS SHUT, AND HE MUST STILL SEE WHERE HE IS.
       A collapsed module that holds the screen he is on carries one small
       amber dot -- the same colour as the "you are here" edge. It is hidden
       the moment the module is open, because the marked row inside says it
       better than a dot on the heading. */
    '.refnav-dot { width:7px; height:7px; border-radius:50%; flex:0 0 7px;',
    '  background:var(--nav-accent,#b7791f); display:none; margin-left:2px; }',
    '.refnav-item.holds-active .refnav-dot { display:block; }',
    '.refnav-item.holds-active.open .refnav-dot { display:none; }',
    '.refnav-item .lbl { flex:1; min-width:0; }',
    '.refnav-arrow { width:13px; height:13px; transition:transform .15s ease; opacity:.65; }',
    '.refnav-item.open .refnav-arrow { transform:rotate(90deg); }',
    '.refnav-children { display:none; padding-left:12px; }',
    '.refnav-children.open { display:block; }',
    '.refnav-children .refnav-item { font-size:12.5px; padding-left:14px; }',
    '.refnav-section { font-size:12px; letter-spacing:.8px; text-transform:uppercase;',
    '  color:var(--nav-ink-dim,rgba(255,255,255,.45)); padding:9px 12px 3px; }',
    /* REF and RS are the two BRANCHES of the menu, not faint labels above it,
       so they are bright and bold and they fold. He works in one firm at a
       time and RS is a fraction of the data. */
    '.refnav-sec { font-weight:700; letter-spacing:.8px; text-transform:uppercase;',
    '  font-size:12px; color:var(--nav-ink-bright,#fff); margin-top:6px; }',
    '.refnav-sec .refnav-arrow { margin-left:auto; }',
    '.refnav-sub { display:none; }',
    '.refnav-sub.open { display:block; }',
    /* Stepped in under its heading, so the fold has somewhere to fold into
       and REF is plainly the branch these four hang from. */
    '.refnav-sub .refnav-item { padding-left:26px; }',
    '.refnav-divider { border-top:1px solid var(--nav-rule,rgba(255,255,255,.12)); margin:10px 6px 2px; }',
    /* A screen that is not built yet says so. It is never a working-looking
       button that does nothing. */
    '.refnav-soon { display:flex; align-items:center; gap:10px; padding:9px 10px;',
    '  font-size:13px; color:var(--nav-ink-dim,rgba(255,255,255,.45)); cursor:default; }',
    '.refnav-soon svg { width:17px; height:17px; flex:0 0 17px; opacity:.5; }',
    '.refnav-soon .lbl { flex:1; min-width:0; }',
    /* 12px is the floor for anything anyone has to read -- docs/23 section 9.
       This said "not built yet" at 11.5px and the phone test caught it. */
    '.refnav-soon .tag { font-size:12px; font-style:italic; white-space:nowrap; }',
    '.refnav-children .refnav-soon { font-size:12.5px; padding-left:14px; }',
    '.refnav-foot { padding:12px 18px; border-top:1px solid var(--nav-rule,rgba(255,255,255,.12));',
    '  font-size:12px; color:var(--nav-ink-dim,rgba(255,255,255,.45)); }',
    /* The hamburger only exists where the menu cannot. */
    '.refnav-open-btn { display:none; background:none; border:1px solid var(--border,#d8dee5); border-radius:8px;',
    '  color:var(--ink,#1a2229); cursor:pointer; flex:0 0 auto; width:44px; height:44px;',
    '  align-items:center; justify-content:center; }',
    '.refnav-backdrop { display:none; }',
    '@media (max-width:880px) {',
    '  .refnav-shell { flex-direction:column; }',
    '  .refnav-open-btn { display:inline-flex; }',
    '  .refnav { position:fixed; top:0; left:0; bottom:0; width:272px; max-width:84vw;',
    '    height:100vh; flex:none; transform:translateX(-100%); transition:transform .18s ease;',
    '    z-index:70; box-shadow:2px 0 18px rgba(15,23,32,.28); }',
    '  .refnav-shell.refnav-on .refnav { transform:none; }',
    '  .refnav-backdrop { display:block; position:fixed; inset:0; background:rgba(15,23,32,.45);',
    '    z-index:65; opacity:0; pointer-events:none; transition:opacity .18s ease; }',
    '  .refnav-shell.refnav-on .refnav-backdrop { opacity:1; pointer-events:auto; }',
    '  .refnav-item, .refnav-soon { min-height:44px; }',
    '}',
  ].join('\n');

  /* WHICH FIRM IS OPEN, REMEMBERED PER PERSON.

     Keyed on the signed-in person's id, so two people sharing one machine
     keep their own answer, and localStorage is wrapped both ways: a phone
     in private mode throws on read AND on write, and a menu that cannot be
     drawn because a preference could not be stored is a worse fault than a
     preference that is forgotten. */
  /* THE DRAWER AND THE SIDEBAR ARE THE SAME MARKUP AND TWO DIFFERENT
     THINGS. 880px is the breakpoint in the CSS above; below it this is a
     drawer covering a phone screen, above it a column with room to spare.
     Every place the two behave differently asks this one question, so the
     number lives in one place. */
  function narrow() {
    try { return window.innerWidth <= 880; } catch (e) { return false; }
  }

  function memKey(user) { return 'refnav.section.' + ((user && user.id) || 'anon'); }
  function modKey(user) { return 'refnav.module.' + ((user && user.id) || 'anon'); }
  function readMem(key) {
    try { return window.localStorage.getItem(key) || null; } catch (e) { return null; }
  }
  function writeMem(key, v) {
    try { window.localStorage.setItem(key, v); } catch (e) { /* nothing to do */ }
  }
  function remembered(user)      { return readMem(memKey(user)); }
  function remember(user, sec)   { writeMem(memKey(user), sec); }
  function rememberedModule(user)    { return readMem(modKey(user)); }
  function rememberModule(user, mod) { writeMem(modKey(user), mod); }

  function svg(path) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">' +
           '<path d="' + path + '"/></svg>';
  }
  function arrow() {
    return '<svg class="refnav-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
           'stroke-width="2.2"><path d="M9 18l6-6-6-6"/></svg>';
  }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Absent, never greyed. Someone without the permission does not learn
     that the screen exists. */
  /* TWO DIFFERENT REASONS, TWO DIFFERENT ANSWERS.

     NOT ALLOWED  -> absent. A greyed row still tells someone the screen
                     exists, and who may see it is not their business.
     NOT BUILT    -> shown, greyed, not clickable. Everyone sees it. A menu
                     that grows an item every week looks unfinished; a menu
                     that is complete with some of it greyed looks like a
                     plan, and that is what it is.

     So `built:false` is NOT a permission question and is never filtered
     here. Only `owner` and `perm` are. */
  function allowed(entry, user) {
    if (entry.owner && !(user && user.is_owner)) return false;
    if (entry.perm && !(window.REF && window.REF.can(user, entry.perm))) return false;
    return true;
  }

  /* A module with nothing left inside it after permissions is not shown at
     all -- an empty heading is worse than no heading. */
  function visibleChildren(entry, user) {
    if (!entry.children) return null;
    var out = [], pending = null;
    entry.children.forEach(function (c) {
      if (c.section) { pending = c; return; }
      if (!allowed(c, user)) return;
      if (pending) { out.push(pending); pending = null; }
      out.push(c);
    });
    return out;
  }

  function leafHtml(leaf, opts, idx) {
    if (leaf.section) return '<div class="refnav-section">' + esc(leaf.label || leaf.section) + '</div>';
    if (leaf.built === false) {
      return '<div class="refnav-soon" aria-disabled="true"><span class="lbl">' + esc(leaf.label) +
             '</span><span class="tag">not built yet</span></div>';
    }
    var here = (leaf.page === opts.page);
    var attrs = ' data-nav="' + idx + '"' +
                (leaf.firm ? ' data-firm="' + esc(leaf.firm) + '"' : '') +
                (leaf.view ? ' data-view="' + esc(leaf.view) + '"' : '') +
                ' data-page="' + esc(leaf.page) + '"';
    if (here && leaf.view) {
      return '<button type="button" class="refnav-item"' + attrs + '>' +
             '<span class="lbl">' + esc(leaf.label) + '</span></button>';
    }
    var href = leaf.page + (leaf.view ? '#' + encodeURIComponent(leaf.view) +
               (leaf.firm ? ':' + encodeURIComponent(leaf.firm) : '') : '');
    return '<a class="refnav-item" href="' + esc(href) + '"' + attrs + '>' +
           '<span class="lbl">' + esc(leaf.label) + '</span></a>';
  }

  /* ONE MODULE OPEN AT A TIME.

     Masters, Purchase, Accounts, Busy Data and HRMS all have sub-items,
     and every module holding a screen on THIS page used to open itself --
     so admin.html opened three at once, the list ran off the screen, and
     on a phone it filled the drawer.

     Which one: the one he was last in, if it is still there; failing that
     the first that holds a screen of this page; failing that none. Then
     select() overrides it with the module of the screen actually showing,
     because where he IS beats where he was. */
  function openModules(opts) {
    var user = opts.user, mods = [], here = null;
    MENU.forEach(function (entry) {
      if (entry.divider || !entry.children || !allowed(entry, user)) return;
      var kids = visibleChildren(entry, user);
      if (!kids.filter(function (k) { return !k.section; }).length) return;
      mods.push(entry.label);
      if (here === null && kids.some(function (k) { return k.page === opts.page; })) {
        here = entry.label;
      }
    });
    var want = rememberedModule(user);
    return mods.indexOf(want) !== -1 ? want : here;
  }

  function render(opts) {
    var user = opts.user, html = '', n = 0;
    var openModule = openModules(opts);
    MENU.forEach(function (entry) {
      if (entry.divider) {
        if (!(user && user.is_owner)) return;
        html += '<div class="refnav-divider"></div><div class="refnav-section">' +
                esc(entry.label) + '</div>';
        return;
      }
      if (!allowed(entry, user)) return;

      if (entry.children) {
        var kids = visibleChildren(entry, user);
        var real = kids.filter(function (k) { return !k.section; });
        if (!real.length) return;
        var id = 'refnav-kids-' + (n++);
        /* ON A PHONE EVERY MODULE STARTS SHUT. Asked for on 23 December:
           the drawer covers the screen, so the whole list at a glance beats
           one module already unfolded and everything else pushed below the
           fold. The desk sidebar is unchanged -- there is room for it there.
           Do not "correct" this to match the comment below it. */
        var openNow = (entry.label === openModule) && !narrow();
        html += '<button type="button" class="refnav-item' + (openNow ? ' open' : '') +
                '" data-toggle="' + id + '" data-module="' + esc(entry.label) + '"' +
                ' aria-expanded="' + (openNow ? 'true' : 'false') + '" aria-controls="' + id + '">' +
                svg(ICONS[entry.icon] || ICONS.box) +
                '<span class="lbl">' + esc(entry.label) + '</span>' +
                '<span class="refnav-dot" aria-hidden="true"></span>' + arrow() +
                '</button><div class="refnav-children' + (openNow ? ' open' : '') + '" id="' + id + '">';

        /* A heading and the screens under it are one thing that opens and
           shuts together. Everything before the first heading has no heading
           and is simply listed. */
        var groups = [], cur = null;
        kids.forEach(function (k) {
          if (k.section) { cur = { name: k.label || k.section, items: [] }; groups.push(cur); return; }
          if (!cur) { cur = { name: null, items: [] }; groups.push(cur); }
          cur.items.push(k);
        });

        var named = groups.filter(function (g) { return g.name; });
        var want = remembered(user);
        // The one he used last. Failing that, the first -- never none, and
        // never all of them.
        var openSec = named.some(function (g) { return g.name === want; })
          ? want : (named.length ? named[0].name : null);

        groups.forEach(function (g) {
          if (!g.name) {
            g.items.forEach(function (k) { html += leafHtml(k, opts, n++); });
            return;
          }
          var sid = 'refnav-sec-' + (n++);
          var on = (g.name === openSec);
          html += '<button type="button" class="refnav-item refnav-sec' + (on ? ' open' : '') +
                  '" data-sectoggle="' + sid + '" data-sec="' + esc(g.name) + '"' +
                  ' aria-expanded="' + (on ? 'true' : 'false') + '" aria-controls="' + sid + '">' +
                  '<span class="lbl">' + esc(g.name) + '</span>' + arrow() + '</button>' +
                  '<div class="refnav-sub' + (on ? ' open' : '') + '" id="' + sid +
                  '" data-sec="' + esc(g.name) + '">';
          g.items.forEach(function (k) { html += leafHtml(k, opts, n++); });
          html += '</div>';
        });
        html += '</div>';
        return;
      }

      if (entry.built === false) {
        html += '<div class="refnav-soon" aria-disabled="true">' + svg(ICONS[entry.icon] || ICONS.box) +
                '<span class="lbl">' + esc(entry.label) + '</span>' +
                '<span class="tag">not built yet</span></div>';
        return;
      }
      html += leafHtml(
        { label: entry.label, page: entry.page, view: entry.view, firm: entry.firm },
        opts, n++).replace('<span class="lbl">', svg(ICONS[entry.icon] || ICONS.box) + '<span class="lbl">');
    });
    return html;
  }

  /* What the address bar says this page should be showing. Written by the
     menu when it sends you to another page, read by that page on arrival. */
  function fromHash() {
    var h = decodeURIComponent(String(window.location.hash || '').replace(/^#/, ''));
    if (!h) return null;
    var bits = h.split(':');
    return { view: decodeURIComponent(bits[0]), firm: bits[1] ? decodeURIComponent(bits[1]) : null };
  }

  function mount(opts) {
    opts = opts || {};
    if (!document.getElementById('refnav-style')) {
      var st = document.createElement('style');
      st.id = 'refnav-style';
      st.textContent = CSS;
      document.head.appendChild(st);
    }

    var host = document.getElementById(opts.into || 'refnav-host');
    if (!host) return null;
    host.className = 'refnav';
    host.innerHTML =
      '<div class="refnav-brand"><div class="n">REF</div><div class="t">ERP</div></div>' +
      '<nav class="refnav-list" id="refnav-list">' + render(opts) + '</nav>' +
      '<div class="refnav-foot">Raghbir Erectors &amp; Fabricators</div>';

    var shell = host.closest('.refnav-shell') || host.parentElement;
    var backdrop = shell.querySelector('.refnav-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'refnav-backdrop';
      shell.insertBefore(backdrop, shell.firstChild);
    }

    var btn = document.querySelector('.refnav-open-btn');

    function setOpen(open) {
      shell.classList.toggle('refnav-on', open);
      if (btn) {
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
      }
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) {
        /* EVERY MODULE SHUT, AND THE LIST AT THE TOP.
           It used to focus the row he was on, which scrolled the drawer down
           to it. With nothing unfolded there is nothing to scroll to, and
           starting part-way down a collapsed list is worse than starting at
           the top. The module holding his screen still carries its dot. */
        if (narrow()) collapseAll();
        var list = host.querySelector('.refnav-list');
        var go = narrow()
          ? host.querySelector('.refnav-item')
          : (host.querySelector('.refnav-item.active') || host.querySelector('.refnav-item'));
        if (go) go.focus();
        if (list) list.scrollTop = 0;
        host.scrollTop = 0;
      }
    }
    function isOpen() { return shell.classList.contains('refnav-on'); }

    if (btn) btn.addEventListener('click', function () { setOpen(!isOpen()); });
    backdrop.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { setOpen(false); if (btn) btn.focus(); }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 880 && isOpen()) setOpen(false);
      /* Turning a phone sideways, or dragging a desk window wide, crosses the
         breakpoint. The sidebar's rule is the other one: it shows the module
         he is in. Without this he would get the phone's collapsed list on a
         screen with room for the whole thing. */
      if (!narrow()) openActiveModule();
    });

    /* Bound once, to the list, so a menu entry added to MENU later needs no
       wiring of its own. */
    host.addEventListener('click', function (e) {
      var sec = e.target.closest('[data-sectoggle]');
      if (sec) { toggleSection(sec); return; }

      var toggle = e.target.closest('[data-toggle]');
      if (toggle) {
        var kids = document.getElementById(toggle.dataset.toggle);
        setModule(toggle, !(kids && kids.classList.contains('open')));
        return;
      }
      var item = e.target.closest('.refnav-item[data-page]');
      if (!item) return;
      // Picking anything closes the drawer: on a phone it is covering the
      // very thing that was just asked for.
      setOpen(false);
      rememberSectionOf(item);
      rememberModuleOf(item);
      if (item.tagName === 'A') return;          // a link to another page: let it go
      markActive(item);
      if (opts.onView) opts.onView(item.dataset.view, item.dataset.firm || null);
    });

    /* OPENING A MODULE SHUTS EVERY OTHER MODULE. Not stack: with several
       open the list runs off the screen and he scrolls to find anything.
       The one he opens is the one he is remembered in. */
    function setModule(btn, open) {
      var body = document.getElementById(btn.dataset.toggle);
      if (body) body.classList.toggle('open', open);
      btn.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) return;
      Array.prototype.forEach.call(host.querySelectorAll('[data-module]'), function (other) {
        if (other !== btn) setModule(other, false);
      });
      if (btn.dataset.module) rememberModule(opts.user, btn.dataset.module);
    }
    /* Used by the drawer and by the jump back to a desk width. Shutting
       everything never clears the active row or its dot: where he is is not
       a thing the drawer is allowed to forget. */
    function collapseAll() {
      Array.prototype.forEach.call(host.querySelectorAll('[data-module]'), function (b) {
        setModule(b, false);
      });
    }
    function openActiveModule() {
      var item = host.querySelector('.refnav-item.active');
      if (!item) return;
      var mod = moduleButtonOf(item);
      if (mod) setModule(mod, true);
      var sec = sectionButtonOf(item);
      if (sec) setSection(sec, true);
    }

    function moduleButtonOf(item) {
      var box = item.closest ? item.closest('.refnav-children') : null;
      return box ? host.querySelector('[data-toggle="' + box.id + '"]') : null;
    }
    function rememberModuleOf(item) {
      var btn = moduleButtonOf(item);
      if (btn && btn.dataset.module) rememberModule(opts.user, btn.dataset.module);
    }

    /* Opening one heading shuts the others beside it. "I work in one firm at
       a time" -- so the menu shows one firm's screens, not nine rows. */
    function setSection(btn, open) {
      var body = document.getElementById(btn.dataset.sectoggle);
      if (body) body.classList.toggle('open', open);
      btn.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) return;
      var within = btn.closest('.refnav-children') || host;
      Array.prototype.forEach.call(within.querySelectorAll('[data-sectoggle]'), function (other) {
        if (other !== btn) setSection(other, false);
      });
      remember(opts.user, btn.dataset.sec);
    }
    function toggleSection(btn) {
      var body = document.getElementById(btn.dataset.sectoggle);
      setSection(btn, !(body && body.classList.contains('open')));
    }
    function sectionButtonOf(item) {
      var sub = item.closest ? item.closest('.refnav-sub') : null;
      return sub ? host.querySelector('[data-sectoggle="' + sub.id + '"]') : null;
    }
    function rememberSectionOf(item) {
      var btn = sectionButtonOf(item);
      if (btn) remember(opts.user, btn.dataset.sec);
    }

    function markActive(item) {
      Array.prototype.forEach.call(host.querySelectorAll('.refnav-item'), function (n) {
        n.classList.remove('active');
      });
      Array.prototype.forEach.call(host.querySelectorAll('[data-module]'), function (n) {
        n.classList.remove('holds-active');
      });
      if (!item) return;
      item.classList.add('active');
      // The heading of a shut module says it holds the current screen.
      var mod = moduleButtonOf(item);
      if (mod) mod.classList.add('holds-active');
    }

    function select(view, firm) {
      var sel = '.refnav-item[data-view="' + view + '"]' + (firm ? '[data-firm="' + firm + '"]' : '');
      var item = host.querySelector(sel);
      markActive(item);
      // Arriving on a screen is using it: its module and its firm are the
      // ones that are open, and the ones that will be open next time.
      // Where he IS beats where he was.
      // ON A PHONE IT MARKS AND DOES NOT UNFOLD. Opening the module here is
      // what put Busy Data on screen already expanded every time the drawer
      // was tapped -- the drawer's rule is every module shut.
      if (item && !narrow()) {
        var mod = moduleButtonOf(item);
        if (mod) setModule(mod, true);
        var btn = sectionButtonOf(item);
        if (btn) setSection(btn, true);
      }
    }

    return { setOpen: setOpen, isOpen: isOpen, select: select, fromHash: fromHash };
  }

  /* ====================================================================
     THE BACK BUTTON, AND NOT LOSING HIS PLACE
     ====================================================================

     THE FAULT. Changing the screen inside a module never touched browser
     history, so Price History, Ledger, Debtors and Reports were all ONE
     history entry. Pressing Back from deep inside Busy Data had nothing
     inside the page to go to, so it left the page and landed on the ERP
     home screen -- everything he was doing gone. Found on a phone, where
     Back is the main way anyone moves.

     THE SHAPE. The page keeps its own setView-type function, which only
     changes the screen and never touches history. This router is the only
     thing that writes history, so there is exactly one place where an
     entry can be pushed twice or not at all.

       start(view, firm)  the first screen on load -- REPLACES, never
                          pushes, or the opening screen is two entries deep
                          and leaving the module takes two presses of Back
       go(view, firm)     a screen change -- pushes exactly one entry
       sameFirm(firm)     the firm changed, the screen did not -- replaces,
                          so a reload lands in the right firm without
                          putting a second entry in the way of Back

     A PANEL IS NOT A SCREEN. Opening a filter sheet or a detail panel
     pushes nothing. But on a phone Back is what a person reaches for to
     dismiss something, so a Back press with a panel open CLOSES THE PANEL
     and leaves the screen alone. Nothing was pushed when it opened, so the
     browser has already spent an entry by the time we hear about it: we
     put that entry back. Otherwise the next Back would skip a screen.

     ON THE FIRST SCREEN, BACK STILL LEAVES. Going back must never become
     a trap: the first screen is a replace, so there is one entry for the
     module and Back from it goes wherever he came from. The one honest
     limit is that a panel open on that very first screen cannot intercept
     it -- leaving for another document does not give this page a popstate
     to answer -- so Back leaves and the panel goes with the page.

     WHERE HE WAS, AFTER THE PHONE THREW THE TAB AWAY. A phone browser
     discards a background tab and reloads it on return; that is the
     browser's doing and cannot be prevented. The URL now names the screen,
     so a reload lands on it. The scroll position, and whatever the page
     chooses to add, go in sessionStorage -- THIS tab's place, not a stale
     one from last week -- keyed per person and per page, every read and
     write in a try/catch because a phone in private mode throws on both. */
  function router(opts) {
    opts = opts || {};
    var page = opts.page || 'page';
    var cur = { view: null, firm: null };
    var fromCache = false;

    function placeKey() {
      return 'refnav.place.' + page + '.' + ((opts.user && opts.user.id) || 'anon');
    }
    function readPlace() {
      try { return JSON.parse(window.sessionStorage.getItem(placeKey()) || 'null'); }
      catch (e) { return null; }
    }
    function writePlace(o) {
      try { window.sessionStorage.setItem(placeKey(), JSON.stringify(o)); }
      catch (e) { /* private mode throws: a forgotten place beats a dead page */ }
    }
    function scrollNow() {
      try { return window.scrollY || document.documentElement.scrollTop || 0; }
      catch (e) { return 0; }
    }
    function keep() {
      if (!cur.view) return;
      var o = { view: cur.view, firm: cur.firm, y: scrollNow() };
      // Losing a typed search is the part that stings most, so the page is
      // given somewhere to put it. Anything it cannot supply is simply absent.
      try { if (opts.extra) o.extra = opts.extra(); } catch (e) { /* never fatal */ }
      writePlace(o);
    }

    function hashFor(view, firm) {
      return '#' + encodeURIComponent(view) + (firm ? ':' + encodeURIComponent(firm) : '');
    }
    function stateFor(view, firm) {
      return { refnav: { page: page, view: view, firm: firm || null } };
    }
    function write(view, firm, push) {
      var url = String(window.location.pathname || '') +
                String(window.location.search || '') + hashFor(view, firm);
      try {
        if (push) window.history.pushState(stateFor(view, firm), '', url);
        else window.history.replaceState(stateFor(view, firm), '', url);
      } catch (e) {
        // A page opened from a file, or a browser refusing history: the
        // screen must still change. Back is the thing lost, not the ERP.
        try { window.location.hash = hashFor(view, firm); } catch (e2) { /* nothing left to try */ }
      }
    }
    function apply(view, firm) {
      cur = { view: view, firm: firm || cur.firm || null };
      if (opts.apply) opts.apply(cur.view, cur.firm);
      keep();
    }

    function start(view, firm) { write(view, firm, false); apply(view, firm); }
    function go(view, firm) {
      // The same screen again is not a history entry. Tapping Reports twice
      // should not cost two presses of Back to undo.
      if (view === cur.view && (firm || null) === (cur.firm || null)) { apply(view, firm); return; }
      write(view, firm, true);
      apply(view, firm);
    }
    function sameFirm(firm) { cur.firm = firm || null; write(cur.view, cur.firm, false); keep(); }

    window.addEventListener('popstate', function (e) {
      if (opts.closeTop && opts.closeTop()) { write(cur.view, cur.firm, true); return; }
      var st = e && e.state && e.state.refnav;
      var want = st ? { view: st.view, firm: st.firm } : fromHash();
      if (!want || !want.view) want = { view: opts.defaultView || cur.view, firm: cur.firm };
      if (!want.view) return;
      apply(want.view, want.firm);   // NEVER pushes: that is the loop that traps him
    });

    /* RESTORED FROM THE BROWSER'S OWN CACHE: NOTHING RELOADED, so the screen
       is already right. Redrawing it is a visible flash and a wasted round
       trip, and the page is told not to bother. */
    window.addEventListener('pageshow', function (e) {
      if (e && e.persisted) { fromCache = true; if (opts.onCached) opts.onCached(); }
    });
    /* Where he had scrolled to, written at most four times a second. A
       phone fires scroll events by the hundred and sessionStorage is
       synchronous. */
    var keepTimer = null;
    window.addEventListener('scroll', function () {
      if (keepTimer) return;
      keepTimer = window.setTimeout(function () { keepTimer = null; keep(); }, 250);
    }, true);

    return {
      start: start, go: go, sameFirm: sameFirm, keep: keep,
      place: readPlace,
      current: function () { return { view: cur.view, firm: cur.firm }; },
      wasCached: function () { return fromCache; },
      restoreScroll: function (y) {
        if (!y) return;
        try { window.scrollTo(0, y); } catch (e) { /* nothing to do */ }
      }
    };
  }

  /* Which firm he was last in. busy.html asks before it decides what to
     open, so the menu and the screen agree: a menu folded out on RS above a
     page of REF's figures would be worse than either default. */
  function lastSection(user) { return remembered(user); }

  window.REFNav = { MENU: MENU, mount: mount, fromHash: fromHash, lastSection: lastSection,
                    router: router, narrow: narrow };
})();
