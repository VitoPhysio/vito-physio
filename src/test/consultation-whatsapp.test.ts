import { describe, expect, it } from "vitest";
import { consultationWhatsAppLink, consultationWhatsAppText } from "@/lib/consultation-whatsapp";

const update = {
  contactName: "Amina N.",
  phone: "+256700123456",
  clinicianName: "Dr. Alex",
  status: "confirmed",
  acceptedMode: "google_meet",
  scheduledAt: "2026-12-22T09:00:00.000Z",
  meetingDetails: "https://meet.google.com/abc-defg-hij",
};

describe("consultation WhatsApp updates", () => {
  it("includes the clinician and actionable confirmed meeting details", () => {
    const text = consultationWhatsAppText(update);
    expect(text).toContain("Clinician: Dr. Alex");
    expect(text).toContain("Meeting mode: Google Meet");
    expect(text).toContain(update.meetingDetails);
  });

  it("creates a click-to-chat link for E.164 and Ugandan local numbers", () => {
    expect(consultationWhatsAppLink(update)).toContain("https://wa.me/256700123456?");
    expect(consultationWhatsAppLink({ ...update, phone: "0700123456" })).toContain("wa.me/256700123456?");
  });

  it("rejects malformed recipient numbers", () => {
    expect(consultationWhatsAppLink({ ...update, phone: "123" })).toBeNull();
  });
});
