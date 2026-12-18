/**
 * Project creation for ordinary films and deterministic params recipes.
 */
import path from 'node:path';
import { initProject } from 'ticktoon/host';
import {
  generateRecipeProject,
  recipeExampleDocument,
  writeJson,
} from './recipe3.mjs';

export async function scaffoldFilmProject(dir) {
  const result = await initProject(dir, { template: 'starter', install: true });
  return {
    mode: 'film',
    dir,
    target: path.join(dir, 'film.ts'),
    result,
  };
}

export async function newProject({ dir, recipe = null, catalog, generate = true }) {
  if (!recipe) return scaffoldFilmProject(dir);

  const entry = catalog.recipes.get(recipe);
  if (!entry || entry.mode !== 'params') {
    throw new Error(`未知 recipe "${recipe}"；可用：${[...catalog.recipes.keys()].join(' / ')}`);
  }

  const scaffold = await scaffoldFilmProject(dir);
  const doc = recipeExampleDocument(entry);
  writeJson(path.join(dir, 'recipe.json'), doc);
  if (!generate) {
    return {
      ...scaffold,
      mode: 'recipe-draft',
      target: path.join(dir, 'recipe.json'),
    };
  }
  const generated = await generateRecipeProject({ dir });
  return {
    ...scaffold,
    ...generated,
    mode: 'recipe',
    target: path.join(dir, 'recipe.json'),
  };
}
