"use client";

import { createElement, useEffect, useRef, useState } from "react";
import type { Work } from "@/data/portfolioData";

type ViewMode = "pbr" | "basecolor" | "wireframe";

const CAM_PRESETS = [
  { label: "Hero 3/4", orbit: "-35deg 72deg 105%" },
  { label: "Rear Shell", orbit: "145deg 74deg 105%" },
  { label: "Side", orbit: "90deg 80deg 105%" },
  { label: "Top", orbit: "0deg 12deg 115%" },
];

export function ModelViewerBox({ work }: { work: Work }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<ViewMode>("pbr");
  const [activeCam, setActiveCam] = useState("Hero 3/4");
  const host = useRef<any>(null);
  const itemsRef = useRef<{ obj: any; pbr: any; basecolor: any; wire: any }[]>([]);

  useEffect(() => {
    import("@google/model-viewer").then(() => setReady(true)).catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const onError = () => setFailed(true);
    const onLoad = () => {
      const sceneSym = Object.getOwnPropertySymbols(el).find((s) => s.description === "scene");
      const scene = sceneSym ? el[sceneSym] : null;
      if (!scene) return;

      const list: { obj: any; pbr: any; basecolor: any; wire: any }[] = [];
      let sharedWireMat: any = null;

      scene.traverse((obj: any) => {
        if (!obj.isMesh || obj.userData?.isWireOverlay || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const fullName = `${obj.name || ""} ${obj.parent?.name || ""}`.toLowerCase();
        if (
          fullName.includes("shadow") ||
          fullName.includes("plane") ||
          fullName.includes("floor") ||
          mats.some((m: any) => m.isShadowMaterial || m.type === "ShadowMaterial" || (m.transparent && m.opacity < 0.95))
        ) return;

        const pbrMat = mats[0];
        const baseColorMat = pbrMat.clone();
        baseColorMat.normalMap = baseColorMat.roughnessMap = baseColorMat.metalnessMap = null;
        baseColorMat.metalness = 0;
        baseColorMat.roughness = 1;

        if (!sharedWireMat) {
          sharedWireMat = pbrMat.clone();
          sharedWireMat.wireframe = true;
          sharedWireMat.map = sharedWireMat.normalMap = sharedWireMat.roughnessMap = sharedWireMat.metalnessMap = sharedWireMat.aoMap = null;
          sharedWireMat.envMap = null;
          sharedWireMat.metalness = 0;
          sharedWireMat.roughness = 1;
          sharedWireMat.emissive?.setHex(0x22d3ee);
          sharedWireMat.emissiveIntensity = 1.0;
          if (sharedWireMat.color) sharedWireMat.color.setHex(0x22d3ee);
        }

        let wire = obj.children?.find((c: any) => c.userData?.isWireOverlay);
        if (!wire) {
          wire = obj.clone();
          wire.children = [];
          wire.position.set(0, 0, 0);
          wire.rotation.set(0, 0, 0);
          wire.scale.set(1, 1, 1);
          wire.userData = { isWireOverlay: true };
          wire.material = sharedWireMat;
          wire.visible = false;
          obj.add(wire);
        }

        list.push({ obj, pbr: obj.material, basecolor: baseColorMat, wire });
      });

      itemsRef.current = list;
      const warm = () => {
        for (const it of list) {
          it.obj.material = it.basecolor;
          if (it.wire) it.wire.visible = true;
        }
        el.requestUpdate?.();
        requestAnimationFrame(() => {
          for (const it of list) {
            it.obj.material = it.pbr;
            if (it.wire) it.wire.visible = false;
          }
          el.requestUpdate?.();
        });
      };
      if ("requestIdleCallback" in window) (window as any).requestIdleCallback(warm);
      else setTimeout(warm, 80);
    };

    el.addEventListener("error", onError);
    el.addEventListener("load", onLoad);
    return () => {
      el.removeEventListener("error", onError);
      el.removeEventListener("load", onLoad);
    };
  }, [ready]);

  const switchMode = (nextMode: ViewMode) => {
    for (const it of itemsRef.current) {
      if (it.wire) it.wire.visible = nextMode === "wireframe";
      it.obj.material = nextMode === "basecolor" ? it.basecolor : it.pbr;
    }
    host.current?.requestUpdate?.();
    setMode(nextMode);
  };

  const snapCamera = (label: string, orbit: string) => {
    setActiveCam(label);
    if (host.current) host.current.cameraOrbit = orbit;
  };

  if (failed) return createElement("div", null, createElement("img", { src: work.image, alt: work.alt }));
  if (!ready) return createElement("p", { role: "status", className: "py-24 text-center font-mono text-xs text-cyan-300" }, "LOADING 3D STAGE…");

  const modes: { id: ViewMode; label: string }[] = [
    { id: "pbr", label: "PBR Render" },
    { id: "basecolor", label: "Base Color" },
    { id: "wireframe", label: "Wireframe" },
  ];

  return createElement(
    "div",
    { className: "relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-[#131726] via-[#0e111b] to-[#090b12] shadow-[0_25px_70px_rgba(0,0,0,0.65)]" },
    // Ambient Dual-Tone Studio Rim Glow (Electric Cyan + Warm Coral)
    createElement("div", {
      className: "pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full opacity-25 blur-3xl",
      style: { background: "radial-gradient(circle, #22d3ee, transparent 70%)" },
    }),
    createElement("div", {
      className: "pointer-events-none absolute -bottom-16 -right-16 h-72 w-72 rounded-full opacity-20 blur-3xl",
      style: { background: "radial-gradient(circle, #fb7185, transparent 70%)" },
    }),

    // TRUE 3D PERSPECTIVE FLOOR STAGE (Angled in 3D space beneath the asset!)
    createElement(
      "div",
      {
        className: "pointer-events-none absolute inset-x-0 bottom-8 flex justify-center overflow-hidden",
        style: { perspective: "650px", height: "240px" },
      },
      createElement("div", {
        className: "h-[360px] w-[160%] origin-bottom",
        style: {
          transform: "rotateX(72deg)",
          backgroundImage:
            "linear-gradient(to right, rgba(34,211,238,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.22) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse at 50% 65%, black 15%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 65%, black 15%, transparent 72%)",
        },
      })
    ),

    // Floating Top-Left Camera Angle Pills (Popped forward in Z)
    createElement(
      "div",
      { className: "absolute left-4 top-4 z-20 flex flex-wrap gap-1.5 rounded-full border border-white/15 bg-black/50 p-1 backdrop-blur-md shadow-lg" },
      ...CAM_PRESETS.map((cam) =>
        createElement(
          "button",
          {
            key: cam.label,
            type: "button",
            onClick: () => snapCamera(cam.label, cam.orbit),
            className: `rounded-full px-3 py-1 text-[11px] font-medium transition-all duration-200 ${activeCam === cam.label ? "bg-gradient-to-r from-cyan-400 to-teal-300 text-slate-950 font-bold shadow-[0_0_15px_rgba(34,211,238,0.5)]" : "text-neutral-300 hover:text-white"}`,
          },
          cam.label
        )
      )
    ),

    // Floating Top-Right 3D Axis Badge
    createElement(
      "div",
      { className: "pointer-events-none absolute right-4 top-4 z-20 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 font-mono text-[10px] backdrop-blur-md" },
      createElement("span", { className: "font-bold text-rose-400" }, "X"),
      createElement("span", { className: "font-bold text-emerald-400" }, "Y"),
      createElement("span", { className: "font-bold text-cyan-400" }, "Z"),
      createElement("span", { className: "ml-1 text-neutral-300" }, "3D STAGE")
    ),

    // 3D Model Viewer Canvas
    createElement("model-viewer", {
      ref: host,
      src: work.model,
      poster: work.image,
      alt: work.alt,
      ar: true,
      "ar-modes": "webxr scene-viewer quick-look",
      "camera-controls": true,
      "camera-orbit": "-35deg 72deg 105%",
      "auto-rotate": true,
      "touch-action": "pan-y",
      "shadow-intensity": "1.2",
      style: { display: "block", width: "100%", height: "min(62vh, 600px)", background: "transparent", position: "relative", zIndex: 10 },
    }),

    // Floating Glassmorphic Bottom Shader Inspector Pill
    createElement(
      "div",
      { className: "relative z-20 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/60 px-4 py-2.5 backdrop-blur-md" },
      createElement("span", { className: "font-mono text-[11px] uppercase tracking-wider text-cyan-300/80" }, "Shader Pass"),
      createElement(
        "div",
        { className: "flex flex-wrap gap-1.5" },
        ...modes.map((m) =>
          createElement(
            "button",
            {
              key: m.id,
              type: "button",
              onClick: () => switchMode(m.id),
              className: `rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 ${mode === m.id ? "bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 font-bold shadow-[0_0_16px_rgba(251,191,36,0.45)] scale-105" : "bg-white/5 text-neutral-300 hover:bg-white/15"}`,
            },
            m.label
          )
        )
      )
    )
  );
}
