// Datamalli. Kaikki tiedot ovat kuvitteellisia.

/** Lemmikki kodissa tai allergia siivoojalla. Sama tyyppi molempiin, jotta vertailu on suora. */
export type Pet = "cat" | "dog";

/** Helsingin alue. Etäisyyksiä ei lasketa, vaan "sama alue" vs. "eri alue" riittää demoon. */
export type Area = "Kallio" | "Töölö" | "Herttoniemi" | "Vuosaari";

export interface Cleaner {
  id: string;
  name: string;
  /** Alue, jolla siivooja pääasiassa työskentelee. */
  homeArea: Area;
  /** Eläimet, joille siivooja on allerginen. Tyhjä lista = ei allergioita. */
  allergies: Pet[];
}

export interface Client {
  id: string;
  /** Kuvitteellinen sukunimi, näkyy viestiluonnoksessa. */
  name: string;
  area: Area;
  /** Lemmikit kodissa. */
  pets: Pet[];
  /** true = asiakas ei ole kotona, joten siivoojalla pitää olla avain. */
  keyRequired: boolean;
  /** Siivoojat, joilla on tämän kodin avain. */
  keyHolderIds: string[];
  /** Siivoojat, jotka ovat käyneet tässä kodissa aiemmin. */
  previousCleanerIds: string[];
}

export interface Visit {
  id: string;
  clientId: string;
  cleanerId: string;
  /** Alkuaika muodossa "HH:MM". */
  start: string;
  /** Kesto minuutteina. */
  durationMin: number;
}

export interface DayData {
  /** Päivä, jota demo näyttää (ISO-muoto). */
  date: string;
  cleaners: Cleaner[];
  clients: Client[];
  visits: Visit[];
}
