// story.js — histoire : texte défilant puis "Séquence de découverte" 3D des 5 artefacts de départ
(function () {
  'use strict';
  const root = document.getElementById('story');
  if (!root) return;
  const next = root.dataset.next;
  const pCrawl = document.getElementById('phase-crawl'), pDec = document.getElementById('phase-decouverte');
  const skip = document.getElementById('btn-skip'), btnEnter = document.getElementById('btn-enter');
  const log = document.getElementById('scan-log');
  let phase = 1, decStarted = false;

  const fin = () => { try { localStorage.setItem('syntra_histoire', '1'); } catch (e) {} location.href = next; };
  btnEnter.addEventListener('click', fin);

  function versDecouverte() {
    if (phase === 2) return;
    phase = 2; pCrawl.classList.add('hidden'); pDec.classList.remove('hidden');
    skip.textContent = 'Passer ›';
    demarrerDecouverte();
  }
  skip.addEventListener('click', function () { if (phase === 1) versDecouverte(); else fin(); });
  const crawl = document.querySelector('.crawl');
  crawl.addEventListener('animationend', versDecouverte);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) skip.textContent = 'Continuer ›';

  const LISTE = [
    ['CORE', 'Commun', 'Le Noyau. Amplifie ses voisins de 25 %.'],
    ['PULSE', 'Commun', 'Polyvalent : Attaque 8 · Défense 2 · Combo 2.'],
    ['BARRIER', 'Commun', 'Spécialiste de la défense : Défense 8 · Attaque 2.'],
    ['GLITCH', 'Rare', 'Attaque 5. Désactive un artefact adverse à son prochain tour.'],
    ['MEND', 'Épique', 'Défense 3. Quand tu défends, il te soigne de 4.']
  ];

  function ligne(txt, cls) {
    const p = document.createElement('p'); if (cls) p.className = cls; log.appendChild(p);
    let i = 0; (function typer() { p.textContent = txt.slice(0, ++i); if (i < txt.length) setTimeout(typer, 16); })();
    log.scrollTop = log.scrollHeight;
  }

  function demarrerDecouverte() {
    if (decStarted) return; decStarted = true;
    const S3 = window.Syntra3D, canvas = document.getElementById('stage');
    let renderer = null;
    if (S3) { try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) {} }
    ligne('> Balayage de la soute de SYNTRA…');

    if (!renderer) {                                   // repli sans 3D
      let k = 0; (function nxt() {
        if (k >= LISTE.length) { btnEnter.classList.remove('hidden'); return; }
        const a = LISTE[k++]; ligne('› Signal ' + k + '/5 — ' + a[0] + ' (' + a[1] + ') — ' + a[2], 'ok'); setTimeout(nxt, 1300);
      })(); return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 300);
    scene.add(new THREE.AmbientLight(0x8899ff, .8));
    const pl = new THREE.PointLight(0xffffff, 2.4, 30); scene.add(pl);

    // étoiles filantes le long du trajet
    const N = 500, pp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - .5) * 40; pp[i * 3 + 1] = (Math.random() - .5) * 24; pp[i * 3 + 2] = 10 - Math.random() * 90; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: .09, color: 0xbfe0ff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })));

    const arts = LISTE.map((a, k) => {
      const g = S3.make(a[0], false);
      g.position.set(k % 2 ? 2.6 : -2.6, (k % 3 - 1) * .7, -8 - k * 8);
      g.scale.setScalar(.001); g.userData = { vu: false, t0: 0, z: g.position.z, nom: a[0], sx: k % 2 ? 1 : -1 };
      scene.add(g); return g;
    });

    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      const kx = cam.aspect < 1 ? .42 : 1;            // écran portrait : artefacts plus proches du centre
      arts.forEach(g => { g.position.x = g.userData.sx * 2.6 * kx; });
    }
    addEventListener('resize', resize); resize();

    let t = 0, last = performance.now(), nb = 0, fini = false;
    const zFin = arts[arts.length - 1].userData.z + 6;
    function boucle(now) {
      requestAnimationFrame(boucle);
      const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
      // vol vers l'avant, ralentit à l'approche de chaque artefact
      let v = 3.4;
      arts.forEach(a => { const d = cam.position.z - a.userData.z; if (d > 0 && d < 12) v = Math.min(v, .9 + d * .22); });
      if (cam.position.z > zFin) cam.position.z -= v * dt;
      else if (!fini) { fini = true; setTimeout(() => btnEnter.classList.remove('hidden'), 700); }
      cam.position.x = Math.sin(t * .4) * .4; cam.position.y = Math.cos(t * .3) * .2;
      pl.position.set(cam.position.x + 2, cam.position.y + 2, cam.position.z - 3);

      arts.forEach((g, i) => {
        S3.animate(g, dt, t);
        if (!g.userData.vu && cam.position.z - g.userData.z < 15) {
          g.userData.vu = true; g.userData.t0 = t; nb++;
          const a = LISTE[i]; ligne('› Signal ' + (i + 1) + '/5 — ' + a[0] + ' [' + a[1] + '] — ' + a[2], 'ok');
        }
        if (g.userData.vu) { const k = Math.min(1, (t - g.userData.t0) / .9); g.scale.setScalar(1.25 * (1 - Math.pow(1 - k, 3)) * (1 + Math.sin(k * Math.PI) * .25)); }
      });
      renderer.render(scene, cam);
    }
    requestAnimationFrame(boucle);
  }
})();
