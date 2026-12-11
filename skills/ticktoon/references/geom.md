# TT.geom · 相机、安全框与 preimage

`TT.geom` 只提供几何与相机计算，不规定边距、构图或镜头节奏。

## 基础

```js
const frames = TT.geom.keyframes(
  { mode: 'in', from: 1, to: 1.06, focus: [0.5, 0.5] },
  api.d,
);
const safe = TT.geom.safeBox({ W, H, m: 0.06 });
const z = TT.geom.camera(frames, api.t);
```

- `safeBox({ W, H, m })` 返回 `{ x0, y0, x1, y1, w, h }`，`m` 由本片决定。
- `keyframes(zoom, dur)` 生成帧表；`zoom` 支持 `mode: 'none' | 'in' | 'out' | 'pan'`、`from`、`to`、`focus`、`beats`。
- `camera(frames, now)` 返回当前 `{ scale, fx, fy }`。
- `fit(frameRect, safeRect)` 返回 `{ scale, dx, dy }`，按 `translate(dx, dy); scale(scale, scale)` 使用。

## zoom > 1 时的越界处理

放大后可见区域会向 focus 收缩。需要让内容在所有时刻都留在安全框内时，用 `preimage` 求安全框在相机反像中的交集：

```js
const pre = TT.geom.preimage({ frames, dur: api.d, W, H, safe });
const framing = TT.geom.fit(FRAME, pre);
```

`FRAME` 是本片定义的内容框；`preimage` 返回 `{ x, y, w, h, minScale, fit }`。

叠加变换时保持固定顺序：

```js
ctx.translate(fx, fy);
ctx.scale(scale, scale);
ctx.translate(-fx, -fy);
ctx.translate(framing.dx, framing.dy);
ctx.scale(framing.scale, framing.scale);
```

屏幕字号 = 场景字号 × `framing.scale` × 当前 zoom。`scene.camera` 已在 code 外层应用一次缩放，不要再把同一组相机变化重复叠加。
