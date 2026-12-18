/**
 * Ticktoon Skill 3.0 environment check.
 * Node 22+ and the pinned Ticktoon 3.0 package are required. Chrome is managed
 * by the Ticktoon CLI: shot/sheet/render use throwaway headless Chrome, and
 * workbench uses the shared host browser (or a private headless one with --no-open).
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasCredential, hasVolcTts } from './config.mjs';
import { ENGINE_SPEC } from '../platform/engine-spec.mjs';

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

const deps = ['ticktoon', 'ws', 'msedge-tts'];
// `ticktoon` exposes only the `import` condition, so `require.resolve` cannot
// see it; resolve through ESM to keep the --install shortcut working.
const missing = deps.filter((name) => {
  try {
    import.meta.resolve(name);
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
  // Same `import`-only exports: resolve the host entry through ESM, then walk
  // up to the engine's own package.json for its real installed version.
  const hostUrl = await import.meta.resolve('ticktoon/host');
  const pkgFile = path.resolve(path.dirname(fileURLToPath(hostUrl)), '../../package.json');
  const pkg = JSON.parse(readFileSync(pkgFile, 'utf8'));
  // A plain version spec (not a `file:` link) must match the installed engine
  // exactly; otherwise package.json and node_modules have drifted apart.
  const exact = /^\d/.test(ENGINE_SPEC) ? ENGINE_SPEC : null;
  const matches = exact ? pkg.version === exact : pkg.version.startsWith('3.');
  const detail = exact && !matches ? `${pkg.version}，期望 ${exact}` : pkg.version;
  check('ticktoon-version', matches, detail, `cd "${ROOT}" && npm install`);
} catch {
  // The dependency check already reports this.
}

check('tts', true, hasVolcTts() ? 'Volc configured; Edge fallback available' : 'Edge TTS available without Volc credentials');
check('pexels', true, hasCredential('PEXELS_API_KEY') ? 'API key configured' : '未配置；仅本地视频可用（可选）');
check('chrome', true, '由 Ticktoon CLI 自动管理：截图/导出用一次性无头 Chrome，工作台用宿主浏览器或 --no-open');

if (asJson) {
  const ok = results.every((item) => item.ok);
  console.log(JSON.stringify({ ok, results }, null, 2));
  if (!ok) process.exitCode = 1;
} else if (results.some((item) => !item.ok)) {
  process.exitCode = 1;
}
