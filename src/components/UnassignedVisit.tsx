// Yksi "Ilman tekijää" -käynti. Kortilla on kolme tilaa:
//  1. avoin: sijaisehdotukset perusteluineen (tai ilmoitus, ettei sijaista löydy)
//  2. sijainen valittu: valinta, mahdollinen avaintehtävä ja viestiluonnos
//  3. siirretty: siirtoehdotuksen viestiluonnos (kun sijaista ei löydy)

import type { DayData, Visit } from "../types";
import { suggestSubstitutes, toMinutes, toTime, KEY_PICKUP_MIN } from "../scoring";
import { MessageDraft } from "./MessageDraft";
import { rescheduleMessage, substituteMessage } from "../messages";

interface Props {
  visit: Visit;
  data: DayData;
  absentId: string;
  /** Valittu sijainen, tai null jos ei vielä valittu. */
  chosenId: string | null;
  rescheduled: boolean;
  onChoose: (cleanerId: string | null) => void;
  onReschedule: (value: boolean) => void;
}

export function UnassignedVisit({ visit, data, absentId, chosenId, rescheduled, onChoose, onReschedule }: Props) {
  const client = data.clients.find((c) => c.id === visit.clientId)!;
  const absent = data.cleaners.find((c) => c.id === absentId)!;
  const end = toTime(toMinutes(visit.start) + visit.durationMin);
  const { suggestions, rejected } = suggestSubstitutes(visit, data, [absentId]);

  const header = (
    <h3>
      {visit.start}–{end} {client.name} <span className="muted">({client.area})</span>
      {client.pets.length > 0 && <span className="badge">lemmikki: {client.pets.map((p) => (p === "cat" ? "kissa" : "koira")).join(", ")}</span>}
      {client.keyRequired && <span className="badge">avain tarvitaan</span>}
    </h3>
  );

  const rejectedList = (open: boolean) =>
    rejected.length > 0 && (
      <details open={open}>
        <summary>Ei sopivia ({rejected.length})</summary>
        <ul className="reasons">
          {rejected.map((r) => (
            <li key={r.cleaner.id}>{r.cleaner.name}: {r.reason}</li>
          ))}
        </ul>
      </details>
    );

  // Tila 2: sijainen valittu.
  if (chosenId) {
    const chosen = suggestions.find((s) => s.cleaner.id === chosenId)!;
    return (
      <article className="card done">
        {header}
        <p>
          ✓ Sijainen: <strong>{chosen.cleaner.name}</strong>{" "}
          <button className="link" onClick={() => onChoose(null)}>Vaihda</button>
        </p>
        {chosen.needsKey && (
          <p className={chosen.lateByMin > 0 ? "warning" : "task"}>
            Tehtävä: {chosen.cleaner.name.split(" ")[0]} noutaa avaimen toimistolta ennen käyntiä
            (kiertotie toimiston kautta n. {KEY_PICKUP_MIN} min).
            {chosen.lateByMin > 0 && ` Aika ei riitä: arvioitu myöhästyminen n. ${chosen.lateByMin} min, kerrottu viestissä.`}
          </p>
        )}
        <MessageDraft
          text={substituteMessage({
            clientName: client.name,
            date: data.date,
            start: visit.start,
            absentName: absent.name,
            substituteName: chosen.cleaner.name,
            lateByMin: chosen.lateByMin,
          })}
        />
      </article>
    );
  }

  // Tila 3: siirretty toiselle päivälle.
  if (rescheduled) {
    return (
      <article className="card done">
        {header}
        <p>
          ↷ Käynti siirretään toiselle päivälle.{" "}
          <button className="link" onClick={() => onReschedule(false)}>Peru</button>
        </p>
        <MessageDraft text={rescheduleMessage({ clientName: client.name, date: data.date, start: visit.start })} />
      </article>
    );
  }

  // Tila 1: avoin, ei sijaisia → kerrotaan syy ja tarjotaan siirtoa.
  if (suggestions.length === 0) {
    return (
      <article className="card">
        {header}
        <div className="warning">
          <strong>Sopivaa sijaista ei löytynyt.</strong> Kaikki muut ({rejected.length}) ovat varattuja tai esteellisiä, syyt alla.
          <div><button onClick={() => onReschedule(true)}>Ehdota siirtoa toiselle päivälle</button></div>
        </div>
        {rejectedList(true)}
      </article>
    );
  }

  // Tila 1: avoin, sijaisehdotukset.
  return (
    <article className="card">
      {header}
      <ol className="suggestions">
        {suggestions.map((s) => (
          <li key={s.cleaner.id}>
            <div className="row">
              <strong>{s.cleaner.name}</strong>
              <span className="score">{s.score} p</span>
              <button onClick={() => onChoose(s.cleaner.id)}>Valitse</button>
            </div>
            <ul className="reasons">
              {s.reasons.map((r) => <li key={r} className={r.startsWith("Aika ei riitä") ? "alert" : ""}>{r}</li>)}
            </ul>
          </li>
        ))}
      </ol>
      {rejectedList(false)}
    </article>
  );
}
