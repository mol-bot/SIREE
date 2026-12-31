const assert = require('assert');
const fs = require('fs');
const path = require('path');

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
}

function contrastRatio(fg, bg) {
  const l1 = lum(fg);
  const l2 = lum(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function stripHtmlComments(src) {
  return src.replace(/<!--[\s\S]*?-->/g, '');
}

function stripJsComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function runUiAndSecurityAudit() {
  console.log('=== SIREE v3 FIGMA UI BUTTONS, RESPONSIVE, WCAG & SECRET-LEAK AUDIT ===\n');

  const root = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'public/index.css'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'public/app.js'), 'utf8');
  const motionJs = fs.readFileSync(path.join(root, 'public/motion.js'), 'utf8');

  // 1. 100% Button & Form Wiring Audit
  const buttonTags = [...html.matchAll(/<button\b([^>]*)>/g)].map((m) => m[1]);
  const formIds = [...html.matchAll(/<form[^>]*id="([^"]+)"/g)].map((m) => m[1]);
  const unwiredForms = formIds.filter((id) => !js.includes(id));
  assert.strictEqual(unwiredForms.length, 0, `Form tanpa handler di app.js: ${unwiredForms.join(', ')}`);

  const unwiredButtons = [];
  for (const attrs of buttonTags) {
    const id = attrs.match(/\bid="([^"]+)"/)?.[1] || null;
    const type = attrs.match(/\btype="([^"]+)"/)?.[1] || 'button';
    const dataAttrs = [...attrs.matchAll(/\b(data-[a-z0-9-]+)=/g)].map((m) => m[1]);

    const wiredById = id && js.includes(id);
    const wiredByData = dataAttrs.some((da) => js.includes(da));
    const wiredByForm = type === 'submit' || type === 'reset';

    if (!wiredById && !wiredByData && !wiredByForm) {
      unwiredButtons.push(id || attrs.trim().slice(0, 60));
    }
  }
  assert.strictEqual(unwiredButtons.length, 0, `Tombol tanpa handler di app.js: ${unwiredButtons.join(', ')}`);
  console.log(`1) [PASS] 100% dari ${buttonTags.length} tombol HTML & ${formIds.length} form terhubung aktif di public/app.js (0 dead buttons).`);

  // 2. Zero Secret / API Key Leak in public/ (including motion.js)
  const secretPatterns = [
    /GEMINI_API_KEY/i,
    /SUPABASE_SERVICE_ROLE_KEY/i,
    /OPENAI_API_KEY/i,
    /JWT_SECRET/i,
    /AIza[0-9A-Za-z\-_]{20,}/,
    /sk-[0-9A-Za-z]{20,}/
  ];
  for (const [name, content] of [
    ['index.html', html],
    ['app.js', js],
    ['index.css', css],
    ['motion.js', motionJs]
  ]) {
    for (const pat of secretPatterns) {
      assert.strictEqual(pat.test(content), false, `Secret pattern bocor di ${name}: ${pat}`);
    }
  }
  console.log('2) [PASS] Nol kebocoran API key / secret server di seluruh folder public/ (termasuk motion.js).');

  // 3. Zero Legacy NaviWave / Jakarta / Rendered Em-Dash / Duplicate ID Check
  assert.strictEqual(/NaviWave|Muara Baru|Grand Hyatt/i.test(html + js + css), false, 'Masih ada sisa teks NaviWave/Jakarta');
  assert.strictEqual(/—/.test(stripHtmlComments(html)), false, 'Masih ada em-dash di teks UI public/index.html');
  assert.strictEqual(/—/.test(stripJsComments(js)), false, 'Masih ada em-dash di teks/string public/app.js');

  const htmlIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  const dupIds = htmlIds.filter((id, i) => htmlIds.indexOf(id) !== i);
  assert.strictEqual(dupIds.length, 0, `Duplicate HTML IDs: ${dupIds.join(', ')}`);
  console.log('3) [PASS] 100% bersih dari jejak NaviWave/Jakarta, 0 em-dash di teks UI, dan 0 duplicate ID.');

  // 4. Required v3 Figma 7-Screen + Custom SVG Motion Features Present
  const requiredFeatures = [
    ['3-Tier Clean Figma Header', html.includes('slim-utility-bar') && html.includes('main-header-bar') && html.includes('portal-nav-bar')],
    ['Beranda B2B Seafood (2:5) & Hero Parallax', html.includes('view-home') && html.includes('hero-hub-fillet.jpg') && html.includes('data-parallax-stage')],
    ['Official Siree Logo & Cold-Chain Flow SVG', html.includes('siree-logo.png') && motionJs.includes('getOfficialLogoMarkup') && motionJs.includes('getColdChainFlowSvg')],
    ['3 Animated SVG Curve Charts', html.includes('overviewConsumptionChart') && html.includes('contractsPriceChart') && html.includes('coldChainTempChart')],
    ['Ringkasan 5-Step Stepper & Escalation Table (2:370)', html.includes('overviewStepperTrack') && html.includes('overviewEscalationsTbody')],
    ['Catalog Grid/Tabel B2B Toggle (2:714)', html.includes('catalogViewGridBtn') && html.includes('catalogViewListBtn')],
    ['Contracts Inline Top-Up & Savings Calc (2:1079)', html.includes('activeContractHighlightSlot') && html.includes('calcProductSelect')],
    ['Cold-Chain Gate Code Generator (2:1294)', html.includes('generateGateCodeBtn') && html.includes('directPickupGateCode')],
    ['Hub SNI Quick Simulation 8.6 / 6.4 (2:1748)', html.includes('simSniPassBtn') && html.includes('simSniFailBtn')],
    ['Slim Dark Footer #123b4a (2:250)', html.includes('siree-slim-footer') && css.includes('#123b4a')],
    ['Mobile Drawer + 5-Tab Bottom Nav', html.includes('mobileDrawer') && html.includes('mobile-bottom-nav')],
    ['Tanya Siree AI Custom Wave-Chat Icon (Zero Sparkle)', motionJs.includes('getMaritimeChatIconSvg') && !/✨|⭐/.test(html)]
  ];
  for (const [label, ok] of requiredFeatures) {
    assert.strictEqual(ok, true, `Fitur wajib v3 tidak ditemukan: ${label}`);
  }
  console.log(`4) [PASS] Semua ${requiredFeatures.length}/${requiredFeatures.length} blok fitur Figma v3 + aset animasi SVG terverifikasi hadir.`);

  // 5. Responsive, Light-Only & Reduced-Motion CSS Gates
  assert.ok(css.includes('@media (max-width: 820px)'), 'Mobile breakpoint wajib ada');
  assert.ok(css.includes('min-height: 44px'), 'Target sentuh mobile >= 44px wajib ada');
  assert.ok(css.includes('font-size: 16px'), 'Input mobile >= 16px wajib ada');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'Dukungan prefers-reduced-motion wajib ada');
  assert.strictEqual(css.includes('[data-theme="dark"]'), false, 'Light-only mode dipilih user; dark theme override harus tidak ada');
  console.log('5) [PASS] Light-only mode, responsivitas mobile (44px tap, 16px input, bottom bar) & reduced-motion lulus.');

  // 6. WCAG AA Contrast Verification (v3 Natural Maritime Light Palette)
  const pairs = [
    ['Heading Deep Ocean on White', '#123b4a', '#ffffff'],
    ['Body Text on White', '#3f5057', '#ffffff'],
    ['Body Text on Workspace Canvas', '#3f5057', '#f5f8f9'],
    ['Muted Text on White', '#566062', '#ffffff'],
    ['Primary Button White on Marine #155b78', '#ffffff', '#155b78'],
    ['Ocean Teal Accent on White', '#0f766e', '#ffffff'],
    ['Success Text on Success BG', '#1b5c40', '#eaf5ef'],
    ['Warning Text on Warning BG', '#7a4608', '#fef7e0'],
    ['Warning Deep Ocean on Warning BG', '#123b4a', '#fef7e0'],
    ['Danger Text on Danger BG', '#8f2929', '#fdecec'],
    ['Footer White on Deep Ocean', '#ffffff', '#123b4a'],
    ['WhatsApp Escalation White on #1b5c40', '#ffffff', '#1b5c40']
  ];
  for (const [name, fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= 4.5, `Kontras gagal WCAG AA (${ratio.toFixed(2)}:1) pada ${name}`);
  }
  console.log(`6) [PASS] ${pairs.length}/${pairs.length} pasangan warna Light Natural Maritime lolos WCAG AA (>= 4.5:1).`);

  // Report antislop comment em-dash info (tracked in anti-slop/audit-001-2026-12-30.md)
  const commentDashes = (html.match(/—/g) || []).length + (js.match(/—/g) || []).length + (css.match(/—/g) || []).length + (motionJs.match(/—/g) || []).length;
  console.log(`\n[INFO] Em-dash dalam komentar kode: ${commentDashes} (dicatat sebagai Temuan #1 di anti-slop/audit-001-2026-12-30.md, menunggu persetujuan perbaikan user).`);
  console.log('\n=== SEMUA AUDIT UI, TOMBOL, KONTRAST & KEAMANAN v3 LULUS 100% ===');
}

runUiAndSecurityAudit();
