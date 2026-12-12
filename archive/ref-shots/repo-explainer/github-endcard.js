/* @ticktoon-ref-shot
{
  "title": "GitHub Endcard",
  "note": "金色结尾与明确 GitHub / 在线体验入口，完成项目讲解 CTA",
  "duration": 4.5,
  "thumbTime": 3.4,
  "sfx": [
    { "name": "common-impact-bass", "at": 0.22, "volume": 0.32 }
  ],
  "resources": [
    { "type": "font", "name": "sans-900" },
    { "type": "font", "name": "sans-400" }
  ]
}
*/
const t = api.t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const outCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const backOut = (x) => {
  const k = clamp(x) - 1;
  return 1 + 2.70158 * k * k * k + 1.70158 * k * k;
};
const p = (at, dur) => clamp((t - at) / dur);
const GOLD = '#F2C14E';
const INK = '#111318';
const MUTED = '#4B4334';

ctx.fillStyle = GOLD;
ctx.fillRect(0, 0, W, H);
ctx.strokeStyle = 'rgba(17,19,24,0.07)';
ctx.lineWidth = 1;
for (let x = 0; x <= W; x += 72) {
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
}
for (let y = 0; y <= H; y += 72) {
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
}

const markP = Math.max(0.01, backOut(p(0.12, 0.6)));
ctx.save();
ctx.translate(960, 224);
ctx.scale(markP, markP);
ctx.strokeStyle = INK;
ctx.lineWidth = 16;
ctx.lineCap = 'round';
for (let i = 0; i < 8; i += 1) {
  const a = i / 8 * Math.PI * 2;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * 78, Math.sin(a) * 78);
  ctx.lineTo(Math.cos(a) * 104, Math.sin(a) * 104);
  ctx.stroke();
}
ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
ctx.restore();

const titleP = outCubic(p(0.35, 0.65));
ctx.save();
ctx.globalAlpha = titleP;
ctx.translate(0, 42 * (1 - titleP));
TT.text(ctx, '让代码直接写出视频', 960, 390, 92, {
  fontKey: 'sans-900', color: INK, align: 'center', baseline: 'middle',
});
ctx.restore();

const urlP = outCubic(p(0.65, 0.6));
ctx.save();
ctx.globalAlpha = urlP;
TT.text(ctx, 'github.com/ticktoon/ticktoon', 960, 540, 54, {
  fontKey: 'sans-900', color: INK, align: 'center', baseline: 'middle',
});
ctx.restore();

const ctaP = outCubic(p(0.9, 0.55));
ctx.save();
ctx.globalAlpha = ctaP;
ctx.beginPath(); ctx.roundRect(570, 640, 780, 82, 41);
ctx.fillStyle = INK; ctx.fill();
TT.text(ctx, 'STAR THE PROJECT  ·  TRY THE LIVE DEMO', 960, 681, 27, {
  fontKey: 'sans-400', color: GOLD, align: 'center', baseline: 'middle',
});
TT.text(ctx, 'ticktoon.github.io/ticktoon/examples/', 960, 806, 28, {
  fontKey: 'sans-400', color: MUTED, align: 'center', baseline: 'middle',
});
ctx.restore();
