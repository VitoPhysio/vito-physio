export type ConsultationWhatsAppUpdate = {
  contactName: string;
  phone: string;
  clinicianName: string;
  status: string;
  acceptedMode: string | null;
  scheduledAt: string | null;
  meetingDetails: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  new: "Received",
  in_progress: "Being handled by your clinician",
  confirmed: "Confirmed",
  completed: "Completed successfully",
  closed: "Closed",
};
const MODE_LABELS: Record<string, string> = {
  physical: "In person",
  phone: "Phone call",
  google_meet: "Google Meet",
  whatsapp_call: "WhatsApp call",
};

export function consultationWhatsAppText(update: ConsultationWhatsAppUpdate) {
  const lines = [
    `Hello ${update.contactName},`,
    "VITO Physio consultation update:",
    `Status: ${STATUS_LABELS[update.status] ?? update.status}`,
    `Clinician: ${update.clinicianName}`,
  ];
  if (update.acceptedMode) lines.push(`Meeting mode: ${MODE_LABELS[update.acceptedMode] ?? update.acceptedMode}`);
  if (update.scheduledAt) lines.push(`Date and time: ${new Date(update.scheduledAt).toLocaleString()}`);
  if (update.meetingDetails) lines.push(`Meeting details: ${update.meetingDetails}`);
  lines.push("You can reply here, or continue the private conversation in your VITO Workspace.");
  return lines.join("\n");
}

export function consultationWhatsAppLink(update: ConsultationWhatsAppUpdate) {
  const source = update.phone.trim();
  let digits = source.replace(/\D/g, "");
  if (!source.startsWith("+")) {
    digits = digits.startsWith("256") ? digits : `256${digits.replace(/^0+/, "")}`;
  }
  if (digits.length < 8 || digits.length > 15) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(consultationWhatsAppText(update))}`;
}
