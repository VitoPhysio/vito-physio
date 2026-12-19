/** Extracts a Google Meet link from whatever the clinician pasted (a bare link, a link without https, or a whole invitation). */
export function googleMeetLink(input: string): string | null {
  const match = /meet\.google\.com\/([a-z0-9][a-z0-9_/-]*)/i.exec(input);
  return match ? `https://meet.google.com/${match[1]}` : null;
}

type Scheduled = { status: string; scheduled_at: string | null };

/** Confirmed consultations that have not happened yet, soonest first. */
export function upcomingMeetings<T extends Scheduled>(rows: readonly T[], now = Date.now()): T[] {
  return rows
    .filter((row) => row.status === "confirmed" && row.scheduled_at && new Date(row.scheduled_at).getTime() >= now)
    .sort((a, b) => new Date(a.scheduled_at ?? 0).getTime() - new Date(b.scheduled_at ?? 0).getTime());
}
