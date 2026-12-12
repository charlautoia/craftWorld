// Tests du tri des tableaux par clic sur l'en-tête (tablesort.js, partie pure).
const { test } = require('node:test');
const assert = require('node:assert');
const { sortValue, compareSortValues, nextSortState } = require('../tablesort.js');

test('sortValue : nombres au format fr-FR', () => {
  assert.strictEqual(sortValue('1 234,5'), 1234.5);   // espace fine insécable (toLocaleString)
  assert.strictEqual(sortValue('1 234'), 1234);
  assert.strictEqual(sortValue('0,00312'), 0.00312);
  assert.strictEqual(sortValue('+3,2 %'), 3.2);
  assert.strictEqual(sortValue('−4,1 %'), -4.1);             // signe moins typographique
  assert.strictEqual(sortValue('-7'), -7);
  assert.strictEqual(sortValue('105,31 %'), 105.31);
});

test('sortValue : durée H:MM:SS en secondes', () => {
  assert.strictEqual(sortValue('8:00:00'), 8 * 3600);
  assert.strictEqual(sortValue('30:15:00'), 30 * 3600 + 15 * 60);
});

test('sortValue : vide / tiret / chargement -> null', () => {
  assert.strictEqual(sortValue(''), null);
  assert.strictEqual(sortValue('—'), null);
  assert.strictEqual(sortValue(' ⟳ '), null);
  assert.strictEqual(sortValue(null), null);
});

test('sortValue : texte, en ignorant poignée et repères ★ ⚠', () => {
  assert.strictEqual(sortValue('⠿STEEL_'), 'STEEL_');
  assert.strictEqual(sortValue('★ SCREWS'), 'SCREWS');
  assert.strictEqual(sortValue('⚠ OIL'), 'OIL');
});

test('compareSortValues : nombres, textes, null toujours en bas', () => {
  const sort = (arr, dir) => arr.slice().sort((a, b) => compareSortValues(a, b, dir));
  assert.deepStrictEqual(sort([3, null, -1, 10], 1), [-1, 3, 10, null]);
  assert.deepStrictEqual(sort([3, null, -1, 10], -1), [10, 3, -1, null]);
  assert.deepStrictEqual(sort(['b', 'A', null, 'c'], 1), ['A', 'b', 'c', null]);
  assert.deepStrictEqual(sort(['NAIL2', 'NAIL10'], 1), ['NAIL2', 'NAIL10']);   // tri naturel
  assert.deepStrictEqual(sort([2, 'x', 1], 1), [1, 2, 'x']);                    // nombres avant texte
});

test('nextSortState : croissant -> décroissant -> ordre d\'origine', () => {
  let s = nextSortState(null, 2);
  assert.deepStrictEqual(s, { col: 2, dir: 1 });
  s = nextSortState(s, 2);
  assert.deepStrictEqual(s, { col: 2, dir: -1 });
  s = nextSortState(s, 2);
  assert.strictEqual(s, null);
  // autre colonne : repart en croissant
  assert.deepStrictEqual(nextSortState({ col: 2, dir: -1 }, 5), { col: 5, dir: 1 });
});
