const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '../applications/aya-chansons');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(dir, 'vocabulary.js'), 'utf8'), {window});
const {sets, topics} = window.AyaVocabulary;
const words = sets.flatMap(set => set.words);

test('one series per recorded word, including the eight free colours', () => {
  assert.equal(sets.length, 7);
  assert.equal(words.length, 20);
  assert.equal(new Set(words.map(word => word.id)).size, words.length);
  assert.equal(topics.colors.words.length, 8);
  for (const [key, topic] of Object.entries(topics)) {
    for (const word of topic.words) {
      assert.ok(sets.some(set => set.topic === key && set.words.includes(word)));
      assert.ok(fs.statSync(path.join(dir, 'media/questions', word.id + '.mp3')).size > 0);
      if (key === 'colors') assert.ok(fs.statSync(path.join(dir, 'media', word.id + '.mp3')).size > 0);
    }
    for (const variant of [0, 1]) {
      const choices = topic.words.map(word => word.examples[variant][1].split('|').at(-1));
      assert.equal(new Set(choices).size, choices.length, key + ' has ambiguous answers');
    }
  }
});

test('each word has two distinct contexts and two new sentences to assemble', () => {
  const french = new Set(), arabic = new Set();
  for (const word of words) {
    assert.equal(word.examples.length, 4);
    word.examples.forEach(([translation, line], index) => {
      const chunks = line.split('|');
      assert.ok(chunks.length >= (index < 2 ? 2 : 3), word.id);
      assert.ok(chunks.every(part => /\p{Script=Arabic}/u.test(part)), line);
      assert.equal(new Set(chunks).size, chunks.length, 'indistinguishable tokens in ' + line);
      assert.ok(translation.trim());
      assert.ok(!french.has(translation), translation);
      french.add(translation);
      const normalized = chunks.join(' ').normalize('NFC');
      assert.ok(!arabic.has(normalized), normalized);
      arabic.add(normalized);
    });
  }
});
