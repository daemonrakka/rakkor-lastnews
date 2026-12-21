/**
 * Rakkor - LastNews Editor Add-on
 * Registers the "lastnews" widget into Rakkor Core (window.RakkorEditor) with:
 * - RichText Title + Optional RichText Description
 * - Optional Date Sort button next to the title
 * - Dynamic source selector (Latest posts or any WordPress category)
 * - Configurable count (1..30) and columns (1..5) + live canvas preview
 */
(function () {
  'use strict';

  if (!window.RakkorEditor) return;

  function buildRichText(initialHtml, placeholder, onChange, onCommit) {
    const wrap = document.createElement('div');
    wrap.className = 'rk-ln-rt-wrap';

    const tb = document.createElement('div');
    tb.className = 'rk-ln-rt-toolbar';

    const ed = document.createElement('div');
    ed.className = 'rk-ln-rt-editor';
    ed.contentEditable = 'true';
    ed.setAttribute('data-placeholder', placeholder);
    ed.innerHTML = String(initialHtml || '');

    let savedRange = null;
    const saveSel = () => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
        savedRange = sel.getRangeAt(0).cloneRange();
      }
    };
    const restoreSel = () => {
      ed.focus();
      if (savedRange) {
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(savedRange);
      }
    };
    const sync = (commit) => {
      const html = ed.innerHTML.trim();
      const clean = html === '<br>' || html === '<div><br></div>' ? '' : html;
      onChange(clean);
      if (commit) onCommit();
    };
    const exec = (cmd, val = null) => {
      restoreSel();
      document.execCommand(cmd, false, val);
      saveSel();
      sync(true);
    };

    const blockSel = document.createElement('select');
    blockSel.className = 'rk-ln-rt-select';
    [['P', 'P'], ['H2', 'H2'], ['H3', 'H3'], ['H4', 'H4']].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v; o.textContent = l;
      blockSel.appendChild(o);
    });
    blockSel.onchange = () => exec('formatBlock', '<' + blockSel.value + '>');
    tb.appendChild(blockSel);

    const addBtn = (htmlLabel, title, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rk-ln-rt-btn';
      b.innerHTML = htmlLabel;
      b.title = title;
      b.onmousedown = (e) => { e.preventDefault(); saveSel(); };
      b.onclick = fn;
      tb.appendChild(b);
    };

    addBtn('<strong>B</strong>', 'Gras', () => exec('bold'));
    addBtn('<em>I</em>', 'Italique', () => exec('italic'));
    addBtn('<u>U</u>', 'Souligné', () => exec('underline'));

    const color = document.createElement('input');
    color.type = 'color';
    color.className = 'rk-ln-rt-color';
    color.value = '#FBBF24';
    color.title = 'Couleur sur sélection';
    color.onmousedown = () => saveSel();
    color.oninput = () => exec('foreColor', color.value);
    tb.appendChild(color);

    addBtn('Tx', 'Effacer le formatage', () => exec('removeFormat'));

    ed.addEventListener('keyup', saveSel);
    ed.addEventListener('mouseup', saveSel);
    ed.addEventListener('input', () => sync(false));
    ed.addEventListener('blur', () => sync(true));

    wrap.append(tb, ed);
    return wrap;
  }

  window.RakkorEditor.registerWidget('lastnews', {
    icon: '📰',
    label: 'LastNews',

    create({ uid, baseStyle, baseAdv }) {
      return {
        id: uid('w'),
        type: 'lastnews',
        content: {
          title: '<h2>Dernières actualités</h2>',
          description: '<p>Découvrez nos derniers articles publiés.</p>',
          showSortButton: true,
          source: 'latest',
          count: 6,
          columns: 3,
        },
        style: baseStyle,
        advanced: baseAdv,
      };
    },

    renderCanvas(container, w, { esc }) {
      const c = w.content || {};
      const cols = Math.max(1, Math.min(5, parseInt(c.columns, 10) || 3));
      const count = Math.max(1, Math.min(30, parseInt(c.count, 10) || 6));
      const previewCardsCount = Math.min(count, cols);
      const sourceLabel = !c.source || c.source === 'latest' ? 'Derniers articles' : `Catégorie : ${c.source}`;

      const sortBtnHtml = c.showSortButton
        ? `<span class="rk-ln-sort-btn"><span class="rk-ln-sort-btn__icon">↓</span><span>Plus récents</span></span>`
        : '';

      const descHtml = (c.description || '').trim()
        ? `<div class="rk-ln-header__desc">${c.description}</div>`
        : '';

      let cardsHtml = '';
      for (let i = 0; i < previewCardsCount; i++) {
        cardsHtml += `
          <div class="rk-ln-item">
            <div class="rk-ln-item__date">21 déc. 2026</div>
            <article class="rk-ln-card has-gradient-border">
              <div class="rk-ln-card__media">
                <div class="rk-ln-card__placeholder"><span>16:10</span></div>
                <span class="rk-ln-card__cat">${esc(sourceLabel)}</span>
              </div>
              <div class="rk-ln-card__body">
                <h3 class="rk-ln-card__title">Article #${i + 1} (aperçu)</h3>
                <p class="rk-ln-card__excerpt">Rendu dynamique WordPress (${count} articles max • tri DESC).</p>
                <span class="rk-ln-card__more">Lire l’article →</span>
              </div>
            </article>
          </div>
        `;
      }

      container.innerHTML = `
        <div class="rk-lastnews" style="--rk-ln-cols:${cols};">
          <div class="rk-ln-header">
            <div class="rk-ln-header__top">
              <div class="rk-ln-header__title">${c.title || ''}</div>
              ${sortBtnHtml}
            </div>
            ${descHtml}
          </div>
          <div class="rk-ln-grid rk-ln-grid--${cols}">${cardsHtml}</div>
        </div>
      `;
    },

    renderInspector(body, obj, helpers, api) {
      const { addField, mkSelect, mkCheckbox, mkRange } = helpers;
      const c = obj.content;

      addField(
        'Titre du widget (RichText)',
        buildRichText(
          c.title || '',
          'Ex. Dernières actualités…',
          (html) => { c.title = html; api.renderCanvas(); },
          () => api.pushHistory()
        )
      );

      addField(
        'Description (optionnelle, RichText)',
        buildRichText(
          c.description || '',
          'Texte d’introduction optionnel…',
          (html) => { c.description = html; api.renderCanvas(); },
          () => api.pushHistory()
        )
      );

      mkCheckbox('Afficher le bouton de tri par date (à côté du titre)', c.showSortButton !== false, (v) => c.showSortButton = v);

      const catOpts = [['latest', 'Derniers articles (par défaut)']].concat(
        (Array.isArray(api.cfg.categories) ? api.cfg.categories : []).map((cat) => [cat.slug, `Catégorie : ${cat.name}`])
      );
      addField('Source des articles', mkSelect(c.source || 'latest', catOpts, (v) => c.source = v));

      addField('Nombre d’articles (1 à 30)', mkRange(c.count ?? 6, 1, 30, 1, (v) => c.count = Math.round(v)));
      addField('Nombre de colonnes (1 à 5)', mkRange(c.columns ?? 3, 1, 5, 1, (v) => c.columns = Math.round(v)));
    },
  });
})();
