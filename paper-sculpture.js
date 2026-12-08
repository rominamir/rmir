const frame = document.querySelector('.frame');
const reset = document.querySelector('#sculpture-reset');
const links = [...frame.querySelectorAll('.choice')];
const status = document.querySelector('#sculpture-status');

async function createView() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'sculpture';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', '3D sculpture. Use arrow keys to rotate or select either hemisphere with a click.');
  frame.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 50);
  scene.add(new THREE.HemisphereLight(0xfff8f0, 0xa18aa6, 1.35));
  const key = new THREE.DirectionalLight(0xfff1df, 3);
  key.position.set(-3.6, 5, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 18 });
  key.shadow.normalBias = .018;
  key.shadow.bias = -.0002;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xc3d2ff, .7);
  fill.position.set(4, -2, 3);
  scene.add(fill);
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(30, 30),
    new THREE.ShadowMaterial({ color: 0x5a372e, opacity: .12 }));
  backdrop.position.z = -.68;
  backdrop.receiveShadow = true;
  scene.add(backdrop);
  const sculpture = new THREE.Group();
  scene.add(sculpture);
  const left = new THREE.Group();
  const right = new THREE.Group();
  sculpture.add(left, right);

  function paper(group, color, point) {
    const positions = [];
    const indices = [];
    const steps = 96;
    const across = 12;
    for (let row = 0; row <= steps; row++) {
      for (let col = 0; col <= across; col++) {
        positions.push(...point(row / steps, col / across));
        if (row < steps && col < across) {
          const i = row * (across + 1) + col;
          indices.push(i, i + across + 1, i + 1, i + 1, i + across + 1, i + across + 2);
        }
      }
    }
    const count = positions.length / 3;
    const face = indices.slice();
    for (let i = 0; i < count; i++) {
      positions.push(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2] - .026);
    }
    for (let i = 0; i < face.length; i += 3) {
      indices.push(face[i + 2] + count, face[i + 1] + count, face[i] + count);
    }
    function edge(a, b) {
      indices.push(a, b, a + count, b, b + count, a + count);
    }
    for (let i = 0; i < across; i++) {
      const start = steps * (across + 1);
      edge(i + 1, i);
      edge(start + i, start + i + 1);
    }
    for (let i = 0; i < steps; i++) {
      const start = i * (across + 1);
      const next = start + across + 1;
      edge(start, next);
      edge(next + across, start + across);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
      color, roughness: .61, sheen: .45, sheenRoughness: .81,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), .33),
      side: THREE.DoubleSide
    }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  for (let layer = 0; layer < 11; layer++) {
    paper(left, 0x1750ed, (t, u) => {
      const y = 1 - 2 * t;
      const across = (layer + .94 * u) / 11;
      const contour = Math.max(.008, Math.sin(Math.PI * t)) ** .52;
      const sweep = Math.sin(t * Math.PI * 2 - .65);
      const depth = .16 + .31 * Math.sin(across * Math.PI * .9);
      return [
        -.125 - across * contour * (1.02 + .16 * sweep),
        y * (1.34 - across * .10) + .20 * across * contour * sweep,
        contour * (depth + .125 * Math.sin(u * Math.PI * .83) + .18 * across * sweep)
      ];
    });
  }
  paper(right, 0xef503a, (t, u) => {
    const taper = Math.max(.006, Math.sin(Math.PI * t)) ** .5;
    const turn = (t - .1) * Math.PI * 3.5;
    const x = .49 + .23 * Math.sin(turn);
    const section = (u - .5) * taper;
    return [
      .11 + taper * x + section * (.52 + .15 * Math.cos(turn)),
      1.34 - 2.68 * t + section * .49 * Math.cos(turn),
      .39 * Math.cos(turn) * taper + section * .72 * Math.sin(turn) + .13 * Math.sin(Math.PI * u) * taper
    ];
  });

  const neutralYaw = -.17;
  const neutralPitch = -.11;
  let yaw = neutralYaw;
  let pitch = neutralPitch;
  let active = null;
  const ray = new THREE.Raycaster();
  const cursor = new THREE.Vector2();

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    cursor.set((event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(cursor, camera);
    return ray.intersectObjects(sculpture.children, true)[0]?.object.parent ?? null;
  }

  function highlight(group) {
    if (group === active) return;
    active = group;
    canvas.style.cursor = group ? 'pointer' : '';
    links.forEach((link, i) => link.toggleAttribute('data-highlight', group === (i ? right : left)));
    draw();
  }
  function draw() {
    if (!frame.classList.contains('show-sculpture')) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = Math.max(5.75, 4.1 / camera.aspect);
    left.position.z = active === left ? .10 : 0;
    right.position.z = active === right ? .10 : 0;
    camera.updateProjectionMatrix();
    sculpture.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
  }
  new ResizeObserver(draw).observe(canvas);

  let pointer;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { x: event.clientX, y: event.clientY, yaw, pitch, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!event.isPrimary) return;
    if (!pointer) {
      if (event.pointerType === 'mouse') highlight(pick(event));
      return;
    }
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.moved ||= Math.hypot(dx, dy) > 5;
    if (!pointer.moved) return;
    highlight(null);
    yaw = pointer.yaw + dx * .012;
    pitch = Math.max(-1.1, Math.min(1.1, pointer.pitch + dy * .009));
    draw();
  });
  canvas.addEventListener('pointercancel', () => { pointer = null; });
  canvas.addEventListener('pointerup', event => {
    if (!event.isPrimary || !pointer) return;
    if (!pointer.moved) {
      const group = pick(event);
      if (group) links[group === left ? 0 : 1].click();
    }
    pointer = null;
  });
  canvas.addEventListener('keydown', event => {
    const step = .16;
    if (event.key === 'ArrowLeft') yaw -= step;
    else if (event.key === 'ArrowRight') yaw += step;
    else if (event.key === 'ArrowUp') pitch = Math.max(-1.1, pitch - step);
    else if (event.key === 'ArrowDown') pitch = Math.min(1.1, pitch + step);
    else return;
    event.preventDefault();
    draw();
  });
  canvas.addEventListener('pointerleave', () => highlight(null));
  links.forEach((link, i) => {
    const group = i ? right : left;
    link.addEventListener('pointerenter', () => highlight(group));
    link.addEventListener('pointerleave', () => highlight(null));
    link.addEventListener('focus', () => highlight(group));
    link.addEventListener('blur', () => highlight(null));
  });
  reset.addEventListener('click', () => {
    yaw = neutralYaw;
    pitch = neutralPitch;
    draw();
  });
  function useStill() {
    frame.classList.remove('show-sculpture');
    reset.hidden = true;
    status.textContent = '';
  }
  canvas.addEventListener('webglcontextlost', useStill);
  frame.classList.add('show-sculpture');
  try {
    draw();
  } catch (error) {
    useStill();
    throw error;
  }
  reset.hidden = false;
  status.textContent = 'Drag to rotate · Select a side';
}

createView().catch(error => {
  console.warn('Could not load the homepage sculpture.', error);
});
