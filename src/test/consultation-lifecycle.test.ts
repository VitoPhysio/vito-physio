import { describe, expect, it } from "vitest";
import {
  CONSULTATION_STAGES,
  consultationStatusLabel,
  isConsultationActive,
} from "@/lib/consultation-lifecycle";

describe("consultation lifecycle vocabulary", () => {
  it("exposes the five ordered stages used by staff and requester views", () => {
    expect(CONSULTATION_STAGES.map((stage) => stage.status)).toEqual([
      "new",
      "in_progress",
      "confirmed",
      "completed",
      "closed",
    ]);
  });

  it("uses consistent readable labels and preserves unknown values", () => {
    expect(consultationStatusLabel("in_progress")).toBe("In progress");
    expect(consultationStatusLabel("in_progress", true)).toBe("Being arranged");
    expect(consultationStatusLabel("legacy_status")).toBe("legacy_status");
  });

  it("counts new, in-progress, and confirmed requests as active only", () => {
    expect(["new", "in_progress", "confirmed"].every(isConsultationActive)).toBe(true);
    expect(isConsultationActive("completed")).toBe(false);
    expect(isConsultationActive("closed")).toBe(false);
  });
});
