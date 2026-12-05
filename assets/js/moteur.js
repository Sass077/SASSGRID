// moteur.js — règles du combat PAR TOURS (calculs purs, sans affichage)
// Utilisable dans le navigateur (window.SyntraMoteur) et dans Node (tests d'équilibrage).
(function (root, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else root.SyntraMoteur = fabrique();
})(this, function () {
  'use strict';

  // ====== PARAMÈTRES D'ÉQUILIBRAGE ======
  const P = {
    MAX_TOURS: 10,            // tours par joueur
    HP_MAX: 100,              // intégrité de départ
    STOCK_MAX: 6,             // puissance stockable (combo)
    BONUS_PAR_POINT: 0.25,    // +25 % par point de puissance sur la prochaine attaque/défense
    EFFICACITE_BOUCLIER: 1.0, // part de la valeur de défense qui devient bouclier
    BONUS_CORE: 0.25,         // CORE : +25 % par CORE voisin
    NOVA_RECHARGE: 2,         // tours pendant lesquels NOVA ne peut pas attaquer après un tir
    RIPOSTE: 0.4,             // part des dégâts absorbés par un bouclier renvoyée à l'attaquant
    IA_LECTURE: 3             // à quel point l'IA anticipe la dernière action du joueur (0 = aucune)
  };

  // Valeurs de base de chaque artefact : atk (attaque), def (défense), combo (puissance générée)
  const VAL = {
    CORE:    { atk: 0,  def: 0, combo: 1 },
    PULSE:   { atk: 8,  def: 2, combo: 2 },
    BARRIER: { atk: 2,  def: 8, combo: 1 },
    GLITCH:  { atk: 5,  def: 2, combo: 2 },
    ECHO:    { atk: 0,  def: 0, combo: 0 },          // copie un voisin
    MEND:    { atk: 2,  def: 3, combo: 2, soin: 4 },
    SURGE:   { atk: 16, def: 1, combo: 3 },
    NOVA:    { atk: 24, def: 3, combo: 4 }           // ignore les boucliers (voir calcul)
  };
  const RARETE = { CORE: 'commun', PULSE: 'commun', BARRIER: 'commun', GLITCH: 'rare',
                   ECHO: 'rare', MEND: 'epique', SURGE: 'epique', NOVA: 'legendaire' };

  // Système de l'IA selon le niveau du joueur
  function configIA(niveau) {
    if (niveau >= 6) return ['SURGE', 'CORE', 'NOVA', 'ECHO', 'BARRIER'];
    if (niveau >= 4) return ['ECHO', 'PULSE', 'CORE', 'SURGE', 'BARRIER'];
    if (niveau >= 2) return ['PULSE', 'CORE', 'SURGE', 'BARRIER', 'MEND'];
    return ['PULSE', 'CORE', 'BARRIER', 'GLITCH', 'MEND'];
  }

  function creerCamp(nom, codes) {
    return { nom: nom, hp: P.HP_MAX, stock: 0, bouclier: 0,
             slots: codes.map(c => c ? { code: c, off: false, cd: 0 } : null) };
  }

  function sourceEcho(c, i) {
    const gauche = c.slots[i - 1], droite = c.slots[i + 1];
    if (gauche && !gauche.off && gauche.code !== 'ECHO') return i - 1;
    if (droite && !droite.off && droite.code !== 'ECHO') return i + 1;
    return -1;
  }

  // Multiplicateur de position : +25 % par CORE actif voisin
  function mult(c, i) {
    let m = 1;
    [i - 1, i + 1].forEach(j => { const v = c.slots[j]; if (v && v.code === 'CORE' && !v.off) m += P.BONUS_CORE; });
    return m;
  }

  // Valeur de base d'un emplacement pour un type d'action ('atk' | 'def' | 'combo')
  function base(c, i, type) {
    const s = c.slots[i]; let code = s.code;
    if (code === 'ECHO') {                       // copie le voisin de gauche, sinon de droite
      const sourceIndex = sourceEcho(c, i);
      if (sourceIndex < 0) return 0;
      const src = c.slots[sourceIndex];
      if (src.code === 'NOVA' && type === 'atk' && src.cd > 0) return 0;
      return VAL[src.code][type];
    }
    if (code === 'NOVA' && type === 'atk' && s.cd > 0) return 0;   // NOVA en recharge
    return VAL[code][type];
  }
  const valeur = (c, i, type) => base(c, i, type) * mult(c, i);

  // Chaîne d'artefacts qui s'activent (de gauche à droite), avec leur contribution
  function chaine(c, type) {
    const ch = [];
    c.slots.forEach((s, i) => {
      if (!s || s.off) return;
      let sourceCode = s.code;
      let sourceIndex = i;
      if (s.code === 'ECHO') {
        sourceIndex = sourceEcho(c, i);
        if (sourceIndex >= 0) sourceCode = c.slots[sourceIndex].code;
      }
      ch.push({ i: i, code: s.code, sourceCode: sourceCode, sourceIndex: sourceIndex, v: valeur(c, i, type) });
    });
    return ch;
  }

  // Calcule ce que donnerait une action (sans rien modifier)
  function calcul(c, type) {
    const ch = chaine(c, type);
    const somme = ch.reduce((a, p) => a + p.v, 0);
    const bonus = 1 + c.stock * P.BONUS_PAR_POINT;
    if (type === 'atk') {
      const nova = ch.filter(p => p.sourceCode === 'NOVA').reduce((a, p) => a + p.v, 0);
      return { ch: ch, normal: (somme - nova) * bonus, nova: nova * bonus, bonus: bonus };
    }
    if (type === 'def') {
      const soin = ch.filter(p => p.sourceCode === 'MEND')
        .reduce((a, p) => a + VAL.MEND.soin * mult(c, p.i), 0);
      return { ch: ch, shield: somme * bonus * P.EFFICACITE_BOUCLIER, soin: soin, bonus: bonus };
    }
    const variete = new Set(ch.map(p => RARETE[p.code])).size;       // bonus de variété de raretés
    let gain = ch.length ? Math.floor((somme + variete) / 2) : 0;
    if (ch.length) gain = Math.max(1, Math.min(P.STOCK_MAX, gain));
    return { ch: ch, gain: gain, variete: variete, somme: somme };
  }

  // Applique l'action et renvoie un compte rendu pour l'affichage
  function appliquer(c, adv, type, rnd) {
    rnd = rnd || Math.random;
    c.derniere = type;                         // mémorisé : l'IA s'en sert pour contrer
    const r = calcul(c, type), out = { type: type, ch: r.ch };
    if (type === 'atk') {
      const absorbe = Math.min(adv.bouclier, r.normal);
      adv.bouclier -= absorbe;
      out.degats = Math.max(0, Math.round(r.normal - absorbe + r.nova));
      out.absorbe = Math.round(absorbe);
      out.brut = Math.round(r.normal + r.nova);
      adv.hp = Math.max(0, adv.hp - out.degats);
      out.riposte = Math.round(absorbe * P.RIPOSTE);               // le bouclier renvoie une partie du coup
      if (out.riposte > 0) c.hp = Math.max(0, c.hp - out.riposte);
      r.ch.forEach(p => {
        if (p.sourceCode === 'NOVA' && p.v > 0) c.slots[p.sourceIndex].cd = P.NOVA_RECHARGE + 1;
      });
      const desactives = [];
      r.ch.filter(p => p.sourceCode === 'GLITCH').forEach(() => {
        const cand = [];
        adv.slots.forEach((s, i) => { if (s && !s.off) cand.push(i); });
        if (cand.length) {
          const i = cand[Math.floor(rnd() * cand.length)];
          adv.slots[i].off = true; desactives.push(adv.slots[i].code);
        }
      });
      if (desactives.length) {
        out.glitch = desactives.join(', ');
      }
      c.stock = 0;
    } else if (type === 'def') {
      c.bouclier = Math.round(r.shield); out.bouclier = c.bouclier;
      if (r.soin > 0) { const av = c.hp; c.hp = Math.min(P.HP_MAX, c.hp + Math.round(r.soin)); out.soin = c.hp - av; }
      c.stock = 0;
    } else {
      const av = c.stock; c.stock = Math.min(P.STOCK_MAX, c.stock + r.gain); out.gain = c.stock - av;
    }
    return out;
  }

  // Début de tour : le bouclier posé au tour précédent se dissipe
  function debutTour(c) { const had = c.bouclier > 0; c.bouclier = 0; return had; }
  // Fin de tour : les artefacts désactivés se réactivent, recharge de NOVA
  function finDeTour(c) { c.slots.forEach(s => { if (s) { s.off = false; if (s.cd > 0) s.cd--; } }); }

  // Choix de l'IA (pondéré, avec un peu d'intuition)
  function choixIA(ia, adv, rnd) {
    rnd = rnd || Math.random;
    const w = { atk: 3, def: 2, combo: 2 };
    if (ia.stock >= 3) { w.atk += 4; w.combo = 0.3; }
    if (ia.stock >= P.STOCK_MAX) w.combo = 0;
    if (ia.hp < 35) w.def += 3;
    if (adv.stock >= 4) w.def += 2;                  // le joueur prépare un gros coup
    if (adv.bouclier >= 8 && ia.stock < 2) { w.combo += 2; w.atk -= 1.5; }
    // Pierre-feuille-ciseaux : défendre contre une attaque, combo contre une défense, attaquer un combo
    const CONTRE = { atk: 'def', def: 'combo', combo: 'atk' };
    if (adv.derniere) w[CONTRE[adv.derniere]] += P.IA_LECTURE;
    const tot = w.atk + w.def + w.combo; let t = rnd() * tot;
    if ((t -= w.atk) < 0) return 'atk';
    if ((t -= w.def) < 0) return 'def';
    return 'combo';
  }

  return { P: P, VAL: VAL, RARETE: RARETE, configIA: configIA, creerCamp: creerCamp, mult: mult, valeur: valeur,
           chaine: chaine, calcul: calcul, appliquer: appliquer, debutTour: debutTour, finDeTour: finDeTour, choixIA: choixIA };
});
