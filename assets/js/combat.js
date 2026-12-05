// combat.js — interface du combat, état et résultats gérés par le serveur
(function () {
  'use strict';
  const CFG = window.COMBAT, M = window.SyntraMoteur;
  if (!CFG || !M || !CFG.state) return;
  const P = M.P;
  const vitesse = Math.min(20, Math.max(1, Number(new URLSearchParams(location.search).get('vitesse')) || 1));
  const DELAI = 520;
  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms / vitesse));
  const NOMS = { atk: 'Attaque', def: 'Défense', combo: 'Combo' };
  const fmt = x => String(Math.round(x * 10) / 10).replace(/\.0$/, '');
  const joueur = M.creerCamp(CFG.state.joueur.nom, CFG.state.joueur.slots.map(s => s ? s.code : null));
  const ia = M.creerCamp(CFG.state.ia.nom, CFG.state.ia.slots.map(s => s ? s.code : null));
  let tour = 1, actif = 'joueur', version = 0, resultat = null, occupe = false, fini = false, journal = [];

  function synchroniser(etat) {
    function copier(destination, source) {
      destination.nom = source.nom;
      destination.hp = source.hp;
      destination.stock = source.stock;
      destination.bouclier = source.bouclier;
      destination.derniere = source.derniere;
      destination.slots = source.slots.map(s => s ? {
        code: s.code, off: !!s.off, cd: Number(s.cd) || 0
      } : null);
    }
    copier(joueur, etat.joueur);
    copier(ia, etat.ia);
    tour = etat.tour;
    actif = etat.active;
    version = etat.version;
    resultat = etat.resultat;
    fini = etat.status !== 'en_cours';
  }

  function log(txt) {
    journal.unshift('[T' + tour + '] ' + txt);
    if (journal.length > 14) journal.pop();
  }
  function hint(txt) { $('hint').textContent = txt; }
  const cote = c => c === joueur ? 'joueur' : 'ia';
  const pref = c => c === joueur ? 'j' : 'ia';

  function fx(c, texte, cls, gauche) {
    const side = $('side-' + cote(c));
    if (!side) return;
    const sp = document.createElement('span');
    sp.className = 'fx ' + cls;
    sp.textContent = texte;
    sp.style.left = (gauche !== undefined ? gauche : 20 + Math.random() * 60) + '%';
    side.appendChild(sp);
    setTimeout(() => sp.remove(), 1300);
    if (cls === 'dmg') {
      side.classList.add('hit');
      setTimeout(() => side.classList.remove('hit'), 350);
    }
  }

  function flash(c, i, type, value) {
    const el = $('slots-' + cote(c)).querySelector('.slot-c[data-i="' + i + '"]');
    if (el) {
      el.classList.add('flash', 'f-' + type);
      setTimeout(() => el.classList.remove('flash', 'f-' + type), 480 / vitesse + 120);
    }
    if (value > 0) fx(c, '+' + fmt(value), 'chain f-' + type, (i + .5) * 20);
  }

  function htmlSlots(c) {
    return c.slots.map(function (s, i) {
      if (!s) return '<div class="slot-c vide" data-i="' + i + '"><em>Vide</em></div>';
      const rarete = M.RARETE[s.code];
      let cls = 'slot-c r-' + rarete, etat = '';
      if (s.off) { cls += ' off'; etat = '⛔ désactivé'; }
      else if (s.code === 'NOVA' && s.cd > 0) { etat = '⏳ recharge ' + s.cd; }
      const atk = fmt(M.valeur(c, i, 'atk'));
      const def = fmt(M.valeur(c, i, 'def'));
      const combo = fmt(M.valeur(c, i, 'combo'));
      const multiplicateur = M.mult(c, i);
      return '<div class="' + cls + '" data-i="' + i + '"><strong>' + s.code + '</strong>'
           + '<span class="vals"><b class="va">⚔' + atk + '</b><b class="vd">🛡' + def + '</b><b class="vc">🔗' + combo + '</b></span>'
           + '<small>' + (multiplicateur > 1.001 ? '×' + multiplicateur.toFixed(2) + ' (CORE)' : '&nbsp;') + '</small>'
           + '<small class="etat">' + etat + '</small></div>';
    }).join('');
  }

  function render() {
    $('tour').textContent = 'Tour ' + Math.min(tour, P.MAX_TOURS) + ' / ' + P.MAX_TOURS;
    $('banniere').textContent = fini ? 'Combat terminé' : 'À VOUS DE JOUER';
    $('banniere').className = 'banniere ' + (actif === 'joueur' ? 'b-j' : 'b-ia');
    $('side-joueur').classList.toggle('actif', actif === 'joueur' && !fini);
    $('side-ia').classList.toggle('actif', actif === 'ia' && !fini);
    [joueur, ia].forEach(function (camp) {
      const k = pref(camp);
      $(k + '-int').style.width = camp.hp + '%';
      $(k + '-int-txt').textContent = camp.hp;
      $(k + '-en').style.width = (camp.stock / P.STOCK_MAX * 100) + '%';
      $(k + '-en-txt').textContent = camp.stock + '/' + P.STOCK_MAX
        + (camp.stock ? ' (+' + Math.round(camp.stock * P.BONUS_PAR_POINT * 100) + ' %)' : '');
      const shield = $(k + '-sh');
      shield.textContent = '🛡 ' + Math.round(camp.bouclier);
      shield.classList.toggle('hidden', camp.bouclier <= 0);
    });
    $('slots-joueur').innerHTML = htmlSlots(joueur);
    $('slots-ia').innerHTML = htmlSlots(ia);

    const atk = M.calcul(joueur, 'atk');
    const def = M.calcul(joueur, 'def');
    const combo = M.calcul(joueur, 'combo');
    $('pv-atk').textContent = '≈ ' + Math.round(atk.normal + atk.nova) + ' dégâts';
    $('pv-def').textContent = '≈ ' + Math.round(def.shield) + ' bouclier'
      + (def.soin > 0 ? ' · +' + Math.round(def.soin) + ' PV' : '');
    $('pv-combo').textContent = '+' + (Math.min(P.STOCK_MAX, joueur.stock + combo.gain) - joueur.stock) + ' puissance';

    const libre = actif === 'joueur' && !occupe && !fini;
    ['atk', 'def', 'combo'].forEach(type => { $('act-' + type).disabled = !libre; });
    $('btn-abandon').disabled = fini || occupe;
    $('log').innerHTML = journal.map(text => '<li>' + text.replace(/</g, '&lt;') + '</li>').join('');
  }

  async function montrerEvenements(events) {
    for (const event of events) {
      if (event.actor === 'system') {
        log(event.message);
        continue;
      }
      const camp = event.actor === 'joueur' ? joueur : ia;
      const adv = camp === joueur ? ia : joueur;
      const action = event.action;
      const outcome = event.outcome;
      if (event.bouclierDissipe) log('Le bouclier de l’IA se dissipe');
      log(camp.nom + ' → ' + NOMS[action].toUpperCase());
      for (const p of outcome.ch) {
        flash(camp, p.i, action, p.v);
        await sleep(DELAI);
      }

      if (action === 'atk') {
        if (outcome.absorbe > 0) {
          log('Bouclier : −' + outcome.absorbe + ' (riposte ' + outcome.riposte + ')');
          fx(adv, '🛡 −' + outcome.absorbe, 'block');
        }
        log(outcome.degats + ' dégâts' + (outcome.glitch ? ' · GLITCH désactive ' + outcome.glitch : ''));
        if (outcome.degats > 0) fx(adv, '-' + outcome.degats, 'dmg');
        if (outcome.riposte > 0) fx(camp, '-' + outcome.riposte + ' riposte', 'dmg');
        if (outcome.glitch) fx(adv, '⛔ ' + outcome.glitch, 'glitch');
      } else if (action === 'def') {
        log('Bouclier ' + outcome.bouclier + (outcome.soin ? ' · +' + outcome.soin + ' PV' : ''));
        fx(camp, '🛡 ' + outcome.bouclier, 'block');
        if (outcome.soin) fx(camp, '+' + outcome.soin, 'heal');
      } else {
        log('Puissance +' + outcome.gain);
        fx(camp, '🔗 +' + outcome.gain, 'combo');
      }
    }
  }

  function allerAuResultat() {
    $('ov-titre').textContent = resultat === 'victoire' ? '🏆 Victoire !' : '💀 Défaite';
    $('ov-txt').textContent = 'Résultat enregistré par le serveur.';
    $('ov-retry').classList.add('hidden');
    $('overlay').classList.remove('hidden');
    setTimeout(() => { location.href = CFG.urlRes + '?id=' + CFG.id; }, 700);
  }

  async function resynchroniser(versionAvant) {
    const url = CFG.urlAction + '?combat_id=' + encodeURIComponent(CFG.id);
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    const payload = await response.json();
    if (!response.ok || !payload.ok || !payload.state) throw new Error('Synchronisation impossible.');
    synchroniser(payload.state);
    if (payload.finished) {
      allerAuResultat();
      return;
    }
    hint(payload.state.version > versionAvant
      ? 'Action enregistrée; état resynchronisé avec le serveur.'
      : 'État resynchronisé. Réessaie ton action.');
  }

  async function jouer(action) {
    if (actif !== 'joueur' || occupe || fini) return;
    const versionAvant = version;
    occupe = true;
    render();
    hint(action === 'abandon' ? 'Abandon en cours…' : 'Le serveur résout le tour…');

    try {
      const response = await fetch(CFG.urlAction, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRF-Token': CFG.csrf
        },
        body: JSON.stringify({ combat_id: CFG.id, version: version, action: action })
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        if (payload.state) synchroniser(payload.state);
        if (payload.finished || payload.status === 'victoire' || payload.status === 'defaite') {
          allerAuResultat();
          return;
        }
        hint(payload.erreur || 'Action refusée par le serveur.');
        return;
      }

      await montrerEvenements(payload.events || []);
      synchroniser(payload.state);
      if (payload.finished) {
        log(payload.status === 'victoire' ? 'VICTOIRE' : 'DÉFAITE'
          + (joueur.hp === ia.hp ? ' (égalité)' : ''));
        render();
        allerAuResultat();
        return;
      }
      hint('À vous : attaquer, défendre ou préparer un combo ?');
    } catch (e) {
      try {
        await resynchroniser(versionAvant);
      } catch (syncError) {
        hint('Erreur réseau. Recharge la page pour reprendre le combat enregistré.');
      }
    } finally {
      occupe = false;
      render();
    }
  }

  [['atk', 'act-atk'], ['def', 'act-def'], ['combo', 'act-combo']].forEach(function (pair) {
    $(pair[1]).addEventListener('click', () => jouer(pair[0]));
  });
  $('btn-abandon').addEventListener('click', function () {
    if (!fini && !occupe && confirm('Abandonner = défaite. Continuer ?')) jouer('abandon');
  });

  synchroniser(CFG.state);
  log('Combat synchronisé avec le serveur. Vous jouez en premier.');
  hint('À vous : attaquer, défendre ou préparer un combo ?');
  render();
})();
