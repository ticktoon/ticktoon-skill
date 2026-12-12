/**
 * Generative audio adapter: Ticktoon plan → upstream DSP → cached WAV events.
 *
 * score mode: music.mjs renders one accompaniment track (music + effects + voice duck).
 * bgm mode: bgm.mjs renders a music bed, sound.mjs renders a separate effects track.
 * No input audio assets and no manifest entries are involved.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { compose, writeWav as writeBgmWav } from './upstream/bgm.mjs';
import { renderPlan, writeWav as writeMusicWav } from './upstream/music.mjs';
import { renderSfx } from './upstream/sound.mjs';

const ADAPTER_VERSION = 5;
process.env.BV_LANG ||= 'zh';

// 总线：先把整体推到目标 RMS，再软限幅，最后归一到 -0.7 dBFS
function master(L, R) {
  const n = L.length;
  let sum = 0;
  let peak = 0;
  for (let i = 0; i < n; i += 1) {
    sum += L[i] * L[i] + R[i] * R[i];
    const a = Math.abs(L[i]);
    const b = Math.abs(R[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const rms = Math.sqrt(sum / (2 * n));
  const g = Math.min(5, Math.max(1, 0.09 / Math.max(rms, 1e-5)));
  let p2 = 0;
  for (let i = 0; i < n; i += 1) {
    L[i] = Math.tanh(L[i] * g * 1.06);
    R[i] = Math.tanh(R[i] * g * 1.06);
    const a = Math.abs(L[i]);
    const b = Math.abs(R[i]);
    if (a > p2) p2 = a;
    if (b > p2) p2 = b;
  }
  const g2 = 0.80 / Math.max(p2, 1e-6);
  for (let i = 0; i < n; i += 1) {
    L[i] *= g2;
    R[i] *= g2;
  }
  return { rms, peak, gain: g * g2 };
}

function narrationLines(planned) {
  const lines = [];
  for (const scene of planned.scenes) {
    for (const cue of scene.cues || []) {
      if (!(cue.end > cue.start)) continue;
      lines.push({ start: scene.start + cue.start, end: scene.start + cue.end, silence: false });
    }
  }
  return lines.sort((a, b) => a.start - b.start);
}

function sceneEnergy(scene) {
  return Number.isFinite(scene.audio?.energy) ? scene.audio.energy : 2;
}

function audioPlan(recipe, planned, emitted, resolved) {
  const audio = recipe?.audio || {};
  const duration = planned.duration;
  const sections = planned.scenes.map((scene) => ({
    at: scene.start,
    energy: sceneEnergy(scene),
    name: scene.note || scene.id,
    hit: scene.audio?.hit === true,
  }));
  if (!sections.length) sections.push({ at: 0, energy: 2, name: 'main' });
  const moments = [];
  for (const scene of planned.scenes) {
    if (scene.transition) moments.push({ kind: 'cut', t: scene.start + scene.duration });
  }
  const sfx = [];
  for (const scene of emitted) {
    const events = scene.meta?.sfx?.sfxEvents || [];
    for (const event of events) {
      if (!event.type) continue;
      if (event.type === 'impact') moments.push({ kind: 'hit', t: scene.start + event.at });
      sfx.push({
        t: scene.start + event.at,
        type: event.type,
        gain: event.gain ?? 1,
        ...(event.dur !== undefined ? { dur: event.dur } : {}),
        ...(event.dir !== undefined ? { dir: event.dir } : {}),
        ...(event.size !== undefined ? { size: event.size } : {}),
        ...(event.pan !== undefined ? { pan: event.pan } : {}),
        ...(event.keep !== undefined ? { keep: event.keep } : {}),
        ...(event.cut !== undefined ? { cut: event.cut } : {}),
        ...(event.params && typeof event.params === 'object' ? event.params : {}),
      });
    }
  }
  const seed = audio.seed || planned.storyboard?.meta?.title || recipe.id;
  const voice = {
    lines: narrationLines(planned),
    rms: audio.voiceRms ?? 0.07,
    duckDb: audio.duckDb ?? 8,
    gapDb: audio.gapDb ?? 11,
  };
  return {
    duration,
    bpm: audio.bpm ?? audio.score?.bpm ?? 120,
    offset: audio.offset ?? 0.5,
    music: { seed },
    sections,
    moments,
    sfx,
    logoAt: null,
    voice,
    chapters: planned.scenes.map((scene) => ({ start: scene.start, end: scene.start + scene.duration })),
  };
}

function keyOf(mode, recipe, plan) {
  const audio = recipe.audio || {};
  return createHash('sha256').update(JSON.stringify({
    version: ADAPTER_VERSION, mode, audio, plan,
  })).digest('hex').slice(0, 16);
}

function soundPalette(audio) {
  return {
    space: audio.space,
    ambience: audio.ambience,
    vary: audio.vary,
    sounds: audio.sounds || {},
    hit: audio.hit ?? null,
    rise: audio.rise ?? null,
    logo: audio.logo ?? null,
  };
}

function event(src, duration, role) {
  return { src, at: 0, duration, role, volume: 1, fadeIn: 0, fadeOut: 0 };
}

/** Returns null for recipes that still use static assets. */
export async function generateProjectAudio({ recipe, planned, emitted, audioDir }) {
  const audio = recipe?.audio || {};
  const mode = audio.generator || null;
  if (mode && !['score', 'bgm'].includes(mode)) throw new Error(`未知音频生成器 "${mode}"（可用 score / bgm）`);
  const plan = audioPlan(recipe, planned, emitted);
  if (!mode && plan.sfx.length === 0) return null;
  const key = keyOf(mode || 'sfx', recipe, plan);
  const seed = Number.parseInt(key.slice(0, 8), 16);
  mkdirSync(audioDir, { recursive: true });

  if (mode === 'score') {
    if (!audio.score || !Array.isArray(audio.score.parts) || audio.score.parts.length === 0) {
      throw new Error('audio.score.parts 必须显式提供；不再有 chronicle 默认配乐');
    }
    const filename = `accompaniment-${key}.wav`;
    const file = path.join(audioDir, filename);
    const src = `job:audio/${filename}`;
    if (existsSync(file)) return { events: [event(src, plan.duration, 'bgm')], info: { cached: true, mode } };
    const score = { ...audio.score, bpm: audio.score.bpm ?? plan.bpm };
    const rendered = renderPlan(plan, { score, palette: soundPalette(audio), voice: plan.voice });
    master(rendered.L, rendered.R);
    writeMusicWav(file, rendered.L, rendered.R);
    return {
      events: [event(src, plan.duration, 'bgm')],
      info: { cached: false, mode, ...rendered.info },
    };
  }

  if (!mode) {
    const filename = `effects-${key}.wav`;
    const file = path.join(audioDir, filename);
    const src = `job:audio/${filename}`;
    const cached = existsSync(file);
    if (!cached) {
      const rendered = renderSfx(plan, soundPalette(audio), plan.duration, seed);
      master(rendered.L, rendered.R);
      writeMusicWav(file, rendered.L, rendered.R);
    }
    return { events: [event(src, plan.duration, 'sfx')], info: { cached, mode: 'sfx' } };
  }

  if (!audio.style) throw new Error('bgm 模式必须显式提供 audio.style');
  const filename = `bgm-${key}.wav`;
  const file = path.join(audioDir, filename);
  const src = `job:audio/${filename}`;
  const events = [];
  let cached = existsSync(file);
  if (!cached) {
    const rendered = compose({
      style: audio.style,
      duration: plan.duration,
      lines: plan.voice.lines,
      chapters: plan.chapters,
      voiceRms: plan.voice.rms,
      seed: plan.music.seed,
      gapDb: plan.voice.gapDb,
      duckDb: plan.voice.duckDb,
      volume: audio.level ?? 1,
    });
    writeBgmWav(file, rendered.L, rendered.R);
  }
  events.push(event(src, plan.duration, 'bgm'));

  const effectName = `effects-${key}.wav`;
  const effectFile = path.join(audioDir, effectName);
  const effectSrc = `job:audio/${effectName}`;
  if (!existsSync(effectFile)) {
    const palette = soundPalette(audio);
    const rendered = renderSfx(plan, palette, plan.duration, seed);
    master(rendered.L, rendered.R);
    writeMusicWav(effectFile, rendered.L, rendered.R);
    cached = false;
  }
  events.push(event(effectSrc, plan.duration, 'sfx'));
  return { events, info: { cached, mode, style: audio.style } };
}
