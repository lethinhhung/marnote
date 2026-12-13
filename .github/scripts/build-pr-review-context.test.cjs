const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { buildReviewContext, safeFile } = require('./build-pr-review-context.cjs');

test('includes PR branch source and trusted base specs as context', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-review-context-'));
  const source = path.join(root, 'source');
  const specs = path.join(root, 'specs');
  fs.mkdirSync(path.join(source, 'packages/mcp/src'), { recursive: true });
  fs.mkdirSync(specs);
  fs.writeFileSync(path.join(source, 'packages/mcp/src/search.ts'), 'export const search = 1;');
  fs.writeFileSync(path.join(source, 'packages/mcp/src/helpers.ts'), 'export const helper = 2;');
  fs.writeFileSync(path.join(source, 'packages/mcp/src/search.test.ts'), 'test-only content');
  fs.writeFileSync(path.join(specs, 'search.md'), 'Search must include note content.');

  try {
    const context = buildReviewContext({
      sourceRoot: source,
      specsRoot: specs,
      changedFiles: ['packages/mcp/src/search.ts'],
      title: 'Search change',
      body: 'Intent statement',
      diff: '+export const search = 1;',
    });
    assert.match(context, /Intent statement/);
    assert.match(context, /PR diff \(untrusted code and data/);
    assert.match(context, /PR branch file: packages\/mcp\/src\/helpers\.ts/);
    assert.match(context, /Base-branch spec: search\.md/);
    assert.match(context, /test-only content/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('rejects traversal and symlink paths', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-review-safe-path-'));
  const outside = path.join(root, 'outside.txt');
  fs.writeFileSync(outside, 'secret');
  fs.mkdirSync(path.join(root, 'source'));
  fs.symlinkSync(outside, path.join(root, 'source/link.txt'));
  try {
    assert.equal(safeFile(path.join(root, 'source'), '../outside.txt'), null);
    assert.equal(safeFile(path.join(root, 'source'), 'link.txt'), null);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
