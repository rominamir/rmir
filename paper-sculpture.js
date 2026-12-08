const frame = document.querySelector('.frame');
const toggle = document.querySelector('#sculpture-toggle');
const status = document.querySelector('#sculpture-status');
let view;

async function createView() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.className = 'sculpture';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', '3D sculpture. Use arrow keys to rotate or select either hemisphere with a click.');
  frame.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 50);
  scene.add(new THREE.HemisphereLight(0xfff4e9, 0x8f7870, 2));
  const key = new THREE.DirectionalLight(0xfff1df, 3);
  key.position.set(-3, 5, 6);
  scene.add(key);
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
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color, roughness: .88, side: THREE.DoubleSide
    })));
  }

  for (let layer = 0; layer < 13; layer++) {
    const scale = 1 - layer * .048;
    paper(left, layer % 2 ? 0x163ddc : 0x1235ce, (t, u) => {
      const y = 1 - 2 * t;
      const contour = Math.sin(Math.PI * t) ** .54;
      const fold = .78 + .22 * Math.cos((t * 2.5 - layer * .026) * Math.PI);
      return [
        -.065 - contour * (u * scale * fold + (1 - scale) * .15),
        y * 1.32 * scale + u * .13 * Math.sin(t * Math.PI * 2),
        layer * .036 + .23 * Math.sin(u * Math.PI) * contour + .28 * u * Math.sin(t * Math.PI * 2)
      ];
    });
  }
  paper(right, 0xf15542, (t, u) => {
    const contour = Math.sin(Math.PI * t) ** .5;
    const turn = (t - .1) * Math.PI * 3.4;
    return [
      .09 + contour * (.43 + .34 * Math.sin(turn) + (u - .5) * .75),
      1.32 - 2.64 * t + (u - .5) * .44 * Math.cos(turn) * contour,
      .42 * Math.cos(turn) * contour + (u - .5) * .40 * Math.sin(turn) * contour
    ];
  });

  let yaw = -.16;
  let pitch = .07;
  function draw() {
    if (!frame.classList.contains('show-sculpture')) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = Math.max(5.3, 3.9 / camera.aspect);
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
    if (!pointer || !event.isPrimary) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.moved ||= Math.hypot(dx, dy) > 5;
    if (!pointer.moved) return;
    yaw = pointer.yaw + dx * .012;
    pitch = Math.max(-1.1, Math.min(1.1, pointer.pitch + dy * .009));
    draw();
  });
  canvas.addEventListener('pointercancel', () => { pointer = null; });
  canvas.addEventListener('pointerup', event => {
    if (!event.isPrimary || !pointer) return;
    if (!pointer.moved) {
      const rect = canvas.getBoundingClientRect();
      const cursor = new THREE.Vector2(
        (event.clientX - rect.left) / rect.width * 2 - 1,
        1 - (event.clientY - rect.top) / rect.height * 2
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(cursor, camera);
      const hit = ray.intersectObjects(sculpture.children, true)[0];
      if (hit) frame.querySelector(hit.object.parent === left ? '.analytical' : '.creative').click();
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
  return { draw, canvas };
}

toggle.hidden = false;
toggle.addEventListener('click', async () => {
  if (frame.classList.contains('show-sculpture')) {
    frame.classList.remove('show-sculpture');
    toggle.setAttribute('aria-pressed', 'false');
    status.textContent = '';
    return;
  }
  toggle.disabled = true;
  try {
    view ??= await createView();
    frame.classList.add('show-sculpture');
    toggle.setAttribute('aria-pressed', 'true');
    status.textContent = 'Drag or use the arrow keys to rotate.';
    view.draw();
    view.canvas.focus({ preventScroll: true });
  } catch {
    status.textContent = '3D is unavailable in this browser.';
  } finally {
    toggle.disabled = false;
  }
});
