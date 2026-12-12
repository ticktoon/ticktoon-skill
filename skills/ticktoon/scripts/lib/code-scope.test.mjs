import test from 'node:test';
import assert from 'node:assert/strict';
import { scanSceneScope } from '../../platform/compile/code-scope.mjs';

test('reports an undefined code helper with source line', () => {
  const errors = scanSceneScope({
    code: ['const x = 1;', 'const y = p(0.5);'].join('\n'),
  });
  assert.equal(errors.length, 1);
  assert.deepEqual(
    { name: errors[0].name, source: errors[0].source, line: errors[0].line },
    { name: 'p', source: 'code', line: 2 },
  );
});

test('allows setup variables captured by code', () => {
  const errors = scanSceneScope({
    setup: 'const rain = Array.from({ length: 2 }, () => ({ x: 1 }));',
    code: 'ctx.fillRect(rain[0].x, 0, 10, 10);',
  });
  assert.deepEqual(errors, []);
});

test('reports undefined setup variables separately', () => {
  const errors = scanSceneScope({
    setup: 'const mesh = new api.THREE.Mesh(geometry, material);',
    code: 'mesh.rotation.y = api.t;',
  });
  assert.equal(errors.length, 2);
  assert.ok(errors.every((error) => error.source === 'setup'));
  assert.deepEqual(errors.map((error) => error.name), ['geometry', 'material']);
});

test('reports duplicate setup declarations as syntax errors', () => {
  const errors = scanSceneScope({
    setup: 'const curvePositions = 1;\nconst curvePositions = 2;',
    code: 'ctx.fillRect(0, 0, W, H);',
  });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, 'CODE_SYNTAX_ERROR');
  assert.deepEqual(
    { source: errors[0].source, line: errors[0].line },
    { source: 'setup', line: 2 },
  );
  assert.match(errors[0].message, /already been declared/);
});

test('reports code syntax errors with source line', () => {
  const errors = scanSceneScope({ code: 'const x = ;' });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, 'CODE_SYNTAX_ERROR');
  assert.deepEqual(
    { source: errors[0].source, line: errors[0].line },
    { source: 'code', line: 1 },
  );
});

test('accepts platform and standard globals', () => {
  const errors = scanSceneScope({
    setup: 'const rand = api.rng();',
    code: [
      'const x = Math.sin(api.t) * W;',
      'TT.text(ctx, String(x), 10, 20, 30, { fontKey: "sans-400" });',
      'console.log(FONTS, RULES, FILM, CAPTIONS, H, T, rand());',
    ].join('\n'),
  });
  assert.deepEqual(errors, []);
});
