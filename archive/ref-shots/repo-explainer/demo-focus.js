/* @ticktoon-ref-shot
{
  "title": "Live Demo Focus",
  "note": "推进真实 examples 截图，展示预览与场景源码并列的开发体验",
  "duration": 5.5,
  "thumbTime": 4.4,
  "resources": [
    { "type": "font", "name": "sans-900" },
    { "type": "font", "name": "sans-400" },
    { "type": "image", "name": "demo", "src": "skill:recipes/repo-explainer/ref-shots/assets/live-demo.jpg" }
  ]
}
*/
const t = api.t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const p = (at, dur) => clamp((t - at) / dur);
const BG = '#080D14';
const PAPER = '#F4EFE6';
const MUTED = '#8B98A7';
const GOLD = '#E0C896';
const GREEN = '#27C9A5';

ctx.fillStyle = BG;
ctx.fillRect(0, 0, W, H);
ctx.strokeStyle = 'rgba(126,154,180,0.045)';
ctx.lineWidth = 1;
for (let x = 0; x <= W; x += 96) {
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
}
for (let y = 0; y <= H; y += 96) {
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
}

const headP = easeOut(p(0.1, 0.65));
ctx.save();
ctx.globalAlpha = headP;
TT.text(ctx, '左边看效果，右边看源码', 100, 104, 56, {
  fontKey: 'sans-900', color: PAPER, baseline: 'middle',
});
TT.text(ctx, 'LIVE EXAMPLES', 1818, 104, 22, {
  fontKey: 'sans-400', color: GREEN, align: 'right', baseline: 'middle',
});
ctx.restore();

const panelP = easeOut(p(0.3, 0.9));
const zoom = 1.035 - 0.035 * easeOut(p(0.45, 2.4));
ctx.save();
ctx.globalAlpha = panelP;
const x = 100;
const y = 184;
const w = 1720;
const h = 724;
ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.clip();
ctx.fillStyle = '#111820'; ctx.fillRect(x, y, w, h);
const image = api.img('demo');
if (image) {
  const scale = Math.max(w / image.width, h / image.height) * zoom;
  const dw = image.width * scale;
  const dh = image.height * scale;
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
} else {
  TT.text(ctx, 'live demo screenshot', W / 2, H / 2, 42, {
    fontKey: 'sans-400', color: MUTED, align: 'center',
  });
}
ctx.restore();
ctx.strokeStyle = 'rgba(148,174,196,0.24)';
ctx.lineWidth = 2;
ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.stroke();

const pillP = easeOut(p(1.5, 0.65));
ctx.save();
ctx.globalAlpha = pillP;
ctx.beginPath(); ctx.roundRect(1328, 838, 448, 54, 27);
ctx.fillStyle = 'rgba(8,13,20,0.88)'; ctx.fill();
ctx.strokeStyle = 'rgba(224,200,150,0.36)'; ctx.lineWidth = 1.5; ctx.stroke();
TT.text(ctx, 'PREVIEW  +  SOURCE CODE', 1552, 865, 21, {
  fontKey: 'sans-400', color: GOLD, align: 'center', baseline: 'middle',
});
ctx.restore();

const endP = easeOut(p(3.2, 0.65));
ctx.save();
ctx.globalAlpha = endP;
TT.text(ctx, 'github.com/ticktoon/ticktoon', 960, 974, 26, {
  fontKey: 'sans-400', color: MUTED, align: 'center', baseline: 'middle',
});
ctx.restore();
