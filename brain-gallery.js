const mount = document.querySelector('#object');
const buttons = [...document.querySelectorAll('[data-select]')];
const status = document.querySelector('#selection');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

async function buildSculpture() {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  mount.prepend(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33, 1, .1, 50);
  camera.position.set(0, 0, 5.65);

  const key = new T.DirectionalLight('#fff0d5', 3);
  key.position.set(-3, 5, 6);
  const fill = new T.DirectionalLight('#fbebda', 1.7);
  fill.position.set(4, -1, 2);
  const rim = new T.DirectionalLight('#ecf7ff', 2.5);
  rim.position.set(0, 3, -5);
  scene.add(key, fill, rim, new T.HemisphereLight('#fff9ef', '#5b4032', 2));

  const model = new T.Group();
  scene.add(model);
  const hemispheres = [];
  const surfaces = [];
  const seeds = [];
  for (let n = 0; n < 37; n++) {
    const x = (n + .5) / 37;
    const angle = n * 2.39996323;
    const radius = Math.sqrt(1 - x * x);
    seeds.push([x, radius * Math.cos(angle), radius * Math.sin(angle)]);
  }

  function hemisphere(side, color, seedOffset) {
    const group = new T.Group();
    group.userData.side = side;
    const direction = side === 'left' ? -1 : 1;
    const rows = 112, columns = 192;
    const positions = [], indices = [];
    for (let row = 0; row <= rows; row++) {
      const theta = (row / rows) * Math.PI / 2;
      const x = Math.cos(theta);
      const radius = Math.sin(theta);
      for (let column = 0; column <= columns; column++) {
        const angle = (column / columns) * Math.PI * 2;
        const y = radius * Math.sin(angle);
        const z = radius * Math.cos(angle);
        const wy = y + .105 * Math.sin(z * 13 + x * 9 + seedOffset);
        const wz = z + .11 * Math.sin(y * 12 - x * 7);
        const wx = x + .073 * Math.sin(y * 11 + z * 8);
        let a = Infinity, b = Infinity;
        for (const [sx, sy, sz] of seeds) {
          const d = (wx-sx)**2 + (wy-sy)**2 + (wz-sz)**2;
          if (d < a) { b = a; a = d; }
          else if (d < b) b = d;
        }
        const valley = Math.exp(-((b-a)**2) / .00165);
        const organic = 1 + .045 * Math.sin(angle * 3 + theta * 2) * radius + .025 * Math.cos(z * 10 + x * 5);
        const height = organic - .085 * valley;
        positions.push(direction * (.035 + .89 * x * height), y * .74 * height - .06 * z, z * 1.27 * height);
        if (row < rows && column < columns) {
          const i = row * (columns+1) + column;
          const next = i + columns + 1;
          if (direction < 0) indices.push(i, next, i+1, next, next+1, i+1);
          else indices.push(i, i+1, next, next, i+1, next+1);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material = new T.MeshPhysicalMaterial({ color, roughness: .52, metalness: .04, clearcoat: .16, side: T.DoubleSide });
    const surface = new T.Mesh(geometry, material);
    surface.userData.side = side;
    surfaces.push(surface);
    group.add(surface);
    const core = new T.Mesh(new T.SphereGeometry(1, 40, 28), material);
    core.position.x = direction * .045;
    core.scale.set(.065, .64, 1.14);
    core.userData.side = side;
    surfaces.push(core);
    group.add(core);
    hemispheres.push(group);
    model.add(group);
  }

  hemisphere('left', '#3459ae', 1);
  hemisphere('right', '#b65383', 3);
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  let selected = '';
  let pitch = .8;
  let yaw = -.14;
  let drag;

  function select(side) {
    selected = side === selected ? '' : side;
    for (const button of buttons) {
      const active = button.dataset.select === selected;
      button.setAttribute('aria-pressed', String(active));
      document.querySelector(`[data-section='${button.dataset.select}']`).toggleAttribute('data-active', active);
    }
    status.textContent = selected === 'left' ? 'Research selected' : selected === 'right' ? 'Creative life selected' : 'Selection cleared';
  }

  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener('click', () => select(button.dataset.select));
  }

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, pitch, yaw, moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    drag.moved ||= Math.hypot(dx, dy) > 5;
    if (!drag.moved) return;
    yaw = drag.yaw + dx * .009;
    pitch = Math.max(-1.15, Math.min(1.35, drag.pitch + dy * .007));
  });
  canvas.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moved) {
      const bounds = canvas.getBoundingClientRect();
      pointer.set(2 * (event.clientX - bounds.left) / bounds.width - 1, 1 - 2 * (event.clientY - bounds.top) / bounds.height);
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(surfaces, false)[0];
      if (hit) select(hit.object.userData.side);
    }
    drag = undefined;
  });
  canvas.addEventListener('pointercancel', () => { drag = undefined; });
  document.querySelector('#object-help').hidden = false;
  mount.classList.add('ready');

  function resize() {
    const { clientWidth: width, clientHeight: height } = mount;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.position.z = 5.65 * Math.max(1, 1.05 / camera.aspect);
    // Supersample standard displays and cap the buffer on large, high-density screens.
    const pixelRatio = Math.min(Math.max(devicePixelRatio, 1.5), 2.5, Math.sqrt(3_200_000 / (width * height)));
    renderer.setPixelRatio(pixelRatio);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  new ResizeObserver(resize).observe(mount);
  resize();

  const marker = new T.Vector3();
  function updateCallouts() {
    const bounds = mount.getBoundingClientRect();
    hemispheres.forEach((half, index) => {
      const label = buttons[index].getBoundingClientRect();
      const note = buttons[index];
      marker.set(index === 0 ? -.57 : .57, .28, .2);
      half.localToWorld(marker).project(camera);
      const targetX = (marker.x + 1) * bounds.width / 2 + bounds.left;
      const targetY = (1 - marker.y) * bounds.height / 2 + bounds.top;
      const startX = index === 0 ? label.right : label.left;
      const startY = label.top + label.height / 2;
      const dx = targetX - startX;
      const dy = targetY - startY;
      note.style.setProperty('--line-angle', `${Math.atan2(dy, dx)}rad`);
      note.style.setProperty('--line-length', `${Math.max(0, Math.hypot(dx, dy) - 3)}px`);
    });
  }

  renderer.setAnimationLoop(time => {
    const ease = reducedMotion.matches ? 1 : .12;
    const turn = selected === 'left' ? -.15 : selected === 'right' ? .15 : 0;
    model.rotation.x += (pitch - model.rotation.x) * ease;
    model.rotation.y += (yaw + turn - model.rotation.y) * ease;
    model.position.y = reducedMotion.matches || drag ? 0 : Math.sin(time * .00125) * .045;
    for (const half of hemispheres) {
      const isLeft = half.userData.side === 'left';
      const active = half.userData.side === selected;
      half.position.x += ((selected ? (isLeft ? -.20 : .20) : 0) - half.position.x) * ease;
      half.position.z += ((active ? .27 : 0) - half.position.z) * ease;
    }
    renderer.render(scene, camera);
    updateCallouts();
  });
}

buildSculpture().catch(() => {
  mount.hidden = true;
});
