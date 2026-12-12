// Tri des tableaux par clic sur l'en-tête : croissant -> décroissant -> ordre d'origine.
// Trie les lignes déjà rendues d'après ce qui est affiché (champ de saisie : sa valeur ; case : cochée ou non)
// et réapplique le tri à chaque re-rendu du tableau (rafraîchissement des prix, changement de niveau…).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.TableSort = api; api.setup(); }
})(typeof self !== 'undefined' ? self : this, function () {
  // Texte de cellule -> nombre, durée (secondes), texte, ou null (vide / "—" / chargement).
  function sortValue(text) {
    if (text == null) return null;
    const t = String(text).replace(/^[\s⠿★⚠]+/, '').trim();
    if (t === '' || t === '—' || t === '⟳') return null;
    const d = t.match(/^(\d+):(\d{2}):(\d{2})$/);
    if (d) return +d[1] * 3600 + +d[2] * 60 + +d[3];
    const n = t.replace(/[\s  %]/g, '').replace('−', '-');
    if (/^[+-]?\d+(,\d+)?$/.test(n)) return Number(n.replace(',', '.'));
    return t;
  }

  // null toujours en bas (quel que soit le sens) ; nombres avant texte ; texte en tri naturel.
  function compareSortValues(a, b, dir) {
    if (a == null || b == null) return a == null ? (b == null ? 0 : 1) : -1;
    const na = typeof a === 'number', nb = typeof b === 'number';
    if (na !== nb) return na ? -1 : 1;
    if (na) return (a - b) * dir;
    return a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' }) * dir;
  }

  function nextSortState(state, col) {
    if (!state || state.col !== col) return { col, dir: 1 };
    return state.dir === 1 ? { col, dir: -1 } : null;
  }

  // ── DOM ────────────────────────────────────────────────────────────────────
  const states = new WeakMap();   // table -> { col, dir } (col = index parmi les colonnes visibles)

  const visibleThs = table => [...table.tHead.rows[table.tHead.rows.length - 1].cells]
    .filter(th => !th.classList.contains('hidden'));

  function cellValue(td) {
    if (!td) return null;
    const box = td.querySelector('input[type=checkbox]');
    if (box) return box.checked ? 1 : 0;
    const input = td.querySelector('input');
    if (input) return sortValue(input.value);
    // Liste déroulante -> option choisie ; icône -> son nom (alt).
    const c = td.cloneNode(true), sel = td.querySelectorAll('select');
    c.querySelectorAll('select').forEach((s, i) => s.replaceWith(sel[i].value));
    c.querySelectorAll('img[alt]').forEach(img => img.replaceWith(img.alt));
    return sortValue(c.textContent);
  }

  function apply(table) {
    const tbody = table.tBodies[0];
    const rows = [...tbody.rows];
    rows.forEach((tr, i) => { if (tr.dataset.orig == null) tr.dataset.orig = i; });   // ligne fraîchement rendue
    const s = states.get(table);
    const key = tr => ({ tr, v: s ? cellValue(tr.cells[s.col]) : null });
    const sorted = rows.map(key).sort((a, b) =>
      (s ? compareSortValues(a.v, b.v, s.dir) : 0) || (a.tr.dataset.orig - b.tr.dataset.orig)).map(x => x.tr);
    if (sorted.some((tr, i) => tr !== rows[i])) sorted.forEach(tr => tbody.appendChild(tr));
    visibleThs(table).forEach((th, i) => {
      th.classList.toggle('sorted-asc', !!s && s.col === i && s.dir === 1);
      th.classList.toggle('sorted-desc', !!s && s.col === i && s.dir === -1);
    });
  }

  function reset(table) { states.delete(table); apply(table); }

  function setup() {
    document.querySelectorAll('table').forEach(table => {
      if (!table.tHead || !table.tBodies[0]) return;
      // Re-rendu (innerHTML) : on retrie. Notre propre réordonnancement relance l'observer une fois,
      // mais l'ordre est alors déjà bon et apply() ne touche plus au DOM.
      new MutationObserver(() => apply(table)).observe(table.tBodies[0], { childList: true });
      table.tHead.addEventListener('click', e => {
        const th = e.target.closest('th');
        const col = th ? visibleThs(table).indexOf(th) : -1;
        if (col < 0) return;
        const s = nextSortState(states.get(table), col);
        if (s) states.set(table, s); else states.delete(table);
        apply(table);
      });
    });
  }

  return { sortValue, compareSortValues, nextSortState, setup, reset };
});
