/**
 * 轻量 no-undef 检查：只分析 setup + code 的共享作用域，不做类型或风格检查。
 * 用 acorn 生成 ESTree AST，eslint-scope 找出未解析标识符。
 */
import { parse } from 'acorn';
import * as eslintScope from 'eslint-scope';
import globals from 'globals';

const PLATFORM_GLOBALS = new Set([
  'ctx', 'api', 'T', 'W', 'H',
  'TT', 'FONTS', 'RULES', 'FILM', 'CAPTIONS',
]);

const STANDARD_GLOBALS = new Set([
  ...Object.keys(globals.es2022 || {}),
  ...Object.keys(globals.browser || {}),
  ...PLATFORM_GLOBALS,
]);

const HEADER = [
  'function __ticktoon_scene(ctx, api, W, H, TT, FONTS, RULES, FILM, CAPTIONS) {',
].join('\n');
const DRAW_HEADER = [
  'return function __ticktoon_draw(ctx, api) {',
  '  const T = api.t;',
].join('\n');
const FOOTER = '\n}';

/**
 * @param {{setup?: string|null, code?: string|null}} input
 * @returns {{code?: string, name?: string, message?: string, source: 'setup'|'code', line: number, column: number}[]}
 */
export function scanSceneScope({ setup = null, code = null } = {}) {
  const setupText = setup || '';
  const codeText = code || '';
  const setupStartLine = HEADER.split('\n').length + 1;
  const setupLineCount = setupText ? setupText.split('\n').length : 0;
  const codeStartLine = setupStartLine + setupLineCount + DRAW_HEADER.split('\n').length;
  const setupBlock = setupText ? `${setupText}\n` : '';
  const source = `${HEADER}\n${setupBlock}${DRAW_HEADER}\n${codeText}\n}${FOOTER}`;

  const locate = (line, column) => {
    if (line >= codeStartLine) {
      return {
        source: 'code',
        line: line - codeStartLine + 1,
        column: column + 1,
      };
    }
    return {
      source: 'setup',
      line: Math.max(1, line - setupStartLine + 1),
      column: column + 1,
    };
  };

  let ast;
  try {
    ast = parse(source, {
      ecmaVersion: 'latest',
      sourceType: 'script',
      locations: true,
      ranges: true,
      allowReturnOutsideFunction: false,
    });
  } catch (error) {
    const loc = error.loc?.start || error.loc || { line: setupStartLine, column: 0 };
    return [{
      code: 'CODE_SYNTAX_ERROR',
      message: String(error.message || 'Invalid scene code').replace(/\s*\(\d+:\d+\)$/, ''),
      ...locate(loc.line, loc.column),
    }];
  }

  const scopeManager = eslintScope.analyze(ast, {
    ecmaVersion: 2022,
    sourceType: 'script',
    optimistic: false,
  });
  const scopes = scopeManager.scopes || [];
  const references = new Map();
  for (const scope of scopes) {
    for (const ref of scope.through || []) {
      if (!ref.identifier || ref.resolved) continue;
      references.set(ref.identifier.start, ref);
    }
  }

  const errors = [];
  for (const ref of references.values()) {
    const name = ref.identifier.name;
    if (!name || STANDARD_GLOBALS.has(name)) continue;
    const loc = ref.identifier.loc?.start;
    if (!loc) continue;

    if (loc.line >= codeStartLine) {
      errors.push({
        name,
        source: 'code',
        line: loc.line - codeStartLine + 1,
        column: loc.column + 1,
      });
    } else if (setupText && loc.line >= setupStartLine) {
      errors.push({
        name,
        source: 'setup',
        line: loc.line - setupStartLine + 1,
        column: loc.column + 1,
      });
    }
  }
  return errors.sort((a, b) => a.line - b.line || a.column - b.column);
}
