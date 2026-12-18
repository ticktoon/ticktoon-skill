import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from '../../platform/compile/schema.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('the catalog contains only deterministic params recipes', () => {
  const catalog = loadCatalog(ROOT);
  const ids = [...catalog.recipes.keys()].sort();
  assert.deepEqual(ids, ['bar-race', 'footage', 'news-broadcast']);
  for (const recipe of catalog.recipes.values()) {
    assert.equal(recipe.mode, 'params');
    assert.deepEqual(recipe.recipeErrors, []);
    const example = path.join(recipe.dir, 'recipe.example.json');
    assert.ok(existsSync(example), `${recipe.id} missing recipe.example.json`);
    const doc = JSON.parse(readFileSync(example, 'utf8'));
    assert.equal(doc.id, recipe.id);
    assert.equal(doc.schemaVersion, 1);
    assert.ok(doc.scenes.length > 0);
    for (const scene of doc.scenes) {
      assert.ok(scene.params && typeof scene.params === 'object');
      assert.equal(scene.code, undefined);
      assert.equal(scene.setup, undefined);
    }
  }
});
