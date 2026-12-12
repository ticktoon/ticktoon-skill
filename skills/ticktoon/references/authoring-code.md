# `scene.setup` / `scene.code` 绘制手册

这页讲 code 场能使用的绘制能力和确定性边界。构图、配色、字号、镜头与节奏由本片决定。何时加入 Three 图层按 `SKILL.md` 的“分镜先定空间与渲染路径”判断；Three 与 Canvas 可以在同一场景混合，Three API 见第 4 节。

## 1. 代码形状

| 项 | 规则 |
|---|---|
| `scene.code` | 字符串或字符串数组；每帧执行，没有 import / 模块系统 |
| `scene.setup` | 可选，进入场景时执行一次；创建的对象和变量由后续 `code` 捕获 |
| 长度 | `code` / `setup` 各最多 50000 字符 |
| 与 `scene.params` | code 场只写 `code` / `setup`；同场写 `params` 报错 |
| 与 `scene.camera` | 引擎先应用 `camera` 的 `from→to` 缩放，再执行 code；自己再叠相机变换时会双重作用 |

不要在 setup 里返回绘制函数，也不要读取只在某一帧成立的视频帧状态。动画每帧根据 `api.t`、输入资源和固定 seed 重新计算，不依赖上一帧留下的可变历史。

画面里作为动作切点的时刻（例如 `seg(T, a, b)` 的 `a`）应提成具名锚点，让 `scene.sfx[].at` 引用同一份数值——画面和声音共用一个时间源，避免各写一套数字导致旁白或节奏微调后声画错位。用 build 脚本拼 `scenes/*.js` 时可在模块顶部导出 `CUE` 表，`code` 用 `${CUE.x}`、`sfx.at` 用 `CUE.x`；手写 storyboard 时在 `code` 顶部定义 `const CUE = {...}` 并让 `sfx.at` 填相同值。详见 [audio.md](audio.md)。

`ctx` 是 Canvas 2D 上下文，使用逻辑坐标 `W` / `H`。`api` 只读，不要向它挂载跨帧状态。

## 2. 常用输入

| 字段 | 含义 |
|---|---|
| `api.t` / `api.d` | 场景内相对秒数 / 场景时长 |
| `api.W` / `api.H` | 逻辑画幅；也可直接使用 `W` / `H` |
| `T` | `api.t` 的别名 |
| `api.cues` | 本场 cue，每项含 `chars: [{ text, start, end }]`，时间均为场景相对秒 |
| `api.seed` / `api.rng()` | 确定性种子与 RNG；`const rand = api.rng()` 后调用 `rand()` |
| `api.img(name)` | 读取本场已声明的图片资源 |
| `api.video(name)` | 读取本场视频的当前帧；宿主尚未发布该帧时返回 `null`，跳过绘制。只能在逐帧 code 中读取 |
| `api.data(name)` | 读取 data 文件的原始字节（`Uint8Array`）；可在 setup 中解码、解析并缓存 |

图片、视频、data 必须先在本场 `resources` 声明。字体同样在 `resources` 中写 manifest 键，例如：

```json
{ "type": "font", "name": "sans-400" }
```

`FONTS` 提供本场可用字体键。`TT.font(FONTS, 30, 'sans-400')` 返回可直接赋给 `ctx.font` 的结果。general 没有默认安全边距或画风规则，边距、字号层级和配色由本片决定。

## 3. Canvas 文字与基础工具

```js
TT.text(ctx, '标注', 300, 400, 30, {
  fontKey: 'sans-400',
  color: '#F0ECE4',
  align: 'left',
  baseline: 'middle',
});
```

`TT.text` 的常用选项：`fontKey` / `font`、`color`、`align`、`baseline`、`alpha`、`maxWidth`。直接使用 `ctx.fillText` 也可以；需要统一字体与对齐时优先 `TT.text`。

常用数值工具：

```js
const k = TT.ease.inOutCubic(progress);
const x = TT.clamp01(value);
const opacity = TT.env.fade(api.t, api.d, 0.62, 0.3472);
const label = TT.num.fmt(1006);
```

`TT.ease` 提供 `linear / outCubic / outQuart / outExpo / inOutCubic / back(o)`。相机帧表、安全框和 preimage 见 [geom.md](geom.md)。

## 4. Three 与 GPU 绘制

这里的 Three 只是 setup 图层资源，驱动主线仍是 `scene.code` 里的 canvas 编排。setup 里建一次 layer 和对象，code 里按 `api.t` 更新对象或相机，再用 `layer.draw(ctx)` 插进 canvas 流——你已有的 `ctx` 写法不用换，`draw` 前后照常画文字和标注。

```js
// scene.setup — 准备一次，跨帧复用
const field = api.three({ rect: { x: 0, y: 0, width: W, height: H } });
const rand = api.rng();
const geo = new api.THREE.BufferGeometry();
const pos = new Float32Array(600 * 3);
for (let i = 0; i < 600; i += 1) {
  pos[i * 3] = (rand() - 0.5) * 40;
  pos[i * 3 + 1] = (rand() - 0.5) * 24;
  pos[i * 3 + 2] = (rand() - 0.5) * 30;
}
geo.setAttribute('position', new api.THREE.BufferAttribute(pos, 3));
const stars = new api.THREE.Points(geo, new api.THREE.PointsMaterial({ color: 0xffffff, size: 0.08 }));
field.scene.add(stars);
field.camera.position.z = 18;

// scene.code — 照常按 t 编排，draw 前后都能叠 canvas
stars.rotation.y = api.t * 0.15;
field.draw(ctx);                        // 3D 星场铺底
ctx.fillStyle = '#EEE9DF';              // 2D 文字叠在上面
ctx.font = '400 72px sans-serif';
ctx.fillText('f(t)', W * 0.5, H * 0.5);
```

- `api.three()` 只能在 setup 中调用；一个场景可以有多个图层，各自有场景和相机。
- `field.draw(ctx)` 之前的 Canvas 内容位于图层下方，之后的内容位于上方。
- 图片可用 `new api.THREE.Texture(api.img('logo'))`。
- `api.renderer` 是整片共享的 `WebGLRenderer`，只在用到 Three 时存在。色调映射、曝光、阴影这类全局设置在这里配，且要在建材质之前设好，否则阴影需要材质重建才生效：

  ```js
  const r = api.renderer;
  if (r) {
    r.toneMapping = api.THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
  }
  ```

  它是单例，改属性会作用到同一 composition 的所有图层和场景；逐帧改 `toneMappingExposure` 做明暗过渡是允许的。
- 字符图集或离屏纹理用 `api.canvas(w, h)` 创建：`{ ctx, canvas, width, height, blit }`。`ctx` 已按逻辑坐标建立变换，`canvas` 是传给 `CanvasTexture` 的原生画布。
- 几何体、材质、纹理和粒子分布不要每帧重建。大量独立字符或粒子可使用 `Points`、`InstancedMesh` 与图集 / shader，避免逐帧大量 Canvas `fillText`。

## 5. 确定性与禁用 API

动画只能由时间、输入资源和固定 seed 决定。禁止：

| 禁用 | 替代 |
|---|---|
| `import(` / `require(` | 使用 `TT` 与本场资源 |
| `fetch(` / `XMLHttpRequest` / `WebSocket` | 使用 `api.img` / `api.video` / `api.data` |
| `document.` / `window.` | 使用 `ctx`、`api` 与 Three |
| `localStorage` | 每帧按 `api.t` 重算 |
| `eval(` / `new Function` | 直接写场景代码 |
| `Date.now` / `new Date` | 使用 `api.t` / `api.d` |
| `Math.random` | 使用 `api.rng()` 或 `TT.rng(api.seed)` |

避免无界循环；粒子数量、字符数量和遍历次数都应有确定上界。不要进行 Canvas 像素回读。

编译期会检查资源引用、禁用 API、语法和未定义标识符。构建失败时按报错位置修改；症状与处理方式见 [troubleshooting.md](troubleshooting.md)。

## 6. 按需使用公共 kit

kit 不规定画风，也不是每个场景的必选项。

| 能力 | 文档 |
|---|---|
| 笔迹与笔身 | [pen.md](pen.md) |
| 箭头、圈框、对勾等标注 | [mark.md](mark.md) |
| 纸张、黑板、新闻底 | [board.md](board.md) |
| 图表几何与完整图形 | [chart.md](chart.md) |
| 相机、安全框、preimage | [geom.md](geom.md) |
| 字幕样式与位置 | [captions.md](captions.md) |
| 场间转场 | [transition.md](transition.md) |
| 全片进度 | [progress.md](progress.md) |
| 新闻背景 | [newsbg.md](newsbg.md) |

完整索引见 [README.md](README.md)。
