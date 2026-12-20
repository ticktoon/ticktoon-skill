/**
 * Deterministic params recipe → standard Ticktoon 3.0 project.
 *
 * The old schema/resolve/plan modules are used only as generation-time parameter,
 * TTS and timing helpers. They never emit a 2.x composition or scene runtime.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initProject } from 'ticktoon/host';
import { loadCatalog, normalizeStoryboard } from '../compile/schema.mjs';
import { resolveStoryboard } from '../compile/resolve.mjs';
import { planStoryboard } from '../compile/plan.mjs';
import { Bag } from '../compile/diag.mjs';
import { createTts } from '../compile/tts.mjs';
import { ENGINE_SPEC } from '../engine-spec.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SCHEMA_VERSION = 1;
const KIT_FILES = ['ease', 'num', 'fonts', 'text', 'newsbg', 'progress'];

const FORMATS = {
  'news-broadcast': { w: 1080, h: 1920, fps: 30 },
  'bar-race': { w: 1080, h: 1920, fps: 30 },
  footage: { w: 1920, h: 1080, fps: 30 },
};

function round3(value) {
  return Math.round(Number(value) * 1000) / 1000;
}

function ensureDir(file) {
  mkdirSync(path.dirname(file), { recursive: true });
}

export function writeJson(file, value) {
  ensureDir(file);
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function posix(value) {
  return value.split(path.sep).join('/');
}

function skillPath(src) {
  if (!src?.startsWith('skill:')) return null;
  return path.join(ROOT, src.slice('skill:'.length));
}

function copyAsset(src, dest) {
  ensureDir(dest);
  if (path.resolve(src) !== path.resolve(dest)) copyFileSync(src, dest);
}

function formatFor(entry) {
  return FORMATS[entry.id] || { w: 1920, h: 1080, fps: 30 };
}

export function recipeExampleDocument(entry) {
  const examplePath = path.join(entry.dir, 'recipe.example.json');
  if (!existsSync(examplePath)) {
    throw new Error(`recipe ${entry.id} 缺少 recipe.example.json`);
  }
  return JSON.parse(readFileSync(examplePath, 'utf8'));
}

export async function prepareRecipeProject({ dir, tts = undefined }) {
  const recipeFile = path.join(dir, 'recipe.json');
  if (!existsSync(recipeFile)) {
    throw new Error(`找不到 ${recipeFile}；请先运行 tt new <目录> --recipe <id>`);
  }
  const doc = JSON.parse(readFileSync(recipeFile, 'utf8'));
  if (doc.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`recipe.json schemaVersion 必须为 ${SCHEMA_VERSION}`);
  }
  if (!Array.isArray(doc.scenes) || doc.scenes.length === 0) {
    throw new Error('recipe.json 必须包含非空 scenes 数组');
  }

  const catalog = loadCatalog(ROOT);
  const entry = catalog.recipes.get(doc.id);
  if (!entry || entry.mode !== 'params') {
    throw new Error(`未知或非 params recipe "${doc.id}"`);
  }
  const format = formatFor(entry);
  const raw = {
    recipe: doc.id,
    format,
    meta: doc.meta || { title: doc.id },
    scenes: doc.scenes,
  };

  const normalized = normalizeStoryboard(raw, catalog, null);
  if (!normalized.bag.ok) {
    const details = normalized.bag.errors.map((e) => `${e.code}: ${e.msg}`).join('\n');
    throw new Error(`recipe 参数校验失败：\n${details}`);
  }

  let ttsAdapter = tts;
  if (ttsAdapter === undefined && normalized.storyboard.scenes.some((s) => s.narration)) {
    ttsAdapter = createTts({
      outDir: path.join(dir, '.ticktoon', 'recipe', 'tts'),
      // recipe.json 顶层 voice 决定旁白音色；不写时才落到 provider 默认（中文）。
      voice: normalized.storyboard.voice,
    });
  }
  const resolved = await resolveStoryboard({
    storyboard: normalized.storyboard,
    recipe: normalized.recipe,
    catalog,
    tts: ttsAdapter || null,
  });

  const bag = new Bag();
  const planned = planStoryboard({
    storyboard: normalized.storyboard,
    resolved,
    format,
    bag,
    captionPx: normalized.caption?.metrics?.baseSize ?? 46,
  });
  if (!bag.ok) {
    const details = bag.errors.map((e) => `${e.code}: ${e.msg}`).join('\n');
    throw new Error(`recipe 时间规划失败：\n${details}`);
  }

  return { doc, entry, catalog, format, normalized, resolved, planned };
}

function installKit(dir) {
  const kitDir = path.join(dir, 'scenes', 'kit');
  mkdirSync(kitDir, { recursive: true });
  writeFileSync(path.join(kitDir, 'state.ts'), 'export const TT: any = { FONTS: {} };\n');

  for (const name of KIT_FILES) {
    const source = path.join(ROOT, 'platform', 'kit', `${name}.js`);
    if (!existsSync(source)) continue;
    const code = readFileSync(source, 'utf8').replace(/\bFONTS\b/g, 'TT.FONTS');
    writeFileSync(
      path.join(kitDir, `${name}.ts`),
      `// @ts-nocheck\nimport { TT } from './state.ts';\n${code}`,
    );
  }

  const imports = KIT_FILES
    .filter((name) => existsSync(path.join(ROOT, 'platform', 'kit', `${name}.js`)))
    .map((name) => `import './${name}.ts';`)
    .join('\n');
  writeFileSync(path.join(kitDir, 'index.ts'), `${imports}\nexport { TT } from './state.ts';\n`);
}

function installTemplate(dir, entry) {
  const source = path.join(entry.dir, entry.template.draw);
  let code = readFileSync(source, 'utf8');
  code = code.replace(/function\s+draw\s*\(\s*g\s*,\s*p\s*\)/, 'export function draw(g: any, p: any)');
  writeFileSync(
    path.join(dir, 'scenes', 'recipe-template.ts'),
    `// @ts-nocheck\nimport { TT } from './kit/index.ts';\n${code}`,
  );
}

function installDeclaredResources({ dir, entry, catalog }) {
  const resources = [];
  const seen = new Set();
  for (const item of entry.template.resources || []) {
    let src = item.src;
    if (item.type === 'font') src = catalog.fonts[item.name]?.src || src;
    const absolute = skillPath(src);
    if (!absolute || !existsSync(absolute)) {
      throw new Error(`recipe 资源不存在：${item.name} (${src})`);
    }
    const ext = path.extname(absolute) || (item.type === 'font' ? '.woff2' : '.png');
    const folder = item.type === 'font' ? 'fonts' : item.type === 'image' ? 'images' : 'data';
    const relative = `assets/${folder}/${item.name}${ext}`;
    if (!seen.has(item.name)) {
      copyAsset(absolute, path.join(dir, relative));
      resources.push({ type: item.type, name: item.name, src: relative });
      seen.add(item.name);
    }
  }
  return resources;
}

function installVideos({ dir, planned }) {
  const videos = [];
  planned.scenes.forEach((scene, index) => {
    if (!scene.params?.src) return;
    const source = String(scene.params.src);
    if (source.startsWith('pexels:') || /^https?:/i.test(source)) {
      throw new Error(`场景 ${index + 1} 的视频尚未本地化；请先运行 tt assets fetch，或把 params.src 改为本地文件`);
    }
    const absolute = path.isAbsolute(source) ? source : path.join(dir, source);
    if (!existsSync(absolute)) throw new Error(`视频素材不存在：${source}`);
    const name = `footage-${String(index + 1).padStart(2, '0')}`;
    const ext = path.extname(absolute) || '.mp4';
    const relative = `assets/video/${name}${ext}`;
    const destination = path.join(dir, relative);
    copyAsset(absolute, destination);
    videos.push({
      name,
      relative,
      sourceStart: Math.max(0, Number(scene.params.start) || 0),
    });
    scene.params.src = name;
  });
  return videos;
}

function installAudio({ dir, planned, resolved }) {
  const audio = [];
  const narrationDir = path.join(dir, 'assets', 'audio', 'narration');
  planned.scenes.forEach((scene, index) => {
    const result = resolved.scenes[index];
    if (!result?.file) return;
    const relative = `assets/audio/narration/scene-${String(index + 1).padStart(2, '0')}.mp3`;
    copyAsset(result.file, path.join(dir, relative));
    audio.push({
      src: relative,
      at: round3(scene.start + scene.speechStart),
      duration: round3(scene.speech || scene.duration),
      role: 'narration',
      volume: 1,
    });
  });

  if (resolved.bgm?.src) {
    const source = skillPath(resolved.bgm.src);
    if (source && existsSync(source)) {
      const relative = `assets/audio/bgm/${resolved.bgm.mood || 'score'}${path.extname(source)}`;
      copyAsset(source, path.join(dir, relative));
      audio.push({
        src: relative,
        at: 0,
        duration: round3(planned.duration),
        role: 'bgm',
        volume: resolved.bgm.volume ?? 0.12,
        fadeIn: resolved.bgm.fadeIn ?? 1.2,
        fadeOut: resolved.bgm.fadeOut ?? 2,
      });
    }
  }
  return audio;
}

function parseWav16(buffer) {
  let offset = 12;
  let fmt = null;
  let dataStart = 0;
  let dataSize = 0;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === 'fmt ') fmt = body;
    if (id === 'data') {
      dataStart = body;
      dataSize = size;
      break;
    }
    offset = body + size + (size % 2);
  }
  if (fmt == null || !dataSize) throw new Error('unsupported WAV');
  return {
    channels: buffer.readUInt16LE(fmt + 2),
    sampleRate: buffer.readUInt32LE(fmt + 4),
    bits: buffer.readUInt16LE(fmt + 14),
    dataStart,
    dataSize,
  };
}

function writeLoopedWav(source, destination, duration) {
  const buffer = readFileSync(source);
  const wav = parseWav16(buffer);
  if (wav.bits !== 16) throw new Error('keyboard loop must be 16-bit PCM WAV');
  const blockAlign = wav.channels * 2;
  const sourceFrames = Math.floor(wav.dataSize / blockAlign);
  const frames = Math.ceil(duration * wav.sampleRate);
  const dataSize = frames * blockAlign;
  const out = Buffer.alloc(44 + dataSize);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + dataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(wav.channels, 22);
  out.writeUInt32LE(wav.sampleRate, 24);
  out.writeUInt32LE(wav.sampleRate * blockAlign, 28);
  out.writeUInt16LE(blockAlign, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < frames; i += 1) {
    const sourceOffset = wav.dataStart + (i % sourceFrames) * blockAlign;
    buffer.copy(out, 44 + i * blockAlign, sourceOffset, sourceOffset + blockAlign);
  }
  ensureDir(destination);
  writeFileSync(destination, out);
}

function addNewsTypingSfx({ dir, entry, planned, audio }) {
  if (entry.id !== 'news-broadcast') return;
  const params = planned.scenes[0]?.params;
  if (!params?.content) return;
  const lines = String(params.content).split('\n').filter((line) => line.trim());
  const chars = lines.reduce((sum, line) => sum + [...line.replace(/^\*/, '')].length, 0);
  const duration = Math.max(1, chars / 10 + lines.length * 0.16 + 0.25);
  const source = skillPath('skill:assets/sfx/common-keyboard-loop.wav');
  const relative = 'assets/audio/sfx/typing.wav';
  writeLoopedWav(source, path.join(dir, relative), duration);
  const sfxEntry = entry.template.sfxTrack?.loop;
  audio.push({
    src: relative,
    at: 0.9,
    duration: round3(duration),
    role: 'sfx',
    volume: 0.6,
    ...(sfxEntry?.fadeOut ? { fadeOut: 0.06 } : {}),
  });
}

function installTimeline({ dir, planned, resolved, audio }) {
  addNewsTypingSfx({ dir, entry: resolved.entry, planned, audio });
  const cues = [];
  for (const [index, scene] of planned.scenes.entries()) {
    for (const cue of scene.cues || []) {
      cues.push({
        text: cue.text,
        start: round3(scene.start + cue.start),
        end: round3(scene.start + cue.end),
        chars: (cue.chars || []).map((ch) => ({
          text: ch.text,
          start: round3(scene.start + ch.start),
          end: round3(scene.start + ch.end),
        })),
      });
    }
    // Keep this loop explicit: narration audio is added separately above.
    void index;
  }
  writeJson(path.join(dir, 'timeline.json'), { audio, cues });
  return cues.length;
}

function writeFilmAndScenes({ dir, planned, total, videos, hasCues, resources, caption }) {
  const scenes = planned.scenes.map((scene, index) => ({
    start: round3(scene.start),
    duration: round3(scene.duration),
    sourceStart: videos[index]?.sourceStart ?? 0,
    params: scene.params || {},
    chapter: String(scene.params?.kicker || scene.params?.title || `Scene ${index + 1}`),
  }));
  const fonts = Object.fromEntries(resources.filter((r) => r.type === 'font').map((r) => [r.name, r.name]));
  const chapters = scenes.map((s) => ({ text: s.chapter, start: s.start, duration: s.duration }));

  writeFileSync(path.join(dir, 'scenes', 'recipe.ts'), `// Generated by ticktoon-skill. Edit recipe.json instead.\nimport { draw } from './recipe-template.ts';\nimport { TT } from './kit/index.ts';\n\nconst TOTAL = ${total};\nconst FONTS = ${JSON.stringify(fonts, null, 2)};\nTT.FONTS = FONTS;\nconst CHAPTERS = ${JSON.stringify(chapters, null, 2)};\nconst SCENES = ${JSON.stringify(scenes, null, 2)};\n\nexport function drawRecipe(): void {\n  const t = api.t;\n  for (const [index, scene] of SCENES.entries()) {\n    if (t < scene.start || t >= scene.start + scene.duration) continue;\n    const localT = t - scene.start;\n    const g: any = {\n      ctx,\n      W: api.W,\n      H: api.H,\n      t: localT,\n      sceneT: localT,\n      dur: scene.duration,\n      rect: { x: 0, y: 0, w: api.W, h: api.H },\n      fonts: FONTS,\n      api: {\n        img: (name: string) => api.image(name as any),\n        video: (name: string) => api.video(name as any, scene.sourceStart + localT),\n      },\n      film: { start: scene.start, duration: TOTAL, chapters: CHAPTERS },\n    };\n    draw(g, scene.params);\n    void index;\n  }\n}\n`);

  writeFileSync(path.join(dir, 'film.ts'), `import { drawRecipe } from './scenes/recipe.ts';\n${hasCues ? "import { drawCaptions } from './scenes/captions.ts';\n" : ''}\nexport function tick(frame: number): void {\n  drawRecipe();\n${hasCues ? '  drawCaptions();\n' : ''}}\n`);

  if (hasCues && caption?.style) {
    writeFileSync(path.join(dir, 'scenes', 'captions.ts'), captionRendererSource(caption));
  }
}

/** 把 spoken 色按同一色相调成「还没念到」的弱化色（alpha 0.55）。 */
function dimmedColor(color) {
  const hex = /^#([0-9a-f]{6})$/i.exec(String(color || ''));
  if (!hex) return 'rgba(255,255,255,0.55)';
  const value = parseInt(hex[1], 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},0.55)`;
}

/**
 * 生成 scenes/captions.ts。
 *
 * 字号 / 行距 / 位置 / 字色全部来自 recipe.json 的 captions 段（归一化后是 caption.metrics
 * 与 caption.options），生成器不再写死 46px 与 0.83H。仍是逐字上色（念过的亮、没念的暗），
 * 但按 maxWidth 折行：空格是允许被丢弃的断点，行内没有空格才逐字硬断——
 * 英文长句不会在单词中间断开，中文照旧按字排。
 */
function captionRendererSource(caption) {
  const metrics = caption.metrics || {};
  const options = caption.options || {};
  const size = Math.round(metrics.baseSize ?? 46);
  const sizeMul = options.size ?? 1;
  const lineMul = options.lineHeight ?? metrics.lineHeight ?? 1.24;
  const top = metrics.top ?? 0.83;
  const margin = metrics.margin ?? 0.055;
  // maxWidth <=1 是画宽比例，>1 是逻辑像素；不写就用安全区宽度（与 caption kit 一致）。
  const maxWidth = options.maxWidth ?? round3(1 - 2 * margin);
  const font = metrics.fontFamily || 'sans-400';
  const spoken = options.color || '#FFFFFF';
  return `// @ts-nocheck
// Generated by ticktoon-skill from recipe.json \`captions\`. Edit recipe.json instead.

// 字号 / 行距 / 位置 / 字色都来自 recipe.json，改文案不用动这里。
const SIZE = ${size};
const SIZE_MUL = ${sizeMul};
const LINE_MUL = ${lineMul};
const TOP = ${top};
const MAXW = ${maxWidth};
const FONT = ${JSON.stringify(font)};
const SPOKEN = ${JSON.stringify(spoken)};
const IDLE = ${JSON.stringify(dimmedColor(spoken))};

export function drawCaptions(): void {
  const cue = api.cues.find((c) => api.t >= c.start && api.t <= c.end);
  if (!cue || !cue.chars || cue.chars.length === 0) return;

  const size = Math.round(SIZE * SIZE_MUL);
  const maxWidth = MAXW <= 1 ? api.W * MAXW : MAXW;

  ctx.save();
  ctx.font = '400 ' + size + 'px "' + FONT + '", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // 逐字量宽：折行与绘制共用同一份宽度，换行点才不会和墨迹对不上。
  const chars = cue.chars.map((ch) => ({ text: ch.text, start: ch.start, w: ctx.measureText(ch.text).width }));

  // 折行：超宽时先回退到行内最后一个空格断开（西文不劈词），
  // 行内没有空格（中文、连续无空格串）才逐字硬断。
  const lines = [];
  let line = [];
  let width = 0;
  const flush = () => {
    if (!line.length) return;
    lines.push(line);
    line = [];
    width = 0;
  };
  const wrapAtSpace = () => {
    let cut = -1;
    for (let i = line.length - 1; i > 0; i -= 1) {
      if (/^\\s$/.test(line[i].text)) { cut = i; break; }
    }
    if (cut < 0) return false;
    const head = line.slice(0, cut);
    while (head.length && /^\\s$/.test(head[head.length - 1].text)) head.pop();
    // 行首只剩空格时推不出有意义的行，交给逐字硬断。
    if (!head.length) return false;
    const carry = line.slice(cut + 1);
    line = head;
    flush();
    line = carry;
    width = carry.reduce((sum, ch) => sum + ch.w, 0);
    return true;
  };
  for (const ch of chars) {
    if (ch.text === '\\n') { flush(); continue; }
    if (line.length && width + ch.w > maxWidth) {
      if (!wrapAtSpace()) flush();
    }
    line.push(ch);
    width += ch.w;
  }
  flush();

  // 单行时文字中心落在 TOP；多行以同一点为中心上下扩，
  // 越过底部进度条上沿就整体上移，别压住进度条。
  const lineHeight = size * LINE_MUL;
  const blockH = lines.length * lineHeight;
  let top = TOP * api.H - blockH / 2;
  const bottomLimit = api.H * 0.94;
  if (top + blockH > bottomLimit) top = bottomLimit - blockH;
  if (top < api.H * 0.45) top = api.H * 0.45;

  lines.forEach((row, li) => {
    const rowW = row.reduce((sum, ch) => sum + ch.w, 0);
    let x = api.W / 2 - rowW / 2;
    const y = top + li * lineHeight + lineHeight / 2;
    for (const ch of row) {
      ctx.fillStyle = api.t >= ch.start ? SPOKEN : IDLE;
      ctx.fillText(ch.text, x, y);
      x += ch.w;
    }
  });
  ctx.restore();
}
`;
}

function updateProjectConfig({ dir, format, total, resources }) {
  const file = path.join(dir, 'ticktoon.json');
  const config = JSON.parse(readFileSync(file, 'utf8'));
  config.width = format.w;
  config.height = format.h;
  config.fps = format.fps;
  config.duration = total;
  config.resources = resources;
  writeJson(file, config);
}

function pinExactEngine(dir) {
  // 版本来自本包 package.json 的 dependencies.ticktoon（见 platform/engine-spec.mjs），
  // 升级引擎只改一处；本地联调可用 TICKTOON_LOCAL_ENGINE=file:/path/to/engine 覆盖。
  const engineSpec = ENGINE_SPEC;
  const packageFile = path.join(dir, 'package.json');
  const pkg = JSON.parse(readFileSync(packageFile, 'utf8'));
  pkg.devDependencies ||= {};
  pkg.devDependencies.ticktoon = engineSpec;
  writeJson(packageFile, pkg);

  const lockFile = path.join(dir, 'package-lock.json');
  if (existsSync(lockFile)) {
    const lock = JSON.parse(readFileSync(lockFile, 'utf8'));
    if (lock.packages?.['']?.devDependencies) {
      lock.packages[''].devDependencies.ticktoon = engineSpec;
    }
    writeJson(lockFile, lock);
  }
}

export async function generateRecipeProject({ dir }) {
  const prepared = await prepareRecipeProject({ dir });
  const { entry, catalog, format, planned, resolved } = prepared;
  const total = round3(planned.duration);

  installKit(dir);
  installTemplate(dir, entry);
  const resources = installDeclaredResources({ dir, entry, catalog });
  const videos = installVideos({ dir, planned });
  for (const video of videos) {
    resources.push({ type: 'video', name: video.name, src: video.relative });
  }

  const audio = installAudio({ dir, planned, resolved });
  const cueCount = installTimeline({ dir, planned, resolved: { ...resolved, entry }, audio });
  writeFilmAndScenes({
    dir,
    planned,
    total,
    videos,
    hasCues: cueCount > 0,
    resources,
    // 字幕排版参数（字号 / 行距 / 位置 / 字色）来自 recipe.json 的 captions 段。
    caption: prepared.normalized.caption,
  });
  updateProjectConfig({ dir, format, total, resources });
  pinExactEngine(dir);

  // Refresh ticktoon.resources.d.ts and generated package scripts without
  // overwriting film.ts, scenes, ticktoon.json or timeline.json.
  await initProject(dir, { template: 'starter', install: false });

  return {
    id: entry.id,
    duration: total,
    scenes: planned.scenes.length,
    cues: cueCount,
    audio: audio.length,
    resources: resources.length,
  };
}
