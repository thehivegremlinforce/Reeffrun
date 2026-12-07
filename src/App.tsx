import { useEffect, useRef, useState } from "react";
import {
  DIVE_GOAL_M,
  DIVE_MARKS,
  applyAnswer,
  browserStore,
  buildRound,
  diveMetres,
  diveZone,
  finishRound,
  locationWords,
  markBadgesSeen,
  rankOf,
  roundPlace,
  type AnswerOut,
  type Capture,
  type Manifest,
  type Mode,
  type Question,
  type Save,
} from "./logic";
import { FormIcon } from "./icons";
import { About, Board, ChatRoom, Community, Dex, Impact, MapScreen, PointsHelp, Profile, Shape, Store } from "./screens";

type View = "splash" | "play" | "map" | "dex" | "community" | "profile" | "store" | "board" | "impact" | "points" | "about" | "chat";
const TABS: View[] = ["play", "map", "dex", "community", "profile"];

function readView(): View {
  const h = location.hash.replace("#", "").split("/")[0];
  const all: View[] = ["splash", "play", "map", "dex", "community", "profile", "store", "board", "impact", "points", "about", "chat"];
  return all.includes(h as View) ? (h as View) : "play";
}

export function App() {
  const [data, setData] = useState<Manifest | null>(null);
  const [save, setSave] = useState<Save>(() => browserStore.load());
  const [view, setView] = useState<View>(readView);
  const [chatId, setChatId] = useState("");
  const [mode, setMode] = useState<Mode>("play");
  const [siteId, setSiteId] = useState<string | undefined>();
  const [round, setRound] = useState<Question[] | null>(null);
  const [qi, setQi] = useState(0);
  const [feedback, setFeedback] = useState<AnswerOut | null>(null);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [summary, setSummary] = useState<{ notes: string[]; correct: number; gold: number; labels: number } | null>(null);
  const [toasts, setToasts] = useState<string[]>([]);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState(3.4);
  const shown = useRef(Date.now());
  const stats = useRef({ correct: 0, gold: 0, labels: 0 });
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    fetch("/data/manifest.json").then((r) => r.json()).then(setData).catch(() => undefined);
    const onHash = () => setView(readView());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    if (!toasts.length) return;
    const t = window.setTimeout(() => setToasts([]), save.settings.reduced ? 5000 : 2600);
    return () => window.clearTimeout(t);
  }, [toasts, save.settings.reduced]);
  useEffect(() => browserStore.save(save), [save]);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("large", save.settings.large);
    root.classList.toggle("contrast", save.settings.contrast);
    root.classList.toggle("reduce", save.settings.reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [save.settings]);

  function go(next: string, extra?: string) {
    location.hash = next;
    setView(next as View);
    if (extra) setChatId(extra);
  }

  function start(nextMode: Mode, nextSite?: string) {
    if (!data) return;
    stats.current = { correct: 0, gold: 0, labels: 0 };
    setMode(nextMode);
    setSiteId(nextSite);
    setRound(buildRound(data, saveRef.current, { mode: nextMode, siteId: nextSite }));
    setQi(0);
    setFeedback(null);
    setCapture(null);
    setCelebrate(false);
    setSummary(null);
    setFull(false);
    shown.current = Date.now();
    go("play");
  }

  useEffect(() => {
    if (data && !round) start("play");
    // First round only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function choose(id: string) {
    if (!data || !round || feedback) return;
    const q = round[qi];
    const out = applyAnswer(saveRef.current, data, q, id, Date.now() - shown.current, mode);
    setSave(out.save);
    setFeedback(out);
    stats.current.labels += 1;
    if (out.gold) stats.current.gold += 1;
    if (out.correct) stats.current.correct += 1;
    if (out.firstMatch) setCelebrate(true);
    else if (out.capture) setCapture(out.capture);
    const notes = out.newBadges.filter((b) => b.id !== "first-match").map((b) => `${b.tierLabel}: ${b.name}`);
    if (notes.length) setToasts(notes);
    if (out.newBadges.length) setSave(markBadgesSeen(out.save, out.newBadges.map((b) => b.id)));
  }

  function advance() {
    if (!data || !round) return;
    setFeedback(null);
    setCapture(null);
    setCelebrate(false);
    if (qi + 1 >= round.length) {
      const done = finishRound(saveRef.current, mode, data, stats.current);
      setSave(done.save);
      if (done.newBadges.length) {
        setToasts(done.newBadges.map((b) => `${b.tierLabel}: ${b.name}`));
        setSave(markBadgesSeen(done.save, done.newBadges.map((b) => b.id)));
      }
      setSummary({ notes: done.notes, ...stats.current });
      return;
    }
    setQi(qi + 1);
    setFull(false);
    shown.current = Date.now();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (view !== "play" || !round || summary) return;
      if (feedback) {
        if (e.key === "Enter") advance();
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4) choose(round[qi].options[n - 1]?.id);
      if (e.key === "5") choose("unsure");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const q = round?.[qi];
  const site = data && q ? data.sites.find((s) => s.id === q.point.siteId) : undefined;
  const rank = rankOf(save.earned);

  return (
    <div className="stage">
      <aside className="pitch">
        <img className="logo-h" src="/brand/logo-horizontal.png" alt="Citizens of the Reef" />
        <p>Make every citizen a conservationist.</p>
        <p className="muted">People-powered reef conservation. Label a real survey photo and add to the science.</p>
        <p className="credit-line">Backdrop: plating coral, Moore Reef. Nicole McLachlan Photography.</p>
      </aside>
      <div className="device">
        <div className="screen">
          <a className="skip" href="#main">Skip to content</a>
          <div className="content" id="main">
            {view === "splash" && (
              <section className="splash" aria-label="Welcome">
                <img className="logo-s" src="/brand/logo-stacked.png" alt="Citizens of the Reef" />
                <h1>Make every citizen a conservationist</h1>
                <p>Accessible. Impact. Future. Global. Community.</p>
                <p>Label real Great Barrier Reef photos. Your accurate labels help the science.</p>
                <button type="button" className="primary" onClick={() => { localStorage.setItem("cor-splash-seen", "1"); go("play"); }}>Start labelling</button>
                <p className="credit-line">Reef at Lizard Island. Nicole McLachlan for Citizens of the GBR.</p>
              </section>
            )}
            {!data && view !== "splash" && <p className="page">Loading a reef photo…</p>}
            {data && view === "play" && (
              <div className="play">
                <div className="brandbar">
                  <img className="logo-h" src="/brand/logo-horizontal.png" alt="Citizens of the Reef" />
                </div>
                <div className="topbar">
                  <span className="stat"><em>Depth</em><strong>{round && q ? diveMetres(feedback ? qi + 1 : qi, round.length) : 0}</strong><span>/ {DIVE_GOAL_M} m</span></span>
                  <span className="stat"><em>Points</em><strong>{save.earned}</strong></span>
                  <span className="stat"><em>Combo</em><strong>{save.combo}</strong></span>
                </div>
                {!summary && round && q && (
                  <div className="play-body">
                    <DiveBar metres={diveMetres(feedback ? qi + 1 : qi, round.length)} />
                    <div className="play-main">
                    {!feedback && (
                      <>
                        <p className="ask">What shape is in the ring?</p>
                        <div className="dots" aria-hidden="true">
                          {round.map((_, n) => <i key={n} className={n < qi ? "done" : n === qi ? "on" : ""} />)}
                        </div>
                        {save.tutorialLeft > 0 && mode === "play" && (
                          <p className="credit">{["Tap the class inside the ring.", "A miss still teaches you.", "Not sure is allowed. No penalty."][3 - save.tutorialLeft] || "Tap the class inside the ring."}
                            <button type="button" className="ghost" onClick={() => setSave({ ...save, tutorialLeft: 0 })}>Skip tips</button>
                          </p>
                        )}
                      </>
                    )}
                    <div className="stage-photo">
                      <Viewer src={q.point.image} x={q.point.x} y={q.point.y} full={full} zoom={zoom} alt={`${roundPlace(qi).name}. Survey photo from the Great Barrier Reef. Seaview Survey, CC BY 3.0.`} words={locationWords(q.point.x, q.point.y)} pointId={q.point.id} />
                      <PlacePlate place={roundPlace(qi)} />
                    </div>
                    <p className="credit">{q.demo ? "Demo repeat of a real expert point. " : ""}{site ? `${site.date} · ` : ""}Seaview Survey, CC BY 3.0</p>
                    {feedback ? (
                      <div className={feedback.correct === false ? "result miss" : "result"} role="status">
                        <p className="result-score">{feedback.points > 0 ? `+${feedback.points}` : "0"}<span>pts</span></p>
                        <p className="result-fact">{feedback.correct === false ? `It was ${feedback.actualName}. ` : ""}{feedback.fact}</p>
                        <button type="button" className="primary" onClick={advance}>Next</button>
                      </div>
                    ) : (
                      <>
                        <div className="tools">
                          <button type="button" onClick={() => setFull((v) => !v)}>{full ? "Back to the point" : "Full photo"}</button>
                          <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(6, z + 0.4))}>+</button>
                          <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(1.4, z - 0.4))}>−</button>
                        </div>
                        <div className="answers" role="group" aria-label="Choose a coral shape">
                          {q.options.map((opt, idx) => (
                            <button key={opt.id} type="button" className={`answer tone-${idx}`} onClick={() => choose(opt.id)} aria-label={`Answer ${idx + 1}, ${opt.name}`}>
                              <FormIcon id={opt.id} />
                              <span>{opt.name}</span>
                              <kbd>{idx + 1}</kbd>
                            </button>
                          ))}
                        </div>
                        <button type="button" className="wide" onClick={() => choose("unsure")}>Not sure <kbd>5</kbd></button>
                      </>
                    )}
                    </div>
                  </div>
                )}
                {summary && (
                  <div className="page">
                    <h1>Drop-off reached</h1>
                    <div className="dive-recap"><DiveBar metres={DIVE_GOAL_M} /></div>
                    <p>You dived to {DIVE_GOAL_M} m. {summary.correct} correct of {summary.gold} gold labels. {save.earned} points earned in total. {rank.name}.</p>
                    <p className="muted">The 10 m mark is where these surveys were swum. The rest of the bar is your progress through the round.</p>
                    {summary.notes.map((n) => <p key={n}>{n}</p>)}
                    <button type="button" className="primary" onClick={() => start(mode === "cert" || mode === "practice" || mode === "daily" ? "play" : mode, siteId)}>Dive again</button>
                  </div>
                )}
                {!round && <p className="page">No photos in this round.</p>}
              </div>
            )}
            {data && view === "map" && <MapScreen data={data} save={save} onSite={(id) => start("site", id)} />}
            {data && view === "dex" && <Dex data={data} save={save} />}
            {data && view === "community" && <Community data={data} save={save} setSave={setSave} go={go} />}
            {data && view === "profile" && <Profile data={data} save={save} setSave={setSave} onMode={(m) => start(m)} go={go} />}
            {data && view === "store" && <Store save={save} setSave={setSave} />}
            {data && view === "board" && <Board save={save} data={data} />}
            {data && view === "impact" && <Impact save={save} data={data} />}
            {data && view === "points" && <PointsHelp />}
            {data && view === "about" && <About data={data} />}
            {data && view === "chat" && <ChatRoom data={data} save={save} setSave={setSave} id={chatId} />}
            {view !== "play" && !TABS.includes(view) && (
              <p className="credit"><button type="button" className="ghost" onClick={() => go("profile")}>Back</button></p>
            )}
          </div>
          <nav className="tabs" aria-label="Sections">
            {TABS.map((id) => (
              <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => go(id)}>
                <TabIcon name={id} />
                {id === "dex" ? "Reefdex" : id[0].toUpperCase() + id.slice(1)}
              </button>
            ))}
          </nav>
          {toasts.length > 0 && (
            <div className="toast" role="status">
              {toasts.map((t) => <p key={t}>{t}</p>)}
              <button type="button" className="ghost" onClick={() => setToasts([])}>Close</button>
            </div>
          )}
          {celebrate && (
            <div className="sheet" role="dialog" aria-labelledby="first-match">
              <div className="grab" />
              <Shape kind="star" />
              <h2 id="first-match">First Match</h2>
              <p>You matched an expert label.</p>
              <button type="button" className="primary" onClick={() => { setCelebrate(false); if (feedback?.capture) setCapture(feedback.capture); else advance(); }}>Keep going</button>
            </div>
          )}
          {capture && !celebrate && (
            <div className="sheet" role="dialog" aria-labelledby="catch-title">
              <div className="grab" />
              <p>{capture.tier} catch</p>
              <div className="capture-card">
                <img src={capture.image} alt="" style={{ objectFit: "none", objectPosition: `${capture.x * 100}% ${capture.y * 100}%` }} />
                <div>
                  <h2 id="catch-title">{capture.name}</h2>
                  <p>{capture.tier} · {capture.site}</p>
                  <p className="muted">{capture.date} · {capture.region}</p>
                </div>
              </div>
              <p>{capture.more}</p>
              <p className="muted">{capture.count.toLocaleString("en-AU")} of 186,420 expert points ({(capture.share * 100).toFixed(2)}%). Surveys were swum at about 10 m, plus or minus 2 m. That is the method, not a depth for this photo.</p>
              <button type="button" className="primary" onClick={advance}>Add to Reefdex</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PlacePlate({ place }: { place: ReturnType<typeof roundPlace> }) {
  return (
    <div className={`place theme-${place.theme}`}>
      <PlaceMark theme={place.theme} />
      <span className="place-copy">
        <span className="place-kicker">{place.kicker}</span>
        <strong>{place.name}</strong>
        <span className="place-detail">{place.area}</span>
      </span>
    </div>
  );
}

function PlaceMark({ theme }: { theme: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg className="place-mark" viewBox="0 0 32 32" aria-hidden="true">
      {theme === "aus" && (
        <>
          <circle cx="10" cy="8" r="1.6" fill="currentColor" />
          <circle cx="16" cy="12" r="1.6" fill="currentColor" />
          <circle cx="22" cy="9" r="1.6" fill="currentColor" />
          <circle cx="18" cy="18" r="1.6" fill="currentColor" />
          <circle cx="12" cy="20" r="2.1" fill="currentColor" />
        </>
      )}
      {theme === "hawaii" && <path {...common} d="M4 24c4-2 6-8 8-8s4 6 8 6 4-10 8-12" />}
      {theme === "palmyra" && <ellipse {...common} cx="16" cy="16" rx="10" ry="6" />}
      {theme === "palau" && <><circle {...common} cx="16" cy="16" r="8" /><circle cx="16" cy="16" r="2.2" fill="currentColor" /></>}
      {theme === "seychelles" && <path {...common} d="M6 24c4-10 6-14 10-14s6 4 10 14" />}
      {theme === "red-sea" && <path {...common} d="M6 20a10 10 0 0114-8 10 10 0 016 8" />}
      {theme === "caribbean" && <path {...common} d="M4 18c3-4 6 2 9-2s6 4 9-1 4 3 6 3" />}
      {theme === "triangle" && <path {...common} d="M16 6 L26 24 H6 Z" />}
    </svg>
  );
}

const RISE = [
  { left: "14%", delay: "0s", duration: "4.6s", size: 5 },
  { left: "38%", delay: "1.1s", duration: "5.4s", size: 3 },
  { left: "62%", delay: "0.4s", duration: "3.8s", size: 6 },
  { left: "78%", delay: "2.2s", duration: "6.1s", size: 4 },
  { left: "24%", delay: "2.8s", duration: "4.9s", size: 3 },
  { left: "50%", delay: "1.7s", duration: "5.8s", size: 7 },
  { left: "70%", delay: "3.4s", duration: "4.2s", size: 4 },
  { left: "8%", delay: "3.9s", duration: "6.4s", size: 3 },
  { left: "46%", delay: "4.6s", duration: "5.1s", size: 5 },
  { left: "84%", delay: "0.9s", duration: "4.4s", size: 3 },
  { left: "32%", delay: "5.2s", duration: "6.6s", size: 4 },
  { left: "58%", delay: "2.5s", duration: "3.6s", size: 6 },
];

function DiveBar({ metres }: { metres: number }) {
  const span = (m: number) => 12 + (m / DIVE_GOAL_M) * 76;
  return (
    <div
      className="dive"
      role="meter"
      aria-valuemin={0}
      aria-valuemax={DIVE_GOAL_M}
      aria-valuenow={metres}
      aria-valuetext={`${metres} metres. ${diveZone(metres)}. Goal ${DIVE_GOAL_M} metres.`}
      aria-label="Dive progress"
    >
      <div className="dive-track">
        <span className="flow" aria-hidden="true" />
        <span className="current" aria-hidden="true" />
        <span className="rise" aria-hidden="true">
          {RISE.map((bubble) => (
            <i key={bubble.left + bubble.delay} style={{ left: bubble.left, animationDelay: bubble.delay, animationDuration: bubble.duration, width: bubble.size, height: bubble.size }} />
          ))}
        </span>
        {DIVE_MARKS.filter((mark) => mark.metres > 0).map((mark) => (
          <span key={mark.metres} className="dive-mark" style={{ top: `${span(mark.metres)}%` }}>{mark.metres}</span>
        ))}
        <span className="diver" style={{ top: `${span(metres)}%` }}>
          <span className="bubbles" aria-hidden="true"><i /><i /><i /><i /></span>
          <DiverGlyph />
        </span>
      </div>
    </div>
  );
}

function DiverGlyph() {
  return (
    <svg viewBox="0 0 48 72" aria-hidden="true">
      <g className="fins">
        <path d="M18 4c-8 2-12 8-10 12 6-2 12-2 16-6-2-3-4-5-6-6z" fill="#7ee7ff" stroke="#ffffff" strokeWidth="1.2" />
        <path d="M30 4c8 2 12 8 10 12-6-2-12-2-16-6 2-3 4-5 6-6z" fill="#43b8df" stroke="#ffffff" strokeWidth="1.2" />
      </g>
      <path d="M22 16c-1 6-1 10 0 16" fill="none" stroke="#f2c7a5" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M26 16c1 6 1 10 0 16" fill="none" stroke="#f2c7a5" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M16 32c2 6 4 10 8 12 4-2 6-6 8-12-4 2-12 2-16 0z" fill="#02253b" stroke="#ffffff" strokeWidth="1.3" />
      <rect x="30" y="33" width="6" height="12" rx="2.5" fill="#43b8df" stroke="#ffffff" strokeWidth="1.1" />
      <path d="M17 38c-6 5-8 11-7 16" fill="none" stroke="#f2c7a5" strokeWidth="3" strokeLinecap="round" />
      <path d="M31 38c6 5 8 11 7 16" fill="none" stroke="#f2c7a5" strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="60" r="7" fill="#f2c7a5" stroke="#ffffff" strokeWidth="1.3" />
      <path d="M18 59h12v4.5c0 1.2-1 2-2.4 2h-7.2c-1.4 0-2.4-.8-2.4-2z" fill="#02253b" />
      <path d="M33 58c4 1 5 4 4 7" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Viewer({
  src, x, y, full, zoom, alt, words, pointId,
}: { src: string; x: number; y: number; full: boolean; zoom: number; alt: string; words: string; pointId: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 320 });
  const [nat, setNat] = useState({ w: 900, h: 900 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: Math.max(el.clientHeight, 180) });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const contain = Math.min(size.w / nat.w, size.h / nat.h);
  const cover = Math.max(size.w / nat.w, size.h / nat.h);
  const scale = full ? contain : Math.max(cover, (size.w * zoom) / nat.w);
  const dw = nat.w * scale;
  const dh = nat.h * scale;
  let left = size.w / 2 - x * dw;
  let top = size.h / 2 - y * dh;
  if (!full) {
    left = Math.min(0, Math.max(size.w - dw, left));
    top = Math.min(0, Math.max(size.h - dh, top));
  }
  return (
    <div className="viewer" ref={box} data-point={pointId}>
      <img src={src} alt={alt} style={{ width: dw, height: dh, left, top }} onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
      {!full && <div className="vignette" aria-hidden="true" />}
      {!full && <div className="ring" aria-hidden="true" />}
      <p className="sr">{words}</p>
    </div>
  );
}

function TabIcon({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "map") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path {...common} d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" />
        <circle {...common} cx="12" cy="10" r="2.2" />
      </svg>
    );
  }
  if (name === "dex") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect {...common} x="3" y="3" width="7.5" height="7.5" rx="1.5" />
        <rect {...common} x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
        <rect {...common} x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
        <rect {...common} x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
      </svg>
    );
  }
  if (name === "community") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="9" cy="9" r="3" /><path {...common} d="M4 19c1-3 2.6-4.5 5-4.5S13 16 14 19" /></svg>;
  if (name === "profile") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="9" r="3" /><path {...common} d="M5 19c1.2-3 3.4-4.5 7-4.5S17.8 16 19 19" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="12" r="7" /><path {...common} d="M12 5v14M5 12h14" /></svg>;
}
