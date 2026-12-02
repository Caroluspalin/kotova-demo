import { describe, expect, it } from "vitest";
import { formatDate, substituteMessage } from "./messages";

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
});
