/**
 * ④ emit —— 每场拼一段函数体。
 *
 * 引擎执行的是 `new Function('ctx', 'api', code)`，所以这里没有模块系统：
 * 所有依赖都以**源码片段**的形式拼进同一个作用域。三条纪律：
 *
 *   1. 只注入本场用到的 kit。全量注入会让编译耗时和 code 体积随片长线性膨胀。
 *   2. `TT` / `CAPTIONS` / `FONTS` 是固定名字；模板只认 `draw(g, p)`。
 *   3. 每帧复用 `g` 与参数对象。params 场只有一个内部单元 template。
 *
 * 唯一的代码形状是两段式：`return (ctx, api) => {...}`。模板的 `draw(g, p)` 定义在
 * return 之前的顶层作用域，params 场每帧调用一次。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { buildTemplateSfxTrack } from './template-sfx.mjs';

/** 从源码片段里找出它用到了 `TT` 的哪些成员（解构 + 点号两种写法都算）。 */
function ttNamesOf(code) {
  const names = new Set();
  for (const m of code.matchAll(/\bTT\.([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of code.matchAll(/\b(?:const|let|var)\s*\{([^}]*)\}\s*=\s*TT\b/g)) {
    for (const part of m[1].split(',')) {
      const name = part.split(':').pop().split('=')[0].trim();
      if (name) names.add(name);
    }
  }
  return names;
}

/** 场景代码是否会用到 Three：写了 api.three( 或直接引用 THREE 就自动视为需要 needs:['three']。 */
function usesThree(setup, code) {
  const src = `${setup || ''}\n${code || ''}`;
  return /\bapi\s*\.\s*three\s*\(/.test(src) || /\bTHREE\b/.test(src);
}

/** FNV-1a：把场景 id + 单元身份烘成一个稳定种子。 */
export function hashSeed(...parts) {
  let h = 2166136261;
  const text = parts.join('|');
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function resolveKits({ kitIndex, kitDir, usedNames }) {
  const chosen = new Set();
  const visit = (key) => {
    if (chosen.has(key)) return;
    chosen.add(key);
    for (const dep of kitIndex[key].requires || []) visit(dep);
  };
  for (const [key, entry] of Object.entries(kitIndex)) {
    if (entry.provides.some((name) => usedNames.has(name))) visit(key);
  }
  return [...chosen].map((key) => ({
    key,
    code: readFileSync(path.join(kitDir, kitIndex[key].file), 'utf-8').trim(),
  }));
}

const indent = (text, pad) => text.split('\n').map((line) => (line ? pad + line : line)).join('\n');

/**
 * @returns {{ id, duration, background, seed, code, cues, resources, needs, meta }}
 */
export function emitScene({ scene, recipe, format, catalog, kitIndex, kitDir, caption = null, film = null, receipts, rules = null }) {
  const W = format.w;
  const H = format.h;
  const captionName = caption?.name || null;
  const captionCode = caption?.code || null;
  const captionOptions = caption?.options || null;
  const captionMetrics = caption?.metrics || null;
  const captionFontName = caption?.fontName || null;
  const template = recipe?.mode === 'params' ? recipe.template : null;
  const params = scene.params || null;

  // ---- 收集依赖 ----
  const usedNames = new Set();
  if (scene.code) {
    // code 场强制注入 text：raw ctx.fillText 的自动回执与 TT.text.resetBBox 都依赖它。
    usedNames.add('text');
    for (const name of ttNamesOf(scene.code)) usedNames.add(name);
  }
  if (scene.setup) {
    for (const name of ttNamesOf(scene.setup)) usedNames.add(name);
  }
  if (template?.drawSource) {
    for (const name of ttNamesOf(template.drawSource)) usedNames.add(name);
  }
  // rng 被 params 模板的确定性随机入口使用。
  if (template) usedNames.add('rng');
  if (captionCode) for (const name of ttNamesOf(captionCode)) usedNames.add(name);
  const kits = resolveKits({ kitIndex, kitDir, usedNames });

  // ---- resources：字体每场都声明（懒加载只准备当前场，漏了就是拖到该场掉字体）----
  const resources = [];
  const seenRes = new Set();
  const pushRes = (res) => {
    if (seenRes.has(res.src)) return;
    seenRes.add(res.src);
    resources.push(res);
  };
  // code 场自己声明的资源（api.img/api.data/api.video 的查询名）。
  for (const res of scene.resources || []) pushRes(res);
  if (template) {
    // params 模板自带的固定资源（例如新闻底图）。draw.js 用 g.api.img(name) 查询。
    for (const res of template.resources || []) {
      if (res.type === 'font') {
        const entry = catalog.fonts?.[res.name];
        if (entry) pushRes({ type: 'font', name: res.name, src: entry.src });
      } else {
        pushRes(res);
      }
    }
  }
  if (captionCode && captionFontName) {
    const entry = catalog.fonts[captionFontName];
    if (entry) pushRes({ type: 'font', name: captionFontName, src: entry.src });
  }
  // FONTS 是本场字体资源键的恒等映射；TT.font / TT.text.fontKey 的参数就是 manifest 键。
  const fontMap = {};
  for (const res of resources) {
    if (res.type === 'font') fontMap[res.name] = res.name;
  }

  const needs = new Set();
  if (template?.needs?.three) needs.add('three');
  // 代码里用了 api.three()/THREE 就自动补 three，作者不必手写 needs：纯 2D 场景不加载。
  if (!template && usesThree(scene.setup, scene.code)) needs.add('three');
  // image / video 是资源不是能力：引擎的 SceneCapability 只有 'three'，
  // 媒体一律走 resources 声明。

  // ---- 场景常量 ----
  const seed = hashSeed(scene.id, scene.index);
  // 画布底色固定黑：整帧由 scene.code / 模板自己铺满。recipe 不再声明背景。
  const background = '#000000';

  const lines = [];
  const push = (text) => lines.push(text);

  push('/* Ticktoon scene code — 由 tt build 生成，不要手改；改 storyboard 后重新编译 */');
  push('const TT = {};');
  for (const kit of kits) {
    push(`/* kit:${kit.key} */`);
    push(kit.code);
  }

  const useCaptions = !!captionCode && scene.cues.length > 0;
  if (useCaptions) {
    push('const CAPTIONS = {};');
    push(`const CAPTION_OPTIONS = ${JSON.stringify(captionOptions || {})};`);
    push(`/* caption:${captionName} */`);
    push(captionCode.trim());
  }

  push(`const FONTS = ${JSON.stringify(fontMap)};`);
  // RULES 只属于 code 场：params 模板通过 params 契约拿内容，不需要视觉规范对象。
  if (scene.code) push(`const RULES = ${JSON.stringify(rules ?? {})};`);
  const filmData = film || { duration: Number(scene.start) + Number(scene.duration), chapters: [] };
  push(`const FILM = ${JSON.stringify({ ...filmData, start: Number(scene.start) })};`);

  // ---- params：模板正文 + 唯一内部单元 ----
  let track = null;
  let paramsWithMedia = params || {};
  if (template) {
    push(`/* template:${recipe.id} */`);
    push(template.drawSource.trim());

    track = buildTemplateSfxTrack(template.sfxTrack, params);
    if (track) {
      paramsWithMedia = { ...params, __typing: track.lines.map((line) => line.map((ch) => ch.at)) };
    }

    if (template.needs?.image || template.needs?.video) {
      const kind = template.needs.video ? 'video' : 'image';
      const name = `${kind}-${scene.id}`;
      const res = { type: kind, name, src: String(paramsWithMedia.src || '') };
      if (kind === 'video' && Number.isFinite(Number(paramsWithMedia.start))) {
        res.start = Number(paramsWithMedia.start);
      }
      pushRes(res);
      paramsWithMedia = { ...paramsWithMedia, src: name };
    }

    push(`const G0 = { ctx: null, W: ${W}, H: ${H}, fonts: FONTS, film: FILM, sizes: {}, t: 0, sceneT: 0, at: 0, abs: ${Number(scene.start)}, dur: ${Number(scene.duration)}, cues: api.cues,`);
    push(`  rect: { x: 0, y: 0, w: ${W}, h: ${H} }, rng: () => TT.rng(${hashSeed(scene.id, 'template')}) };`);
    push(`const P0 = ${JSON.stringify(paramsWithMedia)};`);
  }

  // ---- setup：位于外层函数作用域，进入场景时由引擎执行一次；draw 闭包可捕获其状态 ----
  if (scene.setup) {
    push(`const W = ${W};`);
    push(`const H = ${H};`);
    push(indent(scene.setup, ''));
  }

  // ---- draw ----
  push('return (ctx, api) => {');
  push('  const T = api.t;');
  push('  const W = api.W;');
  push('  const H = api.H;');
  push('  ctx.save();');
  push('  if (TT.pen && TT.pen.resetBBox) TT.pen.resetBBox();');
  push('  if (TT.text && TT.text.resetBBox) TT.text.resetBBox();');

  if (scene.camera) {
    const { from, to } = scene.camera;
    push(`  const cam = ${from} + (${Number(to)} - ${from}) * (T / ${scene.duration});`);
    push('  if (cam !== 1) {');
    push('    ctx.translate(W / 2, H / 2);');
    push('    ctx.scale(cam, cam);');
    push('    ctx.translate(-W / 2, -H / 2);');
    push('  }');
  }

  // fillText 包一层记账：作者直接写 ctx.fillText 也能进文字回执，不必改写成 TT.text。
  // TT.text 内部会把 __ttTextInternal 置真，避免同一次绘制被记两遍。
  push('  const __ttNativeFillText = ctx.fillText;');
  push('  ctx.fillText = function __ttFillText(value, x, y, maxWidth) {');
  push('    const __ttFillResult = maxWidth === undefined');
  push('      ? __ttNativeFillText.call(ctx, value, x, y)');
  push('      : __ttNativeFillText.call(ctx, value, x, y, maxWidth);');
  push('    if (!ctx.__ttTextInternal && TT.text && TT.text.record) TT.text.record(ctx, value, x, y);');
  push('    return __ttFillResult;');
  push('  };');

  if (scene.code) {
    push('  try {');
    push(indent(scene.code, '    '));
    push('  } finally {');
    push('    ctx.fillText = __ttNativeFillText;');
    push('  }');
  } else if (template) {
    push('  {');
    push('    const g = G0;');
    push('    g.ctx = ctx; g.t = T; g.sceneT = T; g.api = api;');
    push('    ctx.save();');
    push('    draw(g, P0);');
    push('    ctx.restore();');
    if (receipts) {
      push(`    if (typeof globalThis.__ttReceipt === 'function') globalThis.__ttReceipt({ scene: ${JSON.stringify(scene.id)}, unit: 'template', source: ${JSON.stringify(recipe.id)}, t: T, kind: 'ink', rect: g.rect, ink: g.ink || null });`);
    }
    push('  }');
  }
  push('  ctx.fillText = __ttNativeFillText;');

  push('  ctx.restore();');
  // 凭据：code 场的 TT.pen 笔迹并集框；所有场的 TT.text 文字并集与逐条文字框。
  // 某一类为 null 就不报该条，避免把"这一帧还没落笔/没字"误判成空墨迹。
  const receiptIdentity = scene.code
    ? `unit: 'code', source: 'scene.code'`
    : `unit: 'template', source: ${JSON.stringify(recipe?.id || '')}`;
  if (receipts) {
    if (scene.code) {
      push('  if (typeof globalThis.__ttReceipt === \'function\' && TT.pen && TT.pen.bbox) {');
      push('    const bb = TT.pen.bbox();');
      push(`    if (bb) globalThis.__ttReceipt({ scene: ${JSON.stringify(scene.id)}, ${receiptIdentity}, t: T, kind: 'ink', rect: { x: 0, y: 0, w: W, h: H }, ink: bb });`);
      push('  }');
    }
    push('  if (typeof globalThis.__ttReceipt === \'function\' && TT.text && TT.text.bbox) {');
    push('    const tb = TT.text.bbox();');
    push(`    if (tb) globalThis.__ttReceipt({ scene: ${JSON.stringify(scene.id)}, ${receiptIdentity}, t: T, kind: 'text', aggregate: true, rect: { x: 0, y: 0, w: W, h: H }, ink: tb });`);
    push('  }');
    push('  if (typeof globalThis.__ttReceipt === \'function\' && TT.text && TT.text.items) {');
    push('    const __ttTextItems = TT.text.items();');
    push('    for (let __ttI = 0; __ttI < __ttTextItems.length; __ttI += 1) {');
    push('      const __ttItem = __ttTextItems[__ttI];');
    push('      if (!__ttItem || !__ttItem.bbox) continue;');
    push(`      globalThis.__ttReceipt({ scene: ${JSON.stringify(scene.id)}, ${receiptIdentity}, t: T, kind: 'text', idx: __ttI, label: String(__ttItem.text == null ? '' : __ttItem.text).slice(0, 40), rect: { x: 0, y: 0, w: W, h: H }, ink: { x: __ttItem.bbox.x, y: __ttItem.bbox.y, w: __ttItem.bbox.w, h: __ttItem.bbox.h } });`);
    push('    }');
    push('  }');
  }
  if (useCaptions) {
    push('  // 字幕永远最后画，且在 camera 变换之外');
    const callCaption = `  CAPTIONS[${JSON.stringify(captionName)}]({ ctx, W, H, fonts: FONTS, metrics: ${JSON.stringify(captionMetrics)}, sceneT: T, cues: api.cues, options: CAPTION_OPTIONS });`;
    if (scene.code && receipts) {
      // code 场额外记一条字幕文字框：联系表与凭据能直接看到字幕带在哪，
      // 不必从 recipe 的 caption 指标猜字幕高度。
      push('  const __ttCapNativeFillText = ctx.fillText;');
      push('  const __ttCapInk = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };');
      push('  ctx.fillText = function __ttCapFillText(value, x, y, maxWidth) {');
      push('    const __ttFillResult = maxWidth === undefined');
      push('      ? __ttCapNativeFillText.call(ctx, value, x, y)');
      push('      : __ttCapNativeFillText.call(ctx, value, x, y, maxWidth);');
      push('    if (TT.text && TT.text.measureBox) {');
      push('      const __ttBox = TT.text.measureBox(ctx, value, x, y);');
      push('      if (__ttBox) {');
      push('        __ttCapInk.x0 = Math.min(__ttCapInk.x0, __ttBox.x);');
      push('        __ttCapInk.y0 = Math.min(__ttCapInk.y0, __ttBox.y);');
      push('        __ttCapInk.x1 = Math.max(__ttCapInk.x1, __ttBox.x + __ttBox.w);');
      push('        __ttCapInk.y1 = Math.max(__ttCapInk.y1, __ttBox.y + __ttBox.h);');
      push('      }');
      push('    }');
      push('    return __ttFillResult;');
      push('  };');
      push('  try {');
      push(callCaption.replace(/^  /, '    '));
      push('  } finally {');
      push('    ctx.fillText = __ttCapNativeFillText;');
      push('  }');
      push('  if (typeof globalThis.__ttReceipt === \'function\' && Number.isFinite(__ttCapInk.x0)) {');
      push(`    globalThis.__ttReceipt({ scene: ${JSON.stringify(scene.id)}, unit: 'caption', source: 'captions.${captionName}', t: T, kind: 'caption', rect: null, ink: { x: __ttCapInk.x0, y: __ttCapInk.y0, w: __ttCapInk.x1 - __ttCapInk.x0, h: __ttCapInk.y1 - __ttCapInk.y0 } });`);
      push('  }');
    } else {
      push(callCaption);
    }
  }

  // 场间转场不在单场内绘制；编译器随后生成独立的双帧转场场。
  push('};');

  const authoredSfxEvents = (scene.sfx || []).map((event) => {
    const at = event.at ?? ((scene.cues?.[event.cue]?.start ?? 0) + (event.offset ?? 0));
    return { ...event, at: Number(at.toFixed(3)) };
  });
  const templateSfxEvents = (track?.events || []).map((event) => ({
    ...event,
    at: Number(event.at.toFixed(3)),
  }));
  const sfxEvents = [...authoredSfxEvents, ...templateSfxEvents];
  const hasSfx = !!(template?.defaultSfx || sfxEvents.length || track?.loop);

  return {
    id: scene.id,
    duration: scene.duration,
    background,
    seed,
    code: lines.join('\n'),
    cues: scene.cues,
    resources,
    needs: [...needs],
    meta: {
      index: scene.index,
      camera: scene.camera,
      paramsScene: template ? {
        id: 'template',
        at: 0,
        dur: scene.duration,
        params: paramsWithMedia,
      } : null,
      units: scene.unit ? [scene.unit] : [],
      sfx: hasSfx ? {
        sfx: template?.defaultSfx || null,
        sfxAt: 0,
        sfxEvents,
        sfxLoop: track?.loop ? { ...track.loop, at: Number(track.loop.at.toFixed(3)) } : null,
      } : null,
    },
  };
}
