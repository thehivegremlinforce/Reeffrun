import { useEffect, useMemo, useRef, useState } from "react";

type Broad = { id: string; name: string; tip: string; more: string; crop: string };
type Taxon = { id: string; name: string; broad: string; tier: string; more: string; count: number; share: number };
type Site = {
  id: string;
  name: string;
  named: boolean;
  distanceKm: number | null;
  lat: number;
  lng: number;
  region: string;
  date: string;
  hardCoral: number;
  playable: boolean;
  conditionSource: string;
};
type Point = {
  id: string;
  siteId: string;
  image: string;
  x: number;
  y: number;
  gold: boolean;
  taxonId: string | null;
  demoClass: string | null;
};
type Manifest = { broads: Broad[]; taxa: Taxon[]; sites: Site[]; points: Point[]; provenance: Record<string, string> };

type Opt = { id: string; name: string; crop: string };
const TABS = ["play", "map", "dex", "community", "profile"] as const;
type Tab = (typeof TABS)[number];

function readTab(): Tab {
  const h = location.hash.replace("#", "");
  return (TABS as readonly string[]).includes(h) ? (h as Tab) : "play";
}

export function App() {
  const [data, setData] = useState<Manifest | null>(null);
  const [tab, setTab] = useState<Tab>(readTab);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/data/manifest.json")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setErr("Could not load the reef photos."));
  }, []);

  useEffect(() => {
    const onHash = () => setTab(readTab());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  function go(next: Tab) {
    location.hash = next;
    setTab(next);
  }

  return (
    <div className="stage">
      <aside className="pitch">
        <h1>Citizens of the Reef</h1>
        <p>Label a real reef photo. Help the science.</p>
        <p className="muted">Seaview Survey photos, CC BY 3.0.</p>
      </aside>
      <div className="device">
        <div className="screen">
          <a className="skip" href="#main">Skip to play</a>
          <div className="content" id="main">
            {err && <p className="page">{err}</p>}
            {!data && !err && <p className="page">Loading a reef photo…</p>}
            {data && tab === "play" && <Play data={data} />}
            {data && tab === "map" && <Placeholder title="Map" body="Survey sites, heat and fog. Coming into this tab next." />}
            {data && tab === "dex" && <Placeholder title="Reefdex" body="Your catches. Silhouettes for corals you have not matched yet." />}
            {data && tab === "community" && <Placeholder title="Community" body="Demo mentors, chats and the leaderboard will sit here." />}
            {data && tab === "profile" && <Placeholder title="Profile" body="Points, ranks, badges and accuracy will sit here." />}
          </div>
          <nav className="tabs" aria-label="Sections">
            {TABS.map((id) => (
              <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>
                <Icon name={id} />
                {id === "dex" ? "Reefdex" : id[0].toUpperCase() + id.slice(1)}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}

function Play({ data }: { data: Manifest }) {
  const points = data.points;
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState(3.4);
  const shown = useRef(Date.now());
  const point = points[i % points.length];
  const site = data.sites.find((s) => s.id === point.siteId);
  const taxon = data.taxa.find((t) => t.id === point.taxonId) || null;
  const question = useMemo(() => makeOptions(point, data), [point, data]);

  useEffect(() => {
    setPicked(null);
    setFull(false);
    setZoom(3.4);
    shown.current = Date.now();
  }, [i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) choose(question.options[n - 1].id);
      if (e.key === "5") choose("unsure");
      if (e.key === "f") setFull((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function choose(id: string) {
    if (picked) return;
    setPicked(id);
    const right = question.correctId && id === question.correctId;
    if (right) {
      setScore((s) => s + 20 + Math.min(combo, 5) * 2);
      setCombo((c) => c + 1);
    } else if (id !== "unsure" && !point.gold) {
      setScore((s) => s + 10);
    } else if (!right && point.gold && id !== "unsure") {
      setCombo(0);
    }
    window.setTimeout(() => setI((n) => n + 1), 700);
  }

  const where = site?.named ? `Near ${site.name}` : site?.name || "Great Barrier Reef";
  const words = placeWords(point.x, point.y);

  return (
    <div className="play">
      <div className="topbar">
        <span>Combo <strong>{combo}</strong></span>
        <span><strong>{score}</strong> pts</span>
        <span>Polyp</span>
      </div>
      <div className="dots" aria-hidden="true">
        {Array.from({ length: 10 }, (_, n) => (
          <i key={n} className={n < i % 10 ? "done" : n === i % 10 ? "on" : ""} />
        ))}
      </div>
      <Viewer src={point.image} x={point.x} y={point.y} full={full} zoom={zoom} alt={`Reef photo at ${where}, ${site?.date || ""}. Seaview Survey, CC BY 3.0.`} words={words} />
      <div className="tools">
        <button type="button" onClick={() => setFull((v) => !v)}>{full ? "Back to the point" : "Full photo"}</button>
        <button type="button" onClick={() => setZoom((z) => Math.min(6, z + 0.4))} aria-label="Zoom in">+</button>
        <button type="button" onClick={() => setZoom((z) => Math.max(1.4, z - 0.4))} aria-label="Zoom out">−</button>
      </div>
      <p className="credit">{where}{site?.date ? ` · ${site.date}` : ""} · Seaview, CC BY 3.0</p>
      {picked && (
        <div className="tip" role="status">
          {question.correctId && picked === question.correctId && "Correct."}
          {question.correctId && picked !== question.correctId && picked !== "unsure" && `It was ${question.correctName}. ${taxon ? data.broads.find((b) => b.id === taxon.broad)?.tip : ""}`}
          {!question.correctId && picked !== "unsure" && "Logged. No expert label on this point."}
          {picked === "unsure" && "Not sure is fine. No penalty."}
        </div>
      )}
      <div className="answers" role="group" aria-label="Choose a class">
        {question.options.map((opt, idx) => (
          <button key={opt.id} type="button" className="answer" onClick={() => choose(opt.id)} disabled={!!picked} aria-label={`Answer ${idx + 1}, ${opt.name}`}>
            {opt.crop && <img src={opt.crop} alt="" />}
            <span>{opt.name}</span>
            <kbd>{idx + 1}</kbd>
          </button>
        ))}
      </div>
      <button type="button" className="wide" onClick={() => choose("unsure")} disabled={!!picked}>
        None of these / Not sure <kbd>5</kbd>
      </button>
    </div>
  );
}

function makeOptions(point: Point, data: Manifest) {
  const taxon = data.taxa.find((t) => t.id === point.taxonId);
  const correctId = point.gold ? taxon?.broad || "other" : null;
  const correctName = data.broads.find((b) => b.id === correctId)?.name || "Other";
  const ids = data.broads.map((b) => b.id);
  let chosen: string[] = [];
  if (correctId) {
    const rest = ids.filter((id) => id !== correctId);
    const seed = hash(point.id);
    const shuffled = rest
      .map((id, n) => ({ id, k: (seed + n * 17) % 97 }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.id);
    chosen = [correctId, ...shuffled.slice(0, 3)];
    chosen = chosen
      .map((id, n) => ({ id, k: (seed * (n + 3)) % 53 }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.id);
  } else {
    const prefer = [point.demoClass, "hard", "matrix", "soft", "sand"].filter((id): id is string => !!id);
    chosen = [...new Set(prefer)].slice(0, 4);
  }
  const options: Opt[] = chosen.map((id) => {
    const b = data.broads.find((x) => x.id === id)!;
    return { id, name: b.name, crop: b.crop };
  });
  return { options, correctId, correctName };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
  return h;
}

function placeWords(x: number, y: number) {
  const h = x < 0.34 ? "on the left" : x > 0.66 ? "on the right" : "near the middle horizontally";
  const v = y < 0.34 ? "in the upper third" : y > 0.66 ? "in the lower third" : "around the middle vertically";
  return `The target is ${h}, ${v}. A ring and a plus mark the exact spot.`;
}

function Viewer({
  src, x, y, full, zoom, alt, words,
}: { src: string; x: number; y: number; full: boolean; zoom: number; alt: string; words: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 320 });
  const [nat, setNat] = useState({ w: 900, h: 900 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = Math.min(size.w / nat.w, size.h / nat.h);
  const scale = full ? fit : (size.w * zoom) / nat.w;
  const dw = nat.w * scale;
  const dh = nat.h * scale;
  const left = size.w / 2 - x * dw;
  const top = size.h / 2 - y * dh;
  return (
    <div className="viewer" ref={box}>
      <img
        src={src}
        alt={alt}
        style={{ width: dw, height: dh, left, top }}
        onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
      />
      {!full && <div className="vignette" aria-hidden="true" />}
      {!full && <div className="ring" aria-hidden="true" />}
      <p className="sr">{words}</p>
    </div>
  );
}

function Placeholder({ title, body }: { title: string; body: string }) {
  return (
    <div className="page">
      <h1>{title}</h1>
      <p className="muted">{body}</p>
      <p>Demo data will be labelled when it is not from the Seaview survey.</p>
    </div>
  );
}

function Icon({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "map") return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M9 4l6 2 4-2v16l-4 2-6-2-4 2V6z" /><path {...common} d="M9 4v16M15 6v16" /></svg>;
  if (name === "dex") return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M6 4h11a2 2 0 012 2v14H8a2 2 0 00-2 2V4z" /><path {...common} d="M6 4a2 2 0 00-2 2v14" /></svg>;
  if (name === "community") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="9" cy="9" r="3" /><circle {...common} cx="16" cy="10" r="2.2" /><path {...common} d="M3.5 19c1-3 3-4.5 5.5-4.5S14 16 15 19M14 14.6c1.4-.4 2.8-.2 4.2.8 1 1 1.5 2.2 1.8 3.6" /></svg>;
  if (name === "profile") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="9" r="3.2" /><path {...common} d="M5 19c1.2-3 3.4-4.5 7-4.5S17.8 16 19 19" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="12" r="7" /><path {...common} d="M12 5v14M5 12h14" /></svg>;
}
