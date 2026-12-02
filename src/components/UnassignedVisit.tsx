// Yksi "Ilman tekijää" -käynti: sijaisehdotukset perusteluineen ja valinnan jälkeen viestiluonnos.

import type { DayData, Visit } from "../types";
import { suggestSubstitutes, toMinutes, toTime } from "../scoring";
import { MessageDraft } from "./MessageDraft";
import { substituteMessage } from "../messages";

interface Props {
  visit: Visit;
  data: DayData;
  absentId: string;
  /** Valittu sijainen, tai null jos ei vielä valittu. */
  chosenId: string | null;
  onChoose: (cleanerId: string | null) => void;
}

export function UnassignedVisit({ visit, data, absentId, chosenId, onChoose }: Props) {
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

  // Sijainen valittu: näytetään valinta ja viestiluonnos.
  if (chosenId) {
    const chosen = data.cleaners.find((c) => c.id === chosenId)!;
    return (
      <article className="card done">
        {header}
        <p>
          ✓ Sijainen: <strong>{chosen.name}</strong>{" "}
          <button className="link" onClick={() => onChoose(null)}>Vaihda</button>
        </p>
        <MessageDraft
          text={substituteMessage({
            clientName: client.name,
            date: data.date,
            start: visit.start,
            absentName: absent.name,
            substituteName: chosen.name,
          })}
        />
      </article>
    );
  }

  return (
    <article className="card">
      {header}

      {suggestions.length === 0 ? (
        <p className="warning">Sopivaa sijaista ei löytynyt.</p>
      ) : (
        <ol className="suggestions">
          {suggestions.map((s) => (
            <li key={s.cleaner.id}>
              <div className="row">
                <strong>{s.cleaner.name}</strong>
                <span className="score">{s.score} p</span>
                <button onClick={() => onChoose(s.cleaner.id)}>Valitse</button>
              </div>
              <ul className="reasons">
                {s.reasons.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      )}

      {rejected.length > 0 && (
        <details>
          <summary>Ei sopivia ({rejected.length})</summary>
          <ul className="reasons">
            {rejected.map((r) => (
              <li key={r.cleaner.id}>{r.cleaner.name}: {r.reason}</li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}
