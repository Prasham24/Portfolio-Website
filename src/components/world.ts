import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import type { Work } from "@/data/portfolioData";

export const views = ["Hero 3/4", "Rear Shell", "Side", "Top"];
export const passes = ["PBR Render", "Base Color", "Wireframe"];
import { createMedia } from "./media";

export function mountWorld(
  canvas: HTMLCanvasElement,
  works: Work[],
  videos: string[],
  fps: HTMLElement,
  counter: HTMLElement,
  range: HTMLInputElement,
  onAct: (i: number) => void,
  onEnter: () => void,
  onDrag: () => void,
  onReady: () => void,
  onFailure: () => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new T.Scene();
  scene.background = new T.Color(0x060811);
  scene.fog = new T.FogExp2(0x060811, 0.084);
  const camera = new T.PerspectiveCamera(36, 1, 0.05, 65);
  const cyan = 0x22d3ee,
    coral = 0xfb7185;
  const materials = new Set<T.Material>(),
    textures = new Set<T.Texture>(),
    geometries = new Set<T.BufferGeometry>();
  function track(material: T.Material) {
    materials.add(material);
    for (const t of Object.values(material))
      if (t instanceof T.Texture) textures.add(t);
  }
  function register(root: T.Object3D) {
    root.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Points) {
        geometries.add(obj.geometry);
        if (Array.isArray(obj.material)) obj.material.forEach(track);
        else track(obj.material);
      }
    });
  }
  function free() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => {
      t.dispose();
      if (t.image instanceof ImageBitmap) t.image.close();
    });
    geometries.clear();
    materials.clear();
    textures.clear();
  }
  scene.add(new T.HemisphereLight(0xe9efff, 0x54506a, 1.35));
  function light(
    color: number,
    strength: number,
    x: number,
    y: number,
    z: number,
  ) {
    const l = new T.DirectionalLight(color, strength);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(0xffedd5, 2.2, 2, 5, 4);
  light(cyan, 4, -4, 2, -2);
  light(coral, 3.6, 4, 2, -3);
  const floor = new T.Mesh(
    new T.PlaneGeometry(130, 180),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 world;
 void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 world;
 void main(){
 vec2 p=world.xz;
 vec2 uv=p/1.25;
 vec2 grid=abs(fract(uv-.5)-.5)/max(fwidth(uv),vec2(.0001));
 float line=1.-min(min(grid.x,grid.y),1.);
 float d=length(cameraPosition.xz-p);
 float r=length(p);
 vec3 hue=mix(vec3(.02,.73,.95),vec3(1.,.22,.36),smoothstep(-1.6,1.6,p.x));
 vec3 col=vec3(.034,.046,.09)+vec3(.12,.23,.32)*line*.55;
 col+=hue*(.23*exp(-abs(r-1.78)*3.)+.065*exp(-r*.37));
 gl_FragColor=vec4(mix(vec3(.02353,.03137,.06667),col,1.-smoothstep(5.,21.,d)),1.);
 }`,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -40;
  scene.add(floor);
  const positions = new Float32Array(450 * 3);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (Math.random() - 0.5) * 32;
    positions[i + 1] = Math.random() * 13;
    positions[i + 2] = 6 - Math.random() * 32;
  }
  const cloud = new T.BufferGeometry();
  cloud.setAttribute("position", new T.BufferAttribute(positions, 3));
  const dust = new T.Points(
    cloud,
    new T.PointsMaterial({
      size: 0.024,
      color: 0xabe9ff,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  const base = new T.Group();
  scene.add(base);
  const drum = new T.Mesh(
    new T.CylinderGeometry(1.77, 1.8, 0.18, 96),
    new T.MeshStandardMaterial({
      color: 0x222839,
      metalness: 0.42,
      roughness: 0.48,
    }),
  );
  drum.position.y = 0.1;
  base.add(drum);
  function ring(
    radius: number,
    y: number,
    width: number,
    color: number,
    start: number,
    length: number,
  ) {
    const mesh = new T.Mesh(
      new T.TorusGeometry(radius, width, 6, 128, length),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.rotation.z = start;
    mesh.position.y = y;
    base.add(mesh);
  }
  ring(1.78, 0.147, 0.012, cyan, 0.5, Math.PI);
  ring(1.78, 0.147, 0.012, coral, 0.5 + Math.PI, Math.PI);
  ring(1.64, 0.193, 0.004, 0x65869e, 0, Math.PI * 2);
  const pivot = new T.Group();
  pivot.position.y = 0.194;
  base.add(pivot);
  let disposed = false,
    index = 0,
    pass = 0,
    spin = true,
    angle = -0.63,
    targetAngle = angle,
    elevation = 0.22,
    targetElevation = 0.22;
  const parts: {
    mesh: T.Mesh;
    modes: T.Material[];
    wireOverlay: T.Mesh;
    origin: T.Vector3;
    scatter: T.Vector3;
  }[] = [];
  function shade(next: number) {
    pass = next;
    for (const part of parts) {
      part.mesh.material = next === 1 ? part.modes[1] : part.modes[0];
      part.wireOverlay.visible = next === 2;
    }
  }
  const draco = new DRACOLoader().setDecoderPath("/draco/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  loader.load(
    works[0].model!,
    ({ scene: chair }) => {
      register(chair);
      if (disposed) {
        free();
        return;
      }
      const bounds = new T.Box3().setFromObject(chair),
        center = bounds.getCenter(new T.Vector3());
      chair.position.set(-center.x, -bounds.min.y, -center.z);
      pivot.scale.setScalar(2.32 / (bounds.max.y - bounds.min.y));
      pivot.add(chair);
      const wire = new T.MeshBasicMaterial({
        color: 0x56e7ff,
        wireframe: true,
        toneMapped: false,
      });
      materials.add(wire);
      const unlit = new Map<T.MeshStandardMaterial, T.MeshBasicMaterial>();
      const sourceMeshes: T.Mesh[] = [];
      chair.traverse((mesh) => {
        if (mesh instanceof T.Mesh) sourceMeshes.push(mesh);
      });
      for (const mesh of sourceMeshes) {
        const pbr = mesh.material as T.MeshStandardMaterial;
        let flat = unlit.get(pbr);
        if (!flat) {
          flat = new T.MeshBasicMaterial({
            map: pbr.map,
            color: pbr.color,
            side: pbr.side,
            toneMapped: false,
          });
          unlit.set(pbr, flat);
          track(flat);
        }
        const wireOverlay = new T.Mesh(mesh.geometry, wire);
        wireOverlay.visible = false;
        mesh.add(wireOverlay);
        parts.push({
          mesh,
          wireOverlay,
          origin: mesh.position.clone(),
          scatter: new T.Vector3(
            Math.random() * 2 - 1,
            Math.random() * 2 - 1,
            Math.random() * 2 - 1,
          ),
          modes: [pbr, flat, wire],
        });
      }
      const selected = pass;
      for (let i = 0; i < 3; i++) {
        shade(i);
        renderer.compile(chair, camera, scene);
      }
      shade(selected);
      renderer.render(scene, camera);
      ready = true;
      onReady();
    },
    undefined,
    () => {
      if (!disposed) {
        ready = true;
        onFailure();
      }
    },
  );
  register(scene);
  const media = createMedia(works, videos, counter);
  scene.add(camera);
  camera.add(media.plane);
  camera.position.set(0, 2.6, 6.2);
  camera.lookAt(0, 1.28, 0);
  let ready = false,
    requested = false,
    intro = -1,
    entered = false,
    progress = 0,
    target = 0,
    study = 3,
    drag: number | null = null,
    lastX = 0,
    px = 0,
    py = 0,
    swayX = 0,
    swayY = 0;
  const smooth = T.MathUtils.smoothstep;
  const percentages = Array.from({ length: 1001 }, (_, i) => String(i));
  const rates = Array.from({ length: 121 }, (_, i) => i + " FPS");
  let lastPercent = -1,
    reveal = 1;
  function go(value: number) {
    if (entered) target = T.MathUtils.clamp(value, 0, 1);
  }
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, 0, 0, width, height);
  }
  function down(e: PointerEvent) {
    if (index || !entered) return;
    drag = e.pointerId;
    lastX = e.clientX;
    canvas.setPointerCapture(drag);
  }
  function move(e: PointerEvent) {
    if (drag === e.pointerId) {
      if (e.clientX !== lastX) {
        spin = false;
        onDrag();
        targetAngle += (e.clientX - lastX) * 0.012;
        lastX = e.clientX;
      }
      return;
    }
    px = e.clientX / window.innerWidth - 0.5;
    py = e.clientY / window.innerHeight - 0.5;
  }
  function up() {
    drag = null;
  }
  function visibility() {
    media.visibility(document.hidden);
  }
  const events = new AbortController(),
    options = { signal: events.signal };
  canvas.addEventListener("pointerdown", down, options);
  window.addEventListener("pointermove", move, options);
  canvas.addEventListener("lostpointercapture", up, options);
  window.addEventListener("resize", resize, options);
  document.addEventListener("visibilitychange", visibility, options);
  resize();
  let last = performance.now(),
    sample = last,
    frames = 0,
    raf = 0;
  const interval = 1000 / 60;
  let nextFrame = last;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (now < nextFrame - 1) return;
    nextFrame = Math.max(now, nextFrame + interval);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (document.hidden) return;
    if (!requested || !ready) return;
    if (!entered) {
      if (intro < 0) {
        intro = now;
        for (const part of parts) {
          part.mesh.material = part.modes[2];
          part.wireOverlay.visible = false;
        }
        canvas.classList.add("assembling");
      }
      const u = Math.min(1, (now - intro) / 1600);
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const phase = smooth(u - (i / parts.length) * 0.22, 0, 0.64);
        part.mesh.position
          .copy(part.origin)
          .addScaledVector(part.scatter, (1 - phase) * 1.7);
        if (phase === 1 && u > 0.67 + (i / parts.length) * 0.27)
          part.mesh.material = part.modes[0];
      }
      const burst = 1 - smooth(u, 0, 0.76);
      dust.scale.setScalar(0.09 + 0.91 * Math.pow(1 - burst, 4));
      dust.position.y = burst * 0.9;
      dust.material.size = 0.024 + burst * 0.042;
      if (u >= 1) {
        entered = true;
        shade(0);
        onEnter();
      }
    }
    const ease = 1 - Math.exp(-8 * dt);
    progress += (target - progress) * ease;
    if (Math.abs(target - progress) < 0.00008) progress = target;
    const percent = Math.round(progress * 1000);
    if (lastPercent !== percent) {
      range.value = percentages[percent];
      lastPercent = percent;
    }
    const act =
      progress < 0.25 ? 0 : progress < 0.55 ? 1 : progress < 0.8 ? 2 : 3;
    if (act !== index) {
      if (act >= 2 || index >= 2) reveal = 0;
      index = act;
      drag = null;
      onAct(index);
    }
    reveal = Math.min(1, reveal + dt * 4);
    if (spin && !index && entered && drag === null) targetAngle += dt * 0.12;
    angle += (targetAngle - angle) * (1 - Math.exp(-11 * dt));
    pivot.rotation.y = angle;
    elevation += (targetElevation - elevation) * ease;
    swayX += (px - swayX) * ease;
    swayY += (py - swayY) * ease;
    const flight = smooth(progress, 0.21, 0.26);
    const z = -progress * 38 * flight;
    const mobile = camera.aspect <= 1.2 || camera.view!.fullWidth <= 950;
    const pitch = elevation * (1 - flight) + 0.08 * flight;
    const distance = 6.35 - 0.65 * smooth(progress, 0, 0.21);
    camera.zoom = Math.min(
      mobile ? 0.59 : 1,
      camera.aspect * (mobile ? 0.95 : 0.62),
    );
    camera.view!.offsetY = mobile
      ? camera.view!.fullHeight * 0.03 * (1 - flight)
      : 0;
    camera.updateProjectionMatrix();
    const y =
      1.28 - ((0.98 * Math.max(0, elevation - 0.22)) / 1.28) * (1 - flight);
    const x = swayX * 0.29 + Math.sin(progress * 13) * flight * 1.8;
    camera.position.set(
      x,
      y + Math.sin(pitch) * distance + swayY * 0.17,
      z + Math.cos(pitch) * distance,
    );
    camera.lookAt(x * 0.88, y, z);
    base.visible = progress < 0.245;
    base.position.x = -flight * 4;
    if (entered) {
      dust.position.z = z;
      dust.position.y = Math.sin(now * 0.00022) * 0.26;
    }
    const surface =
      progress < 0.225 ? 0 : progress < 0.55 ? 1 : progress < 0.8 ? 2 : study;
    const opacity =
      smooth(reveal, 0, 1) *
      (surface === 1 ? smooth(progress, 0.225, 0.25) : 1);
    media.update(surface, progress, dt, opacity);
    if (surface) {
      const panel = media.plane;
      const depth = surface === 1 ? 3 : 4.9 - 0.6 * Math.sin(progress * 16);
      const height = (2 * depth * Math.tan(Math.PI / 10)) / camera.zoom;
      const ratio = media.aspect;
      const size =
        surface === 1
          ? Math.max(1, camera.aspect / ratio) * 1.012
          : Math.min(
              mobile ? 0.45 : surface === 2 ? 0.72 : 0.51,
              (camera.aspect * (mobile ? (surface === 2 ? 1.65 : 0.96) : 0.62)) / ratio,
            );
      panel.position.set(
        surface !== 1 && !mobile ? height * camera.aspect * 0.095 : 0,
        0,
        -depth,
      );
      panel.rotation.y = surface === 2 ? swayX * 0.19 + (progress - 0.675) * 1.6 : 0;
      const scale = height * size * (0.84 + 0.16 * opacity);
      panel.scale.set(scale * ratio, scale, 1);
    }
    renderer.render(scene, camera);
    frames++;
    if (now - sample >= 1000) {
      fps.textContent =
        rates[Math.min(120, Math.round((frames * 1000) / (now - sample)))];
      sample = now;
      frames = 0;
    }
  }
  raf = requestAnimationFrame(frame);
  return {
    launch() {
      requested = true;
      sample = performance.now();
    },
    go,
    scroll(delta: number) {
      go(target + delta);
    },
    select(i: number) {
      study = i;
    },
    step: media.step,
    play: media.play,
    shade,
    spin(value: boolean) {
      spin = value;
    },
    view(i: number) {
      spin = false;
      const desired = [-0.63, Math.PI - 0.38, Math.PI / 2, 0][i];
      targetAngle =
        angle +
        Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
      targetElevation = [0.22, 0.23, 0.15, 1.5][i];
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      events.abort();
      media.dispose();
      draco.dispose();
      free();
      scene.clear();
      renderer.dispose();
    },
  };
}
