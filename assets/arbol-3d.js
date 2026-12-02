import("https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js").then((THREE) => {
  const container = document.querySelector(".holiday-tree");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xc5d3df);
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0, 2.7, 8.2);
  camera.lookAt(0, 1.8, 0);
  const tree = new THREE.Group();
  scene.add(tree, new THREE.HemisphereLight(0xd8eeff, 0x394023, 2));
  const spotlight = new THREE.DirectionalLight(0xffdfaa, 2.5);
  spotlight.position.set(-3, 5, 4);
  scene.add(spotlight);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.2, 0.65, 12),
    new THREE.MeshStandardMaterial({ color: 0x805037 })
  );
  trunk.position.y = 0.32;
  tree.add(trunk);

  const palette = [0xffce56, 0xff4876, 0x67e5ff, 0x94ff83, 0xb894ff];
  const bulbs = [];
  const bulbGeometry = new THREE.SphereGeometry(0.051, 10, 8);
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 64;
  const glowContext = glowCanvas.getContext("2d");
  const glow = glowContext.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  glow.addColorStop(0.22, "rgba(255, 255, 255, 0.55)");
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  glowContext.fillStyle = glow;
  glowContext.fillRect(0, 0, 64, 64);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  for (let tier = 0; tier < 15; tier++) {
    const radius = 1.23 * (1 - tier / 16);
    const base = 0.42 + tier * 0.185;
    const height = 0.73;
    const branches = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 16),
      new THREE.MeshStandardMaterial({ color: tier % 2 ? 0x276748 : 0x194e37, flatShading: true })
    );
    branches.position.y = base + height / 2;
    branches.rotation.y = tier * 0.34;
    tree.add(branches);

    if (tier % 2 === 0) {
      const count = Math.max(4, Math.round(radius * 13));
      for (let index = 0; index < count; index++) {
        const angle = index / count * Math.PI * 2 + tier * 0.7;
        const material = new THREE.MeshBasicMaterial();
        const bulb = new THREE.Mesh(bulbGeometry, material);
        bulb.position.set(Math.cos(angle) * radius, base + 0.045, Math.sin(angle) * radius);
        tree.add(bulb);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTexture,
          depthWrite: false
        }));
        halo.position.copy(bulb.position);
        halo.scale.setScalar(0.42);
        tree.add(halo);

        const light = index === 0 && tier % 4 === 0 ? new THREE.PointLight(0xffffff, 1, 1.15) : null;
        if (light) {
          light.position.copy(bulb.position).multiply(new THREE.Vector3(1.06, 1, 1.06));
          tree.add(light);
        }
        bulbs.push({ material, halo, light });
      }
    }
  }

  const star = new THREE.Shape();
  for (let point = 0; point < 10; point++) {
    const angle = Math.PI / 2 + point * Math.PI / 5;
    const radius = point % 2 ? 0.13 : 0.3;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  star.closePath();
  const topper = new THREE.Mesh(
    new THREE.ExtrudeGeometry(star, { depth: 0.08, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0xffd15e, emissive: 0xff9e21, emissiveIntensity: 0.6 })
  );
  topper.position.set(0, 3.85, -0.04);
  tree.add(topper);

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const nextColor = new THREE.Color();
  const flakes = Array.from({ length: 96 }, () => ({
    x: (Math.random() - 0.5) * 15,
    y: Math.random() * 5.6,
    z: (Math.random() - 0.5) * 5,
    speed: 0.3 + Math.random() * 0.55
  }));
  const snowPositions = new THREE.Float32BufferAttribute(new Float32Array(flakes.length * 3), 3);
  const snowGeometry = new THREE.BufferGeometry();
  snowGeometry.setAttribute("position", snowPositions);
  const snow = new THREE.Points(snowGeometry, new THREE.PointsMaterial({
    color: 0xffffff,
    map: glowTexture,
    size: 0.21,
    transparent: true,
    depthWrite: false
  }));
  snow.frustumCulled = false;
  scene.add(snow);

  function draw(time = 0) {
    tree.rotation.y = time * 0.00052;
    const seconds = time / 1000;
    flakes.forEach(({ x, y, z, speed }, index) => {
      const height = 4.8 - ((y + seconds * speed) % 5.6);
      snowPositions.setXYZ(index, x + Math.sin(seconds + index) * 0.19, height, z);
    });
    snowPositions.needsUpdate = true;
    bulbs.forEach(({ material, halo, light }, index) => {
      const phase = time / 1700 + index * 0.37;
      const colorIndex = Math.floor(phase);
      nextColor.setHex(palette[(colorIndex + 1) % palette.length]);
      material.color.setHex(palette[colorIndex % palette.length])
        .lerp(nextColor, phase % 1);
      const brightness = 0.72 + 0.28 * Math.sin(time / 430 + index);
      halo.material.color.copy(material.color);
      halo.material.opacity = brightness;
      if (light) {
        light.color.copy(material.color);
        light.intensity = brightness * 1.4;
      }
    });
    renderer.render(scene, camera);
  }

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = container;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
    if (motion.matches) draw();
  }).observe(container);

  function updateMotion() {
    renderer.setAnimationLoop(motion.matches ? null : draw);
    if (motion.matches) draw();
  }
  motion.addEventListener("change", updateMotion);
  updateMotion();
}).catch((error) => {
  document.querySelector(".holiday-tree").hidden = true;
  console.error("No se pudo cargar el árbol 3D", error);
});
