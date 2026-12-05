// artefacts3d.js — les 8 artefacts en 3D (Three.js), partagés par le reliquaire, l'histoire et la révélation
window.Syntra3D = (function () {
  'use strict';
  if (typeof THREE === 'undefined') return null;

  const COL = { CORE: 0x22e6ff, PULSE: 0x7aa2ff, BARRIER: 0x3dffa0, GLITCH: 0xb44dff,
                ECHO: 0xff5ad1, MEND: 0x5dffd1, SURGE: 0xffa11f, NOVA: 0xffd44a };

  // texture de halo (dégradé radial) partagée
  let glowTex = null;
  function glowTexture() {
    if (glowTex) return glowTex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
    return glowTex;
  }

  function glow(color, size, opacity) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(), color: color, transparent: true, opacity: opacity,
      blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.set(size, size, 1);
    return s;
  }

  function make(code, locked) {
    const g = new THREE.Group();
    const c = COL[code] || 0xffffff;
    const solid = new THREE.MeshStandardMaterial({
      color: locked ? 0x141828 : c, emissive: locked ? 0x000000 : c, emissiveIntensity: .4,
      metalness: .75, roughness: .25, transparent: true, opacity: locked ? .55 : .95, flatShading: true });
    const wire = new THREE.MeshBasicMaterial({
      color: locked ? 0x5a6585 : 0xffffff, wireframe: true, transparent: true, opacity: locked ? .35 : .22 });
    const add = (geo, rot, scale) => {
      const m = new THREE.Mesh(geo, solid); const w = new THREE.Mesh(geo, wire);
      w.scale.setScalar(1.03);
      const sub = new THREE.Group(); sub.add(m); sub.add(w);
      if (rot) sub.userData.rot = rot;
      if (scale) sub.scale.setScalar(scale);
      g.add(sub); return sub;
    };
    const ring = (r, t, rot, tilt) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 64),
        new THREE.MeshBasicMaterial({ color: locked ? 0x3b4468 : c, transparent: true, opacity: locked ? .4 : .85 }));
      m.rotation.x = tilt || 0; const s = new THREE.Group(); s.add(m); s.userData.rot = rot; g.add(s);
    };

    switch (code) {
      case 'CORE': {
        add(new THREE.IcosahedronGeometry(.85, 1), [0, .3, .1]);
        const core = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 24),
          new THREE.MeshBasicMaterial({ color: locked ? 0x2a3150 : 0xffffff }));
        g.add(core);
        ring(1.25, .03, [.9, 0, .3], Math.PI / 2); ring(1.1, .025, [0, .8, .5], 0.3);
        break; }
      case 'PULSE':
        add(new THREE.OctahedronGeometry(.9), [.2, .9, 0]);
        ring(1.2, .03, [0, 0, 1.2], Math.PI / 2);
        break;
      case 'BARRIER':
        add(new THREE.DodecahedronGeometry(.85), [.15, .25, 0]);
        g.add(new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 14),
          new THREE.MeshBasicMaterial({ color: locked ? 0x3b4468 : c, wireframe: true, transparent: true, opacity: .25 })));
        break;
      case 'GLITCH': {
        const a = add(new THREE.TetrahedronGeometry(1), [.6, .9, .2]);
        const b = add(new THREE.TetrahedronGeometry(1), [-.5, -.7, .3]); b.rotation.x = Math.PI;
        break; }
      case 'ECHO':
        add(new THREE.TorusGeometry(.75, .13, 16, 48), [.5, .2, 0]);
        add(new THREE.TorusGeometry(.5, .09, 16, 40), [-.6, .4, .2]);
        add(new THREE.TorusGeometry(.28, .06, 12, 32), [.3, -.8, 0]);
        break;
      case 'MEND':
        add(new THREE.TorusKnotGeometry(.55, .17, 100, 12), [.3, .5, 0]);
        break;
      case 'SURGE': {
        add(new THREE.ConeGeometry(.6, 1.4, 6), [0, 1, 0]).position.y = .7;
        const dn = add(new THREE.ConeGeometry(.6, 1.4, 6), [0, 1, 0]); dn.rotation.x = Math.PI; dn.position.y = -.7;
        break; }
      case 'NOVA': {
        add(new THREE.IcosahedronGeometry(.6, 0), [.3, .5, .2]);
        const spikes = new THREE.Group();
        for (let i = 0; i < 14; i++) {
          const k = new THREE.Mesh(new THREE.ConeGeometry(.12, .9, 5), solid);
          const phi = Math.acos(1 - 2 * (i + .5) / 14), th = Math.PI * (1 + Math.sqrt(5)) * (i + .5);
          const dir = new THREE.Vector3(Math.cos(th) * Math.sin(phi), Math.sin(th) * Math.sin(phi), Math.cos(phi));
          k.position.copy(dir.clone().multiplyScalar(.95));
          k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          spikes.add(k);
        }
        spikes.userData.rot = [.2, -.4, .1]; g.add(spikes);
        ring(1.5, .03, [0, .6, 0], Math.PI / 2.4);
        break; }
      default:
        add(new THREE.IcosahedronGeometry(.8, 0), [.3, .3, 0]);
    }
    if (!locked) g.add(glow(c, 4.2, .5));
    else g.add(glow(0x39456e, 3, .18));
    return g;
  }

  // anime un artefact (dt en secondes, t = temps total)
  function animate(g, dt, t) {
    g.rotation.y += dt * .5;
    g.children.forEach(ch => {
      const r = ch.userData && ch.userData.rot;
      if (r) { ch.rotation.x += r[0] * dt; ch.rotation.y += r[1] * dt; ch.rotation.z += r[2] * dt; }
    });
  }

  return { make, animate, glow, COL };
})();
