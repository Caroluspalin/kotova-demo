// Viestiluonnokset asiakkaalle. Puhtaita funktioita kuten pisteytyskin.
// Sairastumisen syytä ei kerrota asiakkaalle (terveystieto), vaan sanotaan "estynyt".

import { toMinutes, toTime } from "./scoring";

/** "2026-12-01" -> "1.12." */
export function formatDate(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${day}.${month}.`;
}

const firstName = (fullName: string) => fullName.split(" ")[0];

/** Viesti, kun käynnille on löytynyt sijainen. */
export function substituteMessage(params: {
  clientName: string;
  date: string;
  start: string;
  absentName: string;
  substituteName: string;
  /** Arvioitu myöhästyminen minuutteina (avaimen nouto). 0 = ajoissa. */
  lateByMin?: number;
}): string {
  const { clientName, date, start, absentName, substituteName, lateByMin = 0 } = params;
  const delayLine =
    lateByMin > 0
      ? `${firstName(substituteName)} on paikalla noin klo ${toTime(toMinutes(start) + lateByMin)}, eli hieman sovittua myöhemmin. Pahoittelemme viivettä.`
      : "Käynti pysyy muuten ennallaan.";
  return [
    `Hei ${clientName},`,
    "",
    `${firstName(absentName)} on tänään estynyt, joten siivoukseenne ${formatDate(date)} klo ${start} tulee hänen sijastaan ${firstName(substituteName)}.`,
    `${delayLine} Jos tämä ei sovi, vastaattehan tähän viestiin.`,
    "",
    "Ystävällisin terveisin,",
    "Työnjohto",
  ].join("\n");
}

/** Viesti, kun sijaista ei löydy ja käynti pitää siirtää. Uusi aika täydennetään käsin. */
export function rescheduleMessage(params: { clientName: string; date: string; start: string }): string {
  const { clientName, date, start } = params;
  return [
    `Hei ${clientName},`,
    "",
    `Valitettavasti emme pysty tulemaan siivoukseenne ${formatDate(date)} klo ${start} henkilökunnan äkillisen esteen vuoksi.`,
    "Ehdotamme uudeksi ajaksi [päivä ja kellonaika]. Sopiiko tämä teille? Jos ei, kertokaa teille sopiva aika, niin järjestämme sen.",
    "",
    "Pahoittelemme muutosta.",
    "",
    "Ystävällisin terveisin,",
    "Työnjohto",
  ].join("\n");
}
