/* @ticktoon-ref-shot
{
  "title": "Frame Sequence",
  "note": "浅色帧序列场景，展示 api.t 与确定性逐帧计算，调节全片明暗节奏",
  "duration": 5,
  "thumbTime": 4.2,
  "sfx": [
    { "name": "common-pop", "at": 0.35, "volume": 0.28 }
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
const p = (at, dur) => clamp((t - at) / dur);
const PAPER = '#F4EFE6';
const INK = '#263238';
const MUTED = '#756D62';
const GOLD = '#D6A93B';
const BLUE = '#08A9E6';
const GREEN = '#27C9A5';

ctx.fillStyle = PAPER;
ctx.fillRect(0, 0, W, H);
ctx.strokeStyle = 'rgba(38,50,56,0.055)';
ctx.lineWidth = 1;
for (let x = 0; x <= W; x += 80) {
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
}
for (let y = 0; y <= H; y += 80) {
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
}

const headP = outCubic(p(0.1, 0.6));
ctx.save();
ctx.globalAlpha = headP;
TT.text(ctx, '同一时间，同一画面', 100, 112, 60, {
  fontKey: 'sans-900', color: INK, baseline: 'middle',
});
TT.text(ctx, 'api.t 是唯一的时间输入，随机数也使用固定 seed。', 104, 178, 28, {
  fontKey: 'sans-400', color: MUTED, baseline: 'middle',
});
ctx.restore();

const frames = [
  { time: '0.00s', frame: 'FRAME 000', value: 0.18 },
  { time: '0.25s', frame: 'FRAME 007', value: 0.36 },
  { time: '0.50s', frame: 'FRAME 015', value: 0.58 },
  { time: '0.75s', frame: 'FRAME 022', value: 0.78 },
  { time: '1.00s', frame: 'FRAME 030', value: 0.92 },
];
for (let i = 0; i < frames.length; i += 1) {
  const item = frames[i];
  const enter = outCubic(p(0.3 + i * 0.1, 0.55));
  const x = 92 + i * 350;
  const y = 254 + 42 * (1 - enter);
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.beginPath(); ctx.roundRect(x, y, 310, 420, 18); ctx.clip();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, y, 310, 420);
  ctx.strokeStyle = 'rgba(38,50,56,0.12)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, 310, 420, 18); ctx.stroke();
  TT.text(ctx, item.time, x + 26, y + 48, 23, { color: MUTED, baseline: 'middle' });
  const h = 210 * item.value * outCubic(p(0.55 + i * 0.08, 0.65));
  ctx.fillStyle = [BLUE, BLUE, GREEN, GOLD, GOLD][i];
  ctx.beginPath(); ctx.roundRect(x + 105, y + 310 - h, 100, h, 10); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 52, y + 310); ctx.lineTo(x + 258, y + 310); ctx.stroke();
  TT.text(ctx, item.frame, x + 155, y + 372, 19, {
    color: MUTED, align: 'center', baseline: 'middle',
  });
  ctx.restore();
}

const bottomP = outCubic(p(1.25, 0.55));
ctx.save();
ctx.globalAlpha = bottomP;
TT.text(ctx, '相同输入', 420, 778, 34, { fontKey: 'sans-900', color: INK, align: 'center' });
TT.text(ctx, '→', 590, 778, 34, { color: GOLD, align: 'center' });
TT.text(ctx, '相同帧', 760, 778, 34, { fontKey: 'sans-900', color: INK, align: 'center' });
TT.text(ctx, '预览与导出共用同一条渲染路径', 1320, 780, 28, {
  fontKey: 'sans-400', color: MUTED, align: 'center',
});
ctx.restore();
