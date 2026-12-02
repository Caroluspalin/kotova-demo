// Sovelluksen tila ja päänäkymä. Kaikki tila on tässä tiedostossa:
//  - absentId: kuka on sairaana (tai null)
//  - assignments: mille käynnille on valittu kuka sijainen
//  - rescheduled: käynnit, jotka siirretään toiselle päivälle (sijaista ei löytynyt)
// Muut komponentit vain näyttävät tietoa ja kutsuvat näitä funktioita.

import { useState } from "react";
import { dayData } from "./data";
import type { DayData } from "./types";
import { DaySchedule } from "./components/DaySchedule";
import { UnassignedVisit } from "./components/UnassignedVisit";
import { formatDate } from "./messages";
import { toMinutes } from "./scoring";

export default function App() {
  const [absentId, setAbsentId] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [rescheduled, setRescheduled] = useState<string[]>([]);

  // Päivän tilanne valintojen jälkeen: sijaisen saanut käynti siirtyy sijaiselle.
  // Näin pisteytys näkee, että sijainen on nyt varattu sillä ajalla.
  const current: DayData = {
    ...dayData,
    visits: dayData.visits.map((v) =>
      assignments[v.id] ? { ...v, cleanerId: assignments[v.id] } : v,
    ),
  };

  // Sairastuneen alkuperäiset käynnit = "Ilman tekijää" -lista.
  const absentVisits = dayData.visits
    .filter((v) => v.cleanerId === absentId)
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const open = absentVisits.filter((v) => !assignments[v.id] && !rescheduled.includes(v.id)).length;

  function choose(visitId: string, cleanerId: string | null) {
    setAssignments((prev) => {
      const next = { ...prev };
      if (cleanerId) next[visitId] = cleanerId;
      else delete next[visitId];
      return next;
    });
  }

  function reschedule(visitId: string, value: boolean) {
    setRescheduled((prev) => (value ? [...prev, visitId] : prev.filter((id) => id !== visitId)));
  }

  function reset() {
    setAbsentId(null);
    setAssignments({});
    setRescheduled([]);
  }

  const absentName = dayData.cleaners.find((c) => c.id === absentId)?.name;

  return (
    <main>
      <header>
        <h1>Aamun sairastumiset</h1>
        <p className="muted">
          Päivä {formatDate(dayData.date)} · Kuvitteellinen esimerkkidata
        </p>
      </header>

      <DaySchedule
        data={current}
        absentId={absentId}
        substituteVisitIds={Object.keys(assignments)}
        onMarkAbsent={setAbsentId}
      />

      {absentId ? (
        <section>
          <div className="row">
            <h2>
              Ilman tekijää: {absentName} <span className="muted">({open}/{absentVisits.length} avoinna)</span>
            </h2>
            <button className="link" onClick={reset}>Aloita alusta</button>
          </div>
          {absentVisits.map((v) => (
            <UnassignedVisit
              key={v.id}
              // Pisteytykselle annetaan alkuperäinen käynti, mutta päivän tilanne valintojen jälkeen.
              visit={v}
              data={current}
              absentId={absentId}
              chosenId={assignments[v.id] ?? null}
              rescheduled={rescheduled.includes(v.id)}
              onChoose={(cleanerId) => choose(v.id, cleanerId)}
              onReschedule={(value) => reschedule(v.id, value)}
            />
          ))}
        </section>
      ) : (
        <p className="hint">Merkitse siivooja sairastuneeksi, niin hänen käyntinsä siirtyvät tänne ja saat sijaisehdotukset.</p>
      )}
    </main>
  );
}
