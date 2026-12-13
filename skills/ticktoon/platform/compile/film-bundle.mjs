/**
 * 单场景多文件 → 一个 `tick(frame)` 函数体。
 *
 * 引擎只认一个字符串（`film.code`，交给 `new Function`），所以文件是**来源组织**，
 * 不是运行时概念：这里把 N 个 `.mjs` 拼成一段语句序列，引擎不知道文件存在。
 *
 * 三条规则（都是为了让「拼」这件事不产生语义）：
 *
 * 1. **只有入口允许有语句。** 整段 code 是函数体，顶层语句每帧重跑。非入口文件写
 *    `if (…)` 或 `n++` 会变成每帧重新判断、每帧归零——看起来能跑，实际是隐藏状态。
 *    所以非入口只放行 `function` / `const` / `let` / `class`。
 * 2. **顶层名字跨文件唯一。** `const` 重名会在 `new Function` 时 SyntaxError（硬失败，
 *    但报错位置在拼接后的行号上，对不上源文件）；`function` 重名是静默后者覆盖前者。
 *    两种都自己查，一次报全。
 * 3. **key 按文件名加前缀。** 两个文件都写 `three('bg')` 是必然会发生的。前缀用文件名
 *    而不是序号：按序号加，调换一次文件顺序会让所有缓存失效、随机序列全变。
 *
 * 拼接不改变行数：删 `import` / `export` 时用空白和换行等量替换，所以每个文件在产物里
 * 占的行数与源文件一致，`offsets` 是一张精确的对照表，报错行号可以翻回 `文件:行`。
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { parse } from 'acorn';
import { Bag } from './diag.mjs';

export const ENTRY_FILE = 'tick.mjs';

/**
 * `new Function` 把函数体包在 `function anonymous(ctx,api,audio\n) {\n` 之后，
 * 报出来的行号比函数体多 2 行（body 第 1 行 → 第 3 行）。V8 如此，Node 与 Chrome 一致。
 */
export const BODY_LINE_OFFSET = 2;

/** 这三个方法的第一个参数是身份，必须唯一，因此要加文件名前缀。 */
const KEY_METHODS = new Set(['rng', 'three', 'cache']);

/** `new Function` 的形参，文件里不能重名占用。 */
const RESERVED = new Set(['ctx', 'api', 'audio']);

const DECLARATIONS = new Set(['FunctionDeclaration', 'ClassDeclaration', 'VariableDeclaration']);

export function bundleFilm(files, options = {}) {
  const { entry = ENTRY_FILE, bag = new Bag() } = options;
  const list = [];
  const seen = new Set();

  for (const file of files || []) {
    const path = normalize(file.path);
    if (!path) {
      bag.error('FILM_FILE_PATH', 'files', '每个文件都需要一个相对路径，例如 layers/set.mjs');
      continue;
    }
    if (seen.has(path)) {
      bag.error('FILM_DUP_FILE', path, `文件路径重复：${path}`);
      continue;
    }
    seen.add(path);
    if (!String(file.source ?? '').trim()) {
      bag.warn('should', 'FILM_EMPTY_FILE', path, `${path} 是空文件，已跳过`);
      continue;
    }
    list.push({ path, source: String(file.source) });
  }

  if (!list.some((file) => file.path === entry)) {
    bag.error('FILM_NO_ENTRY', entry, `缺少入口 ${entry}：它就是这个片子的 tick(frame) 函数体`);
  }

  // 字典序 + 入口最后。入口最后是为了让所有图层函数在它之前完成声明。
  const ordered = [
    ...list.filter((file) => file.path !== entry).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
    ...list.filter((file) => file.path === entry),
  ];

  const bindings = new Map();
  const chunks = [];

  for (const file of ordered) {
    const result = transformFile(file, { entry, bag });
    if (!result) continue;
    for (const name of result.bindings) {
      if (!bindings.has(name)) bindings.set(name, []);
      bindings.get(name).push(file.path);
    }
    chunks.push({ path: file.path, text: result.text, lines: result.lines });
  }

  for (const [name, owners] of bindings) {
    if (RESERVED.has(name)) {
      bag.error('FILM_RESERVED_BINDING', owners[0], `顶层名 ${name} 是引擎注入的形参，不能重新声明`);
      continue;
    }
    if (owners.length > 1) {
      bag.error(
        'FILM_DUP_BINDING',
        owners[1],
        `顶层名 ${name} 在 ${owners.join(' 与 ')} 都声明了；跨文件共享请只声明一次，改名的用 ${name}2 之类区分`,
      );
    }
  }

  const { code, offsets } = assemble(chunks, entry);
  return { ok: bag.ok, code, offsets, order: ordered.map((file) => file.path), bag };
}

/**
 * 把拼装结果写到磁盘：`film.code.js` 是交给引擎的那段字符串，`film.offsets.json`
 * 是行号对照表。
 *
 * 产物必须落盘，否则报错行号无处可查——`sourceURL` 那一行不必加，因为
 * 「第 812 行」在磁盘上有对应的文件可打开，比在 DevTools 里找一坨拼接代码可靠。
 */
export function writeBundle(outDir, bundle, names = {}) {
  const codeFile = path.join(outDir, names.code || 'film.code.js');
  const offsetsFile = path.join(outDir, names.offsets || 'film.offsets.json');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(codeFile, bundle.code);
  writeFileSync(offsetsFile, `${JSON.stringify({ entry: names.entry || ENTRY_FILE, offsets: bundle.offsets }, null, 2)}\n`);
  return { codeFile, offsetsFile };
}

/**
 * 把 `new Function` 报出来的行号翻回 `文件:行`。
 * 传原始报错行，不要自己减 `BODY_LINE_OFFSET`。
 */
export function locateInStack(offsets, reportedLine) {
  return locate(offsets, Number(reportedLine) - BODY_LINE_OFFSET);
}

/** 把产物里的函数体行号翻回 `文件:行`。 */
export function locate(offsets, bodyLine) {
  if (!Array.isArray(offsets) || offsets.length === 0) return null;
  const line = Math.max(1, Math.trunc(Number(bodyLine) || 0));
  let hit = offsets[0];
  for (const entry of offsets) {
    if (entry.startLine <= line) hit = entry;
    else break;
  }
  const local = line - hit.startLine + 1;
  if (local < 1 || local > Math.max(1, hit.lines)) return { file: hit.file, line: null, outOfRange: true };
  return { file: hit.file, line: local };
}

/**
 * 从任意异常里翻出「哪一行、哪个文件」。
 *
 * 必须沿 `cause` 链找，不能只看栈顶：引擎把 tick 抛的错包成 `TicktoonError`
 * （`asTicktoonError` 用 `{ cause }` 保留了原始错误），栈顶因此变成引擎自己的
 * 那两帧，真正指向片子的那一帧在 `cause.stack` 里。
 */
export function locateError(offsets, error) {
  let current = error;
  for (let depth = 0; current && depth < 8; depth += 1) {
    const hit = firstEvalFrame(current.stack);
    if (hit) return { ...locateInStack(offsets, hit.line), reportedLine: hit.line, causeDepth: depth };
    current = current.cause;
  }
  return null;
}

function firstEvalFrame(stack) {
  const text = typeof stack === 'string' ? stack : '';
  const match = /<anonymous>:(\d+):(\d+)/.exec(text);
  return match ? { line: Number(match[1]), column: Number(match[2]) } : null;
}

function normalize(path) {
  return String(path || '')
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .trim();
}

function transformFile({ path, source }, { entry, bag }) {
  const isEntry = path === entry;
  const newlineCount = countNewlines(source);
  let ast;

  try {
    ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module', locations: true, ranges: true });
  } catch (error) {
    const loc = error.loc?.start || error.loc || { line: 1, column: 0 };
    bag.error(
      'FILM_SYNTAX_ERROR',
      `${path}:${loc.line}`,
      `${path} 第 ${loc.line} 行语法错误：${String(error.message || 'Invalid syntax').replace(/\s*\(\d+:\d+\)$/, '')}`,
    );
    return null;
  }

  const edits = [];
  const names = new Set();

  for (const node of ast.body) {
    switch (node.type) {
      case 'ImportDeclaration':
        bag.error('FILM_IMPORT', `${path}:${node.loc.start.line}`, '不支持 import：文件之间靠顶层名字互相引用，外部依赖在片子里不可用');
        edits.push(blank(source, node.start, node.end));
        break;

      case 'ExportAllDeclaration':
      case 'ExportNamedDeclaration':
        if (node.source) {
          bag.error('FILM_EXPORT_FROM', `${path}:${node.loc.start.line}`, '不支持 `export … from`：文件之间靠顶层名字互相引用');
          edits.push(blank(source, node.start, node.end));
        } else if (node.declaration) {
          edits.push(blank(source, node.start, node.declaration.start));
          checkDeclaration(node.declaration, { path, isEntry, entry, bag, names });
        } else {
          bag.error('FILM_EXPORT_LIST', `${path}:${node.loc.start.line}`, '顶层声明自动互相可见，不需要 `export { … }`');
          edits.push(blank(source, node.start, node.end));
        }
        break;

      case 'ExportDefaultDeclaration':
        bag.error('FILM_EXPORT_DEFAULT', `${path}:${node.loc.start.line}`, '入口是 tick 的函数体，没有默认导出；片子元数据不要写在这里');
        edits.push(blank(source, node.start, node.end));
        break;

      default:
        checkDeclaration(node, { path, isEntry, entry, bag, names });
    }
  }

  walk(ast, (node) => collectKeyEdit(node, path, source, edits, bag));

  let text = applyEdits(source, edits);

  if (countNewlines(text) !== newlineCount) {
    bag.error('FILM_INTERNAL', path, '内部错误：改写后行数发生变化，行号表不可信');
    return null;
  }
  if (!text.endsWith('\n')) text += '\n';

  return { text, bindings: names, lines: countNewlines(text) };
}

function checkDeclaration(node, { path, isEntry, entry, bag, names }) {
  const line = node.loc?.start.line ?? 1;

  if (node.type === 'EmptyStatement') return;

  if (!DECLARATIONS.has(node.type)) {
    if (isEntry) return;
    bag.error(
      'FILM_NOT_DECLARATION',
      `${path}:${line}`,
      `非入口文件（这里指 ${path}，入口是 ${entry}）只能有顶层声明，却出现了 ${describeStatement(node)}；` +
        '整段 code 是函数体，顶层语句每帧都会重跑，分支和赋值在这里会变成隐藏状态',
    );
    return;
  }

  for (const name of declarationNames(node)) names.add(name);
}

function declarationNames(node) {
  if (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') {
    return node.id?.name ? [node.id.name] : [];
  }
  if (node.type !== 'VariableDeclaration') return [];
  const out = [];
  for (const declarator of node.declarations || []) collectPatternNames(declarator.id, out);
  return out;
}

const collectPatternNames = (node, out) => {
  if (!node) return;
  switch (node.type) {
    case 'Identifier':
      out.push(node.name);
      break;
    case 'ObjectPattern':
      for (const property of node.properties || []) {
        collectPatternNames(property.type === 'RestElement' ? property.argument : property.value, out);
      }
      break;
    case 'ArrayPattern':
      for (const element of node.elements || []) collectPatternNames(element, out);
      break;
    case 'AssignmentPattern':
      collectPatternNames(node.left, out);
      break;
    case 'RestElement':
      collectPatternNames(node.argument, out);
      break;
    default:
      break;
  }
};

function collectKeyEdit(node, path, source, edits, bag) {
  if (node.type !== 'CallExpression') return;
  const callee = node.callee;
  if (!callee || callee.type !== 'MemberExpression') return;
  if (callee.object?.type !== 'Identifier' || callee.object.name !== 'api') return;

  const method = memberName(callee);
  if (!KEY_METHODS.has(method)) return;

  const line = node.loc?.start.line ?? 1;
  const key = node.arguments?.[0];
  if (!key || key.type !== 'Literal' || typeof key.value !== 'string') {
    bag.error(
      'FILM_KEY_NOT_LITERAL',
      `${path}:${line}`,
      `api.${method}() 的第一个参数必须是字符串字面量：它要给 key 加文件名前缀，拼接时算不出来的值无法加`,
    );
    return;
  }
  if (key.value.startsWith(`${path}:`)) return;

  const start = key.range[0];
  const end = key.range[1];
  edits.push({ start, end, text: JSON.stringify(`${path}:${key.value}`) });
  void source;
}

function memberName(callee) {
  if (!callee.computed && callee.property?.type === 'Identifier') return callee.property.name;
  if (callee.computed && callee.property?.type === 'Literal' && typeof callee.property.value === 'string') {
    return callee.property.value;
  }
  return null;
}

function assemble(chunks, entry) {
  const offsets = [];
  let header = `// ticktoon film bundle · ${chunks.length} 个文件 · 入口 ${entry}\n`;
  let line = countNewlines(header) + 1;
  let code = header;

  for (const chunk of chunks) {
    const marker = `// ---- ${chunk.path}\n`;
    code += marker;
    line += 1;
    offsets.push({ file: chunk.path, startLine: line, lines: chunk.lines });
    code += chunk.text;
    line += countNewlines(chunk.text);
  }
  return { code, offsets };
}

function blank(text, start, end) {
  let out = '';
  for (let i = start; i < end; i += 1) out += text[i] === '\n' ? '\n' : ' ';
  return { start, end, text: out };
}

function applyEdits(text, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start);
  let out = text;
  for (const edit of sorted) {
    if (out.slice(edit.start, edit.end) === edit.text) continue;
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  }
  return out;
}

function walk(node, visit) {
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  for (const key of Object.keys(node)) {
    if (key === 'loc' || key === 'range' || key === 'start' || key === 'end') continue;
    const value = node[key];
    if (Array.isArray(value)) {
      for (const item of value) if (item && typeof item.type === 'string') walk(item, visit);
    } else if (value && typeof value === 'object' && typeof value.type === 'string') {
      walk(value, visit);
    }
  }
}

const countNewlines = (text) => {
  let count = 0;
  for (let i = 0; i < text.length; i += 1) if (text[i] === '\n') count += 1;
  return count;
};

function describeStatement(node) {
  switch (node.type) {
    case 'ExpressionStatement':
      return '一个表达式语句';
    case 'IfStatement':
      return '一个 if';
    case 'ForStatement':
    case 'ForOfStatement':
    case 'ForInStatement':
    case 'WhileStatement':
      return '一个循环';
    case 'BlockStatement':
      return '一个块';
    default:
      return `一个 ${node.type}`;
  }
}
