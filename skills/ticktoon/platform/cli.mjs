#!/usr/bin/env node
/**
 * Thin CLI for Ticktoon Skill 3.0.
 *
 * Ordinary films use the Ticktoon 3.0 CLI directly. This wrapper only handles
 * project creation, deterministic params recipes, and recipe asset fetching.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog } from './compile/schema.mjs';
import { newProject } from './project/new.mjs';
import { generateRecipeProject } from './project/recipe3.mjs';
import { recipeShowView } from './project/recipe-view.mjs';
import { fetchProjectAssets } from '../scripts/providers/asset-fetch.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const command = argv[0];
const rest = argv.slice(1);
const json = rest.includes('--json');

function hasFlag(name) {
  return rest.includes(`--${name}`);
}

function flagValue(name, fallback = null) {
  const index = rest.indexOf(`--${name}`);
  return index >= 0 && rest[index + 1] && !rest[index + 1].startsWith('--')
    ? rest[index + 1]
    : fallback;
}

function positional() {
  const values = [];
  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i].startsWith('--')) {
      const takesValue = ['dir', 'project', 'provider', 'orientation', 'voice'].includes(rest[i].slice(2));
      if (takesValue) i += 1;
      continue;
    }
    values.push(rest[i]);
  }
  return values;
}

function printConditions(label, items) {
  if (!items?.length) return;
  const indent = ' '.repeat(label.length + 2);
  items.forEach((item, index) => {
    console.log(`  ${index === 0 ? label.padEnd(label.length + 2) : indent}${item}`);
  });
}

function cmdRecipeList() {
  const catalog = loadCatalog(ROOT);
  const rows = [...catalog.recipes.values()]
    .filter((recipe) => recipe.listed !== false)
    .map((recipe) => ({
      id: recipe.id,
      name: recipe.name,
      keywords: recipe.keywords || [],
      when: recipe.when || [],
      notWhen: recipe.notWhen || [],
    }));
  if (json) {
    console.log(JSON.stringify(rows, null, 2));
    return;
  }
  for (const row of rows) {
    console.log(`${row.id.padEnd(20)} ${(row.name || '').padEnd(10)} ${row.keywords.join(' / ')}`.trimEnd());
    printConditions('when', row.when);
    printConditions('not', row.notWhen);
  }
}

function cmdRecipeShow() {
  const id = positional()[1];
  const catalog = loadCatalog(ROOT);
  const recipe = id ? catalog.recipes.get(id) : null;
  if (!recipe) {
    throw new Error(`未知 recipe "${id ?? ''}"；可用：${[...catalog.recipes.keys()].join(' / ')}`);
  }
  const view = recipeShowView(recipe, { dev: hasFlag('dev') });
  if (json) {
    console.log(JSON.stringify(view, null, 2));
    return;
  }
  console.log(`\n  ${view.id}  ${view.name || ''}`);
  console.log(`  mode     ${view.mode}`);
  if (view.keywords.length) console.log(`  keywords ${view.keywords.join(' / ')}`);
  printConditions('when', view.when);
  printConditions('not', view.notWhen);
  for (const [label, value] of [
    ['params', view.params],
    ['captions', view.captions],
    ['audio', view.audio],
    ['pacing', view.pacing],
  ]) {
    if (!value) continue;
    console.log(`\n  ${label}`);
    console.log(JSON.stringify(value, null, 2).split('\n').map((line) => `    ${line}`).join('\n'));
  }
}

async function cmdNew() {
  const target = positional()[0];
  if (!target) throw new Error('用法：tt new <目录> [--recipe <id>] [--no-generate]');
  const recipe = flagValue('recipe');
  const catalog = loadCatalog(ROOT);
  const result = await newProject({
    dir: path.resolve(target),
    recipe,
    catalog,
    generate: !hasFlag('no-generate'),
  });

  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (result.mode === 'film') {
    console.log(`已创建 Ticktoon 3.0 项目 ${result.dir}`);
    console.log('下一步：先读契约 node_modules/ticktoon/docs/AGENTS.md，再编辑 film.ts / scenes/');
    console.log(`检查：cd ${target} && npm run check`);
    console.log(`预览：cd ${target} && npx ticktoon workbench`);
    return;
  }
  if (result.mode === 'recipe-draft') {
    console.log(`已创建 recipe 参数文件 ${result.target}`);
    console.log('准备好本地素材后运行 tt generate --dir <项目>');
    return;
  }
  console.log(`已生成 ${result.id}：${result.scenes} 场 / ${result.duration}s / ${result.cues} 条字幕`);
  console.log('修改 recipe.json 后运行 tt generate --dir <项目> 可重新生成');
  console.log(`检查：cd ${target} && npm run check`);
  console.log(`预览：cd ${target} && npx ticktoon workbench`);
}

async function cmdGenerate() {
  const dir = path.resolve(flagValue('dir', '.'));
  const result = await generateRecipeProject({ dir });
  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(`已生成 ${result.id}：${result.scenes} 场 / ${result.duration}s`);
  console.log(`资源 ${result.resources} 项，音频事件 ${result.audio} 条，字幕 ${result.cues} 条`);
  console.log(`下一步：cd ${dir} && npm run check`);
}

async function cmdAssetsFetch() {
  const projectDir = path.resolve(flagValue('project', flagValue('dir', '.')));
  const result = await fetchProjectAssets({
    projectDir,
    provider: flagValue('provider', 'pexels'),
    orientation: flagValue('orientation', 'landscape'),
    log: json ? () => {} : (line) => console.log(line),
  });
  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(`素材获取完成：下载 ${result.downloads}，缓存命中 ${result.cacheHits}`);
  if (result.recipePath) console.log(`recipe 已更新：${result.recipePath}`);
  console.log('下一步：tt generate --dir <项目>');
}

function usage() {
  console.log(`tt — Ticktoon Skill 3.0

  tt new <目录> [--recipe <id>] [--no-generate]
  tt generate [--dir <项目>] [--json]
  tt recipe list [--json]
  tt recipe show <id> [--dev] [--json]
  tt assets fetch [--dir <项目>] [--provider pexels] [--orientation landscape]

普通影片创建后，在项目中使用 npm run check，以及 npx ticktoon reload / sheet / workbench / render。`);
}

try {
  if (!command || command === 'help' || command === '--help') {
    usage();
  } else if (command === 'new') {
    await cmdNew();
  } else if (command === 'generate') {
    await cmdGenerate();
  } else if (command === 'recipe' && rest[0] === 'list') {
    cmdRecipeList();
  } else if (command === 'recipe' && rest[0] === 'show') {
    cmdRecipeShow();
  } else if (command === 'assets' && rest[0] === 'fetch') {
    await cmdAssetsFetch();
  } else {
    usage();
    process.exitCode = 1;
  }
} catch (error) {
  console.error(`✗ ${error?.stack && process.env.TT_DEBUG ? error.stack : error.message}`);
  process.exitCode = 1;
}
