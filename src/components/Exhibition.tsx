"use client";
import { useEffect, useRef, useState, createElement } from "react";
import {
  Box,
  Scan,
  Download,
  Mail,
  Orbit,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  X,
  Rotate3D,
  Layers,
  Mouse,
} from "lucide-react";
import { portfolio, type Work } from "@/data/portfolioData";
import { mountWorld, views, passes } from "./world";

const labels = ["AR / VR", "Archviz", "Product", "Animation"];
const stops = [0, 0.285, 0.63, 0.86];
function AR({ work, close }: { work: Work; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, set] = useState("Loading AR viewer…");
  const host = useRef<
    HTMLElement & { canActivateAR: boolean; activateAR: () => Promise<void> }
  >(null);
  useEffect(() => {
    dialog.current?.showModal();
    let active = true;
    import("@google/model-viewer")
      .then(() => {
        if (active) set("ready");
      })
      .catch(() => set("AR viewer unavailable."));
    return () => {
      active = false;
    };
  }, []);
  return (
    <dialog ref={dialog} onClose={close} aria-label="Mobile AR">
      <div className="flex items-center justify-between">
        <strong>Launch Mobile AR</strong>
        <button onClick={close} aria-label="Close">
          <X size={20} />
        </button>
      </div>
      {status === "ready" ? (
        <>
          {createElement("model-viewer", {
            ref: host,
            src: work.model,
            alt: work.alt,
            ar: true,
            "ar-modes": "webxr scene-viewer quick-look",
            "camera-controls": true,
            style: { display: "block", width: "100%", height: "38dvh" },
          })}
          <p>
            On a compatible phone, tap the AR icon to place the chair in your
            room. AR requires HTTPS.
          </p>
        </>
      ) : (
        <p>{status}</p>
      )}
    </dialog>
  );
}
export default function Exhibition({
  works,
  videos,
}: {
  works: Work[];
  videos: string[];
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    fps = useRef<HTMLSpanElement>(null),
    world = useRef<ReturnType<typeof mountWorld> | null>(null);
  const [index, setIndex] = useState(0),
    [view, setView] = useState(0),
    [pass, setPass] = useState(0),
    [spin, setSpin] = useState(true),
    [ar, setAR] = useState(false),
    [state, setState] = useState("loading");
  const counter = useRef<HTMLSpanElement>(null),
    range = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState("start"),
    [study, setStudy] = useState(3),
    [paused, setPaused] = useState(false);
  const work = works[index === 3 ? study : index];
  const fallback = state === "failed" && !index;
  const active = phase === "active";
  useEffect(() => {
    try {
      world.current = mountWorld(
        canvas.current!,
        works,
        videos,
        fps.current!,
        counter.current!,
        range.current!,
        (i) => {
          setIndex(i);
          setPaused(false);
        },
        () => setPhase("active"),
        () => {
          setSpin(false);
          setView(-1);
        },
        () => setState("ready"),
        () => setState("failed"),
      );
    } catch {
      setState("offline");
    }
    return () => world.current?.dispose();
  }, [works, videos]);
  useEffect(() => {
    if (!active || ar) return;
    const api = world.current!;
    let touch = 0;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey) return;
      e.preventDefault();
      api.scroll(
        (e.deltaY *
          (e.deltaMode === 1
            ? 18
            : e.deltaMode === 2
              ? window.innerHeight
              : 1)) /
          5400,
      );
    }
    function start(e: TouchEvent) {
      touch = e.touches[0].clientY;
    }
    function move(e: TouchEvent) {
      const y = e.touches[0].clientY;
      api.scroll((touch - y) / 2450);
      touch = y;
    }
    function key(e: KeyboardEvent) {
      if (e.target === range.current || e.metaKey || e.altKey || e.ctrlKey)
        return;
      switch (e.key) {
        case "ArrowLeft":
        case "ArrowUp":
          api.scroll(-0.025);
          break;
        case "ArrowRight":
        case "ArrowDown":
          api.scroll(0.025);
          break;
        case "Home":
          api.go(0);
          break;
        case "End":
          api.go(1);
          break;
        default:
          return;
      }
      e.preventDefault();
    }
    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("touchstart", start);
    window.addEventListener("touchmove", move);
    return () => {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
    };
  }, [active, ar]);
  function step(dir: number) {
    world.current?.step(dir);
    setPaused(true);
  }
  return (
    <main data-chair={index === 0} data-act={index}>
      <canvas ref={canvas} aria-label={work.alt} />
      {!active && (
        <div className="gate" data-loading={phase === "intro"}>
          {state === "offline" ? (
            <p>
              WebGL is unavailable. Enable hardware acceleration and reload.
            </p>
          ) : (
            <button
              className="launch"
              disabled={phase !== "start"}
              onClick={() => {
                setPhase("intro");
                world.current?.launch();
              }}
            >
              <Play fill="currentColor" />
              <span>{phase === "start" ? "PLAY" : "LOADING"}</span>
            </button>
          )}
        </div>
      )}
      <div className="hud" inert={!active} data-active={active}>
        {fallback && (
          <img className="fallback" src={work.image} alt={work.alt} />
        )}
        <header>
          <div className="identity">
            <Orbit size={35} />
            <div>
              <strong>{portfolio.name}</strong>
              <p>{portfolio.role}</p>
            </div>
          </div>
          <div className="links">
            <a href={portfolio.resume} target="_blank" rel="noreferrer">
              <Download />
              Resume.pdf
            </a>
            {portfolio.contact.map((c) => (
              <a href={c.url} key={c.label} target="_blank" rel="noreferrer">
                {c.label === "Email" && <Mail />}
                {c.label}
              </a>
            ))}
          </div>
        </header>
        <section className="info glass" aria-live="polite">
          <div className="eyebrow">
            <i />
            ACT 0{index + 1} <b>/</b> {labels[index]}
          </div>
          <h1>{work.title}</h1>
          <p>
            {index === 3
              ? work.directorNotes
              : index === 1
                ? "Scroll forward or back to move through the courtyard."
                : work.description}
          </p>
          <div className="specs">
            <span>
              {index === 3 ? work.telemetry.pipeline : work.telemetry.polycount}
            </span>
            <span>{work.telemetry.textures}</span>
          </div>
        </section>
        {!index && (
          <aside>
            {!fallback && (
              <>
                <div className="control glass">
                  <h2>
                    <Scan />
                    Camera Presets
                  </h2>
                  <div className="choices">
                    {views.map((v, i) => (
                      <button
                        key={v}
                        aria-pressed={view === i}
                        onClick={() => {
                          world.current?.view(i);
                          setView(i);
                          setSpin(false);
                        }}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="control glass">
                  <h2>
                    <Layers />
                    Shading Pass
                  </h2>
                  <div className="choices">
                    {passes.map((v, i) => (
                      <button
                        key={v}
                        aria-pressed={pass === i}
                        onClick={() => {
                          world.current?.shade(i);
                          setPass(i);
                        }}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  className="spin glass"
                  aria-pressed={spin}
                  onClick={() => {
                    world.current?.spin(!spin);
                    setSpin(!spin);
                    if (!spin) setView(-1);
                  }}
                >
                  {spin ? <Pause /> : <Play />}Auto-spin{" "}
                  <span>{spin ? "On" : "Off"}</span>
                </button>
              </>
            )}
            <button className="ar" onClick={() => setAR(true)}>
              <Box />
              Launch Mobile AR
            </button>
          </aside>
        )}
        {!index && !fallback && (
          <div className="hint">
            <Rotate3D />
            {state === "loading" ? "Loading model…" : "Drag to rotate"}
          </div>
        )}
        <div className="study glass" hidden={index !== 3}>
          <div>
            {[3, 4].map((i) => (
              <button
                key={i}
                aria-pressed={study === i}
                onClick={() => {
                  if (study !== i) {
                    setStudy(i);
                    setPaused(false);
                    world.current?.select(i);
                  }
                }}
              >
                {i === 3 ? "Pendulum" : "Bouncing Ball"}
              </button>
            ))}
          </div>
          <div>
            <button aria-label="Previous frame" onClick={() => step(-1)}>
              −1f
            </button>
            <button
              aria-label={paused ? "Play study" : "Pause study"}
              onClick={() => {
                if (paused) {
                  world.current?.play();
                  setPaused(false);
                } else step(0);
              }}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <span ref={counter}>000</span>
            <button aria-label="Next frame" onClick={() => step(1)}>
              +1f
            </button>
          </div>
          <small>24 FPS · {work.telemetry.pipeline}</small>
          <p>{work.directorNotes}</p>
        </div>
        <input
          className="journey"
          type="range"
          min="0"
          max="1000"
          defaultValue="0"
          ref={range}
          aria-label="Exhibition progress"
          onInput={(e) => world.current?.go(+e.currentTarget.value / 1000)}
        />
        <footer>
          <div className="guide">
            <Mouse /> Scroll to explore
          </div>
          <nav className="glass" aria-label="Acts">
            <button
              aria-label="Previous act"
              disabled={!index}
              onClick={() => world.current?.go(stops[index - 1])}
            >
              <ChevronLeft />
            </button>
            {labels.map((w, i) => (
              <button
                key={w}
                aria-label={w}
                aria-current={index === i ? "step" : undefined}
                onClick={() => world.current?.go(stops[i])}
              >
                <small>0{i + 1}</small>
                <span>{labels[i]}</span>
              </button>
            ))}
            <button
              aria-label="Next act"
              disabled={index === 3}
              onClick={() => world.current?.go(stops[index + 1])}
            >
              <ChevronRight />
            </button>
          </nav>
          <div className="stats">
            <i />
            <span ref={fps}>{fallback ? "Still" : "WebGL"}</span>
          </div>
        </footer>
        {ar && <AR work={works[0]} close={() => setAR(false)} />}
      </div>
    </main>
  );
}
