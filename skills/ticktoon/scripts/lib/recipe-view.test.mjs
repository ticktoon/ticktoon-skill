import test from 'node:test';
import assert from 'node:assert/strict';
import { recipeShowView } from '../../platform/project/recipe-view.mjs';

const recipe = {
  id: 'bar-race',
  mode: 'params',
  name: 'Bar race',
  keywords: ['chart'],
  when: ['ranking'],
  notWhen: ['story'],
  rules: { safeMargin: 0.06 },
  captions: null,
  audio: null,
  pacing: null,
  template: {
    draw: 'template.js',
    params: { title: { type: 'string' } },
    resources: [],
    needs: { three: false },
    defaultSfx: 'common-pop',
  },
};

test('author recipe view exposes params but not compiler internals', () => {
  const view = recipeShowView(recipe);
  assert.deepEqual(view.params, { title: { type: 'string' } });
  assert.equal('rules' in view, false);
  assert.equal('template' in view, false);
  assert.equal('abi' in view, false);
});

test('dev recipe view retains full maintenance contract', () => {
  const view = recipeShowView(recipe, { dev: true });
  assert.equal(view.rules.safeMargin, 0.06);
  assert.equal(view.template.draw, 'template.js');
  assert.equal(view.template.needs.three, false);
});
