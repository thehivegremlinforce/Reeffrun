import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import QRCode from "qrcode";
import { FormIcon } from "./icons";
import {
  DEMO_PLEDGE,
  DEMOS,
  GROUP_GOAL,
  MENTORS,
  PERSONAL_GOAL,
  PLACES,
  REGION_LABEL,
  SITE_TARGET,
  FORMS,
  balance,
  coverage,
  diveCode,
  exportPack,
  featuredSite,
  labelsAt,
  mastery,
  mentorReply,
  rarestCatch,
  rankOf,
  siteLabel,
  siteMultiplier,
  slotList,
  topConfusion,
  tracks,
  trust,
  weakestBroad,
  type Booking,
  type DivePhoto,
  type Manifest,
  type Save,
} from "./logic";

export function Shape({ kind, locked }: { kind: string; locked?: boolean }) {
  return <span className={`shape ${kind}${locked ? " locked" : ""}`} aria-hidden="true" />;
}

export function MapScreen({
  data,
  save,
  onSite,
}: {
  data: Manifest;
  save: Save;
  onSite: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const feat = featuredSite(data);
  const caughtRare = new Set(
    Object.values(save.caught)
      .filter((c) => c.tier !== "common")
      .map((c) => data.points.find((p) => p.id === c.pointId)?.siteId)
      .filter(Boolean),
  );

  const onSiteRef = useRef(onSite);
  onSiteRef.current = onSite;
  const caughtKey = [...caughtRare].join(",");

  useEffect(() => {
    if (!ref.current) return;
    const geo = {
      type: "FeatureCollection",
      features: data.sites.map((s) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [s.lng, s.lat] },
        properties: {
          id: s.id,
          name: s.name,
          labels: labelsAt(save, s.id),
          playable: s.playable ? 1 : 0,
          rare: caughtRare.has(s.id) ? 1 : 0,
        },
      })),
    };
    const map = new maplibregl.Map({
      container: ref.current,
      style: save.mapTheme === "shallow"
        ? "https://tiles.openfreemap.org/styles/liberty"
        : "https://tiles.openfreemap.org/styles/dark",
      center: [148.5, -18.2],
      zoom: 4.4,
      attributionControl: true,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      map.addSource("sites", { type: "geojson", data: geo });
      map.addLayer({
        id: "heat",
        type: "heatmap",
        source: "sites",
        filter: [">", ["get", "labels"], 0],
        paint: {
          "heatmap-weight": ["interpolate", ["linear"], ["get", "labels"], 0, 0, 6, 1],
          "heatmap-intensity": 1.1,
          "heatmap-radius": 28,
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0, "rgba(68,1,84,0)",
            0.2, "#3b528b",
            0.45, "#21918c",
            0.7, "#5ec962",
            1, "#fde725",
          ],
        },
      });
      map.addLayer({
        id: "fog",
        type: "circle",
        source: "sites",
        filter: ["==", ["get", "labels"], 0],
        paint: {
          "circle-radius": ["case", ["==", ["get", "playable"], 1], 6, 3],
          "circle-color": "#8e8e93",
          "circle-opacity": ["case", ["==", ["get", "playable"], 1], 0.9, 0.35],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });
      map.addLayer({
        id: "rarepin",
        type: "circle",
        source: "sites",
        filter: ["==", ["get", "rare"], 1],
        paint: {
          "circle-radius": 7,
          "circle-color": "#fde725",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#000000",
        },
      });
      map.on("click", "fog", (ev) => {
        const id = ev.features?.[0]?.properties?.id;
        const site = data.sites.find((s) => s.id === id);
        if (site?.playable) onSiteRef.current(site.id);
      });
    });
    return () => map.remove();
    // Recreate when labels, theme or rare pins change. onSite is read from a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, save.votes.length, save.mapTheme, caughtKey]);

  const ranked = data.sites
    .filter((s) => s.playable)
    .map((s) => {
      const n = labelsAt(save, s.id);
      const need = Math.max(0, SITE_TARGET - n) / SITE_TARGET;
      const score = 0.75 * need + 0.25 * (1 - s.hardCoral);
      return { s, n, score, left: Math.max(0, SITE_TARGET - n), mult: siteMultiplier(save, s) };
    })
    .sort((a, b) => b.score - a.score);

  return (
    <div className="page">
      <h1>Map</h1>
      <p className="legend muted">
        <i className="heat" /> Heat: labels so far. <i className="fog" /> Square-grey ring: not labelled yet. <i className="rare" /> Diamond: your rare catch.
      </p>
      <div className="mapbox" ref={ref} role="region" aria-label="Map of Great Barrier Reef survey sites" />
      <h2>Reefs needing help</h2>
      <p className="muted">
        {feat.name} is the starter focus. Hard coral on that transect was {(feat.hardCoral * 100).toFixed(1)}% on {feat.date}. {feat.conditionSource}
      </p>
      <table>
        <caption className="sr">Sites that still need labels</caption>
        <thead>
          <tr><th>Site</th><th>Need</th><th>Cover</th><th></th></tr>
        </thead>
        <tbody>
          {ranked.slice(0, 8).map(({ s, left, mult }) => (
            <tr key={s.id}>
              <td>{s.name}<br /><span className="muted">{REGION_LABEL[s.region]}</span></td>
              <td>{left === 0 ? "Started" : `${left} more`}<br />{mult > 1 ? `x${mult} points` : ""}</td>
              <td>{(s.hardCoral * 100).toFixed(0)}% coral<br /><span className="muted">{s.date}</span></td>
              <td>{s.playable ? <button type="button" className="ghost" onClick={() => onSite(s.id)}>Label</button> : "No photo"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Dex({ data, save }: { data: Manifest; save: Save }) {
  const got = FORMS.filter((f) => save.caught[f.id]).length;
  return (
    <div className="page">
      <h1>Reefdex</h1>
      <p>{got} of {FORMS.length} growth forms. {Math.round((got / FORMS.length) * 100) || 0}% complete.</p>
      <p className="muted">Catches are the four coral shapes. {String(data.provenance.noBleach)}</p>
      <div className="grid">
        {FORMS.map((f) => {
          const caught = save.caught[f.id];
          return (
            <div key={f.id} className={caught ? "sil got" : "sil"}>
              <FormIcon id={f.id} />
              <strong>{caught ? f.name : "Not caught"}</strong>
              <p className="muted">{caught ? caught.tier : "Locked silhouette"}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Profile({
  data,
  save,
  setSave,
  onMode,
  go,
}: {
  data: Manifest;
  save: Save;
  setSave: (s: Save) => void;
  onMode: (mode: "practice" | "cert" | "daily") => void;
  go: (view: string) => void;
}) {
  const rank = rankOf(save.earned);
  const confusion = topConfusion(save, data);
  const rare = rarestCatch(save, data);
  const badgeTracks = tracks(save, data);
  return (
    <div className="page">
      <h1>Profile</h1>
      <label>Nickname
        <input className="field" value={save.nickname} onChange={(e) => setSave({ ...save, nickname: e.target.value.slice(0, 24) })} />
      </label>
      <p>{rank.name} · {save.earned} earned · {balance(save)} to spend</p>
      <p className="muted">{rank.next ? `${Math.max(0, rank.nextAt - save.earned)} points to ${rank.next}` : "Top rank"} · Trust {trust(save)}{save.certified ? " · Certified" : ""}</p>
      {rare && <p>Rarest catch: {rare.name} ({rare.tier})</p>}
      <div className="row">
        <button type="button" className="ghost" onClick={() => onMode("practice")}>Practice</button>
        <button type="button" className="ghost" onClick={() => onMode("daily")}>Daily</button>
        <button type="button" className="ghost" onClick={() => onMode("cert")}>Cert test</button>
      </div>
      <h2>Badges</h2>
      <div className="badge-row card">
        <Shape kind="star" locked={save.goldCorrect < 1} />
        <div>
          <strong>First Match</strong>
          <p className="muted">{save.goldCorrect < 1 ? "Locked until your first correct label." : "Earned"}</p>
        </div>
      </div>
      {badgeTracks.map((t) => (
        <div key={t.id} className="card">
          <div className="badge-row">
            <Shape kind={t.locked ? "circle" : t.shape} locked={t.locked} />
            <div style={{ flex: 1 }}>
              <strong>{t.name}</strong>
              <p className="muted">{t.locked ? "Locked" : `${t.tierLabel} · ${t.reef}`}</p>
              <progress value={t.value} max={t.next || t.value || 1} aria-label={`${t.name} progress`} />
              <p className="muted">{t.next ? `${t.value} of ${t.next}` : `${t.value} and complete`}</p>
            </div>
          </div>
        </div>
      ))}
      <h2>Mastery</h2>
      {FORMS.map((b) => {
        const st = save.byClass[b.id] || { ok: 0, n: 0 };
        const level = mastery(st.ok, st.n);
        return <div key={b.id} className="row"><span><FormIcon id={b.id} /> {b.name}</span><span>{level} · {st.n ? Math.round((st.ok / st.n) * 100) : 0}%</span></div>;
      })}
      <h2>Accuracy</h2>
      {confusion ? (
        <div className="card">
          <p>You often chose {confusion.chosen} when the expert label was {confusion.actual}.</p>
          <div className="grid">
            {confusion.chosenCrop && <img src={confusion.chosenCrop} alt="" />}
            {confusion.actualCrop && <img src={confusion.actualCrop} alt="" />}
          </div>
        </div>
      ) : <p className="muted">A pattern shows here after a couple of misses.</p>}
      <table>
        <caption>Recent rounds</caption>
        <thead><tr><th>Day</th><th>Labels</th><th>Correct</th></tr></thead>
        <tbody>
          {save.sessions.slice(-6).map((s, i) => (
            <tr key={i}><td>{s.day}</td><td>{s.labels}</td><td>{s.correct}/{s.gold || 0}</td></tr>
          ))}
          {save.sessions.length === 0 && <tr><td colSpan={3}>No rounds yet.</td></tr>}
        </tbody>
      </table>
      <h2>More</h2>
      <button type="button" className="row" onClick={() => go("store")}>Reward store</button>
      <button type="button" className="row" onClick={() => go("points")}>How points work</button>
      <button type="button" className="row" onClick={() => go("impact")}>Impact and stats</button>
      <button type="button" className="row" onClick={() => go("about")}>About the photos</button>
      <h2>Settings</h2>
      {(["large", "contrast", "reduced", "sound", "haptics"] as const).map((key) => (
        <label key={key} className="row">
          <span>{key === "reduced" ? "Reduce motion" : key === "large" ? "Large text" : key === "contrast" ? "High contrast" : key === "sound" ? "Sound" : "Haptics"}</span>
          <input type="checkbox" checked={save.settings[key]} onChange={() => setSave({ ...save, settings: { ...save.settings, [key]: !save.settings[key] } })} />
        </label>
      ))}
    </div>
  );
}

export function Community({
  data,
  save,
  setSave,
  go,
}: {
  data: Manifest;
  save: Save;
  setSave: (s: Save) => void;
  go: (view: string, extra?: string) => void;
}) {
  const weak = weakestBroad(save, data);
  const yourRank = rankOf(save.earned).name;
  const mentors = MENTORS.filter((m) => !save.blocks.includes(m.id)).map((m) => ({
    ...m,
    why: m.strong === weak.id
      ? `${m.name} is stronger on ${m.strongName}, which you miss more often.`
      : `${m.name} is a ${m.rank}. You are a ${yourRank}.`,
  }));
  return (
    <div className="page">
      <h1>Community</h1>
      <p className="muted">Mentors below are demo people. They are not real.</p>
      <button type="button" className="row" onClick={() => go("board")}>Leaderboard</button>
      <button type="button" className="row" onClick={() => go("impact")}>Impact</button>
      <h2>Find a reef buddy</h2>
      {mentors.map((m) => (
        <div key={m.id} className="card">
          <strong>{m.name} · Demo</strong>
          <p>{m.why}</p>
          <p className="muted">{m.topics}. {m.bio}</p>
          <div className="row">
            {slotList().slice(0, 2).map((slot) => (
              <button key={slot.label} type="button" className="ghost" onClick={() => {
                const id = `${m.id}-${slot.opensAt}`;
                const greeting = mentorReply("help", data, weak.id);
                const booking: Booking = {
                  id,
                  mentorId: m.id,
                  slot: slot.label,
                  opensAt: slot.opensAt,
                  messages: [{ from: "mentor", text: `G'day. ${greeting}` }],
                };
                const chats = save.chatsOpened.includes(id) ? save.chatsOpened : [...save.chatsOpened, id];
                setSave({ ...save, bookings: [...save.bookings.filter((b) => b.id !== id), booking], chatsOpened: chats });
                go("chat", id);
              }}>{slot.label}</button>
            ))}
          </div>
          <div className="row">
            <button type="button" className="ghost" onClick={() => setSave({ ...save, blocks: [...save.blocks, m.id] })}>Block</button>
            <button type="button" className="ghost" onClick={() => setSave({ ...save, reports: [...save.reports, { mentorId: m.id, at: Date.now(), note: "demo report" }] })}>Report</button>
          </div>
        </div>
      ))}
      <h2>Upcoming chats</h2>
      {save.bookings.length === 0 && <p className="muted">None yet.</p>}
      {save.bookings.map((b) => (
        <button key={b.id} type="button" className="row" onClick={() => go("chat", b.id)}>{MENTORS.find((m) => m.id === b.mentorId)?.name} · {b.slot}</button>
      ))}
    </div>
  );
}

export function ChatRoom({
  data,
  save,
  setSave,
  id,
}: {
  data: Manifest;
  save: Save;
  setSave: (s: Save) => void;
  id: string;
}) {
  const booking = save.bookings.find((b) => b.id === id);
  const weak = weakestBroad(save, data);
  if (!booking) return <div className="page"><p>That chat is not on this device.</p></div>;
  const open = Date.now() >= booking.opensAt;
  const mentor = MENTORS.find((m) => m.id === booking.mentorId);
  return (
    <div className="page">
      <h1>{mentor?.name || "Chat"} <span className="muted">Demo</span></h1>
      <p className="muted">{booking.slot}. No contact details are shared.</p>
      {!open && <p>This room opens at the booked time.</p>}
      {open && (
        <div className="chat">
          {booking.messages.map((msg, i) => (
            <p key={i} className={msg.from === "you" ? "bubble you" : "bubble"}>{msg.text}</p>
          ))}
          <button type="button" className="ghost" onClick={() => {
            const text = "How do I tell them apart?";
            const reply = mentorReply(weak.name, data, weak.id);
            const messages = [...booking.messages, { from: "you" as const, text }, { from: "mentor" as const, text: reply }];
            setSave({ ...save, bookings: save.bookings.map((b) => b.id === id ? { ...b, messages } : b) });
          }}>Ask for a tip</button>
        </div>
      )}
    </div>
  );
}

export function Store({ save, setSave }: { save: Save; setSave: (s: Save) => void }) {
  const items = [
    { id: "thongs", name: "Reef thongs", price: 400, stock: true },
    { id: "float", name: "Pool floatie", price: 700, stock: true },
    { id: "hat", name: "Reef hat", price: 500, stock: true },
    { id: "donate", name: "Pledge to reef research", price: 100, stock: false },
    { id: "frame-lagoon", name: "Lagoon frame", price: 250, stock: false },
    { id: "theme-shallow", name: "Shallow map", price: 350, stock: false },
  ];
  const total = save.pledge + DEMO_PLEDGE;
  function redeem(id: string, price: number) {
    if (balance(save) < price) return;
    if (id === "thongs" || id === "float" || id === "hat") {
      if (save.stock[id] <= 0) return;
      setSave({
        ...save,
        spent: save.spent + price,
        stock: { ...save.stock, [id]: save.stock[id] - 1 },
        redemptions: [...save.redemptions, { item: id, at: Date.now() }],
        ledger: [...save.ledger, { at: Date.now(), amount: -price, reason: "store" }],
      });
      return;
    }
    if (id === "donate") {
      setSave({
        ...save,
        spent: save.spent + price,
        pledge: save.pledge + price,
        ledger: [...save.ledger, { at: Date.now(), amount: -price, reason: "pledge" }],
      });
      return;
    }
    setSave({
      ...save,
      spent: save.spent + price,
      owned: [...save.owned, id],
      frame: id.startsWith("frame") ? id : save.frame,
      mapTheme: id === "theme-shallow" ? "shallow" : save.mapTheme,
      ledger: [...save.ledger, { at: Date.now(), amount: -price, reason: "cosmetic" }],
    });
  }
  return (
    <div className="page">
      <h1>Store</h1>
      <p>{balance(save)} points to spend. Spending does not change your rank.</p>
      <p className="muted">Simulated. Nothing will be shipped and no money moves.</p>
      {items.map((item) => {
        const owned = save.owned.includes(item.id) || save.redemptions.some((r) => r.item === item.id);
        const left = item.id === "thongs" || item.id === "float" || item.id === "hat" ? save.stock[item.id] : null;
        return (
          <div key={item.id} className="card">
            <strong>{item.name}</strong>
            <p>{item.price} points{left != null ? ` · ${left} left on this device` : ""}</p>
            <button type="button" className="primary" disabled={owned && item.id !== "donate" || balance(save) < item.price} onClick={() => redeem(item.id, item.price)}>
              {owned && item.id !== "donate" ? "Redeemed" : "Redeem"}
            </button>
          </div>
        );
      })}
      <h2>Research pledge</h2>
      <p>Community pledged {total.toLocaleString("en-AU")} points. Includes {DEMO_PLEDGE} demo points. This is a simulated pledge, not a payment.</p>
      <progress value={Math.min(total, 5000)} max={5000} aria-label="Pledge progress toward 5000 points" />
      <p>Donate your focus today at <a href="https://citizensgbr.org" target="_blank" rel="noreferrer">citizensgbr.org</a>. Points in this app are not converted into dollars.</p>
    </div>
  );
}

export function Board({ save, data }: { save: Save; data: Manifest }) {
  const youRare = rarestCatch(save, data);
  const youAcc = save.goldTotal ? save.goldCorrect / save.goldTotal : 0;
  const rows = [
    ...DEMOS.map((d) => ({ ...d, demo: true, you: false })),
    { name: save.nickname, earned: save.earned, week: save.ledger.filter((l) => l.amount > 0).reduce((a, l) => a + l.amount, 0), acc: youAcc, rare: youRare?.tier || "None", gold: save.goldTotal, demo: false, you: true },
  ].sort((a, b) => b.earned - a.earned);
  return (
    <div className="page">
      <h1>Leaderboard</h1>
      <p className="muted">Rows marked demo are not real players. Rank uses points earned, not the store balance.</p>
      <table>
        <thead><tr><th>Player</th><th>Points</th><th>Accuracy</th><th>Rarest</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td>{r.name}{r.demo ? " · Demo data" : ""}</td>
              <td>{r.earned}</td>
              <td>{r.gold < 8 && !r.demo ? "Need 8" : `${Math.round(r.acc * 100)}%`}</td>
              <td>{r.rare}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">Personal goal {Math.min(save.weekCorrect, PERSONAL_GOAL)}/{PERSONAL_GOAL} correct this week. Group goal is {GROUP_GOAL} labels on {featuredSite(data).name}.</p>
    </div>
  );
}

function shrinkImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that photo."));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 720;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not prepare that photo."));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => reject(new Error("Could not open that photo."));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdoptReef({ save, setSave }: { save: Save; setSave: (s: Save) => void }) {
  const code = diveCode(save.id);
  const [qr, setQr] = useState("");
  const [placeId, setPlaceId] = useState("gbr");
  const [location, setLocation] = useState("");
  const [image, setImage] = useState("");
  const [fileName, setFileName] = useState("");
  const [note, setNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const labels = save.votes.filter((v) => v.mode !== "practice").length;
  const adopted = PLACES.filter((p) => save.dives.some((d) => d.placeId === p.id));

  useEffect(() => {
    let live = true;
    QRCode.toDataURL(`DEMO ${code}. Scuba dive discount. Not a booking. Not a payment.`, {
      margin: 1,
      width: 280,
      color: { dark: "#02253B", light: "#FFFFFF" },
    }).then((url) => {
      if (live) setQr(url);
    }).catch(() => {
      if (live) setQr("");
    });
    return () => {
      live = false;
    };
  }, [code]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setNote("");
    try {
      setImage(await shrinkImage(file));
      setFileName(file.name);
    } catch (err) {
      setImage("");
      setFileName("");
      setNote(err instanceof Error ? err.message : "Could not open that photo.");
    }
  }

  function saveDive() {
    const where = location.trim();
    if (!image || !where) {
      setNote("Add a photo and a location first.");
      return;
    }
    if (save.dives.length >= 8) {
      setNote("This phone is holding 8 dive photos. Remove one to add another.");
      return;
    }
    const photo: DivePhoto = {
      id: Math.random().toString(36).slice(2, 10),
      image,
      location: where,
      placeId,
      at: Date.now(),
    };
    setSave({ ...save, dives: [photo, ...save.dives] });
    setImage("");
    setFileName("");
    setLocation("");
    setNote("Saved on this phone. It has not been sent for review.");
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="page">
      <h1>Adopt a Reef</h1>
      <p>Keep a reef close. A demo dive code, photos from your last dive, and a clear view of what has actually happened.</p>

      <section className="card qr-card" aria-label="Demo dive discount">
        <p className="demo-pill">Demo</p>
        <h2>Next scuba dive</h2>
        {qr ? <img src={qr} alt={`Demo QR code for ${code}`} /> : <p>Code {code}</p>}
        <p className="run-code">{code}</p>
        <p>Show this code for a demo discount on your next scuba dive.</p>
        <p className="muted">Simulated only. Not a booking. Not a payment. No operator has accepted this code.</p>
      </section>

      <h2>Your part in the work</h2>
      <p>You have labelled {labels} survey {labels === 1 ? "point" : "points"} on this phone.{labels > 0 ? ` ${save.goldCorrect} of ${save.goldTotal} gold labels matched the expert.` : " Play is where those labels happen."}</p>
      {adopted.length > 0 ? (
        <ul>
          {adopted.map((p) => <li key={p.id}>{p.name}: {p.area} on the Citizens of the Reef map.</li>)}
        </ul>
      ) : (
        <p className="muted">Name a programme reef with your first photo to see its map area here.</p>
      )}
      <p>In 2024, Great Reef Census analysis found citizen scientists labelled branching, plating and boulder coral at about 98% agreement with experts. That is a census result. It is not a score for the photos on this phone.</p>

      <h2>Reef update</h2>
      {save.dives.length === 0 ? (
        <p>Add a photo from a recent dive and name where you were. Nothing is counted as restored until a real review exists, so no restored area is shown.</p>
      ) : (
        <p>You have {save.dives.length} dive {save.dives.length === 1 ? "photo" : "photos"} saved on this phone{adopted.length ? `, linked to ${adopted.map((p) => p.name).join(", ")}` : ""}. {save.dives.length === 1 ? "It is" : "They are"} waiting here. A census review has not started, so {save.dives.length === 1 ? "it is" : "they are"} not part of a restoration figure.</p>
      )}

      <h2>Add a dive photo</h2>
      <p className="muted">Photos stay on this device. They are not uploaded to the census.</p>
      <input ref={fileRef} className="file-input" type="file" accept="image/*" aria-label="Dive photo" onChange={(e) => onFile(e.target.files?.[0])} />
      {image && <img className="hero-photo" src={image} alt={fileName || "Dive photo preview"} />}
      <label>Location
        <input className="field" value={location} placeholder="Reef, site or bay" onChange={(e) => setLocation(e.target.value.slice(0, 80))} />
      </label>
      <label>Programme reef
        <select className="field" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
          {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <button type="button" className="primary" onClick={saveDive}>Save on this phone</button>
      {note && <p role="status">{note}</p>}

      <h2>Photo progress</h2>
      {save.dives.length === 0 && <p className="muted">No dive photos yet.</p>}
      {save.dives.map((photo) => {
        const place = PLACES.find((p) => p.id === photo.placeId);
        const when = new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeZone: "Australia/Melbourne" }).format(photo.at);
        const steps = [
          { name: "Saved on this phone", done: true },
          { name: "Location added", done: photo.location.trim().length > 0 },
          { name: "Sent for review", done: false },
          { name: "Classified", done: false },
        ];
        const finished = steps.filter((s) => s.done).length;
        return (
          <article key={photo.id} className="card adopt-photo">
            <img src={photo.image} alt="" />
            <div>
              <strong>{photo.location}</strong>
              <p className="muted">{place?.name || "Reef"} · {when}</p>
              <p>{finished} of {steps.length} steps. Classification has not started.</p>
              <ul className="steps">
                {steps.map((step) => <li key={step.name} className={step.done ? "done" : "wait"}>{step.name}. {step.done ? "Done" : "Not yet"}</li>)}
              </ul>
              <button type="button" className="ghost" onClick={() => setSave({ ...save, dives: save.dives.filter((d) => d.id !== photo.id) })}>Remove</button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function Impact({ save, data }: { save: Save; data: Manifest }) {
  const cov = coverage(save, data);
  const pack = () => {
    const body = JSON.stringify(exportPack(save, data), null, 2);
    const blob = new Blob([body], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "reef-consensus.json";
    a.click();
  };
  return (
    <div className="page">
      <h1>Impact</h1>
      <img className="hero-photo" src="/brand/photos/census-moore-reef.jpg" alt="People in the water during a coral census at Moore Reef" />
      <p className="credit-line">In-water census, Moore Reef. Nicole McLachlan Photography.</p>
      <p>People-powered reef conservation. Your labels: {save.votes.length}. Consensus hits: {save.consensusHits}. Sites opened: {save.explored.length}.</p>
      <p className="muted">D1 and D7 need a return on a later Melbourne day. Not enough days yet. Counts are from this device only.</p>
      <h2>Coverage balance</h2>
      <table>
        <caption>Labels by region, raw and down-weighted</caption>
        <thead><tr><th>Region</th><th>Raw</th><th>Weighted</th></tr></thead>
        <tbody>
          {Object.keys(cov.raw).map((r) => (
            <tr key={r}><td>{REGION_LABEL[r]}</td><td>{cov.raw[r]}</td><td>{cov.weighted[r]}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="muted">Sites above the median label count are down-weighted so one busy reef does not dominate.</p>
      <button type="button" className="primary" onClick={pack}>Download consensus JSON</button>
      <h2>Ledger</h2>
      {save.ledger.slice(-8).map((l, i) => <div key={i} className="row"><span>{l.reason}</span><span>{l.amount}</span></div>)}
      <h2>Redemptions</h2>
      {save.redemptions.length === 0 && <p className="muted">None yet.</p>}
      {save.redemptions.map((r, i) => <p key={i}>{r.item}</p>)}
    </div>
  );
}

export function PointsHelp() {
  return (
    <div className="page">
      <h1>How points work</h1>
      <ul>
        <li>Base +10 for a label.</li>
        <li>Correct on a gold point: x2.</li>
        <li>A miss scores 0, plus a tip. Never negative.</li>
        <li>Combo x1.1 up to x1.5 for correct answers in a row. A miss resets it. Time does not.</li>
        <li>Catch bonus: uncommon +10, rare +25, epic +50, legendary +100.</li>
        <li>A site that still needs labels: x1.5 or x2.</li>
        <li>Demo consensus match: +15.</li>
        <li>Answers under 0.7 seconds, or accuracy under half, earn half points. Accuracy and catches stay.</li>
        <li>Not sure scores 0 and is not a penalty.</li>
        <li>Daily bonus +40, personal goal +80, group goal +60, certification +150, first Expert on a class +40.</li>
        <li>Rank uses points earned. The store spends the balance and cannot buy a place on the board.</li>
      </ul>
    </div>
  );
}

export function About({ data }: { data: Manifest }) {
  const p = data.provenance;
  return (
    <div className="page">
      <h1>About</h1>
      <p>{String(p.paper)}</p>
      <p>Licence: {String(p.licence)}. <a href={String(p.licenceUrl)}>CC BY 3.0</a>. Data: <a href={String(p.dataUrl)}>UQ Seaview release</a>.</p>
      <p>{String(p.reefNames)}</p>
      <p>{String(p.depth)}</p>
      <p>{String(p.rarity)}</p>
      <p>{String(p.noBleach)}</p>
      <p>{String(p.regions)}</p>
      <p>{String(p.unlabelled)}</p>
      <p>Please cite González-Rivero et al. 2020 and the Great Barrier Reef Marine Park Authority reef features if you reuse the names.</p>
    </div>
  );
}
