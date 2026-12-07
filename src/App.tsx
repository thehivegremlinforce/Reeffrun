import { useEffect, useRef, useState } from "react";
import {
  DIVE_GOAL_M,
  DIVE_MARKS,
  applyAnswer,
  browserStore,
  buildScenes,
  diveMetres,
  diveZone,
  EXPLORE_GOAL,
  finishRound,
  locationWords,
  markBadgesSeen,
  PLACE_NOTES,
  placeById,
  placeExplore,
  rankOf,
  REEF_PINS,
  reefRun,
  roundPlace,
  zonePath,
  type AnswerOut,
  type Manifest,
  type Mode,
  type Question,
  type Save,
  type Scene,
} from "./logic";
import { FormIcon } from "./icons";
import { About, AdoptReef, Board, ChatRoom, Community, Dex, Impact, MapScreen, PointsHelp, Profile, Shape, Store } from "./screens";

type View = "splash" | "play" | "map" | "dex" | "adopt" | "community" | "profile" | "store" | "board" | "impact" | "points" | "about" | "chat";
const TABS: View[] = ["play", "map", "dex", "adopt", "community", "profile"];

function readView(): View {
  const h = location.hash.replace("#", "").split("/")[0];
  const all: View[] = ["splash", "play", "map", "dex", "adopt", "community", "profile", "store", "board", "impact", "points", "about", "chat"];
  return all.includes(h as View) ? (h as View) : "play";
}

export function App() {
  const [data, setData] = useState<Manifest | null>(null);
  const [save, setSave] = useState<Save>(() => browserStore.load());
  const [view, setView] = useState<View>(readView);
  const [chatId, setChatId] = useState("");
  const [mode, setMode] = useState<Mode>("play");
  const [siteId, setSiteId] = useState<string | undefined>();
  const [scenes, setScenes] = useState<Scene[] | null>(null);
  const [si, setSi] = useState(0);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<AnswerOut | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [summary, setSummary] = useState<{ notes: string[]; correct: number; gold: number; labels: number } | null>(null);
  const [toasts, setToasts] = useState<string[]>([]);
  const [reefRunOpen, setReefRunOpen] = useState(() => sessionStorage.getItem("cor-reef-run") !== "1");
  const [reefRunStep, setReefRunStep] = useState<"streak" | "pick">("streak");
  const [divePlace, setDivePlace] = useState<string | null>(null);
  const [pickedReef, setPickedReef] = useState<string | null>(null);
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

  function closeReefRun() {
    sessionStorage.setItem("cor-reef-run", "1");
    setReefRunOpen(false);
    setReefRunStep("streak");
    setPickedReef(null);
  }

  function beginDive(placeId: string | null) {
    setDivePlace(placeId);
    closeReefRun();
  }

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
    setScenes(buildScenes(data, saveRef.current, { mode: nextMode, siteId: nextSite }));
    setSi(0);
    setZoneId(null);
    setDoneIds([]);
    setFeedback(null);
    setCelebrate(false);
    setSummary(null);
    shown.current = Date.now();
    go("play");
  }

  useEffect(() => {
    if (data && !scenes) start("play");
    // First round only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function choose(id: string) {
    const q = scenes?.[si]?.questions.find((item) => item.point.id === zoneId);
    if (!data || !q || feedback) return;
    const out = applyAnswer(saveRef.current, data, q, id, Date.now() - shown.current, mode);
    const place = divePlace ? placeById(divePlace) : roundPlace(si);
    const byPlace = { ...(out.save.byPlace || {}) };
    byPlace[place.id] = (byPlace[place.id] || 0) + 1;
    let nextSave = { ...out.save, byPlace };
    if (out.newBadges.length) nextSave = markBadgesSeen(nextSave, out.newBadges.map((b) => b.id));
    setSave(nextSave);
    setFeedback(out);
    stats.current.labels += 1;
    if (out.gold) stats.current.gold += 1;
    if (out.correct) stats.current.correct += 1;
    if (out.firstMatch) setCelebrate(true);
    const notes = out.newBadges.filter((b) => b.id !== "first-match").map((b) => `${b.tierLabel}: ${b.name}`);
    if (notes.length) setToasts(notes);
  }

  function advance() {
    const scene = scenes?.[si];
    const q = scene?.questions.find((item) => item.point.id === zoneId);
    if (!data || !scenes || !scene || !q) return;
    const nextDone = [...doneIds, q.point.id];
    setDoneIds(nextDone);
    setFeedback(null);
    setCelebrate(false);
    setZoneId(null);
    const left = scene.questions.filter((item) => !nextDone.includes(item.point.id));
    if (left.length) {
      shown.current = Date.now();
      return;
    }
    if (si + 1 >= scenes.length) {
      const done = finishRound(saveRef.current, mode, data, stats.current);
      setSave(done.save);
      if (done.newBadges.length) {
        setToasts(done.newBadges.map((b) => `${b.tierLabel}: ${b.name}`));
        setSave(markBadgesSeen(done.save, done.newBadges.map((b) => b.id)));
      }
      setSummary({ notes: done.notes, ...stats.current });
      return;
    }
    setSi(si + 1);
    shown.current = Date.now();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (reefRunOpen) {
        if (e.key === "Escape" && reefRunStep === "streak") setReefRunStep("pick");
        return;
      }
      if (view !== "play" || !scenes || summary) return;
      if (feedback) {
        if (e.key === "Enter") advance();
        return;
      }
      const active = scenes[si]?.questions.find((item) => item.point.id === zoneId);
      if (!active) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) choose(active.options[n - 1]?.id);
      if (e.key === "5") choose("unsure");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const plate = divePlace ? placeById(divePlace) : roundPlace(si);
  const scene = scenes?.[si];
  const q = scene?.questions.find((item) => item.point.id === zoneId);
  const photo = scene?.questions[0];
  const totalZones = scenes?.reduce((n, item) => n + item.questions.length, 0) ?? 0;
  const doneCount = doneIds.length + (feedback ? 1 : 0);
  const metres = totalZones ? diveMetres(doneCount, totalZones) : 0;
  const site = data && photo ? data.sites.find((s) => s.id === photo.point.siteId) : undefined;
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
                  <span className="stat"><em>Depth</em><strong>{metres}</strong><span>/ {DIVE_GOAL_M} m</span></span>
                  <span className="stat"><em>Points</em><strong>{save.earned}</strong></span>
                  <span className="stat"><em>Combo</em><strong>{save.combo}</strong></span>
                </div>
                {!summary && scene && photo && (
                  <div className="play-body">
                    <DiveBar metres={metres} />
                    <div className="play-main">
                    {!feedback && (
                      <>
                        <p className="ask">{q ? "What shape is this zone?" : "Tap a zone to classify"}</p>
                        <div className="dots" aria-hidden="true">
                          {scene.questions.map((item) => {
                            const done = doneIds.includes(item.point.id);
                            const on = item.point.id === zoneId;
                            return <i key={item.point.id} className={done ? "done" : on ? "on" : ""} />;
                          })}
                        </div>
                        {save.tutorialLeft > 0 && mode === "play" && (
                          <p className="credit">{["Tap a zone, then choose its shape.", "A miss still teaches you.", "Not sure is allowed. No penalty."][3 - save.tutorialLeft] || "Tap a zone, then choose its shape."}
                            <button type="button" className="ghost" onClick={() => setSave({ ...save, tutorialLeft: 0 })}>Skip tips</button>
                          </p>
                        )}
                      </>
                    )}
                    <div className="stage-photo">
                      <ZonePhoto
                        src={scene.image}
                        questions={scene.questions}
                        selectedId={zoneId}
                        doneIds={doneIds}
                        pending={!!feedback}
                        alt={`${plate.name}. Survey photo, Seaview Survey, CC BY 3.0.`}
                        onPick={(id) => { setZoneId(id); shown.current = Date.now(); }}
                      />
                      <PlacePlate place={plate} />
                    </div>
                    <p className="credit">{scene.questions.some((item) => item.demo) ? "Demo repeat of a real expert point. " : ""}{site ? `${site.date} · ` : ""}Seaview Survey, CC BY 3.0</p>
                    {feedback ? (
                      <div className={feedback.correct === false ? "result miss" : "result"} role="status">
                        <p className="result-score">{feedback.points > 0 ? `+${feedback.points}` : "0"}<span>pts</span></p>
                        {feedback.correct === false && <p className="result-note">It was {feedback.actualName}.</p>}
                        {feedback.correct === null && <p className="result-note">Not sure is fine. There is no penalty.</p>}
                        <div className="fun-fact">
                          <p className="fun-fact-label">Fun fact</p>
                          <p className="result-fact">{feedback.fact}</p>
                        </div>
                        <button type="button" className="primary" onClick={advance}>Next</button>
                      </div>
                    ) : q ? (
                      <>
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
                    ) : null}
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
                {scenes && !scenes.length && !summary && <p className="page">No photos in this round.</p>}
              </div>
            )}
            {data && view === "map" && <MapScreen data={data} save={save} onSite={(id) => start("site", id)} />}
            {data && view === "dex" && <Dex data={data} save={save} />}
            {data && view === "adopt" && <AdoptReef save={save} setSave={setSave} />}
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
                {id === "dex" ? "Reefdex" : id === "adopt" ? "Adopt" : id[0].toUpperCase() + id.slice(1)}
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
              <button type="button" className="primary" onClick={() => setCelebrate(false)}>Keep going</button>
            </div>
          )}
          {reefRunOpen && view !== "splash" && reefRunStep === "streak" && (
            <ReefRunSheet run={reefRun(save)} onNext={() => setReefRunStep("pick")} />
          )}
          {reefRunOpen && view !== "splash" && reefRunStep === "pick" && (
            <DivePick save={save} pickedId={pickedReef} onPick={setPickedReef} onConfirm={() => beginDive(pickedReef)} onAnywhere={() => beginDive(null)} />
          )}
        </div>
      </div>
    </div>
  );
}

function ReefRunSheet({ run, onNext }: { run: ReturnType<typeof reefRun>; onNext: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(run.days === 0 ? 0 : 0);
  useEffect(() => {
    button.current?.focus();
    if (run.days <= 0 || document.documentElement.classList.contains("reduce")) {
      setShown(run.days);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 720);
      setShown(Math.round(run.days * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run.days]);
  const heading = run.days > 0 ? "Continue your Reef Run" : "Start your Reef Run";
  const line = run.days === 0
    ? "Label one coral today and day 1 begins."
    : run.playedToday
      ? "You already dived today. The run is still going."
      : `You are on a ${run.days} day run. One label today keeps it going.`;
  return (
    <div className="run-shade">
      <div className="run-bar" role="dialog" aria-modal="true" aria-labelledby="reef-run-title">
        <div className="run-orb" aria-hidden="true">
          <span className="run-ring" />
          <span className="run-ring run-ring-b" />
          {Array.from({ length: 7 }, (_, i) => <i key={i} className={`run-bubble b${i}`} />)}
          <svg className="run-flame" viewBox="0 0 80 96">
            <path className="flame-outer" d="M40 6c8 14 10 22 8 32 10-6 16-2 18 10 4 18-10 34-26 40-20 8-36-6-34-24 1-14 10-22 14-32 2 10 8 16 12 18C30 34 32 20 40 6z" />
            <path className="flame-inner" d="M40 34c6 10 6 16 2 24 6 0 12 6 10 14-2 10-12 16-20 12-8-4-10-14-6-22 2-6 6-8 8-14 1 4 3 6 4 6 0-8 0-14 2-20z" />
          </svg>
        </div>
        <p className="run-kicker">Reef Run</p>
        <h2 id="reef-run-title">{heading}</h2>
        <p className="run-count">{shown}<span>{run.days === 1 ? "day" : "days"}</span></p>
        <p className="run-line">{line}</p>
        <ol className="run-week">
          {run.week.map((d, i) => (
            <li key={d.day} className={d.lit ? "lit" : d.today ? "today" : ""} style={{ animationDelay: `${0.35 + i * 0.06}s` }}>
              <span>{d.label}</span>
              <i />
            </li>
          ))}
        </ol>
        <button ref={button} type="button" className="primary" onClick={onNext}>Next</button>
      </div>
    </div>
  );
}

function DivePick({
  save, pickedId, onPick, onConfirm, onAnywhere,
}: {
  save: Save;
  pickedId: string | null;
  onPick: (id: string) => void;
  onConfirm: () => void;
  onAnywhere: () => void;
}) {
  const picked = pickedId ? placeById(pickedId) : null;
  const explore = picked ? placeExplore(save, picked.id) : null;
  return (
    <div className="run-shade">
      <div className="dive-pick" role="dialog" aria-modal="true" aria-labelledby="dive-where">
        <h2 id="dive-where">Where do you want to dive today</h2>
        <div className="reef-map">
          <svg className="reef-ocean" viewBox="0 0 100 100" aria-hidden="true">
            <rect width="100" height="100" fill="#0b4a66" />
            <g fill="#14506f">
              <ellipse cx="24" cy="46" rx="9" ry="16" />
              <ellipse cx="48" cy="40" rx="7" ry="12" />
              <ellipse cx="70" cy="38" rx="12" ry="10" />
              <ellipse cx="80" cy="72" rx="7" ry="5" />
            </g>
            <g stroke="rgba(255,255,255,0.15)" strokeWidth="0.3">
              <path d="M0 30h100M0 55h100M0 75h100M30 0v100M60 0v100" />
            </g>
          </svg>
          {REEF_PINS.map((pin) => {
            const place = placeById(pin.id);
            const on = pickedId === pin.id;
            return (
              <button
                key={pin.id}
                type="button"
                className={on ? "reef-pin on" : "reef-pin"}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                aria-pressed={on}
                onClick={() => onPick(pin.id)}
              >
                <i />
                <span>{place.name}</span>
              </button>
            );
          })}
        </div>
        {picked && explore ? (
          <div className="reef-tip" role="status">
            <p className="run-kicker">{picked.kicker}</p>
            <strong>{picked.name}</strong>
            <p>{PLACE_NOTES[picked.id]}</p>
            <p>Map area {picked.area}.</p>
            <p className="reef-pct"><b>{explore.percent}%</b> explored on this phone</p>
            <div className="reef-meter" aria-hidden="true"><span style={{ width: `${explore.percent}%` }} /></div>
            <p className="muted">{explore.labels} of {EXPLORE_GOAL} labels. That goal is on this phone, not a survey of the reef.</p>
            <button type="button" className="primary" onClick={onConfirm}>Dive here</button>
          </div>
        ) : (
          <p className="reef-hint">Tap a reef to see a few facts, then confirm.</p>
        )}
        <button type="button" className="wide anywhere" onClick={onAnywhere}>Take me Anywhere</button>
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

const ZONE_TONES = [
  { fill: "rgba(196, 92, 122, 0.46)", stroke: "#f4c0d0" },
  { fill: "rgba(56, 140, 196, 0.42)", stroke: "#9fd4f2" },
  { fill: "rgba(176, 122, 72, 0.5)", stroke: "#f0d0a8" },
];

function ZonePhoto({
  src, questions, selectedId, doneIds, pending, alt, onPick,
}: {
  src: string;
  questions: Question[];
  selectedId: string | null;
  doneIds: string[];
  pending: boolean;
  alt: string;
  onPick: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [frame, setFrame] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !nat) return;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const scale = Math.min(w / nat.w, h / nat.h);
      const width = nat.w * scale;
      const height = nat.h * scale;
      setFrame({ left: (w - width) / 2, top: (h - height) / 2, width, height });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [nat, src]);
  const words = questions.map((item, i) => {
    const done = doneIds.includes(item.point.id) || (pending && item.point.id === selectedId);
    const state = done ? "classified" : item.point.id === selectedId ? "selected" : "waiting";
    return `Zone ${i + 1} is ${locationWords(item.point.x, item.point.y)} ${state}.`;
  }).join(" ");
  return (
    <div className="zone-photo" ref={box}>
      <img src={src} alt={alt} onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
      {frame && (
        <svg className="zone-svg" viewBox="0 0 100 100" style={{ left: frame.left, top: frame.top, width: frame.width, height: frame.height }}>
          {questions.map((item, i) => {
            const tone = ZONE_TONES[i % ZONE_TONES.length];
            const done = doneIds.includes(item.point.id) || (pending && item.point.id === selectedId);
            const selected = item.point.id === selectedId && !done;
            return (
              <polygon
                key={item.point.id}
                className={done ? "zone done" : selected ? "zone selected" : "zone"}
                points={zonePath(item.point.x, item.point.y, item.point.id)}
                fill={selected ? tone.stroke : tone.fill}
                fillOpacity={selected ? 0.55 : 1}
                stroke={tone.stroke}
                strokeWidth={selected ? 1.7 : 1.15}
                tabIndex={done || pending ? -1 : 0}
                role="button"
                aria-pressed={selected}
                aria-label={`Zone ${i + 1}${done ? ", classified" : selected ? ", selected" : ""}`}
                onClick={() => { if (!done && !pending) onPick(item.point.id); }}
                onKeyDown={(e) => {
                  if (done || pending) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onPick(item.point.id);
                  }
                }}
              />
            );
          })}
        </svg>
      )}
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
  if (name === "adopt") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path {...common} d="M12 20s-7-4.4-7-9a4 4 0 017-2 4 4 0 017 2c0 4.6-7 9-7 9z" />
      </svg>
    );
  }
  if (name === "community") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="9" cy="9" r="3" /><path {...common} d="M4 19c1-3 2.6-4.5 5-4.5S13 16 14 19" /></svg>;
  if (name === "profile") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="9" r="3" /><path {...common} d="M5 19c1.2-3 3.4-4.5 7-4.5S17.8 16 19 19" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="12" r="7" /><path {...common} d="M12 5v14M5 12h14" /></svg>;
}
