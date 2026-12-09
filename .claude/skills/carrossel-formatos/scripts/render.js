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
    .map((e, i) => e.scrollWidth > e.clientWidth + 2 ? i : -1).filter(i => i >= 0));
  if (over.length) console.warn('ATENÇÃO: título largo demais nos slides de conteúdo', over, '-> reduza title_size');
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
