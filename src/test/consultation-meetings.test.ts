import { describe, expect, it } from "vitest";
import { googleMeetLink, upcomingMeetings } from "@/lib/consultation-meetings";

describe("Google Meet links", () => {
  it("accepts a pasted Meet link", () => {
    expect(googleMeetLink("https://meet.google.com/abc-defg-hij")).toBe("https://meet.google.com/abc-defg-hij");
  });
  it("accepts a Meet link without https and with extra text around it", () => {
    expect(googleMeetLink("meet.google.com/abc-defg-hij")).toBe("https://meet.google.com/abc-defg-hij");
    expect(googleMeetLink("Join here: https://meet.google.com/abc-defg-hij?authuser=0 see you")).toBe("https://meet.google.com/abc-defg-hij");
  });
  it("rejects calendar links and other text", () => {
    expect(googleMeetLink("https://calendar.google.com/calendar/render?action=TEMPLATE")).toBeNull();
    expect(googleMeetLink("https://calendar.app.google/abc")).toBeNull();
    expect(googleMeetLink("see you at the clinic")).toBeNull();
  });
});

describe("upcoming meetings for the athlete dashboard", () => {
  const now = new Date("2026-12-20T10:00:00Z").getTime();
  it("shows only confirmed meetings still ahead, soonest first", () => {
    const rows = [
      { id: "later", status: "confirmed", scheduled_at: "2026-12-25T10:00:00Z" },
      { id: "past", status: "confirmed", scheduled_at: "2026-12-01T10:00:00Z" },
      { id: "soon", status: "confirmed", scheduled_at: "2026-12-21T10:00:00Z" },
      { id: "done", status: "completed", scheduled_at: "2026-12-22T10:00:00Z" },
      { id: "open", status: "new", scheduled_at: null },
    ];
    expect(upcomingMeetings(rows, now).map((r) => r.id)).toEqual(["soon", "later"]);
  });
});
