const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

// Minimal browser stubs so the classic browser script can expose its pure helpers to Node.
global.document = {
  addEventListener() {},
  body: { setAttribute() {}, insertBefore() {}, firstChild: null },
  getElementById() { return null; },
  createElement() { return { style: {}, setAttribute() {} }; },
  querySelector() { return null; }
};
global.window = {
  location: { pathname: '/', href: 'https://www.theziver.com/' },
  addEventListener() {}
};

const siteHelpers = require('../js/script.js');
const { parseGoalText } = require('../js/patreon-goal.js');
const { getOrdinalSuffix, calculateDailyVrchatDay, safeExternalUrl } = siteHelpers;

test('parseGoalText reads the live goal format', () => {
  const p = parseGoalText("My goal is to get $100 / month, currently I'm at $66.14, I'm 66% there :D");
  assert.equal(p.goal, 100);
  assert.equal(p.current, 66.14);
  assert.equal(p.pct, 66);
  assert.equal(p.reached, false);
});

test('parseGoalText handles reached goal and comma amounts', () => {
  const reached = parseGoalText("My goal is to get $100 / month, currently I'm at $100, I HAVE REACHED MY GOAL YAY! :D");
  assert.equal(reached.pct, 100);
  assert.equal(reached.reached, true);

  const comma = parseGoalText("My goal is to get $1,000 / month, currently I'm at $250.50");
  assert.equal(comma.goal, 1000);
  assert.equal(comma.current, 250.5);
  assert.equal(comma.pct, 25);
});

test('ordinal and Daily VRChat day helpers', () => {
  assert.equal(getOrdinalSuffix(1), 'st');
  assert.equal(getOrdinalSuffix(2), 'nd');
  assert.equal(getOrdinalSuffix(3), 'rd');
  assert.equal(getOrdinalSuffix(11), 'th');
  assert.equal(getOrdinalSuffix(12), 'th');
  assert.equal(getOrdinalSuffix(13), 'th');
  assert.equal(getOrdinalSuffix(21), 'st');

  assert.equal(calculateDailyVrchatDay(new Date(Date.UTC(2023, 6, 20))), 0);
  assert.equal(calculateDailyVrchatDay(new Date(Date.UTC(2023, 6, 21))), 1);
  assert.equal(calculateDailyVrchatDay(new Date(Date.UTC(2023, 6, 19))), null);
});

test('safeExternalUrl keeps https with query strings and blocks scripts', () => {
  const withQuery = 'https://www.youtube.com/watch?v=cR7iyUwziz4&ab_channel=Egg';
  assert.equal(safeExternalUrl(withQuery), withQuery);
  assert.equal(safeExternalUrl('vrchat://launch?id=1'), 'vrchat://launch?id=1');
  assert.equal(safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(safeExternalUrl('data:text/html,hi'), null);
  assert.equal(safeExternalUrl('not a url'), null);
  assert.equal(safeExternalUrl(''), null);
});

test('local asset references in HTML exist', () => {
  const htmlFiles = [
    ...fs.readdirSync(root).filter(f => f.endsWith('.html')).map(f => path.join(root, f)),
    ...fs.readdirSync(path.join(root, 'archive')).filter(f => f.endsWith('.html')).map(f => path.join(root, 'archive', f))
  ];
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const ref = m[1];
      if (/^(https?:|mailto:|#|\/\/|\/|javascript:)/i.test(ref)) continue;
      const clean = ref.split(/[?#]/)[0];
      if (!clean) continue;
      const target = path.resolve(path.dirname(file), clean);
      assert.ok(fs.existsSync(target), `${path.relative(root, file)} references missing ${ref}`);
    }
  }
});

test('all pages and _headers share one CSP with no inline scripts', () => {
  const headers = fs.readFileSync(path.join(root, '_headers'), 'utf8');
  const headerCsp = headers.match(/Content-Security-Policy: (.*)/)[1].trim();
  const scriptSrc = headerCsp.match(/script-src([^;]*)/)[1];
  assert.ok(!scriptSrc.includes('unsafe-inline'), 'script-src must not allow unsafe-inline');
  assert.ok(headerCsp.includes('https://favicon-worker.ziver64.workers.dev'), 'connect-src must allow favicon worker');
  assert.ok(headerCsp.includes('https://servers.theziver.com'), 'frame-src must allow the servers site embed');

  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(root, f), 'utf8');
    const meta = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/);
    assert.ok(meta, `${f} has no CSP meta tag`);
    assert.equal(meta[1], headerCsp, `${f} CSP differs from _headers`);
  }
});

test('every page declares a dark color scheme to prevent browser auto-dark recoloring', () => {
  const css = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
  assert.match(css, /:root\s*\{[\s\S]*?color-scheme:\s*dark;/);
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(html.includes('<meta name="color-scheme" content="dark">'), `${f} missing dark color-scheme meta`);
  }
});

test('clean URL backgrounds map to extensionless page keys', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'ts', 'script.ts'), 'utf8');
  assert.ok(src.includes("'daily': 'daily'"));
  assert.ok(!src.includes('preloadBackgroundImages'));
  assert.ok(!src.includes('lazyLoadBackground'));
});

test('every page navigation includes SERVERS', () => {
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(html.includes('<a href="/servers"'), `${f} nav missing SERVERS`);
  }
  const serversHtml = fs.readFileSync(path.join(root, 'servers.html'), 'utf8');
  assert.ok(serversHtml.includes('href="/servers" class="active"'), 'servers.html must mark SERVERS active');
});

test('every page loads the nav hamburger toggle script', () => {
  const css = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
  assert.ok(css.includes('.main-nav-toggle'), 'hamburger CSS missing');
  assert.ok(css.includes('.main-nav.nav-menu-ready.nav-open ul'), 'open menu CSS missing');
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(html.includes('<script src="js/nav-menu.js"></script>'), `${f} missing nav-menu.js`);
  }
});

test('aquarium quick bar is mobile-only and header stays above fish layer', () => {
  const html = fs.readFileSync(path.join(root, 'aquarium.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
  assert.ok(html.includes('class="quick-bar"'), 'aquarium must render the quick bar for mobile');
  assert.ok(html.includes('Discord') && html.includes('VRC Group') && html.includes('Ban Appeal'));
  assert.match(css, /body\.theme-aquarium \.quick-bar \{ display: none; \}/, 'aquarium quick bar must be hidden on desktop');
  assert.match(css, /@media \(max-width: 900px\) \{[\s\S]*?\.sticky-top \{ position: relative; top: auto; \}/, 'mobile header needs a stacking context above the fish layer');
  assert.ok(!css.includes('body.theme-aquarium .main-nav.nav-menu-ready'), 'aquarium mobile header should use the normal MENU + quick links row');
});

test('servers.html embeds the standalone server browser', () => {
  const html = fs.readFileSync(path.join(root, 'servers.html'), 'utf8');
  assert.ok(html.includes('<iframe id="servers-frame" src="https://servers.theziver.com/"'), 'iframe must point to the standalone server browser');
  assert.ok(html.includes('allow="clipboard-write"'), 'iframe must allow clipboard writes');
  assert.ok(html.includes('<script src="js/servers-embed.js"></script>'));
  assert.ok(!html.includes('js/servers.js'), 'native server script must be gone');
});
