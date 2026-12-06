import { Icon } from "./Icon";

const PUNKTE = [
  { id: "", icon: "helmprofil", name: "Start" },
  { id: "tagwerk", icon: "tagwerk", name: "Tagwerk" },
  { id: "formelbuch", icon: "formelbuch", name: "Formelbuch" },
  { id: "befinden", icon: "befinden", name: "Siechenbuch" },
  { id: "einstellungen", icon: "einstellungen", name: "Erlasse" },
];

/** Schnellwahl am unteren Rand. Sichtbar nur in Gewändern, die sie per CSS einblenden (Buchmalerei). */
export function Leiste({ id, go }: { id: string; go: (id: string) => void }) {
  return (
    <nav className="leiste" aria-label="Schnellwahl">
      {PUNKTE.map((p) => (
        <button key={p.id} className={id === p.id ? "on" : ""} aria-label={p.name} aria-current={id === p.id ? "page" : undefined} onClick={() => go(p.id)}>
          <Icon name={p.icon} />
        </button>
      ))}
    </nav>
  );
}
