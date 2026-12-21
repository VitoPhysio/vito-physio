export const CONSULTATION_STAGES = [
  { status: "new", label: "New · unclaimed", shortLabel: "New" },
  { status: "in_progress", label: "In progress", shortLabel: "Being arranged" },
  { status: "confirmed", label: "Confirmed", shortLabel: "Confirmed" },
  { status: "completed", label: "Successful", shortLabel: "Successful" },
  { status: "closed", label: "Closed", shortLabel: "Closed" },
] as const;

export type ConsultationStatus = (typeof CONSULTATION_STAGES)[number]["status"];

export function consultationStatusLabel(status: string, concise = false): string {
  const stage = CONSULTATION_STAGES.find((candidate) => candidate.status === status);
  return concise ? stage?.shortLabel ?? status : stage?.label ?? status;
}

export function isConsultationActive(status: string): boolean {
  return status === "new" || status === "in_progress" || status === "confirmed";
}
