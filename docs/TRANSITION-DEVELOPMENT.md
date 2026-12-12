# 转场实现与维护

本文面向编译器和 kit 维护者。Agent 的预设选择与 storyboard 写法见 `skills/ticktoon/references/transition.md`。

## 实现位置

- `platform/kit/transition.js`：双帧 Canvas 合成器。
- `platform/compile/transitions.mjs`：固定预设与时长。
- `platform/compile/transition-scenes.mjs`：A′ + T + B′ 视觉节点、cue 前移与资源合并。

转场是编译器生成的独立 code scene。前后场分别绘制到离屏 Canvas，再由 `TT.transition` 合成，不是在单场末尾叠加效果。

## A′ + T + B′

设转场时长为 `D`，原切点为 `C`：

```text
(A - D/2) + T(D) + (B - D/2) = A + B
```

转场场内部时间 `u = 0…D`：

```js
timeA = Math.min(A - D / 2 + u, A);
timeB = Math.max(0, u - D / 2);
```

前半段 A 继续、B 持首帧；后半段 A 持末帧、B 从 0 开始。进入 B 正场后从 `D/2` 继续。相邻两个转场可以借用同一中间场的首尾，只要扣除后仍有正常画面。

旁白、模板 SFX 和 BGM 仍按未拆分的原始逻辑场安排，转场场不生成音频事件。供 caption kit 使用的视觉场 cues（含 `chars[]`）必须按借走的头部时长同步前移；不能在 `wrapNormalScene` 中把 cues 清空。

## 渲染协议

```js
const renderTransition = TT.transition.create({
  W, H, type: 'push-up', dur: 0.55, color: '#10151d',
});

return (ctx, api) => {
  renderTransition(ctx, {
    t: api.t,
    a: { draw: drawA, api: apiA },
    b: { draw: drawB, api: apiB },
  });
};
```

`create()` 持有两张离屏画布，每帧重绘 A/B，使用 `drawImage`、`Path2D`、`clip` 与 `globalAlpha` 合成，不做像素回读。离屏画布不可用时降级为硬切。

## 预设实现备注

`squares-wire` 与 `morph` 参考 GL Transitions 的视觉结构，以确定性的 Canvas 2D 绘制实现，不启动 WebGL、不执行 GLSL，也不宣称逐像素复刻原 shader。

`page-turn` 已从编译器预设表和 Kit Lab 停用，storyboard 不接受该预设；底层实现保留，待后续重做。旧的 `TT.transition.out/in`、`pairs`、`transitionOut/transitionIn` 已移除，不保留别名。
