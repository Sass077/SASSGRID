// vault.js — le Reliquaire : les 8 artefacts en anneau 3D, cliquables
(function () {
  'use strict';
  const S3 = window.Syntra3D, D = window.SYNTRA;
  const box = document.getElementById('vault'), canvas = document.getElementById('vault-canvas');
  if (!S3 || !D || !box || !canvas) { if (box) box.classList.add('hidden'); return; }

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
  catch (e) { box.classList.add('hidden'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, 1, .1, 100);
  cam.position.set(0, 2.2, 9.5); cam.lookAt(0, -.1, 0);
  scene.add(new THREE.AmbientLight(0x8899ff, .7));
  const l1 = new THREE.PointLight(0x22e6ff, 2.2, 40); l1.position.set(-5, 4, 6); scene.add(l1);
  const l2 = new THREE.PointLight(0xff4fd8, 1.8, 40); l2.position.set(6, -1, 5); scene.add(l2);
  const l3 = new THREE.PointLight(0xffffff, 1, 40); l3.position.set(0, 6, -4); scene.add(l3);

  // Plateforme lumineuse
  const mkRing = (r1, r2, col, op) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 80),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = -1.7; scene.add(m); return m;
  };
  mkRing(3.6, 3.7, 0x22e6ff, .8); mkRing(2.2, 2.25, 0x7a5cff, .5); mkRing(4.4, 4.43, 0xff4fd8, .35);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 64),
    new THREE.MeshBasicMaterial({ color: 0x0a1630, transparent: true, opacity: .45, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = -1.72; scene.add(disc);

  const ring = new THREE.Group(); scene.add(ring);
  const ids = Object.keys(D.artefacts).map(Number).sort((a, b) => a - b);
  const R = 3.6, items = [];
  ids.forEach((id, k) => {
    const a = D.artefacts[id], owned = D.owned.indexOf(id) !== -1;
    const g = S3.make(a.code, !owned);
    const ang = k / ids.length * Math.PI * 2;
    g.position.set(Math.sin(ang) * R, 0, Math.cos(ang) * R);
    g.scale.setScalar(.85);
    g.userData = { id: id, owned: owned, code: a.code, nom: a.nom, rarete: a.rarete, phase: k * .8 };
    // anneau "placé"
    const mk = new THREE.Mesh(new THREE.TorusGeometry(1.35, .035, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x3dff8a, transparent: true, opacity: .95 }));
    mk.rotation.x = Math.PI / 2; mk.position.y = -1.1; mk.visible = false; g.add(mk); g.userData.mk = mk;
    ring.add(g); items.push(g);
  });

  const label = document.getElementById('vault-label');
  const labels = { commun: 'Commun', rare: 'Rare', epique: 'Épique', legendaire: 'Légendaire', mythique: 'Mythique' };

  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    cam.position.z = w < 520 ? 12.5 : 9.5;
  }
  new ResizeObserver(resize).observe(box); resize();

  // Interaction : glisser pour tourner, cliquer un artefact pour le placer
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let drag = false, moved = 0, lastX = 0, vel = 0, hover = null;
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, cam);
    const hits = ray.intersectObjects(ring.children, true);
    for (const h of hits) {
      let o = h.object; while (o && !(o.userData && o.userData.id)) o = o.parent;
      if (o) return o;
    }
    return null;
  }
  canvas.addEventListener('pointerdown', e => { drag = true; moved = 0; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); vel = dx * .006; ring.rotation.y += vel; }
    else { hover = pick(e); canvas.style.cursor = hover ? 'pointer' : 'grab'; }
  });
  canvas.addEventListener('pointerup', e => {
    drag = false;
    if (moved < 6) {
      const o = pick(e);
      if (o) { const c = document.querySelector('.artefact[data-id="' + o.userData.id + '"]'); if (c) c.click(); }
    }
  });

  let last = performance.now(), t = 0;
  function boucle(now) {
    requestAnimationFrame(boucle);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    if (!drag) { vel *= .95; ring.rotation.y += vel + dt * .18; }
    let front = null, best = -99;
    items.forEach(g => {
      S3.animate(g, dt, t);
      g.position.y = Math.sin(t * 1.2 + g.userData.phase) * .18;
      const card = document.querySelector('.artefact[data-id="' + g.userData.id + '"]');
      g.userData.mk.visible = !!(card && card.classList.contains('place'));
      const wp = new THREE.Vector3(); g.getWorldPosition(wp);
      const s = (g === hover) ? 1.05 : .85; g.scale.setScalar(g.scale.x + (s - g.scale.x) * .15);
      if (wp.z > best) { best = wp.z; front = g; }
    });
    const f = hover || front;
    if (label && f) {
      const u = f.userData;
      const html = '<strong>' + u.nom + '</strong> · ' + (labels[u.rarete] || u.rarete) +
        (u.owned ? '' : ' · <em>signal verrouillé</em>');
      if (html !== label._h) { label.innerHTML = html; label._h = html; }
    }
    renderer.render(scene, cam);
  }
  requestAnimationFrame(boucle);
})();
