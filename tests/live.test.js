// Calls the real APIs. Skipped unless POLYGLOT_LIVE=1, so the normal test run
// works offline:  POLYGLOT_LIVE=1 node --test tests/live.test.js

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { lookupDictionary } from '../src/background/providers/wiktionary.js';
import { lookupWikipedia } from '../src/background/providers/wikipedia.js';
import { translate } from '../src/background/providers/translate.js';

const skip = process.env.POLYGLOT_LIVE !== '1' && 'set POLYGLOT_LIVE=1 to call the real APIs';

test('Wiktionary: Portuguese entries come first for pt', { skip }, async () => {
  const data = await lookupDictionary('casa', 'pt');
  assert.equal(data.entries[0].langCode, 'pt');
  assert.ok(data.entries[0].definitions.every((d) => d.text && !d.text.includes('<')));
});

test('Wiktionary: sentence-initial capital falls back to lowercase', { skip }, async () => {
  const data = await lookupDictionary('Therefore', 'en');
  assert.equal(data.term, 'therefore');
  assert.ok(data.entries.length > 0);
});

test('Wiktionary: Japanese word', { skip }, async () => {
  const data = await lookupDictionary('猫', 'ja');
  assert.equal(data.entries[0].langCode, 'ja');
  assert.match(data.entries[0].definitions[0].text, /cat/);
});

test('Wikipedia: summary in the text language', { skip }, async () => {
  const data = await lookupWikipedia('Fotossíntese', 'pt', 'en');
  assert.equal(data.lang, 'pt');
  assert.ok(data.extract.length > 50);
});

test('Wikipedia: search fallback finds an article', { skip }, async () => {
  const data = await lookupWikipedia('theory of relativity einstein', 'en', 'pt');
  assert.ok(data.title);
});

test('Translation: MinT ja -> pt', { skip }, async () => {
  const data = await translate('猫が好きです', 'ja', 'pt-BR', { translationProvider: 'auto' });
  assert.equal(data.provider, 'Wikimedia MinT');
  assert.match(data.text, /gat/i);
});

test('Translation: unknown source falls back to MyMemory', { skip }, async () => {
  const data = await translate('Guten Morgen', '', 'pt-BR', { translationProvider: 'auto' });
  assert.equal(data.provider, 'MyMemory');
  assert.equal(data.from, 'de');
});
