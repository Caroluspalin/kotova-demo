import { describe, expect, it } from "vitest";
import { dayData } from "./data";
import { suggestSubstitutes, toMinutes, toTime } from "./scoring";
import type { DayData, Visit } from "./types";

// Apufunktiot: hae käynti id:llä ja aja pisteytys niin, että Aino (c1) on sairaana.
const visit = (id: string): Visit => dayData.visits.find((v) => v.id === id)!;
const ainoSick = (visitId: string) => suggestSubstitutes(visit(visitId), dayData, ["c1"]);
const names = (list: { cleaner: { name: string } }[]) => list.map((x) => x.cleaner.name);

describe("aikamuunnokset", () => {
  it("muuntaa kellonajan minuuteiksi ja takaisin", () => {
    expect(toMinutes("08:30")).toBe(510);
    expect(toTime(510)).toBe("08:30");
  });
});

describe("suggestSubstitutes, Aino sairaana", () => {
  it("08:00 Mäkelä: paras on Mikko, joka on vapaa, alueella, käynyt ennen ja jolla on avain", () => {
    const { suggestions } = ainoSick("v01");
    expect(suggestions[0].cleaner.name).toBe("Mikko Salo");
    expect(suggestions[0].score).toBe(7);
    expect(suggestions[0].needsKey).toBe(false);
  });

  it("ei ehdota sairastunutta itseään", () => {
    const all = ainoSick("v01");
    expect(names([...all.suggestions, ...all.rejected])).not.toContain("Aino Laine");
  });

  it("10:00 Lindqvist (koira): koira-allerginen Jari hylätään perustelulla", () => {
    const { suggestions, rejected } = ainoSick("v02");
    expect(names(suggestions)).not.toContain("Jari Koski");
    expect(rejected.find((r) => r.cleaner.name === "Jari Koski")?.reason).toContain("koira");
  });

  it("10:00 Lindqvist: Saralla ei ole avainta, joten needsKey = true", () => {
    const { suggestions } = ainoSick("v02");
    expect(names(suggestions)).toEqual(["Sara Niemi"]);
    expect(suggestions[0].needsKey).toBe(true);
  });

  it("12:30 Huttunen: aiempi käynti (Pekka, 3 p) voittaa saman alueen (Leena, 2 p)", () => {
    const { suggestions } = ainoSick("v03");
    expect(names(suggestions)).toEqual(["Pekka Ranta", "Leena Heino"]);
  });

  it("varattu siivooja hylätään ja syynä näkyy varauksen aika", () => {
    const { rejected } = ainoSick("v03");
    expect(rejected.find((r) => r.cleaner.name === "Sara Niemi")?.reason).toBe("Varattu 12:30–14:00 (Sjöberg)");
  });

  it("14:30 Rautio (kissa): ketään ei löydy, ja jokaiselle on syy", () => {
    const { suggestions, rejected } = ainoSick("v04");
    expect(suggestions).toHaveLength(0);
    expect(rejected).toHaveLength(5);
    expect(rejected.find((r) => r.cleaner.name === "Mikko Salo")?.reason).toContain("kissa");
  });
});

describe("avaimen nouto", () => {
  it("10:00 Lindqvist: Saralla on 30 min väliä, nouto vie 45 min, joten hän myöhästyy 15 min", () => {
    const sara = ainoSick("v02").suggestions[0];
    expect(sara.needsKey).toBe(true);
    expect(sara.lateByMin).toBe(15);
    expect(sara.reasons).toContain("Aika ei riitä avaimen noutoon: myöhästyy n. 15 min");
  });

  it("08:00 Mäkelä: Leenalla ei ole aiempaa käyntiä, joten hän ehtii hakea avaimen ajoissa", () => {
    const leena = ainoSick("v01").suggestions.find((s) => s.cleaner.name === "Leena Heino")!;
    expect(leena.needsKey).toBe(true);
    expect(leena.lateByMin).toBe(0);
  });

  it("avaimen haltijalla ei ole avaintehtävää", () => {
    const mikko = ainoSick("v01").suggestions[0];
    expect(mikko.needsKey).toBe(false);
    expect(mikko.lateByMin).toBe(0);
  });
});

describe("valinnat vaikuttavat seuraaviin ehdotuksiin", () => {
  it("kun Leena on valittu 08:00-käynnille, häntä ei tarjota päällekkäiselle käynnille", () => {
    // Siirretään Ainon 08:00-käynti Leenalle ja tehdään kuvitteellinen päällekkäinen käynti.
    const assigned: DayData = {
      ...dayData,
      visits: dayData.visits.map((v) => (v.id === "v01" ? { ...v, cleanerId: "c5" } : v)),
    };
    const overlapping: Visit = { id: "extra", clientId: "k14", cleanerId: "c1", start: "08:30", durationMin: 60 };
    const { rejected } = suggestSubstitutes(overlapping, assigned, ["c1"]);
    expect(rejected.find((r) => r.cleaner.name === "Leena Heino")?.reason).toContain("Varattu 08:00–09:30");
  });
});

describe("siirtymäaika", () => {
  // Pieni oma testidata: Ville on Vuosaaressa klo 10 asti, ja käynti Kalliossa alkaa 10:15.
  const small: DayData = {
    date: "2026-12-01",
    cleaners: [
      { id: "a", name: "Sairas", homeArea: "Kallio", allergies: [] },
      { id: "b", name: "Ville", homeArea: "Vuosaari", allergies: [] },
    ],
    clients: [
      { id: "x", name: "X", area: "Kallio", pets: [], keyRequired: false, keyHolderIds: [], previousCleanerIds: [] },
      { id: "y", name: "Y", area: "Vuosaari", pets: [], keyRequired: false, keyHolderIds: [], previousCleanerIds: [] },
    ],
    visits: [
      { id: "1", clientId: "x", cleanerId: "a", start: "10:15", durationMin: 60 },
      { id: "2", clientId: "y", cleanerId: "b", start: "08:00", durationMin: 120 },
    ],
  };

  it("hylkää, jos eri alueelta ei ehdi (15 min < 30 min)", () => {
    const { suggestions, rejected } = suggestSubstitutes(small.visits[0], small, ["a"]);
    expect(suggestions).toHaveLength(0);
    expect(rejected[0].reason).toContain("Ei ehdi edellisestä");
  });

  it("hyväksyy, kun aikaa on tarpeeksi", () => {
    const later = { ...small.visits[0], start: "10:30" };
    const { suggestions } = suggestSubstitutes(later, small, ["a"]);
    expect(names(suggestions)).toEqual(["Ville"]);
  });
});
