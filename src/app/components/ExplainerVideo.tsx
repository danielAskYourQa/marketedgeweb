// src/app/components/ExplainerVideo.tsx
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";

/* ---------------------------------------------------------------------------
 * Watch-the-tour button + lightbox for the explainer video, in English and
 * Romanian (flag switch in the player).
 * Deep links: #video (or #video-en) opens the English player, #video-ro the
 * Romanian one — so both can be sent around directly.
 * ------------------------------------------------------------------------- */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

type Lang = "en" | "ro";

const VIDEOS: Record<
  Lang,
  { src: string; poster: string; vtt?: string; flag: string; name: string }
> = {
  en: {
    src: "/marketedge-explainer-en.mp4",
    poster: "/marketedge-explainer-poster.jpg",
    vtt: "/marketedge-explainer-en.vtt",
    flag: "🇬🇧",
    name: "English",
  },
  ro: {
    src: "/marketedge-explainer-ro.mp4",
    poster: "/marketedge-explainer-ro-poster.jpg",
    vtt: "/marketedge-explainer-ro.vtt",
    flag: "🇷🇴",
    name: "Română",
  },
};

export function WatchTour() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const played = useRef<Partial<Record<Lang, boolean>>>({});
  const videoRef = useRef<HTMLVideoElement>(null);

  const setHash = (h: string | null) => {
    history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search + (h ? `#${h}` : "")
    );
  };

  const close = useCallback(() => {
    setOpen(false);
    videoRef.current?.pause();
    if (window.location.hash.startsWith("#video")) setHash(null);
  }, []);

  const show = useCallback((l: Lang) => {
    setLang(l);
    setOpen(true);
    setHash(l === "ro" ? "video-ro" : "video");
  }, []);

  /* deep link: #video / #video-en / #video-ro, on load or hash change */
  useEffect(() => {
    const check = () => {
      const h = window.location.hash;
      if (h === "#video" || h === "#video-en") {
        setLang("en");
        setOpen(true);
      } else if (h === "#video-ro") {
        setLang("ro");
        setOpen(true);
      }
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  /* Escape closes; lock page scroll while open; autoplay on open & switch */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    videoRef.current?.play().catch(() => {});
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, lang, close]);

  const active = VIDEOS[lang];

  return (
    <>
      <button
        type="button"
        onClick={() => show("en")}
        className="group inline-flex items-center gap-2.5 rounded-2xl px-5 py-3 text-white font-semibold hover:bg-white/10 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-tr from-fuchsia-600 to-indigo-600 shadow-lg shadow-indigo-900/40 transition group-hover:scale-105">
          <Play className="h-4 w-4 translate-x-[1px] fill-white" aria-hidden />
        </span>
        Watch the 81‑sec tour
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="MarketEdge explainer video"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#05061a]/90 backdrop-blur-sm p-4"
          onClick={close}
        >
          <div
            className="relative w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute -top-12 left-0 right-0 flex items-center justify-between">
              {/* language flags */}
              <div className="inline-flex rounded-full bg-white/10 ring-1 ring-white/15 p-1">
                {(Object.keys(VIDEOS) as Lang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={lang === l}
                    aria-label={`Watch in ${VIDEOS[l].name}`}
                    onClick={() => show(l)}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold transition",
                      lang === l
                        ? "bg-white text-[#0b0b26] shadow"
                        : "text-slate-300 hover:text-white",
                    ].join(" ")}
                  >
                    <span className="text-base leading-none" aria-hidden>
                      {VIDEOS[l].flag}
                    </span>
                    {VIDEOS[l].name}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close video"
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition"
              >
                close
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl ring-1 ring-white/15 shadow-2xl shadow-black/60 bg-black">
              <video
                key={lang}
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                poster={active.poster}
                className="w-full h-auto"
                onPlay={() => {
                  if (!played.current[lang]) {
                    played.current[lang] = true;
                    window.gtag?.("event", "explainer_video_play", {
                      video: `marketedge-explainer-${lang}`,
                    });
                  }
                }}
              >
                <source src={active.src} type="video/mp4" />
                {active.vtt && (
                  <track
                    kind="captions"
                    src={active.vtt}
                    srcLang={lang}
                    label={active.name}
                    default
                  />
                )}
                Your browser does not support embedded video —{" "}
                <a href={active.src} className="underline">
                  download it instead
                </a>
                .
              </video>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
