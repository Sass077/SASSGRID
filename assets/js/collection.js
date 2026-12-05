// assets/js/collection.js — composition des 5 emplacements
(function () {
  'use strict';
  const D = window.SYNTRA;
  const slots = D.config.slice();          // 5 valeurs : id d'artefact ou null
  let selection = slots.findIndex(s => s === null);
  if (selection < 0) selection = 0;
  let modifie = false;

  const elSlots = document.getElementById('slots');
  const elMsg   = document.getElementById('msg');

  function message(texte, type) {
    elMsg.textContent = texte;
    elMsg.className = 'msg ' + (type || '');
  }

  function prochainVide(depuis) {
    for (let k = 0; k < 5; k++) {
      const i = (depuis + k) % 5;
      if (slots[i] === null) return i;
    }
    return depuis;
  }

  function dessiner() {
    elSlots.innerHTML = '';
    slots.forEach((id, i) => {
      const div = document.createElement('div');
      div.className = 'slot-edit' + (i === selection ? ' selectionne' : '');
      if (id !== null) {
        const a = D.artefacts[id];
        div.classList.add('r-' + a.rarete);
        div.innerHTML = '<small>#' + (i + 1) + '</small><strong>' + a.nom + '</strong>'
                      + '<button type="button" class="x" aria-label="Vider">✕</button>';
      } else {
        div.innerHTML = '<small>#' + (i + 1) + '</small><em>Vide</em>';
      }
      div.addEventListener('click', e => {
        if (e.target.classList.contains('x')) {
          slots[i] = null; selection = i; modifie = true;
          message('Modifications non enregistrées', 'warn');
        } else {
          selection = i;
        }
        dessiner();
      });
      elSlots.appendChild(div);
    });
    // marque les artefacts déjà placés
    document.querySelectorAll('.artefact').forEach(card => {
      card.classList.toggle('place', slots.includes(Number(card.dataset.id)));
    });
  }

  // Clic sur un artefact de la collection
  document.querySelectorAll('.artefact').forEach(card => {
    card.addEventListener('click', () => {
      const id = Number(card.dataset.id);
      if (card.dataset.owned !== '1') { message('Artefact non débloqué.', 'err'); return; }
      const deja = slots.indexOf(id);
      if (deja !== -1 && deja !== selection) { message('Déjà placé à l\'emplacement #' + (deja + 1) + '.', 'err'); return; }
      slots[selection] = id;
      modifie = true;
      selection = prochainVide((selection + 1) % 5);
      message('Modifications non enregistrées', 'warn');
      dessiner();
    });
  });

  document.getElementById('btn-clear').addEventListener('click', () => {
    for (let i = 0; i < 5; i++) slots[i] = null;
    selection = 0; modifie = true;
    message('Modifications non enregistrées', 'warn');
    dessiner();
  });

  document.getElementById('btn-save').addEventListener('click', async () => {
    try {
      const r = await fetch(D.urlSave, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': D.csrf },
        body: JSON.stringify({ slots })
      });
      const j = await r.json();
      if (j.ok) { modifie = false; message('Configuration enregistrée ✔', 'ok'); }
      else message(j.erreur || 'Erreur.', 'err');
    } catch (e) {
      message('Erreur réseau.', 'err');
    }
  });

  window.addEventListener('beforeunload', e => { if (modifie) { e.preventDefault(); e.returnValue = ''; } });

  dessiner();
})();
