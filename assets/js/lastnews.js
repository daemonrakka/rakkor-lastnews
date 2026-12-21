/**
 * Rakkor - LastNews Frontend Date Sort Toggle
 * Lightweight (~0.8 KB), loaded ONLY when the sort button is enabled.
 */
(function () {
  'use strict';

  function initAll() {
    document.querySelectorAll('[data-rk-lastnews="1"]').forEach(function (root) {
      var btn = root.querySelector('[data-rk-ln-sort]');
      var grid = root.querySelector('[data-rk-ln-grid]');
      if (!btn || !grid) return;

      btn.addEventListener('click', function () {
        var current = root.getAttribute('data-order') === 'asc' ? 'asc' : 'desc';
        var next = current === 'desc' ? 'asc' : 'desc';
        root.setAttribute('data-order', next);

        var items = Array.from(grid.querySelectorAll('.rk-ln-item'));
        items.sort(function (a, b) {
          var ta = parseInt(a.getAttribute('data-timestamp'), 10) || 0;
          var tb = parseInt(b.getAttribute('data-timestamp'), 10) || 0;
          return next === 'asc' ? ta - tb : tb - ta;
        });

        items.forEach(function (el) {
          grid.appendChild(el);
        });

        var labelEl = btn.querySelector('.rk-ln-sort-btn__text');
        if (labelEl) {
          labelEl.textContent =
            next === 'asc'
              ? btn.getAttribute('data-label-asc') || 'Plus anciens'
              : btn.getAttribute('data-label-desc') || 'Plus récents';
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
