import { describe, expect, it } from "vitest";
import { formatDate, rescheduleMessage, substituteMessage } from "./messages";

describe("viestiluonnos", () => {
  it("muotoilee päivän suomalaisittain", () => {
    expect(formatDate("2026-12-01")).toBe("1.12.");
  });

  it("kertoo sijaisen etunimen ja ajan, mutta ei sairastumisen syytä", () => {
    const text = substituteMessage({
      clientName: "Mäkelä",
      date: "2026-12-01",
      start: "08:00",
      absentName: "Aino Laine",
      substituteName: "Mikko Salo",
    });
    expect(text).toContain("Hei Mäkelä");
    expect(text).toContain("1.12. klo 08:00 tulee hänen sijastaan Mikko");
    expect(text).not.toMatch(/sairas/i);
  });

  it("kertoo arvioidun saapumisajan, jos sijainen myöhästyy", () => {
    const text = substituteMessage({
      clientName: "Lindqvist", date: "2026-12-01", start: "10:00",
      absentName: "Aino Laine", substituteName: "Sara Niemi", lateByMin: 15,
    });
    expect(text).toContain("paikalla noin klo 10:15");
  });

  it("siirtoviestissä on alkuperäinen aika ja täydennettävä uusi aika", () => {
    const text = rescheduleMessage({ clientName: "Rautio", date: "2026-12-01", start: "14:30" });
    expect(text).toContain("1.12. klo 14:30");
    expect(text).toContain("[päivä ja kellonaika]");
    expect(text).not.toMatch(/sairas/i);
  });
});
