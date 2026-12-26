"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Message, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import type { ProgressChange } from "./api";

type YtPlayer = {
  getCurrentTime(): number;
  getDuration(): number;
  pauseVideo(): void;
  destroy(): void;
  getPlayerState(): number;
};
type YtApi = {
  Player: new (element: HTMLIFrameElement, options: {
    events: {
      onReady: (event: {target: YtPlayer}) => void;
      onStateChange: (event: {target: YtPlayer; data: number}) => void;
      onError: (event: {data: number}) => void;
    };
  }) => YtPlayer;
};

type YtWindow = Window & { YT?: YtApi };
let loadingApi: Promise<YtApi> | null = null;

function loadYouTubeApi(): Promise<YtApi> {
  const win = window as YtWindow;
  if (win.YT?.Player) return Promise.resolve(win.YT);
  if (loadingApi) return loadingApi;
  loadingApi = new Promise<YtApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
    const script = existing ?? document.createElement("script");
    const startedAt = Date.now();
    const cleanup = () => { window.clearInterval(timer); script.removeEventListener("error", fail); };
    const fail = () => {
      cleanup();
      if (!existing) script.remove();
      reject(new Error("YouTube player could not load. Check your connection or browser settings."));
    };
    const timer = window.setInterval(() => {
      if (win.YT?.Player) { cleanup(); resolve(win.YT); }
      else if (Date.now() - startedAt > 15000) fail();
    }, 100);
    script.addEventListener("error", fail);
    if (!existing) {
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }
  }).catch(error => { loadingApi = null; throw error; });
  return loadingApi;
}

export type VideoPlayerHandle = { sample: (pause?: boolean) => ProgressChange | null; pause: () => void };

export default function YouTubePlayer({ videoId, startSeconds, title, onSample, ref }: {
  videoId: string; startSeconds: number; title: string; onSample: (sample: ProgressChange) => void; ref?: Ref<VideoPlayerHandle>;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const player = useRef<YtPlayer | null>(null);
  const ready = useRef(false);
  const started = useRef(false);
  const lastSample = useRef<ProgressChange | null>(null);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{revision: number; error?: string}>();

  const capture = useCallback((target: YtPlayer, ended = false): ProgressChange | null => {
    if (!ready.current || !started.current) return null;
    try {
      const duration = target.getDuration();
      const position = (ended || target.getPlayerState() === 0) && Number.isFinite(duration) && duration > 0 ? duration : target.getCurrentTime();
      if (!Number.isFinite(position) || position < 0 || position > 2147483647) return null;
      return {
        positionSeconds: Math.floor(position),
        ...(Number.isFinite(duration) && duration >= 1 && duration <= 2147483647 ? {observedDurationSeconds: Math.floor(duration)} : {}),
        ...(ended ? {completed: true} : {}),
      };
    } catch { return null; }
  }, []);

  useImperativeHandle(ref, () => ({
    sample(pause = false) {
      const target = player.current;
      const next = (target ? capture(target) : null) ?? lastSample.current;
      // Explicit completion comes only from ended or a student's button.
      const result = next ? { positionSeconds: next.positionSeconds, ...(next.observedDurationSeconds ? {observedDurationSeconds: next.observedDurationSeconds} : {}) } : null;
      if (target && pause && ready.current) { try { target.pauseVideo(); } catch { /* player may be gone */ } }
      return result;
    },
    pause() { if (ready.current) { try { player.current?.pauseVideo(); } catch { /* player may be gone */ } } },
  }));

  useEffect(() => {
    const container = holder.current;
    if (!container) return;
    let disposed = false;
    let instance: YtPlayer | null = null;
    let tick: number | undefined;
    let timeout: number | undefined;
    ready.current = false;
    started.current = false;
    const initialStart = lastSample.current?.positionSeconds ?? startSeconds;
    lastSample.current = null;
    const emit = (target: YtPlayer, ended = false) => {
      const sample = capture(target, ended);
      if (sample) { lastSample.current = sample; onSample(sample); }
    };

    async function initialize() {
      try {
        if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) throw new Error("Invalid YouTube video ID.");
        const api = await loadYouTubeApi();
        if (disposed || !container) return;
        // Privacy-enhanced embed, with normal native controls and fullscreen.
        const url = new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);
        url.searchParams.set("enablejsapi", "1");
        url.searchParams.set("origin", window.location.origin);
        url.searchParams.set("playsinline", "1");
        url.searchParams.set("start", String(Math.max(0, Math.floor(initialStart))));
        const iframe = document.createElement("iframe");
        iframe.src = url.toString();
        iframe.title = title;
        iframe.className = "h-full w-full border-0";
        iframe.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        container.replaceChildren(iframe);
        instance = new api.Player(iframe, {
          events: {
            onReady({target}) {
              if (disposed) return;
              player.current = target;
              ready.current = true;
              window.clearTimeout(timeout);
              setState({revision});
            },
            onStateChange({target, data}) {
              if (disposed || !ready.current) return;
              if (data === 1) started.current = true;
              if (data === 2) emit(target);
              if (data === 0 && started.current) emit(target, true);
            },
            onError({data}) {
              if (!disposed) {
                window.clearTimeout(timeout);
                ready.current = false;
                setState({revision, error: [101, 150].includes(data) ? "This video cannot be played in an embedded player. Contact the academy." : `Video unavailable (YouTube error ${data}).`});
              }
            },
          },
        });
        if (!ready.current) timeout = window.setTimeout(() => {
          if (!disposed && !ready.current) setState({revision, error: "The player did not respond. Please retry."});
        }, 20000);
        tick = window.setInterval(() => {
          try { if (!disposed && ready.current && player.current?.getPlayerState() === 1) emit(player.current); } catch { /* player disposed */ }
        }, 15000);
      } catch (error) {
        if (!disposed) setState({revision, error: error instanceof Error ? error.message : "Unable to load video."});
      }
    }
    const onHidden = () => {
      if (document.visibilityState === "hidden" && player.current) emit(player.current);
    };
    document.addEventListener("visibilitychange", onHidden);
    void initialize();
    return () => {
      disposed = true;
      window.clearInterval(tick);
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", onHidden);
      ready.current = false;
      player.current = null;
      try { instance?.destroy(); } catch { /* iframe already removed */ }
      container.replaceChildren();
    };
  }, [videoId, title, startSeconds, revision, onSample, capture]);

  const current = state?.revision === revision ? state : undefined;
  return <div className="space-y-3">
    <div className="relative aspect-video min-h-[200px] overflow-hidden rounded-xl bg-black">
      <div ref={holder} className="absolute inset-0" />
      {!current && <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/70 text-sm text-slate-300">Loading video…</div>}
    </div>
    {current?.error && <div className="space-y-2"><Message type="error">{current.error}</Message><button className={secondaryButton} onClick={() => setRevision(value => value + 1)}>Retry player</button></div>}
  </div>;
}
