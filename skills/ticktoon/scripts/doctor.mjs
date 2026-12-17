/**
 * Ticktoon Skill 3.0 environment check.
 * Node 22+ and the pinned Ticktoon 3.0 package are required. Chrome is managed
 * by the Ticktoon CLI on first workbench/sheet/render command.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasCredential, hasVolcTts } from './config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const asJson = process.argv.includes('--json');
const shouldInstall = process.argv.includes('--install');
const results = [];

function check(name, ok, detail, fix) {
  results.push({ name, ok, detail, fix: ok ? undefined : fix });
  if (!asJson) {
    console.log(`${ok ? '✅' : '❌'} ${name}${detail ? `: ${detail}` : ''}`);
    if (!ok && fix) console.log(`   Fix: ${fix}`);
  }
}

const nodeMajor = Number(process.versions.node.split('.')[0]);
check('node', nodeMajor >= 22, process.version, '安装 Node 22 或更新版本');

const require = createRequire(import.meta.url);
const deps = ['ticktoon', 'ws', 'msedge-tts'];
const missing = deps.filter((name) => {
  try {
    require.resolve(name);
    return false;
  } catch {
    return true;
  }
});

if (shouldInstall && missing.length) {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const result = spawnSync(npm, ['install', '--no-audit', '--no-fund'], {
    cwd: ROOT,
    stdio: asJson ? 'pipe' : 'inherit',
    encoding: 'utf8',
    shell: true,
    windowsHide: true,
  });
  if (result.status !== 0) {
    check('npm-install', false, result.error?.message || `exit ${result.status}`, `cd "${ROOT}" && npm install`);
  }
}

for (const name of deps) {
  try {
    await import(name);
    check(`dependency:${name}`, true);
  } catch {
    check(`dependency:${name}`, false, '无法加载', `cd "${ROOT}" && npm install`);
  }
}

try {
  const hostEntry = require.resolve('ticktoon/host');
  const pkg = JSON.parse(readFileSync(path.resolve(path.dirname(hostEntry), '../../package.json'), 'utf8'));
  check('ticktoon-version', pkg.version.startsWith('3.'), pkg.version, `cd "${ROOT}" && npm install --save-exact ticktoon@3.0.0`);
} catch {
  // The dependency check already reports this.
}

check('tts', true, hasVolcTts() ? 'Volc configured; Edge fallback available' : 'Edge TTS available without Volc credentials');
check('pexels', true, hasCredential('PEXELS_API_KEY') ? 'API key configured' : '未配置；仅本地视频可用（可选）');
check('chrome', true, '由 Ticktoon CLI 在首次预览/截图/导出时启动');

if (asJson) {
  const ok = results.every((item) => item.ok);
  console.log(JSON.stringify({ ok, results }, null, 2));
  if (!ok) process.exitCode = 1;
} else if (results.some((item) => !item.ok)) {
  process.exitCode = 1;
}
