// Sijaisten pisteytys. Puhdas funktio: sama syöte antaa aina saman tuloksen,
// eikä funktio muuta mitään ulkopuolista. Siksi sitä on helppo testata.

import type { Cleaner, Client, DayData, Visit } from "./types";

// Yksinkertaistukset: oikeita reittejä ei lasketa, vaan siirtymä riippuu vain siitä,
// onko seuraava kohde samalla alueella.
export const TRAVEL_SAME_AREA_MIN = 15;
export const TRAVEL_OTHER_AREA_MIN = 30;

// Pisteet. Aiempi käynti painaa eniten, koska asiakas ja koti ovat silloin tuttuja.
export const POINTS_VISITED_BEFORE = 3;
export const POINTS_SAME_AREA = 2;
export const POINTS_HAS_KEY = 2;

// Avaimen nouto toimistolta: kiertotie edellisestä kohteesta toimiston kautta asiakkaalle.
// Jos päivällä ei ole aiempaa käyntiä, oletetaan että avain ehditään hakea ennen päivän alkua.
export const KEY_PICKUP_MIN = 45;

export interface Suggestion {
  cleaner: Cleaner;
  score: number;
  /** Perustelut, jotka näytetään työnjohtajalle. */
  reasons: string[];
  /** true = kotiin tarvitaan avain, eikä sijaisella ole sitä. */
  needsKey: boolean;
  /** Montako minuuttia sijainen myöhästyy avaimen noudon takia (0 = ehtii ajoissa). */
  lateByMin: number;
}

export interface Rejection {
  cleaner: Cleaner;
  reason: string;
}

export interface SuggestionResult {
  /** Sopivat sijaiset parhaasta huonoimpaan. */
  suggestions: Suggestion[];
  /** Siivoojat, jotka eivät käy, ja miksi. */
  rejected: Rejection[];
}

/** "08:30" -> 510 (minuuttia keskiyöstä). */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** 510 -> "08:30". */
export function toTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function endOf(visit: Visit): number {
  return toMinutes(visit.start) + visit.durationMin;
}

function travelTime(from: Client, to: Client): number {
  return from.area === to.area ? TRAVEL_SAME_AREA_MIN : TRAVEL_OTHER_AREA_MIN;
}

const PET_NAMES = { cat: "kissa", dog: "koira" } as const;

/**
 * Ehdottaa sijaisia yhdelle käynnille.
 *
 * @param visit käynti, jolle haetaan tekijää
 * @param data päivän tiedot; data.visits = nykyiset käynnit (myös jo sovitut sijaisuudet)
 * @param unavailableIds siivoojat, joita ei voi käyttää (esim. sairastunut)
 */
export function suggestSubstitutes(
  visit: Visit,
  data: DayData,
  unavailableIds: string[],
): SuggestionResult {
  const client = data.clients.find((c) => c.id === visit.clientId)!;
  const clientOf = (v: Visit) => data.clients.find((c) => c.id === v.clientId)!;
  const start = toMinutes(visit.start);
  const end = endOf(visit);

  const suggestions: Suggestion[] = [];
  const rejected: Rejection[] = [];

  for (const cleaner of data.cleaners) {
    // Sairastunut ja käynnin alkuperäinen tekijä eivät ole ehdokkaita.
    if (unavailableIds.includes(cleaner.id) || cleaner.id === visit.cleanerId) continue;

    // 1. Allergia ja lemmikki: ehdoton este.
    const conflict = client.pets.find((pet) => cleaner.allergies.includes(pet));
    if (conflict) {
      rejected.push({ cleaner, reason: `Allerginen: kodissa on ${PET_NAMES[conflict]}` });
      continue;
    }

    // 2. Onko siivooja vapaa? Katsotaan hänen muut käyntinsä tänään.
    const own = data.visits
      .filter((v) => v.cleanerId === cleaner.id && v.id !== visit.id)
      .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

    const overlapping = own.find((v) => toMinutes(v.start) < end && endOf(v) > start);
    if (overlapping) {
      rejected.push({
        cleaner,
        reason: `Varattu ${overlapping.start}–${toTime(endOf(overlapping))} (${clientOf(overlapping).name})`,
      });
      continue;
    }

    // 3. Ehtiikö siirtyä edellisestä kohteesta ja seuraavaan?
    const previous = own.filter((v) => endOf(v) <= start).at(-1);
    const next = own.find((v) => toMinutes(v.start) >= end);

    if (previous && start - endOf(previous) < travelTime(clientOf(previous), client)) {
      rejected.push({ cleaner, reason: `Ei ehdi edellisestä kohteesta (${clientOf(previous).area})` });
      continue;
    }
    if (next && toMinutes(next.start) - end < travelTime(client, clientOf(next))) {
      rejected.push({ cleaner, reason: `Ei ehdi seuraavaan kohteeseen (${clientOf(next).area})` });
      continue;
    }

    // 4. Pisteytys sopiville.
    let score = 0;
    const reasons: string[] = [`Vapaa ${visit.start}–${toTime(end)}`];

    if (client.previousCleanerIds.includes(cleaner.id)) {
      score += POINTS_VISITED_BEFORE;
      reasons.push(`Käynyt tässä kodissa ennen (+${POINTS_VISITED_BEFORE})`);
    }

    // "Sama alue" = edellinen kohde samalla alueella, tai kotialue jos aiempaa käyntiä ei ole.
    const currentArea = previous ? clientOf(previous).area : cleaner.homeArea;
    if (currentArea === client.area) {
      score += POINTS_SAME_AREA;
      reasons.push(`Lyhyt siirtymä: jo alueella ${client.area} (+${POINTS_SAME_AREA})`);
    }

    let needsKey = false;
    let lateByMin = 0;
    if (client.keyRequired) {
      if (client.keyHolderIds.includes(cleaner.id)) {
        score += POINTS_HAS_KEY;
        reasons.push(`Avain valmiina (+${POINTS_HAS_KEY})`);
      } else {
        needsKey = true;
        // Ehtiikö hakea avaimen edellisen käynnin ja tämän välissä?
        const gap = previous ? start - endOf(previous) : Infinity;
        lateByMin = Math.max(0, KEY_PICKUP_MIN - gap);
        reasons.push("Ei avainta: nouda avain toimistolta");
        if (lateByMin > 0) {
          reasons.push(`Aika ei riitä avaimen noutoon: myöhästyy n. ${lateByMin} min`);
        }
      }
    }

    suggestions.push({ cleaner, score, reasons, needsKey, lateByMin });
  }

  // Suurin pistemäärä ensin; tasapelissä aakkosjärjestys, jotta järjestys on aina sama.
  suggestions.sort((a, b) => b.score - a.score || a.cleaner.name.localeCompare(b.cleaner.name));

  return { suggestions, rejected };
}
