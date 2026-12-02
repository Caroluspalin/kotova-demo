// Päivänäkymä: jokainen siivooja omalla rivillään ja hänen käyntinsä aikajärjestyksessä.

import type { DayData } from "../types";
import { toMinutes, toTime } from "../scoring";

interface Props {
  data: DayData;
  absentId: string | null;
  /** Käynnit, joille on valittu sijainen (visitId -> uusi siivooja). */
  substituteVisitIds: string[];
  onMarkAbsent: (cleanerId: string) => void;
}

export function DaySchedule({ data, absentId, substituteVisitIds, onMarkAbsent }: Props) {
  return (
    <section>
      <h2>Päivän käynnit</h2>
      <table className="schedule">
        <tbody>
          {data.cleaners.map((cleaner) => {
            const isAbsent = cleaner.id === absentId;
            const visits = data.visits
              .filter((v) => v.cleanerId === cleaner.id)
              .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

            return (
              <tr key={cleaner.id} className={isAbsent ? "absent" : ""}>
                <th>
                  {cleaner.name}
                  <div className="muted">{cleaner.homeArea}</div>
                </th>
                <td>
                  {isAbsent ? (
                    <span className="badge danger">Sairaana</span>
                  ) : (
                    visits.map((v) => {
                      const client = data.clients.find((c) => c.id === v.clientId)!;
                      const isSubstitute = substituteVisitIds.includes(v.id);
                      return (
                        <span key={v.id} className={`chip ${isSubstitute ? "chip-new" : ""}`}>
                          {v.start}–{toTime(toMinutes(v.start) + v.durationMin)} {client.name} ({client.area})
                          {isSubstitute && " · sijaisuus"}
                        </span>
                      );
                    })
                  )}
                </td>
                <td className="actions">
                  {!absentId && (
                    <button onClick={() => onMarkAbsent(cleaner.id)}>Sairastui</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
