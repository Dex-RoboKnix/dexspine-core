// Tests for the DEX838 parser. Run: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { parseDEX838, formatDEX838 } from "../src/dex838.js";

test('parseDEX838 correctly extracts scope, context, subject, and qualifiers', () => {
  const wire = 'dex(dev, @session:s123,priority:1)["dex(build)[dex[App.jsx] Create TODO app]"]';
  const parsed = parseDEX838(wire);

  assert.equal(parsed.scope, 'dev');
  assert.equal(parsed.context.session, 's123');
  assert.equal(parsed.context.priority, '1');
  assert.deepEqual(parsed.qualifiers.softcode, ['build']);
  assert.deepEqual(parsed.qualifiers.hardcode, ['App.jsx']);
});

test('formatDEX838 builds valid DEX838 wire string', () => {
  const wire = formatDEX838('dev', { session: 's123', flag: true }, 'Hello World');
  assert.equal(wire, 'dex(dev, @session:s123,flag)["Hello World"]');
});

test('parseDEX838 captures a hardcode qualifier containing a nested bracket without truncating', () => {
  const wire = 'dex(pci-audit, @layer:policy)["dex[must satisfy PCI DSS 4.0 req 6.4.3 [script inventory]]"]';
  const parsed = parseDEX838(wire);
  assert.deepEqual(parsed.qualifiers.hardcode, ['must satisfy PCI DSS 4.0 req 6.4.3 [script inventory]']);
});

test('parseDEX838 keeps a context value that itself contains a colon', () => {
  const wire = 'dex(shopify-audit, @target:https://www.shopify.com,mode:green)["Audit the storefront"]';
  const parsed = parseDEX838(wire);
  assert.equal(parsed.context.target, 'https://www.shopify.com');
  assert.equal(parsed.context.mode, 'green');
});

test('parseDEX838 does not fold a second context key into a stray repeated @ sigil', () => {
  const wire = 'dex(shopify, @a:1, @b:2)["x"]';
  const parsed = parseDEX838(wire);
  assert.equal(parsed.context.a, '1');
  assert.equal(parsed.context.b, '2');
  assert.equal(parsed.context['@b'], undefined);
});

test('parseDEX838 strict mode rejects an unterminated hardcode qualifier instead of truncating', () => {
  const wire = 'dex(pci-audit, @layer:policy)["dex[unterminated qualifier"]';
  assert.throws(() => parseDEX838(wire, { strict: true }), /unterminated/i);
});

test('parseDEX838 lenient mode (default) still tolerates the unterminated qualifier without throwing', () => {
  const wire = 'dex(pci-audit, @layer:policy)["dex[unterminated qualifier"]';
  assert.doesNotThrow(() => parseDEX838(wire));
});

// Code-review finding (HIGH): lenient mode's bracket-depth walker `break`d
// the whole extraction loop on the first unterminated qualifier, silently
// dropping every well-formed qualifier found afterward too — worse than the
// pre-fix regex, which at least returned the other matches.

test('parseDEX838 lenient mode still finds a well-formed hardcode qualifier that comes after an unterminated one', () => {
  const wire = 'dex(pci-audit, @layer:policy)["dex[unterminated and then dex[a real one] tail"]';
  const parsed = parseDEX838(wire);
  assert.deepEqual(parsed.qualifiers.hardcode, ['a real one']);
});

test('parseDEX838 lenient mode still finds a well-formed softcode qualifier that comes after an unterminated one', () => {
  const wire = 'dex(dev, @layer:policy)["dex(unterminated and then dex(a real one) tail"]';
  const parsed = parseDEX838(wire);
  assert.deepEqual(parsed.qualifiers.softcode, ['a real one']);
});

test('parseDEX838 strict mode rejects a context key still carrying a stray @ sigil', () => {
  const wire = 'dex(shopify, @a:1, @b:2)["x"]';
  assert.throws(() => parseDEX838(wire, { strict: true }), /@/);
});

test('parseDEX838 strict mode rejects a duplicate context key', () => {
  const wire = 'dex(shopify, @mode:green,mode:red)["x"]';
  assert.throws(() => parseDEX838(wire, { strict: true }), /duplicate/i);
});

test('parseDEX838 strict mode rejects an empty context item', () => {
  const wire = 'dex(shopify, @mode:green,,target:x)["x"]';
  assert.throws(() => parseDEX838(wire, { strict: true }), /empty/i);
});

// Code-review finding (MEDIUM-LOW): a malformed coordinate like `@:policy`
// (meant to be `@layer:policy`) was silently accepted as key `""` in both
// modes — a nameless entry ADR-0013 §8's coordinate lookup can never find.

test('parseDEX838 strict mode rejects an empty context key', () => {
  const wire = 'dex(s, @:policy,mode:green)["x"]';
  assert.throws(() => parseDEX838(wire, { strict: true }), /empty.*key/i);
});

test('parseDEX838 lenient mode does not mint a nameless context entry for an empty key', () => {
  const wire = 'dex(s, @:policy,mode:green)["x"]';
  const parsed = parseDEX838(wire);
  assert.equal(parsed.context[''], undefined);
  assert.equal(parsed.context.mode, 'green');
});
