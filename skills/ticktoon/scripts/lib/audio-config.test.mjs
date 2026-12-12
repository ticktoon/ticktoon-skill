import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAudio } from '../../platform/compile/recipe.mjs';

function errors(audio) {
  const list = [];
  validateAudio(audio, (code, path, message) => list.push({ code, path, message }));
  return list;
}

test('audio accepts inline score, sounds and synthesis space data', () => {
  const list = errors({
    generator: 'score',
    bpm: 120,
    score: { key: 'D minor', parts: [{ synth: 'kick', pattern: 'x-------' }] },
    sounds: { whoosh: { use: 'swish', dur: 0.4 } },
    space: { size: 0.4, mix: 0.2 },
  });
  assert.deepEqual(list, []);
});

test('legacy preset-name audio fields are rejected', () => {
  const list = errors({ generator: 'score', scorePreset: 'blackgold', soundPreset: 'blackgold' });
  assert.ok(list.some((error) => error.code === 'RECIPE_AUDIO_KEY_UNKNOWN' && error.path.includes('scorePreset')));
  assert.ok(list.some((error) => error.code === 'RECIPE_AUDIO_KEY_UNKNOWN' && error.path.includes('soundPreset')));
});
