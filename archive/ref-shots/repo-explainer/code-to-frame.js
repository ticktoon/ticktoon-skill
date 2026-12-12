/* @ticktoon-ref-shot
{
  "title": "Code to Frame",
  "note": "代码逐行高亮，右侧 Canvas 图形同步生长，表现代码直接产生画面",
  "duration": 5,
  "thumbTime": 4.2,
  "resources": [
    { "type": "font", "name": "sans-900" },
    { "type": "font", "name": "sans-400" }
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
const BLUE = '#08A9E6';
const GREEN = '#27C9A5';

ctx.fillStyle = BG;
ctx.fillRect(0, 0, W, H);
const glow = ctx.createRadialGradient(1370, 470, 40, 1370, 470, 560);
glow.addColorStop(0, 'rgba(39,201,165,0.10)');
glow.addColorStop(1, 'rgba(39,201,165,0)');
ctx.fillStyle = glow;
ctx.fillRect(820, 40, 1100, 880);

const rr = (x, y, w, h, r, fill, stroke) => {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
};

const headP = easeOut(p(0.1, 0.65));
ctx.save();
ctx.globalAlpha = headP;
TT.text(ctx, '代码，直接变成画面', 100, 116, 60, {
  fontKey: 'sans-900', color: PAPER, baseline: 'middle',
});
TT.text(ctx, '没有 DOM 页面截图，只有确定性 Canvas 绘制', 104, 178, 28, {
  fontKey: 'sans-400', color: MUTED, baseline: 'middle',
});
ctx.restore();

const windowP = easeOut(p(0.25, 0.75));
ctx.save();
ctx.globalAlpha = windowP;
rr(100, 246, 742, 566, 18, '#0D1823', 'rgba(132,160,184,0.24)');
ctx.fillStyle = '#13202D';
ctx.beginPath(); ctx.roundRect(100, 246, 742, 58, [18, 18, 0, 0]); ctx.fill();
for (let i = 0; i < 3; i += 1) {
  ctx.beginPath(); ctx.arc(132 + i * 26, 275, 6, 0, Math.PI * 2);
  ctx.fillStyle = [BLUE, GOLD, GREEN][i]; ctx.fill();
}
TT.text(ctx, 'scene.js', 470, 276, 21, { color: MUTED, align: 'center', baseline: 'middle' });

const lines = [
  { text: 'const frame = tick(t);', at: 0.45 },
  { text: 'ctx.clearRect(0, 0, W, H);', at: 1.15 },
  { text: 'drawScene(ctx, api);', at: 1.85 },
  { text: 'encoder.encode(frame);', at: 2.55 },
];
ctx.font = '27px Consolas, SFMono-Regular, monospace';
ctx.textBaseline = 'middle';
for (let i = 0; i < lines.length; i += 1) {
  const line = lines[i];
  const active = p(line.at, 0.35);
  const y = 366 + i * 94;
  if (active > 0) {
    ctx.save();
    ctx.globalAlpha = active * 0.9;
    rr(126, y - 34, 690, 64, 8, 'rgba(224,200,150,0.075)', 'rgba(224,200,150,0.16)');
    ctx.restore();
  }
  ctx.fillStyle = active > 0 ? GOLD : '#617181';
  ctx.fillText(line.text, 154, y);
}
ctx.restore();

const canvasP = easeOut(p(0.55, 0.8));
ctx.save();
ctx.globalAlpha = canvasP;
rr(1038, 286, 782, 470, 18, '#F4EFE6', 'rgba(255,255,255,0.18)');
TT.text(ctx, 'FRAME 00147', 1074, 324, 19, { color: '#8A8175', baseline: 'middle' });
const values = [0.38, 0.62, 0.5, 0.84];
for (let i = 0; i < values.length; i += 1) {
  const grow = easeOut(p(1.65 + i * 0.12, 0.75));
  const h = 238 * values[i] * grow;
  const x = 1132 + i * 160;
  rr(x, 620 - h, 88, h, 8, [BLUE, GREEN, GOLD, '#F43F72'][i]);
}
ctx.strokeStyle = '#263238'; ctx.lineWidth = 3;
ctx.beginPath(); ctx.moveTo(1090, 620); ctx.lineTo(1746, 620); ctx.stroke();
TT.text(ctx, 'tick(t) → Canvas pixels', 1428, 704, 25, {
  fontKey: 'sans-400', color: '#5E574E', align: 'center', baseline: 'middle',
});
ctx.restore();

const flowP = easeOut(p(2.15, 0.65));
ctx.save();
ctx.globalAlpha = flowP;
ctx.strokeStyle = 'rgba(224,200,150,0.35)';
ctx.lineWidth = 3;
ctx.beginPath(); ctx.moveTo(866, 510); ctx.lineTo(1000, 510); ctx.stroke();
const packetX = 872 + 120 * easeOut(p(2.3, 0.8));
ctx.fillStyle = GOLD;
ctx.beginPath(); ctx.arc(packetX, 510, 8, 0, Math.PI * 2); ctx.fill();
ctx.restore();

const outP = easeOut(p(3.0, 0.55));
ctx.save();
ctx.globalAlpha = outP;
rr(1260, 792, 560, 66, 33, 'rgba(39,201,165,0.10)', 'rgba(39,201,165,0.34)');
TT.text(ctx, 'CANVAS  →  WEBCODECS  →  MP4', 1540, 826, 24, {
  fontKey: 'sans-400', color: GREEN, align: 'center', baseline: 'middle',
});
ctx.restore();
