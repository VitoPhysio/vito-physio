// Totals-only injury trend data for the written summary on the Reports page.
// Nothing here may carry a name, an ID, a code or a date of birth.
import { z } from "zod";
import {
  byAgeGroup, byContext, byRegion, bySeverity, bySport, byType, filterRecords, monthlyTrend, summarize,
  type Count, type InjuryFilters, type InjuryRecord,
} from "./injury-analytics";

/** Fewer records than this could point at one athlete, so no summary is written. */
export const SUMMARY_MIN_RECORDS = 5;
/** A group smaller than this is folded into "Other" so it cannot single anyone out. */
export const SUMMARY_MIN_GROUP = 2;
const MAX_GROUPS = 8;

const text = z.string().trim().min(1).max(60).optional();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional();
/** Filters a summary may use. A single athlete is never accepted. */
export const summaryFiltersSchema = z
  .object({
    from: day, to: day, sport: text, teamId: z.string().uuid().optional(), injuryType: text, severity: text, bodyRegion: text,
    status: z.enum(["", "active", "recovered"]).optional(),
  })
  .strict();
export type SummaryFilters = z.infer<typeof summaryFiltersSchema>;

export function toInjuryFilters(f: SummaryFilters): InjuryFilters {
  const out: InjuryFilters = {};
  if (f.from) out.from = f.from;
  if (f.to) out.to = f.to;
  if (f.sport) out.sport = f.sport;
  if (f.teamId) out.teamId = f.teamId;
  if (f.injuryType) out.injuryType = f.injuryType;
  if (f.severity) out.severity = f.severity;
  if (f.bodyRegion) out.bodyRegion = f.bodyRegion;
  if (f.status) out.status = f.status;
  return out;
}

/** Drops the athlete filter and empty values before the filters leave the browser. */
export function summaryFiltersFrom(f: InjuryFilters): SummaryFilters {
  const { athleteId: _athlete, ...rest } = f;
  return summaryFiltersSchema.parse(Object.fromEntries(Object.entries(rest).filter(([, v]) => v)));
}

const cleanLabel = (label: string) => label.replace(/[^\p{L}\p{N} &/+-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40) || "Not recorded";

/** Keeps the largest groups, folding small or surplus ones into "Other". */
export function safeGroups(counts: Count[]): Count[] {
  const kept: Count[] = [];
  let other = 0;
  for (const c of [...counts].sort((a, b) => b.count - a.count)) {
    if (c.count >= SUMMARY_MIN_GROUP && kept.length < MAX_GROUPS) kept.push({ label: cleanLabel(c.label), count: c.count });
    else other += c.count;
  }
  if (other > 0) kept.push({ label: "Other", count: other });
  return kept;
}

const rate = (v: number | null) => (v === null ? null : Math.round(v * 100));

export function buildTrendTotals(records: InjuryRecord[], now: Date) {
  const s = summarize(records, [], now);
  return {
    totalInjuries: s.totalInjuries,
    newInLast30Days: s.newReports30d,
    awaitingAssessment: s.awaitingAssessment,
    recurrencePercent: rate(s.recurrenceRate),
    returnedToSportPercent: rate(s.returnToSportRate),
    rehabCompletedPercent: rate(s.rehabCompletionRate),
    medianRecoveryDays: s.medianRecoveryDays,
    totalDaysLost: s.totalDaysLost,
    byMonth: monthlyTrend(records, now).map((m) => ({ label: m.label, count: m.count })),
    byBodyRegion: safeGroups(byRegion(records)),
    byInjuryType: safeGroups(byType(records)),
    bySeverity: safeGroups(bySeverity(records)),
    bySport: safeGroups(bySport(records)),
    byActivity: safeGroups(byContext(records)),
    byAgeGroup: safeGroups(byAgeGroup(records)),
  };
}
export type TrendTotals = ReturnType<typeof buildTrendTotals>;

export type TrendPayload = { ok: true; totals: TrendTotals } | { ok: false; reason: string };

/** The only thing sent for writing: totals for the records in view, or a reason not to write. */
export function trendPayload(records: InjuryRecord[], filters: SummaryFilters, now: Date): TrendPayload {
  const list = filterRecords(records, toInjuryFilters(filters));
  if (list.length < SUMMARY_MIN_RECORDS) {
    return { ok: false, reason: `A summary needs at least ${SUMMARY_MIN_RECORDS} injury records in view, so that it cannot point to one athlete.` };
  }
  return { ok: true, totals: buildTrendTotals(list, now) };
}

export const SUMMARY_INSTRUCTIONS = [
  "You write a short injury trend summary for the staff of a school or sports institution.",
  "You are given totals only. Describe what the totals show: overall volume, change over the months, the most common body regions, injury types, severity, sports and settings, and recovery figures.",
  "Use only the numbers given. Do not invent figures, causes, names, teams or individual cases.",
  "Do not diagnose, do not give treatment advice, and do not speculate about any individual athlete.",
  "You may end with two or three general, cautious points for staff to look into.",
  "Write plain text in at most 180 words, in short paragraphs, with no headings, lists or markdown.",
].join(" ");

export const SUMMARY_REVIEW_NOTICE = "Draft written by AI from totals only. A staff member must check and correct it before it is used.";
