import { useState } from "react";

export interface RTag { state?: "gesund" | "angeschlagen" | "krank"; symptoms?: string[]; kopf?: { level?: 1 | 2 | 3 | 4; dauer?: string }; meds?: string[] }
export interface RTrunk { id: string; name: string; tage: number }

const MS = 86400000;
const PERIOD_MS = 29.530588853;
const WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const MOND = ["Neumond", "Zunehmende Sichel", "Erstes Viertel", "Zunehmender Mond", "Vollmond", "Abnehmender Mond", "Letztes Viertel", "Abnehmende Sichel"];
const ZEIT: [string, number][] = [["30 Tage", 30], ["90 Tage", 90], ["Alles", 0]];

const mondPhase = (d: string) => {
  const t = new Date(d + "T12:00:00").getTime();
  const alter = (((t - Date.UTC(2000, 0, 6, 18, 14)) / MS) % PERIOD_MS + PERIOD_MS) % PERIOD_MS;
  return Math.floor((alter / PERIOD_MS) * 8 + 0.5) % 8;
};
const diff = (a: string, b: string) => Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / MS);
const zahl = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 1 });
const hatBeschwerde = (x: RTag) => !!(x.symptoms?.length || x.kopf);

function Balken({ name, wert, von, rechts }: { name: string; wert: number; von: number; rechts?: string }) {
  return (
    <div className="bf-bar">
      <span>{name}</span>
      <i><b style={{ width: (von ? Math.min(100, (wert / von) * 100) : 0) + "%" }} /></i>
      <em>{rechts ?? wert}</em>
    </div>
  );
}

export function BefindenRueckschau({ log, trunke, nahm, today }: { log: Record<string, RTag>; trunke: RTrunk[]; nahm: Record<string, string[]>; today: string }) {
  const [zeit, setZeit] = useState(30);
  const von = zeit ? new Date(new Date(today + "T12:00:00").getTime() - (zeit - 1) * MS).toISOString().slice(0, 10) : "0000-01-01";
  const tage = Object.keys(log).filter((d) => d >= von && d <= today).sort();
  if (!tage.length && !Object.keys(nahm).length) return null;

  const rec = tage.length;
  const mitBeschw = tage.filter((d) => hatBeschwerde(log[d]));
  const zust = (s: string) => tage.filter((d) => log[d].state === s).length;

  const sym = new Map<string, number>();
  tage.forEach((d) => (log[d].symptoms ?? []).forEach((s) => sym.set(s, (sym.get(s) ?? 0) + 1)));
  const kopfTage = tage.filter((d) => log[d].kopf);
  const stufen = kopfTage.map((d) => log[d].kopf?.level).filter((x): x is 1 | 2 | 3 | 4 => !!x);
  const reihe = [...sym.entries()].sort((a, b) => b[1] - a[1]);
  if (kopfTage.length) reihe.push(["Kopfschmerzen", kopfTage.length]);
  reihe.sort((a, b) => b[1] - a[1]);

  const wd = WD.map((_, i) => {
    const t = tage.filter((d) => (new Date(d + "T12:00:00").getDay() + 6) % 7 === i);
    return { n: t.length, b: t.filter((d) => hatBeschwerde(log[d])).length };
  });
  const mond = MOND.map((_, i) => {
    const t = tage.filter((d) => mondPhase(d) === i);
    return { n: t.length, b: t.filter((d) => hatBeschwerde(log[d])).length, k: t.filter((d) => log[d].kopf).length };
  });

  const tabl = tage.filter((d) => log[d].meds?.length);
  const proMed = new Map<string, number>();
  tage.forEach((d) => (log[d].meds ?? []).forEach((m) => proMed.set(m, (proMed.get(m) ?? 0) + 1)));
  const wochen = Math.max(1, (zeit || Math.max(1, diff(tage[0] ?? today, today) + 1)) / 7);
  const kopfMitTablette = kopfTage.filter((d) => log[d].meds?.length).length;

  const trunkStand = trunke.map((t) => {
    const alle = Object.keys(nahm).filter((d) => nahm[d].includes(t.id) && d <= today).sort();
    const imZeitraum = alle.filter((d) => d >= von);
    if (!alle.length) return { t, n: 0, soll: 0, abst: 0, pause: 0, quote: 0 };
    const start = von > alle[0] ? von : alle[0];
    const soll = Math.floor(diff(start, today) / t.tage) + 1;
    const luecken = alle.slice(1).map((d, i) => diff(alle[i], d));
    const abst = luecken.length ? luecken.reduce((a, b) => a + b, 0) / luecken.length : 0;
    const pause = Math.max(diff(alle[alle.length - 1], today), ...luecken.map((x) => x), 0);
    return { t, n: imZeitraum.length, soll, abst, pause, quote: Math.min(100, Math.round((imZeitraum.length / soll) * 100)) };
  });

  return (
    <>
      <div className="section eyebrow">Rückschau</div>
      <div className="card zy-block">
        <div className="bf-chips">
          {ZEIT.map(([n, v]) => <button key={n} className={"bf-chip" + (zeit === v ? " on" : "")} onClick={() => setZeit(v)}>{n}</button>)}
        </div>

        {rec > 0 && (
          <>
            <div className="zy-label">Überblick</div>
            <div className="bf-kennzahlen">
              <div><b>{rec}</b><small>Tage erfasst</small></div>
              <div><b>{mitBeschw.length}</b><small>mit Beschwerden</small></div>
              <div><b>{zust("krank")}</b><small>krank</small></div>
              <div><b>{zust("gesund")}</b><small>gesund</small></div>
            </div>
          </>
        )}

        {reihe.length > 0 && (
          <>
            <div className="zy-label">Beschwerden · Tage</div>
            {reihe.map(([n, c]) => <Balken key={n} name={n} wert={c} von={rec} rechts={`${c} · ${Math.round((c / rec) * 100)} %`} />)}
            {stufen.length > 0 && <small className="bf-fein">Kopfschmerzen im Schnitt Stärke {zahl(stufen.reduce((a, b) => a + b, 0) / stufen.length)} von 4</small>}
          </>
        )}

        {mitBeschw.length > 0 && (
          <>
            <div className="zy-label">Wochentage · Tage mit Beschwerden</div>
            {wd.map((w, i) => <Balken key={WD[i]} name={WD[i]} wert={w.b} von={w.n} rechts={w.n ? `${w.b} von ${w.n}` : "–"} />)}

            <div className="zy-label">Mondlauf · Tage mit Beschwerden</div>
            {mond.map((m, i) => <Balken key={MOND[i]} name={MOND[i]} wert={m.b} von={m.n} rechts={m.n ? `${m.b} von ${m.n}` : "–"} />)}
          </>
        )}

        {tabl.length > 0 && (
          <>
            <div className="zy-label">Tabletten</div>
            <div className="bf-kennzahlen">
              <div><b>{tabl.length}</b><small>Tage mit Tablette</small></div>
              <div><b>{zahl(tabl.length / wochen)}</b><small>pro Woche</small></div>
              {kopfTage.length > 0 && <div><b>{kopfMitTablette}</b><small>von {kopfTage.length} Kopfschmerztagen</small></div>}
            </div>
            {[...proMed.entries()].sort((a, b) => b[1] - a[1]).map(([n, c]) => <Balken key={n} name={n} wert={c} von={tabl.length} rechts={`${c} ${c === 1 ? "Tag" : "Tage"}`} />)}
          </>
        )}

        {trunkStand.length > 0 && (
          <>
            <div className="zy-label">Heiltrünke · Regelmäßigkeit</div>
            {trunkStand.map(({ t, n, soll, abst, pause, quote }) => (
              <div key={t.id} className="bf-reg">
                <Balken name={t.name} wert={quote} von={100} rechts={soll ? `${quote} %` : "–"} />
                <small>{n ? `${n} von ${soll} Einnahmen${abst ? ` · im Schnitt alle ${zahl(abst)} Tage (Soll ${t.tage})` : ""} · längste Pause ${pause} Tage` : "im Zeitraum nicht genommen"}</small>
              </div>
            ))}
          </>
        )}
      </div>
    </>
  );
}
