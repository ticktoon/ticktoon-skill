/* @ticktoon-ref-shot
{
  "title": "Gallery Carousel to Demo",
  "note": "九张页面单向快速轮播，停在中间目标卡后抽出并放大进入真实 demo",
  "duration": 9.5,
  "thumbTime": 7.4,
  "sfx": [
    { "name": "common-whoosh", "at": 0.3, "volume": 0.3 },
    { "name": "common-swipe", "at": 1.7, "volume": 0.24 },
    { "name": "common-whoosh", "at": 3.55, "volume": 0.3 }
  ],
  "resources": [
    { "type": "font", "name": "sans-900" },
    { "type": "font", "name": "sans-400" },
    { "type": "image", "name": "demo", "src": "skill:recipes/repo-explainer/ref-shots/assets/live-demo.jpg" }
  ]
}
*/
const t = api.t;
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 4);
const easeInOut = (x) => {
  const k = clamp(x);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};
const p = (at, dur) => clamp((t - at) / dur);
const BG = '#070B11';
const PAPER = '#F4EFE6';
const MUTED = '#8795A5';
const GOLD = '#E0C896';
const BLUE = '#08A9E6';
const GREEN = '#27C9A5';
const CW = 560;
const CH = 350;
const COUNT = 9;
const TARGET = 5;

ctx.fillStyle = BG;
ctx.fillRect(0, 0, W, H);
const glow = ctx.createRadialGradient(960, 470, 30, 960, 470, 780);
glow.addColorStop(0, 'rgba(8,169,230,0.13)');
glow.addColorStop(0.55, 'rgba(8,169,230,0.035)');
glow.addColorStop(1, 'rgba(8,169,230,0)');
ctx.fillStyle = glow;
ctx.fillRect(160, 0, 1600, 980);
ctx.strokeStyle = 'rgba(126,154,180,0.055)';
ctx.lineWidth = 1;
for (let x = 0; x <= W; x += 80) {
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
}
for (let y = 0; y <= H; y += 80) {
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
}

const travelP = p(0.3, 3.0);
const travel = (COUNT * 2 + TARGET) * easeOut(travelP);
const speed = Math.pow(1 - travelP, 3);
const extract = easeInOut(p(3.25, 0.65));
const zoom = easeInOut(p(3.55, 1.85));
const headerAlpha = 1 - zoom;

ctx.save();
ctx.globalAlpha = headerAlpha;
TT.text(ctx, 'PROJECT GALLERY', 96, 92, 23, { color: GOLD, baseline: 'middle' });
TT.text(ctx, '九种页面，一镜穿过', 94, 154, 52, {
  fontKey: 'sans-900', color: PAPER, baseline: 'middle',
});
TT.text(ctx, '水平轮播 · 减速定格 · 抽出放大', 1740, 154, 25, {
  fontKey: 'sans-400', color: MUTED, align: 'right', baseline: 'middle',
});
ctx.restore();

// 高速移动时的水平速度线。
if (speed > 0.02) {
  ctx.save();
  ctx.strokeStyle = `rgba(150,190,220,${0.16 * speed})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i += 1) {
    const y = 250 + i * 57;
    const len = 80 + (i % 4) * 55;
    const x = 120 + ((i * 211 + t * 1500) % 1600);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.restore();
}

function roundPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBars(light) {
  const values = [0.38, 0.62, 0.5, 0.84];
  const colors = [BLUE, GREEN, GOLD, '#F43F72'];
  const base = 286;
  ctx.strokeStyle = light ? '#263238' : 'rgba(255,255,255,0.24)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(42, base); ctx.lineTo(CW - 42, base); ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const bh = 170 * values[i];
    ctx.fillStyle = colors[i];
    ctx.beginPath(); ctx.roundRect(82 + i * 108, base - bh, 62, bh, 8); ctx.fill();
  }
}

function drawPage(index) {
  if (index === TARGET) {
    const image = api.img('demo');
    ctx.fillStyle = '#101820'; ctx.fillRect(0, 0, CW, CH);
    if (image) {
      const scale = Math.max(CW / image.width, CH / image.height);
      const dw = image.width * scale;
      const dh = image.height * scale;
      ctx.drawImage(image, (CW - dw) / 2, (CH - dh) / 2, dw, dh);
    }
    return;
  }
  const variant = index % 4;
  if (variant === 1) {
    ctx.fillStyle = '#F4EFE6'; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = '#263238';
    ctx.font = '700 26px sans-serif';
    ctx.fillText(`Data story 0${index + 1}`, 36, 52);
    drawBars(true);
    return;
  }
  if (variant === 2) {
    ctx.fillStyle = '#0D1823'; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = '#162432'; ctx.fillRect(0, 0, CW, 48);
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath(); ctx.arc(26 + i * 21, 24, 5, 0, Math.PI * 2);
      ctx.fillStyle = [BLUE, GOLD, GREEN][i]; ctx.fill();
    }
    const lines = [
      ['const frame = tick(t);', GOLD],
      ['ctx.drawImage(...);', '#9FB0C0'],
      ['drawScene(ctx, api);', '#9FB0C0'],
      ['encoder.encode(frame);', GREEN],
    ];
    ctx.font = '21px Consolas, monospace';
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillStyle = lines[i][1];
      ctx.fillText(lines[i][0], 38, 104 + i * 52);
    }
    return;
  }
  if (variant === 3) {
    ctx.fillStyle = '#111C27'; ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = 'rgba(224,200,150,0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.roundRect(42 + i * 154, 96 + i * 24, 128, 136, 15);
      ctx.stroke();
      ctx.fillStyle = [BLUE, GOLD, GREEN][i];
      ctx.beginPath(); ctx.arc(106 + i * 154, 160 + i * 24, 20, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = PAPER;
    ctx.font = '700 25px sans-serif';
    ctx.fillText('One render path', 42, 306);
    return;
  }
  ctx.fillStyle = index % 2 === 0 ? '#E8E0D2' : '#172431';
  ctx.fillRect(0, 0, CW, CH);
  ctx.fillStyle = index % 2 === 0 ? '#263238' : PAPER;
  ctx.font = '700 30px sans-serif';
  ctx.fillText(`Project ${String(index + 1).padStart(2, '0')}`, 42, 78);
  ctx.globalAlpha = 0.55;
  ctx.fillRect(42, 112, 330, 10);
  ctx.fillRect(42, 140, 238, 10);
  ctx.globalAlpha = 1;
  ctx.fillStyle = [BLUE, GOLD, GREEN][index % 3];
  ctx.beginPath(); ctx.arc(462, 244, 58, 0, Math.PI * 2); ctx.fill();
}

const order = Array.from({ length: COUNT }, (_, i) => i);

for (const index of order) {
  const rawOffset = index - travel;
  const rel = ((rawOffset + COUNT / 2) % COUNT + COUNT) % COUNT - COUNT / 2;
  const distance = Math.abs(rel);
  const target = index === TARGET;
  const active = target && distance < 0.35;
  const x = 960 + rel * 610;
  const y = 512 - (target ? 34 * extract : 0) + (target ? 42 * zoom : 0);
  let scale = 1 - Math.min(distance * 0.1, 0.35);
  const tilt = (index % 2 === 0 ? -1 : 1) * (0.035 + (index % 3) * 0.012);
  let rotation = tilt;
  let alpha = clamp(1 - Math.max(0, distance - 1.8) / 2.2);
  if (target) {
    rotation *= 1 - zoom;
    scale *= 1 + 0.1 * extract + 2.43 * zoom;
    alpha = 1;
  } else {
    alpha *= 1 - 0.82 * extract;
    alpha *= 1 - zoom;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = active ? 44 : 22;
  ctx.shadowOffsetY = 18;
  const radius = target ? 18 * (1 - zoom) : 18;
  roundPath(-CW / 2, -CH / 2, CW, CH, radius);
  ctx.fillStyle = '#0D1823';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  roundPath(-CW / 2, -CH / 2, CW, CH, radius);
  ctx.clip();
  ctx.translate(-CW / 2, -CH / 2);
  drawPage(index);
  ctx.restore();
  if (zoom < 0.98) {
    roundPath(-CW / 2, -CH / 2, CW, CH, radius);
    ctx.strokeStyle = active ? `rgba(224,200,150,${0.68 * (1 - zoom)})` : 'rgba(148,174,196,0.18)';
    ctx.lineWidth = active ? 2.5 : 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

const info = easeInOut(p(5.85, 0.75));
if (info > 0) {
  const shade = ctx.createLinearGradient(0, 0, 0, 250);
  shade.addColorStop(0, `rgba(5,7,10,${0.72 * info})`);
  shade.addColorStop(1, 'rgba(5,7,10,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, 260);
  ctx.save();
  ctx.globalAlpha = info;
  TT.text(ctx, '左边看效果，右边看源码', 100, 104, 56, {
    fontKey: 'sans-900', color: PAPER, baseline: 'middle',
  });
  TT.text(ctx, 'LIVE EXAMPLES', 1818, 104, 22, {
    fontKey: 'sans-400', color: GREEN, align: 'right', baseline: 'middle',
  });
  TT.text(ctx, 'github.com/ticktoon/ticktoon', 960, 994, 24, {
    fontKey: 'sans-400', color: PAPER, align: 'center', baseline: 'middle',
  });
  ctx.restore();
}
