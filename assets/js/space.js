// space.js — fond spatial 3D (étoiles, nébuleuses, débris) sur toutes les pages
(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;
  const canvas = document.getElementById('space-bg');
  if (!canvas) return;
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = Math.min(innerWidth, innerHeight) < 700;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true }); }
  catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(70, 1, 1, 4000);

  // Étoiles : coquille sphérique autour de la caméra
  function etoiles(n, taille, couleur, rMin, rMax) {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = rMin + Math.random() * (rMax - rMin);
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
      pos[i * 3 + 2] = r * Math.cos(ph);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({
      size: taille, color: couleur, transparent: true, opacity: .9, depthWrite: false,
      blending: THREE.AdditiveBlending }));
  }
  const nb = mobile ? 0.5 : 1;
  const s1 = etoiles(Math.floor(1400 * nb), 2.2, 0xffffff, 600, 1800);
  const s2 = etoiles(Math.floor(500 * nb), 3.6, 0x9fd0ff, 500, 1500);
  const s3 = etoiles(Math.floor(160 * nb), 5.5, 0xff9be8, 400, 1300);
  scene.add(s1, s2, s3);

  // Nébuleuses : grands sprites colorés
  function tex(c1, c2) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, c1); g.addColorStop(.5, c2); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }
  const nebs = [];
  [['rgba(140,60,255,.55)', 'rgba(80,20,160,.25)', -900, 300, -1300, 1500],
   ['rgba(0,190,255,.45)', 'rgba(10,70,150,.2)', 1000, -250, -1400, 1700],
   ['rgba(255,60,170,.35)', 'rgba(120,20,90,.18)', 100, -500, -1500, 1600],
   ['rgba(60,120,255,.35)', 'rgba(20,40,120,.15)', -300, 700, 1400, 1500]].forEach(d => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex(d[0], d[1]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(d[2], d[3], d[4]); sp.scale.set(d[5], d[5], 1);
    scene.add(sp); nebs.push(sp);
  });

  // Débris technologiques qui dérivent
  const debris = [];
  const dm = new THREE.MeshBasicMaterial({ color: 0x3b6ea5, wireframe: true, transparent: true, opacity: .35 });
  for (let i = 0; i < (mobile ? 6 : 14); i++) {
    const m = new THREE.Mesh(i % 2 ? new THREE.OctahedronGeometry(14 + Math.random() * 26) : new THREE.IcosahedronGeometry(12 + Math.random() * 22), dm);
    const th = Math.random() * Math.PI * 2, r = 250 + Math.random() * 500;
    m.position.set(Math.cos(th) * r, (Math.random() - .5) * 400, Math.sin(th) * r);
    m.userData.v = [(Math.random() - .5) * .3, (Math.random() - .5) * .3];
    scene.add(m); debris.push(m);
  }

  // Parallaxe souris / gyroscope léger
  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', e => {
    mx = (e.clientX / innerWidth - .5); my = (e.clientY / innerHeight - .5);
  }, { passive: true });

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let last = performance.now(), vitesse = 1;
  window.SyntraWarp = function () { vitesse = 14; };   // accélération ponctuelle ("saut" spatial)

  function boucle(now) {
    requestAnimationFrame(boucle);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    vitesse += (1 - vitesse) * Math.min(1, dt * 3);
    const k = reduit ? 0 : dt * vitesse;
    s1.rotation.y += k * .004; s2.rotation.y += k * .007; s2.rotation.x += k * .002; s3.rotation.y -= k * .01;
    nebs.forEach((n, i) => { n.material.rotation += k * .004 * (i % 2 ? 1 : -1); });
    debris.forEach(d => { d.rotation.x += k * d.userData.v[0]; d.rotation.y += k * d.userData.v[1]; });
    tx += (mx - tx) * .04; ty += (my - ty) * .04;
    cam.rotation.y = -tx * .35; cam.rotation.x = -ty * .22;
    renderer.render(scene, cam);
  }
  requestAnimationFrame(boucle);

  // petit "saut" visuel quand on clique un lien interne
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (a && a.host === location.host) window.SyntraWarp();
  });
})();
