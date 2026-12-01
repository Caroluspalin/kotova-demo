import type { DayData } from "../types";
import raw from "./day.json";

// JSON tuodaan tässä yhdessä paikassa ja kerrotaan TypeScriptille sen muoto.
export const dayData = raw as DayData;
