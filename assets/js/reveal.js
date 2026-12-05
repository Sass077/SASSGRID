// reveal.js — séquence "Artefact découvert" (résultat d'une victoire)
(function () {
  'use strict';
  const S3 = window.Syntra3D, R = window.REVEAL, ov = document.getElementById('reveal');
  if (!R || !ov) return;
  const cle = 'syntra_revele_' + R.key;
  try { if (sessionStorage.getItem(cle)) return; } catch (e) {}
  if (!S3) return;                                   // sans WebGL, on n'affiche rien

  const canvas = document.getElementById('reveal-canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
  catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  ov.classList.remove('hidden');
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 200); cam.position.set(0, 0, 11);
  scene.add(new THREE.AmbientLight(0x8899ff, .8));
  const col = S3.COL[R.code] || 0xffffff;
  const pl = new THREE.PointLight(col, 3, 40); pl.position.set(3, 3, 6); scene.add(pl);
  const pl2 = new THREE.PointLight(0xffffff, 1.2, 40); pl2.position.set(-4, -2, 5); scene.add(pl2);

  const art = S3.make(R.code, false); art.position.y = -4; art.scale.setScalar(.01); scene.add(art);

  // explosion de particules
  const N = 700, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), v = 3 + Math.random() * 9;
    vel.push(new THREE.Vector3(Math.sin(ph) * Math.cos(th) * v, Math.sin(ph) * Math.sin(th) * v, Math.cos(ph) * v));
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .12, color: col, transparent: true, opacity: 1,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(pts);

  // ondes de choc
  const waves = [];
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(new THREE.RingGeometry(.95, 1, 64),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(w); waves.push(w);
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    cam.position.z = w < h ? 15 : 11;
  }
  addEventListener('resize', resize); resize();

  const ease = x => 1 - Math.pow(1 - x, 3);
  let t = 0, last = performance.now(), run = true, shown = false;
  function boucle(now) {
    if (!run) return;
    requestAnimationFrame(boucle);
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;

    // particules : explosion puis ralentissement
    const p = pg.attributes.position.array, f = Math.max(0, 1 - t / 3);
    for (let i = 0; i < N; i++) {
      p[i * 3] += vel[i].x * dt * f; p[i * 3 + 1] += vel[i].y * dt * f; p[i * 3 + 2] += vel[i].z * dt * f;
    }
    pg.attributes.position.needsUpdate = true;
    pts.material.opacity = Math.max(.15, 1 - t / 6);

    // ondes
    waves.forEach((w, i) => {
      const k = t - .3 - i * .5;
      if (k > 0 && k < 2) { w.scale.setScalar(1 + ease(k / 2) * 14); w.material.opacity = (1 - k / 2) * .8; }
      else w.material.opacity = 0;
    });

    // artefact : montée + apparition
    const a = ease(Math.min(1, Math.max(0, (t - .6) / 2.2)));
    art.position.y = -4 + a * 4 + Math.sin(t * 1.4) * .15;
    art.scale.setScalar(.01 + a * 1.7);
    S3.animate(art, dt, t);
    cam.position.x = Math.sin(t * .35) * 1.2; cam.lookAt(0, 0, 0);

    if (!shown && t > 1.8) { shown = true; ov.classList.add('show-txt'); }
    renderer.render(scene, cam);
  }
  requestAnimationFrame(boucle);

  document.getElementById('rv-close').addEventListener('click', function () {
    run = false; ov.classList.add('hidden'); renderer.dispose();
    try { sessionStorage.setItem(cle, '1'); } catch (e) {}
  });
})();
