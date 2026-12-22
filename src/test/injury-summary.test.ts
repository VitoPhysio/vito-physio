import { describe, expect, it } from "vitest";
import type { InjuryRecord } from "@/lib/injury-analytics";
import { safeGroups, SUMMARY_MIN_RECORDS, summaryFiltersFrom, summaryFiltersSchema, trendPayload } from "@/lib/injury-summary";

const now = new Date("2026-12-22T12:00:00Z");
const rec = (i: number, over: Partial<InjuryRecord> = {}): InjuryRecord => ({
  id: `11111111-1111-4111-8111-00000000000${i}`, injury_code: `INJ-SECRET-${i}`, athlete_id: `22222222-2222-4222-8222-00000000000${i}`,
  athlete_name: `Okello Zebedayo${i}`, sport: "Football", gender: "male", date_of_birth: "2010-03-14", team_ids: [], body_region: "Ankle",
  injury_type: "Sprain", severity: "moderate", mechanism_category: null, activity_context: "training", onset_type: null, is_recurrence: false,
  injury_date: "2026-11-10", resolved_at: null, days_lost: 4, status: "open", created_at: "2026-11-10T08:00:00Z", assessed: true,
  rehab_phase: null, target_return_date: null, last_review_date: null, ...over,
});
const five = [1, 2, 3, 4, 5].map((i) => rec(i));

describe("injury trend summary", () => {
  it("sends totals only, with no athlete name, ID, code or date of birth", () => {
    const payload = trendPayload(five, {}, now);
    expect(payload.ok).toBe(true);
    const sent = JSON.stringify(payload);
    for (const r of five) {
      expect(sent).not.toContain(r.athlete_name);
      expect(sent).not.toContain(r.athlete_id);
      expect(sent).not.toContain(r.id);
      expect(sent).not.toContain(r.injury_code);
    }
    expect(sent).not.toContain("Zebedayo");
    expect(sent).not.toContain("2010-03-14");
    expect(payload.ok && payload.totals.totalInjuries).toBe(5);
  });

  it(`refuses a summary below ${SUMMARY_MIN_RECORDS} records`, () => {
    expect(trendPayload(five.slice(0, 4), {}, now).ok).toBe(false);
    expect(trendPayload(five, { sport: "Rugby" }, now).ok).toBe(false);
  });

  it("never accepts a single-athlete filter", () => {
    expect(summaryFiltersSchema.safeParse({ athleteId: five[0]!.athlete_id }).success).toBe(false);
    expect(summaryFiltersFrom({ athleteId: five[0]!.athlete_id, sport: "Football", severity: "" })).toEqual({ sport: "Football" });
  });

  it("folds groups of one into Other", () => {
    expect(safeGroups([{ label: "Ankle", count: 4 }, { label: "Mary's left knee", count: 1 }])).toEqual([
      { label: "Ankle", count: 4 }, { label: "Other", count: 1 },
    ]);
  });
});
