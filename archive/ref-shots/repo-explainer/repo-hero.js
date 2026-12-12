/* @ticktoon-ref-shot
{
  "title": "Repo Hero · Bold Hook",
  "note": "系列编号、超大关键词、弹入与扫描动效，验证短视频片头钩子",
  "duration": 5,
  "thumbTime": 3.8,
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
const BG = '#05070A';
const PAPER = '#F7F4EC';
const MUTED = '#8B98A7';
const GOLD = '#F2C14E';
const BLUE = '#08A9E6';
const GREEN = '#27C9A5';

ctx.fillStyle = BG;
ctx.fillRect(0, 0, W, H);
ctx.strokeStyle = 'rgba(126,154,180,0.075)';
ctx.lineWidth = 1;
for (let x = 0; x <= W; x += 72) {
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
}
for (let y = 0; y <= H; y += 72) {
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
}
const glow = ctx.createRadialGradient(1430, 430, 30, 1430, 430, 600);
glow.addColorStop(0, 'rgba(242,193,78,0.10)');
glow.addColorStop(0.55, 'rgba(8,169,230,0.045)');
glow.addColorStop(1, 'rgba(8,169,230,0)');
ctx.fillStyle = glow;
ctx.fillRect(800, 0, 1120, 900);

// 一次快速扫描，不做持续高频闪烁。
const scan = p(0.15, 1.05);
if (scan > 0 && scan < 1) {
  const sx = -80 + (W + 160) * scan;
  const scanGradient = ctx.createLinearGradient(sx - 120, 0, sx, 0);
  scanGradient.addColorStop(0, 'rgba(242,193,78,0)');
  scanGradient.addColorStop(1, 'rgba(242,193,78,0.10)');
  ctx.fillStyle = scanGradient;
  ctx.fillRect(sx - 120, 0, 120, H);
}

const rr = (x, y, w, h, r, fill, stroke) => {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
};

// 系列徽章：先回弹落位。
const badgeScale = Math.max(0.01, backOut(p(0.08, 0.55)));
ctx.save();
ctx.translate(112, 132);
ctx.scale(badgeScale, badgeScale);
rr(0, -38, 438, 76, 12, GOLD);
TT.text(ctx, '第 001 期 · 开源仓库', 24, 1, 32, {
  fontKey: 'sans-900', color: '#111111', baseline: 'middle',
});
ctx.restore();

TT.text(ctx, 'REPO2VIDEO / TICKTOON', 1808, 132, 22, {
  fontKey: 'sans-400', color: MUTED, align: 'right', baseline: 'middle',
});

const revealLine = (text, y, size, color, at) => {
  const k = outCubic(p(at, 0.62));
  ctx.save();
  ctx.globalAlpha = k;
  ctx.beginPath();
  ctx.rect(88, y - size * 0.82, 940, size * 1.55 * Math.max(0.02, k));
  ctx.clip();
  TT.text(ctx, text, 100, y + 58 * (1 - k), size, {
    fontKey: 'sans-900', color, baseline: 'middle',
  });
  ctx.restore();
};
revealLine('代码直接', 356, 142, PAPER, 0.34);
revealLine('生成视频', 526, 166, GOLD, 0.52);

const underline = outCubic(p(0.95, 0.55));
ctx.fillStyle = GOLD;
ctx.fillRect(106, 626, 632 * underline, 8);

const subP = outCubic(p(1.05, 0.55));
ctx.save();
ctx.globalAlpha = subP;
TT.text(ctx, '不是录屏，也不是逐帧截图', 106, 694, 34, {
  fontKey: 'sans-400', color: MUTED, baseline: 'middle',
});
ctx.restore();

const brandP = outCubic(p(1.3, 0.6));
ctx.save();
ctx.globalAlpha = brandP;
TT.text(ctx, 'Ticktoon', 102, 824, 48, {
  fontKey: 'sans-900', color: PAPER, baseline: 'middle',
});
TT.text(ctx, 'github.com/ticktoon/ticktoon', 292, 832, 26, {
  fontKey: 'sans-400', color: MUTED, baseline: 'middle',
});
ctx.restore();

// 右侧帧窗口快速推入，和左侧大字形成两个视觉层级。
const frameP = outCubic(p(0.62, 0.8));
ctx.save();
ctx.globalAlpha = frameP;
ctx.translate(1430, 418 + 90 * (1 - frameP));
ctx.rotate(-0.035);
rr(-230, -160, 460, 320, 24, '#0D1823', 'rgba(242,193,78,0.32)');
ctx.fillStyle = '#162432';
for (let i = 0; i < 3; i += 1) {
  ctx.beginPath(); ctx.arc(-194 + i * 24, -126, 5, 0, Math.PI * 2); ctx.fill();
}
TT.text(ctx, 'tick(t)', -194, -78, 30, { color: GOLD, baseline: 'middle' });
const values = [0.28, 0.52, 0.4, 0.74, 0.62, 0.9];
for (let i = 0; i < values.length; i += 1) {
  const grow = outCubic(p(1.1 + i * 0.07, 0.6));
  const h = 138 * values[i] * grow;
  rr(-174 + i * 62, 88 - h, 32, h, 6, i === 5 ? GREEN : BLUE);
}
TT.text(ctx, 'CANVAS → MP4', 0, 128, 18, {
  fontKey: 'sans-400', color: MUTED, align: 'center', baseline: 'middle',
});
ctx.restore();

const mp4P = outCubic(p(1.55, 0.45));
ctx.save();
ctx.globalAlpha = mp4P;
rr(1570, 650, 150, 56, 28, 'rgba(39,201,165,0.12)', 'rgba(39,201,165,0.45)');
TT.text(ctx, 'MP4', 1645, 679, 24, { color: GREEN, align: 'center', baseline: 'middle' });
ctx.restore();
