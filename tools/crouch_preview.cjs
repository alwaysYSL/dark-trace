// Crouch pose preview: rows = standing, crouch style A, crouch style B (player), then the same for the guard.
// Columns: flashlight up (idle), empty hands (idle), empty hands walking at 4 gait phases, flashlight up walking.
// Usage: npm run build && node tools/crouch_preview.cjs   (requires playwright + Pillow via tools/grid). Writes docs/playtest/18_crouch_styles.png
const path = require('path');
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '../dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const cols = [[true, 0, 0], [false, 0, 0], [false, 0.25, 1], [false, 0.5, 1], [false, 0.75, 1], [false, 1, 1], [true, 0.25, 1]];
const rows = [['P', null], ['P', 'A'], ['P', 'B'], ['G', null], ['G', 'A'], ['G', 'B']];

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.game && window.game.scene.isActive('UI'), null, { timeout: 30000 });
  await page.waitForTimeout(800);
  const tmp = path.resolve(__dirname, '../docs/playtest/_crouch');
  fs.mkdirSync(tmp, { recursive: true });
  let n = 0;
  for (const [who, style] of rows) {
    for (const [up, ph, amp] of cols) {
      await page.evaluate(([who, style, up, ph, amp]) => {
        const s = window.game.scene.getScene('Game');
        s.scene.pause();
        window.game.scene.getScene('UI').scene.setVisible(false);
        for (const k of ['fog', 'warm', 'icon', 'iconText', 'alertArrow', 'traceG']) s[k].setVisible(false);
        s.guard.frozen = true;
        if (style) window.__rig.setCrouchStyle(style);
        const gait = { phase: ph * Math.PI * 2, amp, step: 0 };
        const still = { phase: 0, amp: 0, step: 0 };
        const P = { x: 470, y: 300 }, G = { x: 470, y: 420 };
        s.playerRig.update(P.x, P.y, 0, { gait: who === 'P' ? gait : still, flashlightUp: who === 'P' ? up : true, crouch: who === 'P' && !!style });
        s.guardRig.update(G.x, G.y, 0, { gait: who === 'G' ? gait : still, flashlightUp: who === 'G' ? up : true, crouch: who === 'G' && !!style });
        s.guardRig.setAlpha(1); s.playerRig.setAlpha(1);
        const cam = s.cameras.main; cam.stopFollow(); window.__z = window.__z || cam.zoom; cam.setZoom(window.__z * 2.6); cam.centerOn(476, who === 'G' ? G.y : P.y);
      }, [who, style, up, ph, amp]);
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(tmp, `${String(n++).padStart(2, '0')}.png`), clip: { x: 640 - 110, y: 360 - 100, width: 220, height: 200 } });
    }
  }
  await browser.close(); server.close();
  const py = process.env.PYTHON || 'python3';
  execFileSync(py, ['-c', `
import glob
from PIL import Image, ImageDraw
fs=sorted(glob.glob('${tmp}/*.png')); ims=[Image.open(f) for f in fs]
w,h=ims[0].size; cols=${cols.length}; rows=len(ims)//cols; lw=110
labels=['Berdiri','Jongkok A','Jongkok B (+gelap)']*2
s=Image.new('RGB',(lw+cols*(w+4),rows*(h+4)+30),(22,22,22)); d=ImageDraw.Draw(s)
heads=['senter, diam','tangan kosong, diam','jalan 1','jalan 2','jalan 3','jalan 4','senter, jalan']
for c,t in enumerate(heads): d.text((lw+c*(w+4)+6,8),t,fill=(216,212,200))
for i,im in enumerate(ims):
  r,c=divmod(i,cols); s.paste(im,(lw+c*(w+4),30+r*(h+4)))
for r in range(rows): d.text((8,30+r*(h+4)+h//2),labels[r],fill=(216,212,200))
s.save('${path.resolve(__dirname, '../docs/playtest/18_crouch_styles.png')}')
`]);
  fs.rmSync(tmp, { recursive: true });
  console.log('wrote docs/playtest/18_crouch_styles.png');
})().catch((e) => { console.error(e); process.exit(1); });
