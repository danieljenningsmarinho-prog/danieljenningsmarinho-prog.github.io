// Uso: node render.js pasta
// Abre pasta/carrossel.html (tela larga), fatia em slideN.png de 1080x1350 e gera preview.jpg (grade 4 colunas).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const dir = path.resolve(process.argv[2] || '.');
  const { total } = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json')));
  const W = 1080, H = 1350;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W * total, height: H }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(dir, 'carrossel.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const over = await p.evaluate(() => [...document.querySelectorAll('.title')]
    .map((e, i) => (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 4) ? i : -1).filter(i => i >= 0));
  if (over.length) console.warn('ATENÇÃO: título largo demais nos slides de conteúdo', over, '-> reduza title_size ou o texto');
  // Regra 3 (contraste): mede cada texto contra o fundo do elemento mais próximo que tem cor de fundo.
  // Texto sobre foto não é medido (confira no olho). Mínimo 4.5:1, ou 3:1 em texto >= 32 px (ou >= 24 px em negrito).
  const low = await p.evaluate((W) => {
    const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => x / 255)
      .map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!own) continue;
      let bg = null, e = el, overPhoto = false;
      while (e && e !== document.documentElement) {
        if (e.querySelector && e !== el && e.querySelector(':scope > img')) overPhoto = true;
        const c = getComputedStyle(e).backgroundColor;
        if (c && !/rgba\(.*, 0\)|transparent/.test(c)) { bg = c; break; }
        e = e.parentElement;
      }
      if (overPhoto || el.closest('.sobrefoto')) continue;
      bg = bg || getComputedStyle(document.body).backgroundColor;
      const cs = getComputedStyle(el), fg = cs.color;
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
      const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700;
      const need = (size >= 32 || (bold && size >= 24)) ? 3 : 4.5;
      if (ratio < need) out.push(`slide ${Math.floor(el.getBoundingClientRect().left / W) + 1}: "${el.textContent.trim().slice(0, 40)}" ${ratio.toFixed(2)}:1 (mín ${need})`);
    }
    return out;
  }, W);
  if (low.length) console.warn('CONTRASTE BAIXO:\n  ' + low.join('\n  '));
  const shots = [];
  for (let i = 0; i < total; i++) {
    const f = path.join(dir, `slide${i + 1}.png`);
    await p.screenshot({ path: f, clip: { x: i * W, y: 0, width: W, height: H } });
    shots.push(f);
  }
  const cols = 4, w = 432, h = 540;
  await p.setViewportSize({ width: cols * w, height: Math.ceil(total / cols) * h });
  await p.setContent(`<body style="margin:0;background:#fff;display:grid;grid-template-columns:repeat(${cols},${w}px)">` +
    shots.map(s => `<img src="data:image/png;base64,${fs.readFileSync(s).toString('base64')}" style="width:${w}px;height:${h}px">`).join('') + '</body>');
  await p.screenshot({ path: path.join(dir, 'preview.jpg'), type: 'jpeg', quality: 88 });
  await b.close();
  console.log(`${total} slides + preview.jpg em ${dir}`);
})();
