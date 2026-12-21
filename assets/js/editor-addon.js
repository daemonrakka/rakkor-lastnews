/**
 * Rakkor - LastNews Editor Add-on (v1.1.0)
 * Registers the "lastnews" widget into Rakkor Core with:
 * - Native WordPress TinyMCE (full 2-row toolbar, wordpress_adv_hidden: false)
 *   + HTML (Quicktags) modal for both Title and Description
 * - Optional Date Sort button next to the title
 * - Dynamic source selector (Latest posts or any WordPress category)
 * - Configurable count (1..30) and columns (1..5) + live canvas preview
 */
(function () {
  'use strict';

  if (!window.RakkorEditor) return;

  const EDITOR_ID = 'rkLastNewsTinymce';
  let modalEl = null;
  let activeCallback = null;

  function ensureModal() {
    if (modalEl) return modalEl;

    const backdrop = document.createElement('div');
    backdrop.className = 'rk-ln-tmce-backdrop';
    backdrop.id = 'rkLnTmceBackdrop';
    backdrop.innerHTML = `
      <div class="rk-ln-tmce-modal" role="dialog" aria-modal="true" aria-labelledby="rkLnTmceTitle">
        <div class="rk-ln-tmce-modal__head">
          <h3 class="rk-ln-tmce-modal__title" id="rkLnTmceTitle">Éditeur TinyMCE / HTML</h3>
          <button type="button" class="rk-mini-btn" id="rkLnTmceClose" title="Fermer">✕</button>
        </div>
        <div class="rk-ln-tmce-modal__body">
          <textarea id="${EDITOR_ID}" rows="10"></textarea>
        </div>
        <div class="rk-ln-tmce-modal__footer">
          <span class="rk-ln-tmce-modal__hint">Onglets <strong>Visuel</strong> (TinyMCE) ou <strong>Texte</strong> (HTML brut).</span>
          <div class="rk-ln-tmce-modal__btns">
            <button type="button" class="rk-btn" id="rkLnTmceClear">Vider</button>
            <button type="button" class="rk-btn" id="rkLnTmceCancel">Annuler</button>
            <button type="button" class="rk-btn rk-btn--primary" id="rkLnTmceApply">Appliquer</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.querySelector('#rkLnTmceClose').onclick = closeModal;
    backdrop.querySelector('#rkLnTmceCancel').onclick = closeModal;
    backdrop.querySelector('#rkLnTmceClear').onclick = () => {
      if (window.tinymce && window.tinymce.get(EDITOR_ID)) {
        window.tinymce.get(EDITOR_ID).setContent('');
      }
      const ta = document.getElementById(EDITOR_ID);
      if (ta) ta.value = '';
    };
    backdrop.querySelector('#rkLnTmceApply').onclick = () => {
      let html = '';
      if (window.wp && window.wp.editor && typeof window.wp.editor.getContent === 'function') {
        html = window.wp.editor.getContent(EDITOR_ID) || '';
      } else {
        const ta = document.getElementById(EDITOR_ID);
        html = ta ? ta.value : '';
      }
      if (typeof activeCallback === 'function') {
        activeCallback(html.trim());
      }
      closeModal();
    };

    modalEl = backdrop;
    return modalEl;
  }

  function destroyTinyMCE() {
    try {
      if (window.wp && window.wp.editor && typeof window.wp.editor.remove === 'function') {
        window.wp.editor.remove(EDITOR_ID);
      } else if (window.tinymce && window.tinymce.get(EDITOR_ID)) {
        window.tinymce.get(EDITOR_ID).remove();
      }
    } catch (e) {}
  }

  function closeModal() {
    destroyTinyMCE();
    if (modalEl) modalEl.classList.remove('is-open');
    activeCallback = null;
  }

  function openTinyMCEModal(modalTitle, initialHtml, onApply) {
    const backdrop = ensureModal();
    destroyTinyMCE();

    activeCallback = onApply;
    const titleEl = backdrop.querySelector('#rkLnTmceTitle');
    if (titleEl) titleEl.textContent = modalTitle;

    const ta = document.getElementById(EDITOR_ID);
    ta.value = String(initialHtml || '');

    backdrop.classList.add('is-open');

    if (window.wp && window.wp.editor && typeof window.wp.editor.initialize === 'function') {
      const defaults =
        typeof window.wp.editor.getDefaultSettings === 'function'
          ? window.wp.editor.getDefaultSettings()
          : { tinymce: {} };

      const basePlugins = (defaults.tinymce && defaults.tinymce.plugins) || 'lists,paste,tabfocus,textcolor,wordpress,wplink';
      const pluginSet = Array.from(
        new Set(
          String(basePlugins)
            .split(/[\s,]+/)
            .concat(['lists', 'textcolor', 'colorpicker', 'hr', 'charmap', 'wordpress', 'wplink'])
            .filter(Boolean)
        )
      ).join(',');

      window.wp.editor.initialize(EDITOR_ID, {
        tinymce: Object.assign({}, defaults.tinymce || {}, {
          wpautop: true,
          height: 300,
          menubar: false,
          wordpress_adv_hidden: false,
          plugins: pluginSet,
          toolbar1: 'formatselect fontselect fontsizeselect | bold italic underline strikethrough | alignleft aligncenter alignright alignjustify',
          toolbar2: 'forecolor backcolor | bullist numlist blockquote hr | outdent indent | link unlink charmap | removeformat undo redo',
          fontsize_formats: '12px 14px 16px 18px 20px 24px 28px 32px 40px 48px 60px',
          content_style:
            'body { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 16px; line-height: 1.45; color: #FFFFFF; background: #1E1636; padding: 12px; } a { color: #FBBF24; } blockquote { border-left: 3px solid #F97316; padding-left: 10px; margin: 8px 0; }',
          setup(editor) {
            editor.on('init', () => {
              editor.setContent(ta.value);
            });
          },
        }),
        quicktags: true,
        mediaButtons: false,
      });
    }
  }

  function makeTinyMCELauncher(currentHtml, modalTitle, btnLabel, onApply) {
    const wrap = document.createElement('div');
    const preview = document.createElement('div');
    preview.className = 'rk-ln-rt-preview-box';
    const plain = String(currentHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    preview.textContent = plain ? plain.slice(0, 140) : '';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rk-btn rk-btn--primary';
    btn.style.cssText = 'width:100%;justify-content:center;font-size:0.78rem;';
    btn.textContent = btnLabel;
    btn.onclick = () => openTinyMCEModal(modalTitle, currentHtml, onApply);

    wrap.append(preview, btn);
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
        'Titre du widget (TinyMCE / HTML)',
        makeTinyMCELauncher(
          c.title || '',
          'Éditeur TinyMCE / HTML — Titre LastNews',
          '✏️ Éditer le titre (TinyMCE / HTML)',
          (html) => {
            c.title = html;
            api.pushHistory();
            api.renderAll();
          }
        )
      );

      addField(
        'Description optionnelle (TinyMCE / HTML)',
        makeTinyMCELauncher(
          c.description || '',
          'Éditeur TinyMCE / HTML — Description LastNews',
          '✏️ Éditer la description (TinyMCE / HTML)',
          (html) => {
            c.description = html;
            api.pushHistory();
            api.renderAll();
          }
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
