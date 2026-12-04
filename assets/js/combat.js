// assets/js/combat.js — moteur de combat (tout se passe dans le navigateur)
(function () {
  'use strict';
  const CFG = window.COMBAT;

  // ====== PARAMÈTRES D'ÉQUILIBRAGE (à ajuster à l'étape 6) ======
  const DUREE_MAX = 180;
  const INTEGRITE_MAX = 100;
  const ENERGIE_MAX = 10, ENERGIE_DEPART = 5;
  const COUT = { surcharge: 3, reorg: 2, contre: 4 };
  const SURCHARGE_BONUS = 1.5, SURCHARGE_DUREE = 5;
  const REDUC_MAX = 0.6;                       // plafond de réduction de dégâts
  const IA_INTERVALLE = [5, 8];                // secondes entre deux actions de l'IA
  const CONFIG_IA = ['PULSE', 'CORE', 'SURGE', 'BARRIER', 'MEND'];

  const DEFS = {
    CORE:    { rarete: 'commun',     type: 'passif', voisins: 0.25 },
    PULSE:   { rarete: 'commun',     type: 'actif',  rythme: 3,  degats: 6 },
    BARRIER: { rarete: 'commun',     type: 'passif', reduction: 0.15 },
    GLITCH:  { rarete: 'rare',       type: 'actif',  rythme: 5,  duree: 3 },
    ECHO:    { rarete: 'rare',       type: 'actif',  rythme: 4 },
    MEND:    { rarete: 'epique',     type: 'actif',  rythme: 4,  soin: 4 },
    SURGE:   { rarete: 'epique',     type: 'actif',  rythme: 6,  degats: 15 },
    NOVA:    { rarete: 'legendaire', type: 'actif',  rythme: 10, degats: 30, ignoreBarriere: true }
  };

  // Mode test : ?vitesse=10 accélère le combat ×10 (à retirer / ignorer en production)
  const params = new URLSearchParams(location.search);
  const vitesse = Math.min(50, Math.max(1, Number(params.get('vitesse')) || 1));

  // ====== ÉTAT ======
  function creerCamp(nom, codes) {
    return {
      nom: nom, integrite: INTEGRITE_MAX, energie: ENERGIE_DEPART,
      contre: false, dernier: null,
      slots: codes.map(c => c ? { code: c, compteur: 0, desactiveJusqua: -1, boostJusqua: -1 } : null)
    };
  }
  const joueur = creerCamp('Vous', CFG.joueur);
  const ia = creerCamp('IA', CONFIG_IA);
  let t = 0, demarre = false, fini = false, mode = null, prochaineIA = 0, timerId = null, journal = [];

  // ====== UTILITAIRES ======
  const $ = id => document.getElementById(id);
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const desactive = s => s.desactiveJusqua >= t;
  const surcharge = s => s.boostJusqua >= t;

  function log(txt) {
    journal.unshift('[' + t + 's] ' + txt);
    if (journal.length > 12) journal.pop();
  }
  function hint(txt) { $('hint').textContent = txt; }

  // Multiplicateur de puissance d'un emplacement (CORE voisin + surcharge)
  function puissance(camp, i) {
    const s = camp.slots[i];
    let m = 1;
    [i - 1, i + 1].forEach(j => {
      const v = camp.slots[j];
      if (v && v.code === 'CORE' && !desactive(v)) m += DEFS.CORE.voisins * (surcharge(v) ? SURCHARGE_BONUS : 1);
    });
    if (surcharge(s)) m *= SURCHARGE_BONUS;
    return m;
  }

  // ====== EFFETS ======
  function contreMesure(cible, source) {
    if (cible.contre) {
      cible.contre = false;
      log(cible.nom + ' : contre-mesure ! ' + source + ' annulé.');
      return true;
    }
    return false;
  }

  function infliger(src, dst, base, ignoreBarriere, nomSource) {
    if (contreMesure(dst, nomSource)) return;
    let d = base;
    if (!ignoreBarriere) {
      const i = dst.slots.findIndex(s => s && s.code === 'BARRIER' && !desactive(s));
      if (i >= 0) d *= 1 - Math.min(REDUC_MAX, DEFS.BARRIER.reduction * puissance(dst, i));
    }
    d = Math.max(1, Math.round(d));
    dst.integrite = Math.max(0, dst.integrite - d);
    log(src.nom + ' · ' + nomSource + ' → ' + d + ' dégâts');
  }

  function appliquer(src, dst, code, m) {
    const def = DEFS[code];
    switch (code) {
      case 'PULSE': case 'SURGE': case 'NOVA':
        infliger(src, dst, def.degats * m, !!def.ignoreBarriere, code);
        break;
      case 'MEND': {
        const soin = Math.round(def.soin * m);
        src.integrite = Math.min(INTEGRITE_MAX, src.integrite + soin);
        log(src.nom + ' · MEND → +' + soin);
        break;
      }
      case 'GLITCH': {
        if (contreMesure(dst, 'GLITCH')) break;
        const cibles = [];
        dst.slots.forEach((s, i) => { if (s && !desactive(s)) cibles.push(i); });
        if (!cibles.length) break;
        const i = cibles[rand(0, cibles.length - 1)];
        dst.slots[i].desactiveJusqua = t + def.duree;
        log(src.nom + ' · GLITCH désactive ' + dst.slots[i].code + ' (' + def.duree + 's)');
        break;
      }
      case 'ECHO':
        if (src.dernier) { log(src.nom + ' · ECHO copie ' + src.dernier); appliquer(src, dst, src.dernier, m); }
        break;
    }
  }

  function activer(src, dst, i) {
    const s = src.slots[i];
    appliquer(src, dst, s.code, puissance(src, i));
    if (s.code !== 'ECHO') src.dernier = s.code;
  }

  // ====== ACTIONS SPÉCIALES ======
  function actionClick(type) {
    if (!demarre || fini) return;
    if (joueur.energie < COUT[type]) { hint('Pas assez d\'énergie (' + COUT[type] + ' requis).'); return; }
    if (type === 'contre') {
      if (joueur.contre) { hint('Contre-mesure déjà active.'); return; }
      joueur.energie -= COUT.contre; joueur.contre = true; mode = null;
      log('Vous activez une contre-mesure.'); hint('');
    } else if (mode && mode.type === type) {
      mode = null; hint('');
    } else {
      mode = { type: type, premier: null };
      hint(type === 'surcharge' ? 'Choisis l\'artefact à surcharger.' : 'Choisis le 1er artefact à échanger.');
    }
    render();
  }

  function slotClick(i) {
    if (!mode || fini) return;
    const s = joueur.slots[i];
    if (mode.type === 'surcharge') {
      if (!s) { hint('Emplacement vide.'); return; }
      if (joueur.energie < COUT.surcharge) { hint('Pas assez d\'énergie.'); mode = null; render(); return; }
      joueur.energie -= COUT.surcharge;
      s.boostJusqua = t + SURCHARGE_DUREE;
      log('Surcharge sur ' + s.code + ' (' + SURCHARGE_DUREE + 's)');
      mode = null; hint('');
    } else if (mode.type === 'reorg') {
      if (mode.premier === null) { mode.premier = i; hint('Choisis le 2e emplacement.'); }
      else if (mode.premier === i) { mode.premier = null; hint('Choisis le 1er artefact à échanger.'); }
      else {
        if (joueur.energie < COUT.reorg) { hint('Pas assez d\'énergie.'); mode = null; render(); return; }
        const a = mode.premier;
        [joueur.slots[a], joueur.slots[i]] = [joueur.slots[i], joueur.slots[a]];
        joueur.energie -= COUT.reorg;
        log('Réorganisation : #' + (a + 1) + ' ↔ #' + (i + 1));
        mode = null; hint('');
      }
    }
    render();
  }

  function iaAgit() {
    const options = [];
    if (ia.energie >= COUT.surcharge) options.push('surcharge');
    if (ia.energie >= COUT.reorg)     options.push('reorg');
    if (ia.energie >= COUT.contre && !ia.contre) options.push('contre');
    if (!options.length) return;
    const choix = options[rand(0, options.length - 1)];
    const occupes = [];
    ia.slots.forEach((s, i) => { if (s) occupes.push(i); });

    if (choix === 'surcharge') {
      const i = occupes[rand(0, occupes.length - 1)];
      ia.energie -= COUT.surcharge;
      ia.slots[i].boostJusqua = t + SURCHARGE_DUREE;
      log('IA · surcharge sur ' + ia.slots[i].code);
    } else if (choix === 'reorg') {
      const a = rand(0, 4); let b = rand(0, 4);
      if (a === b) b = (b + 1) % 5;
      [ia.slots[a], ia.slots[b]] = [ia.slots[b], ia.slots[a]];
      ia.energie -= COUT.reorg;
      log('IA · réorganisation');
    } else {
      ia.energie -= COUT.contre; ia.contre = true;
      log('IA · contre-mesure activée');
    }
  }

  // ====== BOUCLE ======
  function tick() {
    if (fini) return;
    t++;
    joueur.energie = Math.min(ENERGIE_MAX, joueur.energie + 1);
    ia.energie = Math.min(ENERGIE_MAX, ia.energie + 1);

    [[joueur, ia], [ia, joueur]].forEach(function (paire) {
      const src = paire[0], dst = paire[1];
      src.slots.forEach(function (s, i) {
        if (!s) return;
        const def = DEFS[s.code];
        if (def.type !== 'actif' || desactive(s)) return;
        s.compteur++;
        if (s.compteur >= def.rythme) { s.compteur = 0; activer(src, dst, i); }
      });
    });

    if (t >= prochaineIA) { iaAgit(); prochaineIA = t + rand(IA_INTERVALLE[0], IA_INTERVALLE[1]); }

    render();
    if (joueur.integrite <= 0 || ia.integrite <= 0 || t >= DUREE_MAX) {
      // Le plus d'intégrité gagne ; égalité = défaite
      terminer(joueur.integrite > ia.integrite);
    }
  }

  // ====== AFFICHAGE ======
  function htmlSlots(camp, estJoueur) {
    return camp.slots.map(function (s, i) {
      if (!s) return '<div class="slot-c vide" data-i="' + i + '"><em>Vide</em></div>';
      const def = DEFS[s.code];
      let etat = '', cls = 'slot-c r-' + def.rarete;
      if (desactive(s)) { cls += ' off'; etat = '⛔ ' + (s.desactiveJusqua - t + 1) + 's'; }
      else if (surcharge(s)) { cls += ' boost'; etat = '⚡ ' + (s.boostJusqua - t + 1) + 's'; }
      if (estJoueur && mode) cls += ' cible';
      if (estJoueur && mode && mode.premier === i) cls += ' premier';
      const pct = def.type === 'actif' ? Math.round(100 * s.compteur / def.rythme) : 100;
      const mult = puissance(camp, i);
      const info = def.type === 'passif' ? 'passif' : (def.rythme - s.compteur) + 's';
      return '<div class="' + cls + '" data-i="' + i + '">'
           + '<strong>' + s.code + '</strong>'
           + '<div class="mini"><span style="width:' + pct + '%"></span></div>'
           + '<small>' + info + (mult > 1.001 ? ' · ×' + mult.toFixed(2) : '') + '</small>'
           + '<small class="etat">' + etat + '</small></div>';
    }).join('');
  }

  function render() {
    $('timer').textContent = Math.max(0, DUREE_MAX - t);
    [['j', joueur], ['ia', ia]].forEach(function (p) {
      const k = p[0], c = p[1];
      $(k + '-int').style.width = c.integrite + '%';
      $(k + '-int-txt').textContent = c.integrite;
      $(k + '-en').style.width = (c.energie * 10) + '%';
      $(k + '-en-txt').textContent = c.energie;
      $(k + '-contre').classList.toggle('hidden', !c.contre);
    });
    $('slots-joueur').innerHTML = htmlSlots(joueur, true);
    $('slots-ia').innerHTML = htmlSlots(ia, false);
    $('act-surcharge').classList.toggle('actif', !!mode && mode.type === 'surcharge');
    $('act-reorg').classList.toggle('actif', !!mode && mode.type === 'reorg');
    ['surcharge', 'reorg', 'contre'].forEach(function (k) {
      $('act-' + k).disabled = !demarre || fini || joueur.energie < COUT[k];
    });
    $('log').innerHTML = journal.map(l => '<li>' + l.replace(/</g, '&lt;') + '</li>').join('');
  }

  // ====== FIN DE COMBAT ======
  async function envoyerResultat(victoire) {
    const ov = $('overlay');
    $('ov-titre').textContent = victoire ? '🏆 Victoire !' : '💀 Défaite';
    $('ov-txt').textContent = 'Enregistrement du résultat…';
    $('ov-retry').classList.add('hidden');
    ov.classList.remove('hidden');
    try {
      const r = await fetch(CFG.urlFin, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ combat_id: CFG.id, resultat: victoire ? 'victoire' : 'defaite' })
      });
      const j = await r.json();
      if (j.ok) { location.href = CFG.urlRes + '?id=' + CFG.id; return; }
      $('ov-txt').textContent = j.erreur || 'Erreur serveur.';
    } catch (e) {
      $('ov-txt').textContent = 'Erreur réseau.';
    }
    $('ov-retry').classList.remove('hidden');
    $('ov-retry').onclick = function () { envoyerResultat(victoire); };
  }

  function terminer(victoire) {
    if (fini) return;
    fini = true;
    clearInterval(timerId);
    render();
    envoyerResultat(victoire);
  }

  // ====== DÉMARRAGE ======
  $('btn-start').addEventListener('click', function () {
    if (demarre) return;
    demarre = true;
    this.disabled = true;
    $('btn-abandon').disabled = false;
    prochaineIA = rand(IA_INTERVALLE[0], IA_INTERVALLE[1]);
    hint('Combat en cours. Utilise les actions spéciales avec ton énergie.');
    log('Le combat commence !');
    render();
    timerId = setInterval(tick, 1000 / vitesse);
  });
  $('btn-abandon').addEventListener('click', function () {
    if (demarre && !fini && confirm('Abandonner = défaite. Continuer ?')) terminer(false);
  });
  $('act-surcharge').addEventListener('click', () => actionClick('surcharge'));
  $('act-reorg').addEventListener('click', () => actionClick('reorg'));
  $('act-contre').addEventListener('click', () => actionClick('contre'));
  $('slots-joueur').addEventListener('click', function (e) {
    const el = e.target.closest('.slot-c');
    if (el) slotClick(Number(el.dataset.i));
  });

  render();
})();
