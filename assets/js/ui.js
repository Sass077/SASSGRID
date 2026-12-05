// ui.js — effets d'interface : inclinaison 3D des cartes au survol
(function () {
  'use strict';
  if (window.matchMedia('(hover: none)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.tilt').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = 'perspective(700px) rotateY(' + (x * 14) + 'deg) rotateX(' + (-y * 14) + 'deg) translateZ(6px)';
      el.style.setProperty('--sx', (x + .5) * 100 + '%'); el.style.setProperty('--sy', (y + .5) * 100 + '%');
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  });
})();
