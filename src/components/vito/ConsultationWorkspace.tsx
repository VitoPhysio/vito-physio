import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  MapPin,
  MessageCircle,
  Phone,
  Video,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CountryPhoneInput } from "@/components/ui/country-phone-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { selectClass } from "@/components/vito/SimpleForm";
import { emailConsultationConfirmation } from "@/lib/consultation.functions";
import { googleMeetLink } from "@/lib/consultation-meetings";
import { CONSULTATION_STAGES, consultationStatusLabel, type ConsultationStatus } from "@/lib/consultation-lifecycle";
import { consultationWhatsAppLink } from "@/lib/consultation-whatsapp";

export type ConsultationMode = "physical" | "phone" | "google_meet" | "whatsapp_call";
const MODES: { value: ConsultationMode; label: string }[] = [
  { value: "physical", label: "In person" },
  { value: "phone", label: "Phone call" },
  { value: "google_meet", label: "Google Meet" },
  { value: "whatsapp_call", label: "WhatsApp call" },
];
export const modeLabel = (value: string | null) =>
  MODES.find((m) => m.value === value)?.label ?? "Not confirmed";
const telephoneHref = (value: string) => {
  const number = value.replace(/[^\d+*#,;]/g, "");
  return /\d/.test(number) ? `tel:${number}` : null;
};
const whatsappHref = (value: string) => {
  const number = value.replace(/\D/g, "");
  return number.length >= 8 ? `https://wa.me/${number}` : null;
};
export function MeetingDetails({ mode, value }: { mode: string; value: string }) {
  const href =
    mode === "google_meet"
      ? (googleMeetLink(value) ?? (/^https:\/\//i.test(value) ? value : null))
      : mode === "phone"
        ? telephoneHref(value)
        : mode === "whatsapp_call"
          ? whatsappHref(value)
          : null;
  if (!href) return <span className="break-words">{value}</span>;
  return (
    <a
      className="break-all text-primary underline"
      href={href}
      target={mode === "google_meet" || mode === "whatsapp_call" ? "_blank" : undefined}
      rel={mode === "google_meet" || mode === "whatsapp_call" ? "noreferrer" : undefined}
    >
      {mode === "google_meet"
        ? "Open Google Meet"
        : mode === "whatsapp_call"
          ? `Open WhatsApp · ${value}`
          : value}
    </a>
  );
}
const modeIcon = (value: string | null) =>
  value === "physical"
    ? MapPin
    : value === "google_meet"
      ? Video
      : value === "phone"
        ? Phone
        : MessageCircle;
const localDateTime = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const statusLabel = Object.fromEntries(CONSULTATION_STAGES.map((stage) => [stage.status, stage.label])) as Record<ConsultationStatus, string>;

export function ConsultationWorkspace({
  userId,
  focusRequestId,
  initialFilter,
}: {
  userId: string;
  focusRequestId?: string | undefined;
  initialFilter?: ConsultationStatus | undefined;
}) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const sendConfirmation = useServerFn(emailConsultationConfirmation);
  const [filter, setFilter] = useState<"all" | ConsultationStatus>(initialFilter ?? "all");
  const [mode, setMode] = useState<Record<string, ConsultationMode>>({});
  const [when, setWhen] = useState<Record<string, string>>({});
  const [details, setDetails] = useState<Record<string, string>>({});
  const query = useQuery({
    queryKey: ["consultation-requests", "staff"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("consultation_requests")
        .select(
          "id, contact_name, email, phone, whatsapp_updates_opt_in, organisation_type, message, status, created_at, preferred_mode, preferred_details, assigned_to, claimed_at, accepted_mode, scheduled_at, meeting_details, completed_at, requester_user_id",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      const ids = [...new Set((data ?? []).flatMap((r) => (r.assigned_to ? [r.assigned_to] : [])))];
      const names = ids.length
        ? await supabase.rpc("get_sender_names", { _ids: ids })
        : { data: [], error: null };
      if (names.error) throw names.error;
      const people = new Map(
        (names.data ?? []).map((person) => [person.id, person.full_name ?? "VITO clinician"]),
      );
      return { rows: data ?? [], people };
    },
    staleTime: 10_000,
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["consultation-requests"] });
    void qc.invalidateQueries({ queryKey: ["notifications"] });
  };
  const remindManualWhatsApp = (id: string) => {
    const request = rows.find((item) => item.id === id);
    if (request?.whatsapp_updates_opt_in && request.phone) {
      toast.info("WhatsApp update is ready on the request card. Open it and tap Send in WhatsApp.");
    }
  };
  useEffect(() => {
    const channel = supabase.channel(`consultations-staff-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "consultation_requests" }, () => {
        void qc.invalidateQueries({ queryKey: ["consultation-requests"] });
        void qc.invalidateQueries({ queryKey: ["dashboard", userId] });
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [qc, userId]);
  useEffect(() => {
    if (!focusRequestId || query.isLoading) return;
    window.setTimeout(
      () =>
        document
          .getElementById(`consultation-${focusRequestId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      80,
    );
  }, [focusRequestId, query.isLoading, query.data]);
  const rows = query.data?.rows ?? [];
  const visible = filter === "all" ? rows : rows.filter((row) => row.status === filter);
  const counts = {
    open: rows.filter((row) => row.status === "new").length,
    active: rows.filter((row) => row.status === "in_progress" || row.status === "confirmed").length,
    successful: rows.filter((row) => row.status === "completed").length,
    closed: rows.filter((row) => row.status === "closed").length,
  };

  async function claim(id: string) {
    const { data, error } = await supabase.rpc("claim_consultation_request", { _id: id });
    if (error || !data)
      return void toast.error(
        error?.message ?? "Another staff member has already claimed this request.",
      );
    toast.success("Consultation assigned to you. Other clinicians can no longer work on it.");
    refresh();
    remindManualWhatsApp(id);
  }
  async function confirm(row: (typeof rows)[number]) {
    const accepted =
      mode[row.id] ??
      (row.accepted_mode as ConsultationMode | null) ??
      (row.preferred_mode as ConsultationMode);
    const scheduled = when[row.id] ?? localDateTime(row.scheduled_at);
    const typed = (details[row.id] ?? row.meeting_details ?? "").trim();
    if (!scheduled || !typed)
      return void toast.error("Add the confirmed date/time and meeting details first.");
    const detail = accepted === "google_meet" ? googleMeetLink(typed) : typed;
    if (!detail)
      return void toast.error(
        "Paste the Google Meet link, for example https://meet.google.com/abc-defg-hij.",
      );
    const { error } = await supabase.rpc("confirm_consultation_meeting", {
      _id: row.id,
      _accepted_mode: accepted,
      _scheduled_at: new Date(scheduled).toISOString(),
      _meeting_details: detail,
    });
    if (error) return void toast.error(error.message);
    try {
      const delivery = await sendConfirmation({ data: { id: row.id } });
      if (delivery.status === "sent") {
        toast.success("Meeting confirmed and emailed to the requester.");
      } else if (delivery.status === "skipped") {
        toast.warning(
          "Meeting confirmed in the workspace; email was skipped because Gmail SMTP is not configured. The requester can still see the details in their dashboard.",
        );
      } else {
        toast.error(
          "Meeting confirmed in the workspace, but email delivery failed. Check the delivery log; the requester can still see the details in their dashboard.",
        );
      }
    } catch {
      toast.error(
        "Meeting confirmed in the workspace, but the email attempt failed unexpectedly. The requester can still see the details in their dashboard.",
      );
    }
    remindManualWhatsApp(row.id);
    refresh();
  }
  async function finish(id: string) {
    const { error } = await supabase.rpc("complete_consultation_request", { _id: id });
    if (error) return void toast.error(error.message);
    toast.success("Consultation recorded as successfully completed.");
    refresh();
    remindManualWhatsApp(id);
  }
  async function close(id: string) {
    const { error } = await supabase.rpc("close_consultation_request", { _id: id });
    if (error) return void toast.error(error.message);
    toast.success("Request closed.");
    refresh();
    remindManualWhatsApp(id);
  }
  async function messageRequester(requestId: string) {
    const { data, error } = await supabase.rpc("open_consultation_conversation", { _id: requestId });
    if (error || !data)
      return void toast.error(error?.message ?? "Could not open the consultation conversation.");
    await navigate({ to: "/messages", search: { conversation: data, box: "workspace" } });
  }

  if (query.isLoading)
    return <p className="text-sm text-muted-foreground">Loading consultation requests…</p>;
  if (query.error)
    return (
      <div
        role="alert"
        className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive"
      >
        Consultation requests could not be loaded.{" "}
        <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
          Retry
        </Button>
      </div>
    );
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Metric label="New · unclaimed" value={counts.open} />
        <Metric label="In progress" value={rows.filter((row) => row.status === "in_progress").length} />
        <Metric label="Confirmed" value={rows.filter((row) => row.status === "confirmed").length} />
        <Metric label="Successful" value={counts.successful} />
        <Metric label="Closed" value={counts.closed} />
      </div>
      <div className="flex flex-wrap gap-2" aria-label="Filter consultation requests">
        {(["all", "new", "in_progress", "confirmed", "completed", "closed"] as const).map(
          (value) => (
            <Button
              key={value}
              size="sm"
              variant={filter === value ? "default" : "outline"}
              onClick={() => setFilter(value)}
            >
              {value === "all"
                ? `All (${rows.length})`
                : `${statusLabel[value]} (${rows.filter((r) => r.status === value).length})`}
            </Button>
          ),
        )}
      </div>
      {!visible.length ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No {filter === "all" ? "consultation" : statusLabel[filter].toLowerCase()} requests.
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((row) => {
            const isMine = row.assigned_to === userId;
            const isNew = row.status === "new";
            const active = row.status === "in_progress" || row.status === "confirmed";
            const Icon = modeIcon(row.accepted_mode ?? row.preferred_mode);
            const whatsappLink = row.phone && row.whatsapp_updates_opt_in
              ? consultationWhatsAppLink({
                  contactName: row.contact_name,
                  phone: row.phone,
                  clinicianName: row.assigned_to ? (query.data?.people.get(row.assigned_to) ?? "VITO clinician") : "VITO clinician",
                  status: row.status,
                  acceptedMode: row.accepted_mode,
                  scheduledAt: row.scheduled_at,
                  meetingDetails: row.meeting_details,
                })
              : null;
            return (
              <li
                id={`consultation-${row.id}`}
                key={row.id}
                className={`rounded-2xl border bg-card p-4 shadow-sm sm:p-5 ${focusRequestId === row.id ? "ring-2 ring-primary" : ""}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold">{row.contact_name}</h3>
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
                        {consultationStatusLabel(row.status, true)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {row.organisation_type} · {new Date(row.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {row.requester_user_id && isMine && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void messageRequester(row.id)}
                      >
                        Message requester
                      </Button>
                    )}
                    {isMine && whatsappLink && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={whatsappLink} target="_blank" rel="noreferrer">
                          <MessageCircle className="mr-1 size-4" /> Prepare WhatsApp message
                        </a>
                      </Button>
                    )}
                    {isNew && (
                      <Button size="sm" onClick={() => void claim(row.id)}>
                        Claim & work on request
                      </Button>
                    )}
                  </div>
                </div>
                <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <p>
                      <a className="text-primary underline" href={`mailto:${row.email}`}>
                        {row.email}
                      </a>
                    </p>
                    {row.phone && (
                      <p>
                        <a className="text-primary underline" href={`tel:${row.phone}`}>
                          {row.phone}
                        </a>
                      </p>
                    )}
                  </div>
                  <div className="rounded-xl bg-secondary/50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Requested meeting
                    </p>
                    <p className="mt-1 font-semibold">{modeLabel(row.preferred_mode)}</p>
                    {row.preferred_details && (
                      <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                        {row.preferred_details}
                      </p>
                    )}
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm">{row.message}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-1 font-semibold ${row.assigned_to ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>
                    {row.assigned_to
                      ? `Assigned to ${row.assigned_to === userId ? "you" : (query.data?.people.get(row.assigned_to) ?? "a VITO clinician")}`
                      : "Awaiting clinician assignment"}
                  </span>
                  {row.claimed_at && <span className="text-muted-foreground">Claimed {new Date(row.claimed_at).toLocaleString()}</span>}
                </div>
                {row.accepted_mode && (
                  <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold">
                      <Icon className="size-4 text-primary" /> Confirmed:{" "}
                      {modeLabel(row.accepted_mode)}
                    </p>
                    {row.scheduled_at && (
                      <p className="mt-1">{new Date(row.scheduled_at).toLocaleString()}</p>
                    )}
                    {row.meeting_details && (
                      <p className="mt-1 text-muted-foreground">
                        <MeetingDetails mode={row.accepted_mode} value={row.meeting_details} />
                      </p>
                    )}
                  </div>
                )}
                {isMine && active && (
                  <div className="mt-4 space-y-3 rounded-xl border p-3">
                    <p className="text-sm font-semibold">Confirm the meeting with the requester</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor={`accepted-${row.id}`}>Accepted mode</Label>
                        <select
                          id={`accepted-${row.id}`}
                          className={`${selectClass} mt-1`}
                          value={mode[row.id] ?? row.accepted_mode ?? row.preferred_mode}
                          onChange={(event) =>
                            setMode({ ...mode, [row.id]: event.target.value as ConsultationMode })
                          }
                        >
                          {MODES.map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                        {(mode[row.id] ?? row.accepted_mode ?? row.preferred_mode) ===
                          "google_meet" && (
                          <p className="mt-2 text-sm text-muted-foreground">
                            <a
                              className="font-medium text-primary underline"
                              href="https://meet.google.com/new"
                              target="_blank"
                              rel="noreferrer"
                            >
                              Create a Google Meet link
                            </a>
                            , then copy it and paste it below.
                          </p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor={`scheduled-${row.id}`}>Confirmed date & time</Label>
                        <Input
                          id={`scheduled-${row.id}`}
                          type="datetime-local"
                          className="mt-1"
                          value={when[row.id] ?? localDateTime(row.scheduled_at)}
                          onChange={(event) => setWhen({ ...when, [row.id]: event.target.value })}
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor={`details-${row.id}`}>
                        {(mode[row.id] ?? row.accepted_mode ?? row.preferred_mode) === "physical"
                          ? "Clinic / meeting location"
                          : (mode[row.id] ?? row.accepted_mode ?? row.preferred_mode) ===
                              "google_meet"
                            ? "Google Meet link"
                            : (mode[row.id] ?? row.accepted_mode ?? row.preferred_mode) ===
                                "whatsapp_call"
                              ? "WhatsApp number to share"
                              : "Phone number for the call"}
                      </Label>
                      {((mode[row.id] ?? row.accepted_mode ?? row.preferred_mode) === "phone" ||
                        (mode[row.id] ?? row.accepted_mode ?? row.preferred_mode) ===
                          "whatsapp_call") ? (
                        <CountryPhoneInput
                          id={`details-${row.id}`}
                          className="mt-1"
                          value={details[row.id] ?? row.meeting_details ?? ""}
                          onChange={(value) => setDetails({ ...details, [row.id]: value })}
                        />
                      ) : (
                        <Input
                          id={`details-${row.id}`}
                          maxLength={500}
                          className="mt-1"
                          placeholder={
                            (mode[row.id] ?? row.accepted_mode ?? row.preferred_mode) ===
                            "google_meet"
                              ? "https://meet.google.com/abc-defg-hij"
                              : "Add the confirmed location or contact details"
                          }
                          value={details[row.id] ?? row.meeting_details ?? ""}
                          onChange={(event) =>
                            setDetails({ ...details, [row.id]: event.target.value })
                          }
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => void confirm(row)}>
                        Confirm meeting & notify requester
                      </Button>
                      {row.status === "confirmed" && (
                        <Button size="sm" variant="outline" onClick={() => void finish(row.id)}>
                          <CheckCircle2 className="mr-1 size-4" />
                          Mark successful
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => void close(row.id)}>
                        Close request
                      </Button>
                    </div>
                  </div>
                )}
                {row.status === "confirmed" && !isMine && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Only the assigned clinician can update this confirmed consultation.
                  </p>
                )}
                {row.status === "completed" && row.completed_at && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Completed {new Date(row.completed_at).toLocaleString()}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-black text-primary">{value}</p>
    </div>
  );
}

export function useAthleteConsultations(userId: string) {
  return useQuery({
    queryKey: ["consultation-requests", "athlete", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("consultation_requests")
        .select(
          "id, contact_name, email, phone, whatsapp_updates_opt_in, organisation_type, message, status, created_at, preferred_mode, preferred_details, accepted_mode, scheduled_at, meeting_details, completed_at, assigned_to, claimed_at",
        )
        .eq("requester_user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      const ids = [...new Set((data ?? []).flatMap((row) => row.assigned_to ? [row.assigned_to] : []))];
      const names = ids.length ? await supabase.rpc("get_sender_names", { _ids: ids }) : { data: [], error: null };
      if (names.error) throw names.error;
      return { rows: data ?? [], people: new Map((names.data ?? []).map((person) => [person.id, person.full_name ?? "VITO clinician"])) };
    },
  });
}

export function AthleteConsultations({ user, contactName }: { user: User; contactName: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [preferredMode, setPreferredMode] = useState<ConsultationMode>("physical");
  const [phone, setPhone] = useState("");
  const [whatsappUpdatesOptIn, setWhatsappUpdatesOptIn] = useState(false);
  const [preferredDetails, setPreferredDetails] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const query = useAthleteConsultations(user.id);
  useEffect(() => {
    const channel = supabase.channel(`consultations-requester-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "consultation_requests", filter: `requester_user_id=eq.${user.id}` }, () => {
        void qc.invalidateQueries({ queryKey: ["consultation-requests", "athlete", user.id] });
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [qc, user.id]);
  const focusedId = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("consultation");
  useEffect(() => {
    if (!focusedId || query.isLoading) return;
    window.setTimeout(() => document.getElementById(`athlete-consultation-${focusedId}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  }, [focusedId, query.isLoading, query.data]);
  async function messageClinician(requestId: string) {
    const { data, error } = await supabase.rpc("open_consultation_conversation", { _id: requestId });
    if (error || !data) return void toast.error(error?.message ?? "The consultation conversation could not be opened.");
    await navigate({ to: "/messages", search: { conversation: data, box: "workspace" } });
  }
  async function submit() {
    if (message.trim().length < 10)
      return void toast.error("Please describe what you need (at least 10 characters).");
    if ((preferredMode === "phone" || preferredMode === "whatsapp_call") && !phone.trim())
      return void toast.error(
        "Add the number where VITO can reach you for the selected call mode.",
      );
    if (whatsappUpdatesOptIn && !phone.trim())
      return void toast.error("Add a WhatsApp number before opting in to consultation updates.");
    if (preferredMode === "physical" && !preferredDetails.trim())
      return void toast.error("Add a preferred location or access details.");
    setBusy(true);
    try {
      const { error } = await supabase.from("consultation_requests").insert({
        requester_user_id: user.id,
        contact_name: contactName || user.email || "Athlete",
        email: user.email ?? "",
        phone: phone.trim() || null,
        whatsapp_updates_opt_in: whatsappUpdatesOptIn,
        organisation_type: "individual",
        message: message.trim(),
        preferred_mode: preferredMode,
        preferred_details: preferredDetails.trim() || null,
      });
      if (error) return void toast.error(error.message);
      toast.success("Consultation request sent to the VITO team.");
      setMessage("");
      setPhone("");
      setWhatsappUpdatesOptIn(false);
      setPreferredDetails("");
      setPreferredMode("physical");
      setShowForm(false);
      void qc.invalidateQueries({ queryKey: ["consultation-requests", "athlete", user.id] });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Your consultation request could not be sent.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Consultation requests</h3>
          <p className="text-sm text-muted-foreground">
            Track your request and view confirmed meeting details here.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm((value) => !value)}>
          {showForm ? "Cancel" : "Request a consultation"}
        </Button>
      </div>
      {showForm && (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="athlete-consult-mode">Preferred meeting mode</Label>
              <select
                id="athlete-consult-mode"
                className={`${selectClass} mt-1`}
                value={preferredMode}
                onChange={(event) => setPreferredMode(event.target.value as ConsultationMode)}
              >
                {MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="athlete-consult-phone">
                Phone / WhatsApp number
                {(preferredMode === "phone" || preferredMode === "whatsapp_call") && " *"}
              </Label>
              <CountryPhoneInput
                id="athlete-consult-phone"
                value={phone}
                onChange={setPhone}
              />
            </div>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={whatsappUpdatesOptIn}
              onChange={(event) => setWhatsappUpdatesOptIn(event.target.checked)}
              className="mt-1"
            />
            <span>I agree to receive consultation status and meeting updates on WhatsApp at this number.</span>
          </label>
          <div>
            <Label htmlFor="athlete-consult-details">
              {preferredMode === "physical"
                ? "Preferred location or access details"
                : preferredMode === "google_meet"
                  ? "Google Meet preferences (optional)"
                  : "Best number or contact details (optional)"}
            </Label>
            <Input
              id="athlete-consult-details"
              className="mt-1"
              value={preferredDetails}
              onChange={(event) => setPreferredDetails(event.target.value)}
              maxLength={500}
            />
          </div>
          <div>
            <Label htmlFor="athlete-consult-message">How can we help?</Label>
            <Textarea
              id="athlete-consult-message"
              className="mt-1"
              rows={3}
              maxLength={2000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </div>
          <Button onClick={() => void submit()} disabled={busy}>
            {busy ? "Sending…" : "Send consultation request"}
          </Button>
        </div>
      )}
      {query.isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 p-4 text-sm"
        >
          <span>
            Your consultation history could not be loaded. You can still submit a request; retry to
            see past requests.
          </span>
          <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
            Retry loading
          </Button>
        </div>
      ) : query.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading your consultations…</p>
      ) : query.data?.rows.length ? (
        <ul className="space-y-3">
          {query.data.rows.map((row) => {
            const Icon = modeIcon(row.accepted_mode ?? row.preferred_mode);
            return (
              <li id={`athlete-consultation-${row.id}`} key={row.id} className={`rounded-xl border bg-card p-4 ${focusedId === row.id ? "ring-2 ring-primary" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">VITO consultation</p>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
                    {consultationStatusLabel(row.status, true)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Requested {new Date(row.created_at).toLocaleString()} · Preferred:{" "}
                  {modeLabel(row.preferred_mode)}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm">{row.message}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary/50 px-3 py-2 text-xs">
                  <span className="font-semibold">{row.assigned_to ? `Clinician · ${query.data?.people.get(row.assigned_to) ?? "VITO clinician"}` : "Waiting for a VITO clinician to claim your request"}</span>
                  {row.claimed_at && <span className="text-muted-foreground">Claimed {new Date(row.claimed_at).toLocaleString()}</span>}
                </div>
                {row.assigned_to && row.status !== "closed" && (
                  <Button size="sm" variant="outline" className="mt-3" onClick={() => void messageClinician(row.id)}>
                    <MessageCircle className="mr-1 size-4" /> Message your clinician
                  </Button>
                )}
                {row.accepted_mode && (
                  <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold">
                      <Icon className="size-4 text-primary" />
                      {modeLabel(row.accepted_mode)} confirmed
                    </p>
                    {row.scheduled_at && (
                      <p className="mt-1 flex items-center gap-2">
                        <CalendarClock className="size-4" />
                        {new Date(row.scheduled_at).toLocaleString()}
                      </p>
                    )}
                    {row.meeting_details && (
                      <p className="mt-1">
                        <MeetingDetails mode={row.accepted_mode} value={row.meeting_details} />
                      </p>
                    )}
                  </div>
                )}
                {row.status === "completed" && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-green-700">
                    <CheckCircle2 className="size-4" />
                    Marked successful by your clinician
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
          <ClipboardList className="mb-2 size-5 text-primary" />
          No VITO consultation requests yet.
        </div>
      )}
    </section>
  );
}
