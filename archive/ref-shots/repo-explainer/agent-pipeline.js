/* @ticktoon-ref-shot
{
  "title": "Agent Pipeline",
  "note": "README、Agent、tick(t) 与 MP4 四段流水线，说明上层创作与引擎分工",
  "duration": 5.5,
  "thumbTime": 4.5,
  "sfx": [
    { "name": "common-swipe", "at": 0.35, "volume": 0.25 },
    { "name": "common-swipe", "at": 0.85, "volume": 0.22 },
    { "name": "common-swipe", "at": 1.35, "volume": 0.22 }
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
const BG = '#080D14';
const PAPER = '#F4EFE6';
const MUTED = '#8B98A7';
const GOLD = '#E0C896';
const BLUE = '#08A9E6';
const GREEN = '#27C9A5';

ctx.fillStyle = BG;
ctx.fillRect(0, 0, W, H);
const glow = ctx.createRadialGradient(960, 470, 40, 960, 470, 720);
glow.addColorStop(0, 'rgba(8,169,230,0.09)');
glow.addColorStop(1, 'rgba(8,169,230,0)');
ctx.fillStyle = glow;
ctx.fillRect(240, 60, 1440, 820);

const rr = (x, y, w, h, r, fill, stroke) => {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
};

const headP = outCubic(p(0.1, 0.6));
ctx.save();
ctx.globalAlpha = headP;
TT.text(ctx, 'Agent 负责内容，Ticktoon 负责画面', 100, 112, 58, {
  fontKey: 'sans-900', color: PAPER, baseline: 'middle',
});
TT.text(ctx, '从项目资料到可复现的视频帧，中间不需要第二套运行时。', 104, 178, 28, {
  fontKey: 'sans-400', color: MUTED, baseline: 'middle',
});
ctx.restore();

const nodes = [
  { x: 92, label: '01', title: 'GitHub README', note: '定位 · 卖点 · 截图', color: MUTED },
  { x: 532, label: '02', title: 'Agent 组织场景', note: 'storyboard.json', color: GOLD },
  { x: 972, label: '03', title: 'tick(t)', note: 'Canvas frames', color: BLUE },
  { x: 1412, label: '04', title: 'MP4', note: '预览 · 检查 · 导出', color: GREEN },
];
for (let i = 0; i < nodes.length; i += 1) {
  const node = nodes[i];
  const enter = outCubic(p(0.3 + i * 0.22, 0.6));
  const y = 318 + 46 * (1 - enter);
  ctx.save();
  ctx.globalAlpha = enter;
  rr(node.x, y, 386, 278, 20, '#0D1823', 'rgba(132,160,184,0.24)');
  TT.text(ctx, node.label, node.x + 28, y + 48, 22, { color: node.color, baseline: 'middle' });
  rr(node.x + 28, y + 82, 64, 5, 3, node.color);
  TT.text(ctx, node.title, node.x + 28, y + 142, 34, {
    fontKey: 'sans-900', color: PAPER, baseline: 'middle',
  });
  TT.text(ctx, node.note, node.x + 28, y + 204, 24, {
    fontKey: 'sans-400', color: MUTED, baseline: 'middle',
  });
  ctx.restore();

  if (i < nodes.length - 1) {
    const lineP = outCubic(p(0.55 + i * 0.22, 0.45));
    ctx.save();
    ctx.globalAlpha = lineP;
    ctx.strokeStyle = 'rgba(224,200,150,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(node.x + 394, 456); ctx.lineTo(node.x + 430, 456); ctx.stroke();
    const dotX = node.x + 394 + 36 * lineP;
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(dotX, 456, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

const bottomP = outCubic(p(1.55, 0.6));
ctx.save();
ctx.globalAlpha = bottomP;
rr(430, 720, 1060, 86, 43, 'rgba(255,255,255,0.035)', 'rgba(255,255,255,0.10)');
TT.text(ctx, '上层可以换配方、换素材、换 Agent；底层始终只回答“这一帧怎么画”。', 960, 763, 27, {
  fontKey: 'sans-400', color: PAPER, align: 'center', baseline: 'middle',
});
ctx.restore();
