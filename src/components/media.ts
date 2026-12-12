import * as T from "three";
import type { Work } from "@/data/portfolioData";

const tau = Math.PI * 2;
export function createMedia(
  works: Work[],
  videos: string[],
  counter: HTMLElement,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const preview = new T.CanvasTexture(canvas);
  preview.generateMipmaps = false;
  preview.minFilter = T.LinearFilter;
  const villa = new Image();
  villa.src = works[1].image;
  villa.onload = () => {
    lastFrame = -1;
  };
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, "#527891");
  sky.addColorStop(0.55, "#fbe6bc");
  sky.addColorStop(1, "#524c46");
  const steel = ctx.createLinearGradient(-195, -180, 180, 205);
  steel.addColorStop(0, "#734731");
  steel.addColorStop(0.25, "#ffe4aa");
  steel.addColorStop(0.48, "#785342");
  steel.addColorStop(0.78, "#f5cf99");
  steel.addColorStop(1, "#73422c");
  const dial = ctx.createRadialGradient(-60, -90, 0, 0, 0, 195);
  dial.addColorStop(0, "#32636a");
  dial.addColorStop(1, "#07101b");
  function circle(
    x: number,
    y: number,
    r: number,
    color: string | CanvasGradient,
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  }
  function drawVilla(t: number) {
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1280, 720);
    const zoom = 1.02 + t * 0.9;
    if (villa.naturalWidth)
      ctx.drawImage(
        villa,
        640 - 640 * zoom - 60 * t,
        360 - 360 * zoom + 30 * t,
        1280 * zoom,
        720 * zoom,
      );
    // Project successive timber portals around the courtyard as the camera advances.
    for (let j = 5; j >= 0; j--) {
      const depth = 1.1 + j * 0.46 - t * 2.1;
      if (depth < 0.35) continue;
      const scale = 1 / depth;
      const left = 640 - 1020 * scale,
        right = 640 + 1020 * scale,
        top = 352 - 550 * scale;
      ctx.fillStyle = "#18171a";
      ctx.fillRect(left, top, 74 * scale, 720);
      ctx.fillRect(right - 74 * scale, top, 74 * scale, 720);
      ctx.fillStyle = "#785641";
      ctx.fillRect(left, top, 2040 * scale, 65 * scale);
      ctx.fillStyle = "#ffdda4";
      ctx.fillRect(left, top + 60 * scale, 2040 * scale, 4 * scale);
      ctx.fillStyle = "#b88a60";
      ctx.fillRect(left + 65 * scale, top + 65 * scale, 9 * scale, 720);
      ctx.fillRect(right - 74 * scale, top + 65 * scale, 9 * scale, 720);
    }
  }
  function drawWatch(time: number) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 1280, 720);
    ctx.translate(640, 360);
    ctx.rotate(-0.32 + 0.12 * Math.sin(time));
    ctx.scale(0.88 + 0.1 * Math.cos(time * 0.75), 1);
    ctx.fillStyle = steel;
    for (let j = -6; j <= 6; j++) {
      ctx.fillRect(-99, j * 48 - 22, 198, 44);
      ctx.fillStyle = "#4b3932";
      ctx.fillRect(-57, j * 48 - 22, 114, 44);
      ctx.fillStyle = steel;
    }
    ctx.fillRect(190, -23, 33, 46);
    circle(0, 0, 212, steel);
    circle(0, 0, 198, "#141619");
    circle(0, 0, 191, steel);
    circle(0, 0, 184, dial);
    for (let j = 0; j < 60; j++) {
      ctx.fillStyle = j % 5 ? "#d7c4a1" : "#ffedc2";
      ctx.fillRect(-2, -175, j % 5 ? 3 : 7, j % 5 ? 9 : 23);
      ctx.rotate(tau / 60);
    }
    ctx.fillStyle = steel;
    ctx.rotate(-1.02);
    ctx.fillRect(-7, -106, 14, 132);
    ctx.rotate(2.05);
    ctx.fillRect(-5, -147, 10, 174);
    ctx.rotate(time * 0.75);
    ctx.fillStyle = "#fc7856";
    ctx.fillRect(-2, -155, 4, 198);
    circle(0, 0, 11, steel);
  }
  function drawStudy(t: number) {
    ctx.fillStyle = "#132237";
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = "#627f8e";
    ctx.fillRect(0, 580, 1280, 4);
    if (active === 3) {
      const a = Math.sin(t * tau) * 0.85,
        x = 640 + 410 * Math.sin(a),
        y = 82 + 410 * Math.cos(a);
      ctx.strokeStyle = "#9fcede";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(640, 82);
      ctx.lineTo(x, y);
      ctx.stroke();
      circle(x, y, 55, "#56dbff");
    } else circle(640, 524 - 400 * (1 - (2 * t - 1) ** 2), 56, "#ff865d");
  }
  const uniforms = {
    source: { value: null as T.Texture | null },
    opacity: { value: 0 },
    watchVignette: { value: false },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      uniform sampler2D source;
      uniform float opacity;
      uniform bool watchVignette;
      varying vec2 vUv;

      void main() {
        vec3 rgb = texture2D(source, vUv).rgb;
        float alpha = opacity;
        if (watchVignette) {
          // UV space stretches the ellipse to fit the video aspect ratio.
          float radius = length(vUv * 2.0 - 1.0);
          alpha *= 1.0 - smoothstep(0.52, 0.99, radius);
        }
        gl_FragColor = vec4(rgb, alpha);
      }
    `,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(1, 1), material);
  plane.renderOrder = 10;
  plane.visible = false;
  let active = 0,
    video: HTMLVideoElement | null = null,
    texture: T.VideoTexture | null = null;
  let time = 0,
    duration = 2,
    paused = false,
    lastFrame = -1,
    displayed = -1,
    aspect = 16 / 9;
  const numbers = Array.from({ length: 10000 }, (_, i) =>
    String(i).padStart(3, "0"),
  );
  type Clip = {
    element: HTMLVideoElement;
    texture: T.VideoTexture;
    failed: boolean;
  };
  const clips = new Map<string, Clip>();
  let current: Clip | undefined;

  function preload(path: string) {
    const existing = clips.get(path);
    if (existing) return existing;
    const element = document.createElement("video");
    element.muted = true;
    element.loop = true;
    element.playsInline = true;
    element.preload = "auto";
    const clip = {
      element,
      texture: new T.VideoTexture(element),
      failed: false,
    };
    clips.set(path, clip);
    element.onerror = () => {
      clip.failed = true;
      element.pause();
      if (current === clip) bindClip(clip);
    };
    element.onloadeddata = () => {
      if (current === clip && !clip.failed) bindClip(clip);
    };
    element.src = path;
    element.load();
    return clip;
  }
  videos.forEach(preload);

  function bindClip(clip: Clip) {
    if (clip.failed) {
      video = null;
      texture = null;
      duration = 2;
      aspect = 16 / 9;
      time = 0;
      lastFrame = -1;
      uniforms.source.value = preview;
      return;
    }
    video = clip.element;
    texture = clip.texture;
    uniforms.source.value = texture;
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    duration = video.duration;
    aspect = video.videoWidth / video.videoHeight;
    if (active !== 1 && !paused && !document.hidden) play();
  }

  function activate(i: number) {
    video?.pause();
    active = i;
    time = 0;
    duration = 2;
    paused = false;
    displayed = -1;
    uniforms.watchVignette.value = i === 2;
    const path = works[i]?.video;
    current = path ? preload(path) : undefined;
    video = null;
    texture = null;
    uniforms.source.value = null;
    if (current) bindClip(current);
  }
  function step(dir: number) {
    if (active < 3) return;
    if (!paused && texture && video) time = video.currentTime;
    paused = true;
    video?.pause();
    const total = Math.max(1, Math.round(duration * 24));
    time = ((Math.floor(time * 24 + 0.0001) + dir + total) % total) / 24;
  }
  function play() {
    paused = false;
    if (texture && video) void video.play().catch(() => {});
  }
  function update(i: number, progress: number, dt: number, alpha: number) {
    if (i !== active) activate(i);
    plane.visible =
      alpha > 0 &&
      !!current &&
      (current.failed ||
        current.element.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA);
    if (!plane.visible) return;
    uniforms.opacity.value = alpha;
    if (i === 1)
      time =
        T.MathUtils.clamp((progress - 0.25) / 0.3, 0, 1) * (duration - 0.001);
    else if (!paused)
      time =
        texture && video
          ? video.currentTime
          : (time + dt) % (i === 2 ? 24 : duration);
    if (texture && video) {
      if (
        (i === 1 || paused) &&
        !video.seeking &&
        Math.abs(video.currentTime - time) > 0.0005
      )
        video.currentTime = time;
    } else {
      const frame = Math.floor(time * (i === 1 ? 480 : 24) + 0.0001);
      if (frame !== lastFrame) {
        lastFrame = frame;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (i === 1) drawVilla(time / duration);
        else if (i === 2) drawWatch(time);
        else drawStudy(frame / 48);
        preview.needsUpdate = true;
      }
    }
    if (i >= 3) {
      const n = Math.floor(time * 24 + 0.0001);
      if (displayed !== n) {
        counter.textContent = numbers[n] ?? String(n);
        displayed = n;
      }
    }
  }
  return {
    plane,
    visibility(hidden: boolean) {
      if (hidden) video?.pause();
      else if (active > 1 && !paused) play();
    },
    update,
    step,
    play,
    get aspect() {
      return aspect;
    },
    dispose() {
      for (const { element, texture } of clips.values()) {
        element.onerror = null;
        element.onloadeddata = null;
        element.pause();
        texture.dispose();
        element.removeAttribute("src");
        element.load();
      }
      clips.clear();
      villa.onload = null;
      preview.dispose();
      plane.geometry.dispose();
      material.dispose();
    },
  };
}
