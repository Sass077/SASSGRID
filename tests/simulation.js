const M = require(__dirname + '/../assets/js/moteur.js');
const assert = require('assert');

const novaEcho = M.creerCamp('J', ['NOVA', 'ECHO', null, null, null]);
const novaAdv = M.creerCamp('IA', ['CORE', 'PULSE', 'BARRIER', null, null]);
novaAdv.bouclier = 100;
assert.strictEqual(M.appliquer(novaEcho, novaAdv, 'atk', () => 0).degats, 48);
assert.strictEqual(novaEcho.slots[0].cd, M.P.NOVA_RECHARGE + 1);
M.finDeTour(novaEcho);
assert.strictEqual(M.calcul(novaEcho, 'atk').nova, 0);

const mendEcho = M.creerCamp('J', ['MEND', 'ECHO', null, null, null]);
mendEcho.hp = 50;
M.appliquer(mendEcho, M.creerCamp('IA', [null, null, null, null, null]), 'def');
assert.strictEqual(mendEcho.hp, 58);

const glitchEcho = M.creerCamp('J', ['GLITCH', 'ECHO', null, null, null]);
const glitchAdv = M.creerCamp('IA', ['CORE', 'PULSE', 'BARRIER', null, null]);
const glitchResult = M.appliquer(glitchEcho, glitchAdv, 'atk', () => 0);
assert.strictEqual(glitchResult.glitch.split(', ').length, 2);
assert.strictEqual(glitchAdv.slots.filter(s => s && s.off).length, 2);

function partie(codesJ, niveau, politique, rnd) {
  const j = M.creerCamp('J', codesJ), ia = M.creerCamp('IA', M.configIA(niveau));
  for (let t = 1; t <= M.P.MAX_TOURS; t++) {
    M.debutTour(j); M.appliquer(j, ia, politique(j, ia, rnd), rnd); M.finDeTour(j);
    if (ia.hp <= 0) return 1;
    M.debutTour(ia); M.appliquer(ia, j, M.choixIA(ia, j, rnd), rnd); M.finDeTour(ia);
    if (j.hp <= 0) return 0;
  }
  return j.hp > ia.hp ? 1 : 0;
}
const naive = (j, ia, r) => M.choixIA(j, ia, r);
const futé = (j, ia, r) => {
  if (j.stock >= 3) return 'atk';
  if (j.hp < 35 || ia.stock >= 4) return 'def';
  if (j.stock < 2 && ia.bouclier >= 6) return 'combo';
  return r() < .35 ? 'combo' : 'atk';
};
const toujoursAtk = () => 'atk', toujoursDef = () => 'def';
const configs = {
  'départ (CORE au milieu)': ['PULSE','CORE','GLITCH','BARRIER','MEND'],
  'départ (mal placé)': ['CORE','MEND','BARRIER','GLITCH','PULSE'],
  'avec SURGE': ['PULSE','CORE','SURGE','BARRIER','MEND'],
  'full offensif': ['SURGE','CORE','NOVA','PULSE','ECHO'],
};
const N = 4000;
for (const niv of [1, 2, 4, 6]) {
  console.log('--- IA niveau', niv, ':', M.configIA(niv).join(','));
  for (const [nom, cfg] of Object.entries(configs)) {
    const res = {};
    for (const [pn, pol] of Object.entries({ naïf: naive, futé: futé, 'toujours atk': toujoursAtk, 'toujours def': toujoursDef })) {
      let w = 0; for (let i = 0; i < N; i++) w += partie(cfg, niv, pol, Math.random);
      res[pn] = Math.round(100 * w / N) + '%';
    }
    console.log(nom.padEnd(26), JSON.stringify(res));
  }
}
