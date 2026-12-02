// Viestiluonnokset asiakkaalle. Puhtaita funktioita kuten pisteytyskin.
// Sairastumisen syytä ei kerrota asiakkaalle (terveystieto), vaan sanotaan "estynyt".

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
}): string {
  const { clientName, date, start, absentName, substituteName } = params;
  return [
    `Hei ${clientName},`,
    "",
    `${firstName(absentName)} on tänään estynyt, joten siivoukseenne ${formatDate(date)} klo ${start} tulee hänen sijastaan ${firstName(substituteName)}.`,
    "Käynti pysyy muuten ennallaan. Jos tämä ei sovi, vastaattehan tähän viestiin.",
    "",
    "Ystävällisin terveisin,",
    "Työnjohto",
  ].join("\n");
}
