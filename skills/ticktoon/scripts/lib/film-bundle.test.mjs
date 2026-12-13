/**
 * 多文件拼装的契约。
 *
 * 这些断言针对的不是"代码能跑"，而是三个容易静默出错的点：行号表准不准、
 * key 前缀有没有加上、非入口文件的语句有没有被拦住。
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { bundleFilm, locate, locateInStack, BODY_LINE_OFFSET } from '../../platform/compile/film-bundle.mjs';

const apiStub = (log = { keys: [] }) => ({
  t: 0.5,
  frame: 15,
  W: 100,
  H: 50,
  rng: (id) => {
    log.keys.push(['rng', id]);
    return () => 0.5;
  },
  cache: (id, create) => {
    log.keys.push(['cache', id]);
    return create();
  },
  three: (id) => {
    log.keys.push(['three', id]);
    return { draw() {} };
  },
});

const run = (code, log) => new Function('ctx', 'api', 'audio', code)({}, apiStub(log), null);

test('入口排最后，其余按字典序；行号表能翻回文件', () => {
  const files = [
    { path: 'tick.mjs', source: 'drawB(ctx);\ndrawA(ctx);\n' },
    { path: 'layers/b.mjs', source: 'function drawB(ctx) {\n  ctx.fillRect(0, 0, 1, 1);\n}\n' },
    { path: './layers/a.mjs', source: 'function drawA(ctx) {\n  ctx.fillRect(0, 0, 1, 1);\n}\n' },
  ];
  const result = bundleFilm(files);
  assert.equal(result.ok, true, JSON.stringify(result.bag.errors));
  assert.deepEqual(result.order, ['layers/a.mjs', 'layers/b.mjs', 'tick.mjs']);

  for (const entry of result.offsets) {
    const source = files.find((file) => file.path.replace(/^\.\//, '') === entry.file).source;
    assert.equal(entry.lines, source.split('\n').length - (source.endsWith('\n') ? 1 : 0));
  }

  const lines = result.code.split('\n');
  for (const entry of result.offsets) {
    const first = lines[entry.startLine - 1];
    assert.ok(first.trim().startsWith('function') || first.trim().startsWith('draw'), `${entry.file} 首行错位：${first}`);
  }
});

test('key 按文件名加前缀，且重复拼装不会叠加前缀', () => {
  const log = { keys: [] };
  const files = [
    { path: 'layers/set.mjs', source: 'function drawSet(ctx) {\n  api.three(\'sky\').draw(ctx);\n  api.rng(\'dust\');\n}\n' },
    { path: 'tick.mjs', source: 'drawSet(ctx);\n' },
  ];
  const result = bundleFilm(files);
  assert.equal(result.ok, true, JSON.stringify(result.bag.errors));
  run(result.code, log);
  assert.deepEqual(log.keys, [['three', 'layers/set.mjs:sky'], ['rng', 'layers/set.mjs:dust']]);

  const again = bundleFilm([{ path: 'tick.mjs', source: "api.three('tick.mjs:sky');\n" }]);
  assert.equal(again.ok, true, JSON.stringify(again.bag.errors));
  assert.equal(again.code.includes('tick.mjs:tick.mjs:'), false);
});

test('非入口文件里的表达式语句被拦下', () => {
  const files = [
    { path: 'layers/set.mjs', source: 'let n = 0;\nn += 1;\nfunction drawSet() {}\n' },
    { path: 'tick.mjs', source: 'drawSet();\n' },
  ];
  const result = bundleFilm(files);
  assert.equal(result.ok, false);
  const error = result.bag.errors.find((item) => item.code === 'FILM_NOT_DECLARATION');
  assert.ok(error, '应报 FILM_NOT_DECLARATION');
  assert.equal(error.path, 'layers/set.mjs:2');
});

test('入口允许任意语句', () => {
  const files = [{ path: 'tick.mjs', source: 'if (api.t > 0) {\n  ctx.fillRect(0, 0, 1, 1);\n}\n' }];
  const result = bundleFilm(files);
  assert.equal(result.ok, true, JSON.stringify(result.bag.errors));
});

test('跨文件顶层重名被拦下，两个文件都报出来', () => {
  const files = [
    { path: 'layers/a.mjs', source: 'function draw() {}\n' },
    { path: 'layers/b.mjs', source: 'function draw() {}\n' },
    { path: 'tick.mjs', source: 'draw();\n' },
  ];
  const result = bundleFilm(files);
  assert.equal(result.ok, false);
  const error = result.bag.errors.find((item) => item.code === 'FILM_DUP_BINDING');
  assert.ok(error);
  assert.equal(error.path, 'layers/b.mjs');
  assert.match(error.msg, /layers\/a\.mjs/);
});

test('占用引擎形参名被拦下', () => {
  const files = [{ path: 'tick.mjs', source: 'const api = 1;\n' }];
  const result = bundleFilm(files);
  assert.equal(result.ok, false);
  assert.ok(result.bag.errors.some((item) => item.code === 'FILM_RESERVED_BINDING'));
});

test('import / export 被删除，且源文件行数不变', () => {
  const source = [
    "import x from './x.mjs';",
    'export function draw(ctx) {',
    '  ctx.fillRect(0, 0, 1, 1);',
    '}',
    'export const W = 10;',
    '',
  ].join('\n');
  const result = bundleFilm([{ path: 'layers/a.mjs', source }, { path: 'tick.mjs', source: 'draw(ctx);\n' }]);
  assert.equal(result.code.includes('import '), false);
  assert.equal(result.code.includes('export '), false);
  assert.equal(result.code.includes('function draw(ctx)'), true);
  assert.equal(result.bag.errors.some((item) => item.code === 'FILM_IMPORT'), true);

  const entry = result.offsets.find((item) => item.file === 'layers/a.mjs');
  assert.equal(entry.lines, 5);
});

test('key 不是字面量时拦下', () => {
  const files = [{ path: 'tick.mjs', source: "api.rng('a' + api.t);\n" }];
  const result = bundleFilm(files);
  assert.equal(result.ok, false);
  assert.ok(result.bag.errors.some((item) => item.code === 'FILM_KEY_NOT_LITERAL'));
});

test('缺入口时报错', () => {
  const result = bundleFilm([{ path: 'layers/a.mjs', source: 'function a() {}\n' }]);
  assert.equal(result.ok, false);
  assert.ok(result.bag.errors.some((item) => item.code === 'FILM_NO_ENTRY'));
});

test('产物能真的跑，且报错行号能翻回源文件', () => {
  const files = [
    {
      path: 'layers/set.mjs',
      source: ['function drawSet(ctx, t) {', "  api.three('sky').draw(ctx);", '  throw new Error(\'boom\');', '}', ''].join('\n'),
    },
    { path: 'tick.mjs', source: 'drawSet(ctx, api.t);\n' },
  ];
  const result = bundleFilm(files);
  assert.equal(result.ok, true, JSON.stringify(result.bag.errors));

  const fn = new Function('ctx', 'api', 'audio', result.code);
  let stack = '';
  try {
    fn({}, apiStub({ keys: [] }), null);
  } catch (error) {
    stack = error.stack;
  }
  const match = /<anonymous>:(\d+):(\d+)/.exec(stack);
  assert.ok(match, `栈里应有行号：${stack}`);
  const reported = Number(match[1]);

  const expected = locate(result.offsets, result.offsets[0].startLine + 2);
  assert.deepEqual(expected, { file: 'layers/set.mjs', line: 3 });
  assert.deepEqual(locateInStack(result.offsets, reported), { file: 'layers/set.mjs', line: 3 });
  assert.equal(BODY_LINE_OFFSET, 2);
});

test('产物落盘：code 与行号表同名可查', async () => {
  const { mkdtempSync, readFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const { writeBundle } = await import('../../platform/compile/film-bundle.mjs');

  const result = bundleFilm([
    { path: 'layers/set.mjs', source: 'function drawSet() {}\n' },
    { path: 'tick.mjs', source: 'drawSet();\n' },
  ]);
  const dir = mkdtempSync(path.join(tmpdir(), 'ticktoon-bundle-'));
  try {
    const written = writeBundle(dir, result);
    assert.equal(readFileSync(written.codeFile, 'utf8'), result.code);
    const table = JSON.parse(readFileSync(written.offsetsFile, 'utf8'));
    assert.equal(table.entry, 'tick.mjs');
    assert.deepEqual(table.offsets, result.offsets);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('异常沿 cause 链翻回源文件（引擎会把原始栈包进 cause）', async () => {
  const { locateError } = await import('../../platform/compile/film-bundle.mjs');
  const result = bundleFilm([
    { path: 'layers/set.mjs', source: 'function drawSet() {}\n' },
    { path: 'tick.mjs', source: 'drawSet();\n' },
  ]);

  const target = result.offsets.find((item) => item.file === 'layers/set.mjs');
  const bodyLine = target.startLine;
  const reported = bodyLine + 2;

  const inner = new Error('boom');
  inner.stack = ['Error: boom', `    at eval (eval at <anonymous> (file:///x.mjs:1:1), <anonymous>:${reported}:7)`, '    at x (file:///x.mjs:3:1)'].join('\n');
  const wrapped = new Error('[ticktoon v3.0] Frame evaluation failed: boom');
  wrapped.stack = ['Error: [ticktoon v3.0] ...', '    at asTicktoonError (file:///engine.js:27:12)'].join('\n');
  wrapped.cause = inner;

  assert.deepEqual(locateError(result.offsets, wrapped), {
    file: 'layers/set.mjs',
    line: 1,
    reportedLine: reported,
    causeDepth: 1,
  });
  assert.equal(locateError(result.offsets, new Error('no frames')), null);
});
