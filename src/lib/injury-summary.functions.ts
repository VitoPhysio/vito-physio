import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { InjuryRecord } from "./injury-analytics";
import { SUMMARY_INSTRUCTIONS, summaryFiltersSchema, trendPayload } from "./injury-summary";

type Result = { draft: string; records: number; error: null } | { draft: null; records: number; error: string };

/** Writes a draft trend summary from totals only. Staff review it in the browser before use. */
export const draftInjuryTrendSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ school: z.string().uuid(), filters: summaryFiltersSchema }).strict().parse(input))
  .handler(async ({ data, context }): Promise<Result> => {
    const [member, staff] = await Promise.all([
      context.supabase.rpc("is_institution_member", { _school: data.school, _user: context.userId }),
      context.supabase.rpc("is_vito_staff", { _user_id: context.userId }),
    ]);
    if (member.data !== true && staff.data !== true) throw new Error("Only this institution's staff can write its summary.");

    const { data: rows, error } = await context.supabase.rpc("institution_injury_records", { _school: data.school });
    if (error) throw new Error("Injury records could not be loaded.");
    const records = ((rows ?? []) as unknown as InjuryRecord[]).map((r) => ({ ...r, team_ids: r.team_ids ?? [] }));
    const payload = trendPayload(records, data.filters, new Date());
    if (!payload.ok) return { draft: null, records: 0, error: payload.reason };

    const { GatewayError, streamResponse } = await import("@lovable.dev/ai-gateway");
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: SUMMARY_INSTRUCTIONS,
        input: `Injury totals for the records in view:\n${JSON.stringify(payload.totals)}`,
        reasoning: { effort: "low" },
      });
      let draft = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") draft += event.delta;
      }
      draft = draft.trim();
      if (!draft) return { draft: null, records: payload.totals.totalInjuries, error: "No summary was written. Please try again." };
      return { draft, records: payload.totals.totalInjuries, error: null };
    } catch (e) {
      if (!(e instanceof GatewayError)) throw e;
      console.error("[injury-summary]", e.code, e.httpStatus, e.message);
      const message =
        e.httpStatus === 402 ? "The AI writing allowance is used up. Add credits, then try again."
        : e.httpStatus === 429 ? "The AI writer is busy. Wait a minute, then try again."
        : "The summary could not be written right now. Please try again later.";
      return { draft: null, records: payload.totals.totalInjuries, error: message };
    }
  });
