import { test } from 'node:test';
import assert from 'node:assert/strict';

import { baseLang, normalizeLang, sameLanguage, wikipediaSubdomain } from '../src/shared/languages.js';
import { dominantScript, resolveLanguage } from '../src/background/detect.js';
import { htmlToText } from '../src/background/http.js';
import { definitionText } from '../src/background/providers/wiktionary.js';

const unreliable = (language) => ({ isReliable: false, languages: [{ language, percentage: 40 }] });
const reliable = (language) => ({ isReliable: true, languages: [{ language, percentage: 98 }] });

test('language codes are normalized', () => {
  assert.equal(baseLang('pt-BR'), 'pt');
  assert.equal(baseLang('pt_BR'), 'pt');
  assert.equal(baseLang('iw'), 'he');
  assert.equal(normalizeLang('pt_br'), 'pt-BR');
  assert.equal(normalizeLang('zh-hant-tw'), 'zh-Hant-TW');
  assert.ok(sameLanguage('pt-BR', 'pt-PT'));
  assert.ok(!sameLanguage('pt', ''));
  assert.equal(wikipediaSubdomain('nb'), 'no');
  assert.equal(wikipediaSubdomain('fil'), 'tl');
  assert.equal(wikipediaSubdomain('de-AT'), 'de');
});

test('script detection', () => {
  assert.equal(dominantScript('猫が好き').name, 'Kana');
  assert.equal(dominantScript('漢字').name, 'Han');
  assert.equal(dominantScript('한국어').name, 'Hangul');
  assert.equal(dominantScript('привет').name, 'Cyrillic');
  assert.equal(dominantScript('שלום').name, 'Hebrew');
  assert.equal(dominantScript('hello').name, 'Latin');
  assert.equal(dominantScript('123 !!'), null);
});

test('non-Latin scripts decide the language of short words', () => {
  assert.equal(resolveLanguage('ありがとう', '', undefined), 'ja');
  assert.equal(resolveLanguage('사랑', 'en', unreliable('en')), 'ko');
  assert.equal(resolveLanguage('ελπίδα', '', undefined), 'el');
  assert.equal(resolveLanguage('สวัสดี', 'en', undefined), 'th');
});

test('page language disambiguates shared scripts', () => {
  assert.equal(resolveLanguage('猫', 'ja', undefined), 'ja');
  assert.equal(resolveLanguage('猫', 'zh-TW', undefined), 'zh');
  assert.equal(resolveLanguage('猫', '', undefined), 'zh');
  assert.equal(resolveLanguage('привіт', 'uk', unreliable('ru')), 'uk');
  assert.equal(resolveLanguage('کتاب', 'fa', undefined), 'fa');
});

test('Latin text: reliable detection beats the page language', () => {
  assert.equal(resolveLanguage('Das ist ein ziemlich langer deutscher Satz.', 'en', reliable('de')), 'de');
  assert.equal(resolveLanguage('casa', 'pt-BR', unreliable('it')), 'pt');
  assert.equal(resolveLanguage('casa', '', unreliable('it')), 'it');
  assert.equal(resolveLanguage('house', 'ja', unreliable('en')), 'en');
  assert.equal(resolveLanguage('house', '', { isReliable: false, languages: [] }), '');
  assert.equal(resolveLanguage('xyz', '', unreliable('und')), '');
});

test('htmlToText strips markup and decodes entities', () => {
  assert.equal(htmlToText('<p>Ol&aacute; &amp; <b>adeus</b></p>'), 'Ol&aacute; & adeus');
  assert.equal(htmlToText('<p>a</p><p>b</p>'), 'a\nb');
  assert.equal(htmlToText('caf&#233; &#x263A; &quot;x&quot;'), 'café ☺ "x"');
  assert.equal(htmlToText('<style>.x{color:red}</style>a cat'), 'a cat');
});

test('Wiktionary definitions drop nested sub-sense lists', () => {
  const html =
    '<a href="/wiki/house">house</a>\n<ol><li>structure serving as an abode<ol><li>deeper</li></ol></li><li>other</li></ol>';
  assert.equal(definitionText(html), 'house');
  assert.equal(
    definitionText('<style data-mw="x">.mw-parser-output .defdate{font-size:smaller}</style> a <a>cat</a>'),
    'a cat',
  );
  assert.equal(definitionText(''), '');
});
