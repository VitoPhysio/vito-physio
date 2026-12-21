import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SimpleForm, clean, type Field } from "@/components/vito/SimpleForm";
import { Compose } from "@/components/vito/Communications";
import { PhotoAvatar, fileToPhotoPath } from "@/components/vito/Photo";
import logo from "@/assets/vito-logo.png";
import { WorkspaceMenus } from "@/components/vito/WorkspaceMenus";
import { CaseRecordEdit } from "@/components/vito/CaseRecordEdit";
import { CASE_STATUSES, groupCases, type CaseSort } from "@/lib/case-organisation";
import { CASE_OPENING_FIELDS, type EditableCaseTable } from "@/lib/case-editing";

export const Route = createFileRoute("/_authenticated/cases")({
  head: () => ({ meta: [{ title: "Case workspace — VITO Physio" }, { name: "description", content: "VITO Physio clinical case assessment, rehabilitation and recovery management." }, { property: "og:title", content: "Case workspace — VITO Physio" }, { property: "og:description", content: "Manage authorized athlete injury cases and clinical care." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("is_vito_staff", { _user_id: context.user.id });
    if (!data) throw redirect({ to: "/dashboard" });
  },
  component: CasesPage,
});

type Step = "schools" | "athletes" | "open" | "manage";
const STEPS: { v: Step; l: string }[] = [
  { v: "schools", l: "1. Schools" },
  { v: "athletes", l: "2. Athletes" },
  { v: "open", l: "3. Open a case" },
  { v: "manage", l: "4. Manage a case" },
];

function useRegistry() {
  return useQuery({
    queryKey: ["registry"],
    queryFn: async () => {
      const [s, a] = await Promise.all([
        supabase.from("schools").select("*").order("name"),
        supabase.from("athletes").select("*, schools(name, school_code)").order("surname"),
      ]);
      if (s.error) throw s.error;
      if (a.error) throw a.error;
      return { schools: s.data, athletes: a.data };
    },
  });
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 py-3">
      <h2 className="mb-4 text-lg font-bold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function CasesPage() {
  const [step, setStep] = useState<Step>("manage");
  const { user } = Route.useRouteContext();
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card print:hidden">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-lg font-bold text-primary">Clinician case workspace</h1>
          <Button asChild variant="outline"><Link to="/dashboard">Return to dashboard</Link></Button>
        </div>
        <div className="mx-auto max-w-6xl px-5 pb-2"><WorkspaceMenus value={step} onSelect={(value) => setStep(value as Step)} menus={[
          { label: "Registry", items: [{ label: "Schools, academies & clubs", value: "schools" }, { label: "Athletes", value: "athletes" }] },
          { label: "Cases", items: [{ label: "Browse & manage cases", value: "manage" }, { label: "Open a case", value: "open" }] },
        ]} /></div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-6">
        {step === "schools" && <SchoolsStep userId={user.id} />}
        {step === "athletes" && <AthletesStep userId={user.id} />}
        {step === "open" && <OpenCaseStep userId={user.id} onOpened={() => setStep("manage")} />}
        {step === "manage" && <ManageStep userId={user.id} />}
      </main>
    </div>
  );
}

/* ---------- Step 1: Schools ---------- */
function SchoolsStep({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data } = useRegistry();
  const [q, setQ] = useState("");
  const fields: Field[] = [
    { name: "name", label: "Name", required: true },
    { name: "school_type", label: "Type", type: "select", required: true, options: [
      { value: "school", label: "School" }, { value: "academy", label: "Academy" }, { value: "club", label: "Club" }] },
    { name: "location", label: "Location" },
    { name: "contact_phone", label: "Contact phone", type: "tel" },
    { name: "intake_notes", label: "Notes", type: "textarea" },
  ];
  const list = (data?.schools ?? []).filter((s) => `${s.name} ${s.school_code} ${s.location ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Panel title="Register a school, academy or club">
        <SimpleForm fields={fields} submitLabel="Register" initial={{ school_type: "school" }} onSubmit={async (v) => {
          const { data: row, error } = await supabase.from("schools").insert({ ...(clean(v) as { name: string }), created_by: userId }).select("school_code").single();
          if (error) { toast.error(error.message); throw error; }
          toast.success(`Registered with ID ${row.school_code}`);
          qc.invalidateQueries({ queryKey: ["registry"] });
        }} />
      </Panel>
      <Input placeholder="Search by name, ID or location" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid gap-4 md:grid-cols-3">
        {(["school", "academy", "club"] as const).map((t) => (
          <Panel key={t} title={`${(t[0] ?? "").toUpperCase() + t.slice(1)}s registry`}>
            <ul className="space-y-2">
              {list.filter((s) => s.school_type === t).map((s) => (
                <li key={s.id} className="rounded-lg border p-3 text-sm">
                  <p className="font-semibold text-foreground">{s.name}</p>
                  <p className="text-xs text-primary">{s.school_code}</p>
                  {s.location && <p className="text-xs text-muted-foreground">{s.location}</p>}
                  {s.self_registered && <span className="mt-1 inline-block rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">Self-registered</span>}
                </li>
              ))}
              {!list.some((s) => s.school_type === t) && <li className="text-sm text-muted-foreground">None yet.</li>}
            </ul>
          </Panel>
        ))}
      </div>
    </>
  );
}

/* ---------- Step 2: Athletes ---------- */
function AthletesStep({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data } = useRegistry();
  const [q, setQ] = useState("");
  const fields: Field[] = [
    { name: "first_name", label: "First name", required: true },
    { name: "surname", label: "Surname", required: true },
    { name: "sport", label: "Sport" },
    { name: "date_of_birth", label: "Date of birth", type: "date" },
    { name: "gender", label: "Gender", type: "select", options: [{ value: "male", label: "Male" }, { value: "female", label: "Female" }] },
    { name: "phone", label: "Phone", type: "tel" },
    { name: "school_id", label: "School / academy / club (leave empty if independent)", type: "select",
      options: (data?.schools ?? []).map((s) => ({ value: s.id, label: `${s.name} (${s.school_type})` })) },
  ];
  const list = (data?.athletes ?? []).filter((a) =>
    `${a.first_name} ${a.surname} ${a.athlete_code} ${a.sport ?? ""} ${a.schools?.name ?? "independent"}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <Panel title="Register an athlete">
        <SimpleForm fields={fields} submitLabel="Register athlete" onSubmit={async (v) => {
          const { data: row, error } = await supabase.from("athletes").insert({ ...(clean(v) as { first_name: string; surname: string }), created_by: userId }).select("athlete_code").single();
          if (error) { toast.error(error.message); throw error; }
          toast.success(`Athlete registered with ID ${row.athlete_code}`);
          qc.invalidateQueries({ queryKey: ["registry"] });
        }} />
      </Panel>
      <Panel title="Athletes">
        <Input className="mb-3" placeholder="Search by name, ID, school or sport" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-muted-foreground">
              <tr><th className="p-2">ID</th><th className="p-2">Photo</th><th className="p-2">Name</th><th className="p-2">Sport</th><th className="p-2">School</th></tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="p-2 text-primary">{a.athlete_code}</td>
                  <td className="p-2"><label className="cursor-pointer" title="Change photo"><PhotoAvatar path={a.photo_path} name={`${a.first_name} ${a.surname}`} /><input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const path = await fileToPhotoPath(f); const { error } = await supabase.from("athletes").update({ photo_path: path }).eq("id", a.id); if (error) throw error; toast.success("Photo updated"); qc.invalidateQueries(); } catch (err) { toast.error(err instanceof Error ? err.message : "Upload failed"); } }} /></label></td>
                  <td className="p-2 font-medium">{a.first_name} {a.surname}</td>
                  <td className="p-2">{a.sport ?? "—"}</td>
                  <td className="p-2">{a.schools?.name ?? "Independent"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <p className="p-2 text-sm text-muted-foreground">No athletes found.</p>}
        </div>
      </Panel>
    </>
  );
}

/* ---------- Step 3: Open a case ---------- */
function OpenCaseStep({ userId, onOpened }: { userId: string; onOpened: () => void }) {
  const qc = useQueryClient();
  const { data } = useRegistry();
  const [q, setQ] = useState("");
  const [athleteId, setAthleteId] = useState("");
  const matches = (data?.athletes ?? []).filter((a) => `${a.first_name} ${a.surname} ${a.athlete_code}`.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  const selected = data?.athletes.find((a) => a.id === athleteId);
  const fields = CASE_OPENING_FIELDS;
  return (
    <Panel title="Open a new injury case">
      <Input placeholder="Search athlete by name or ID" value={q} onChange={(e) => setQ(e.target.value)} />
      {q && !selected && (
        <ul className="mt-2 space-y-1">
          {matches.map((a) => (
            <li key={a.id}><Button variant="outline" className="w-full justify-start" onClick={() => setAthleteId(a.id)}>{a.first_name} {a.surname} · {a.athlete_code}</Button></li>
          ))}
          {!matches.length && <li className="text-sm text-muted-foreground">No athlete found — register them in step 2.</li>}
        </ul>
      )}
      {selected && (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-secondary p-3 text-sm">
            <span><b>{selected.first_name} {selected.surname}</b> · {selected.athlete_code}</span>
            <Button size="sm" variant="outline" onClick={() => setAthleteId("")}>Change</Button>
          </div>
          <SimpleForm fields={fields} submitLabel="Open case" onSubmit={async (v) => {
            const payload = {
              ...clean(v, ["pain_score", "days_lost"]),
              is_recurrence: v["is_recurrence"] ? v["is_recurrence"] === "true" : null,
              athlete_id: selected.id,
              created_by: userId,
            } as TablesInsert<"injuries">;
            const { data: row, error } = await supabase.from("injuries")
              .insert(payload)
              .select("injury_code").single();
            if (error) { toast.error(error.message); throw error; }
            toast.success(`Case ${row.injury_code} opened`);
            qc.invalidateQueries({ queryKey: ["cases"] });
            onOpened();
          }} />
        </div>
      )}
    </Panel>
  );
}

/* ---------- Step 4: Manage a case ---------- */
type Sub = "opening" | "assessment" | "rehab" | "exercises" | "followup" | "recovery" | "referrals" | "documents" | "record";
const SUBS: { v: Sub; l: string }[] = [
  { v: "assessment", l: "Assessment" }, { v: "rehab", l: "Rehab plan" }, { v: "exercises", l: "Exercises" },
  { v: "followup", l: "Follow-up review" }, { v: "recovery", l: "Recovery status" }, { v: "referrals", l: "Referrals & appointments" },
  { v: "documents", l: "Documents" }, { v: "record", l: "Full record" },
];

function ManageStep({ userId }: { userId: string }) {
  const [q, setQ] = useState("");
  const [caseId, setCaseId] = useState("");
  const [sort, setSort] = useState<CaseSort>("newest");
  const [sub, setSub] = useState<Sub>("assessment");
  const { data: cases } = useQuery({
    queryKey: ["cases"],
    queryFn: async () => {
      const { data, error } = await supabase.from("injuries")
        .select("*, athletes(id, first_name, surname, athlete_code, photo_path, sport, school_id, schools(name))")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const filtered = useMemo(() => (cases ?? []).filter((c) =>
    `${c.injury_code} ${c.body_region} ${c.status} ${c.athletes?.first_name} ${c.athletes?.surname} ${c.athletes?.athlete_code} ${c.athletes?.schools?.name ?? ""}`
      .toLowerCase().includes(q.toLowerCase())), [cases, q]);
  const grouped = groupCases(filtered, sort);
  const current = cases?.find((c) => c.id === caseId);

  if (!current) {
    return (
      <Panel title="Cases by status">
        <label className="flex items-center gap-3 text-sm font-medium">Arrange cases<select aria-label="Arrange cases" value={sort} onChange={(event) => setSort(event.target.value as CaseSort)} className="rounded-md border border-input bg-background px-3 py-2"><option value="newest">Newest first</option><option value="alphabetical">Athlete name A–Z</option></select></label>
        <Input placeholder="Search by case ID, athlete name/ID, body region, school or status" value={q} onChange={(e) => setQ(e.target.value)} />
        {grouped.map((group) => <details key={group.status} open className="border-b border-border py-3">
          <summary className="cursor-pointer text-sm font-semibold capitalize">{group.status} ({group.cases.length})</summary>
          <ul className="mt-3 space-y-2">
          {group.cases.map((c) => (
            <li key={c.id}>
              <Button variant="outline" onClick={() => { setCaseId(c.id); setSub("opening"); }} className="block h-auto w-full whitespace-normal p-3 text-left text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-primary">{c.injury_code}</span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{c.status}</span>
                </div>
                <p className="flex items-center gap-2 text-foreground"><PhotoAvatar path={c.athletes?.photo_path} name={`${c.athletes?.first_name} ${c.athletes?.surname}`} className="size-7" />{c.athletes?.first_name} {c.athletes?.surname} · {c.body_region}</p>
                <p className="text-xs text-muted-foreground">{c.athletes?.athlete_code} · {c.athletes?.schools?.name ?? "Independent"}</p>
              </Button>
            </li>
          ))}
          </ul>
        </details>)}
        {!filtered.length && <p className="text-sm text-muted-foreground">No cases found.</p>}
      </Panel>
    );
  }

  const ctx = { userId, injuryId: current.id, athleteId: current.athlete_id };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 rounded-2xl bg-brand-gradient p-4 text-primary-foreground sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex items-center gap-3">
          <PhotoAvatar path={current.athletes?.photo_path} name={`${current.athletes?.first_name} ${current.athletes?.surname}`} className="size-14 border-2 border-card" />
          <div>
          <p className="text-sm opacity-80">{current.injury_code} · {current.status}</p>
          <p className="text-lg font-bold">{current.athletes?.first_name} {current.athletes?.surname} — {current.body_region}</p>
          </div>
        </div>
        <Button variant="secondary" onClick={() => setCaseId("")}>Choose another case</Button>
      </div>
      <WorkspaceMenus value={sub} onSelect={(value) => setSub(value as Sub)} menus={[
        { label: "Case information", items: [{ label: "Opening information", value: "opening" }, { label: "Assessment", value: "assessment" }, { label: "Full record", value: "record" }] },
        { label: "Treatment & recovery", items: SUBS.filter((s) => ["rehab", "exercises", "followup", "recovery"].includes(s.v)).map((s) => ({ label: s.l, value: s.v })) },
        { label: "Coordination", items: SUBS.filter((s) => ["referrals", "documents"].includes(s.v)).map((s) => ({ label: s.l, value: s.v })) },
      ]} />
      {sub === "opening" && <Panel title="Case opening information"><div className="flex justify-end"><CaseRecordEdit table="injuries" row={current} injuryId={current.id} /></div>{CASE_OPENING_FIELDS.map((field) => <Row key={field.name} label={field.label} value={current[field.name as keyof typeof current]} />)}</Panel>}
      {sub === "assessment" && <AssessmentSub {...ctx} />}
      {sub === "rehab" && <RehabSub {...ctx} />}
      {sub === "exercises" && <ExercisesSub {...ctx} />}
      {sub === "followup" && <FollowUpSub {...ctx} />}
      {sub === "recovery" && <RecoverySub {...ctx} />}
      {sub === "referrals" && <ReferralsSub {...ctx} />}
      {sub === "documents" && <DocumentsSub {...ctx} />}
      {sub === "record" && <RecordSub {...ctx} schoolId={current.athletes?.school_id ?? null} caseCode={current.injury_code} />}
    </div>
  );
}

type Ctx = { userId: string; injuryId: string; athleteId: string };

function useCaseRecord(injuryId: string) {
  return useQuery({
    queryKey: ["case-record", injuryId],
    queryFn: async () => {
      const by = <T extends string>(t: T) => supabase.from(t as "assessments").select("*").eq("injury_id", injuryId).order("created_at");
      const [inj, asm, rhb, ex, fu, rec, ref, apt, docs, notes] = await Promise.all([
        supabase.from("injuries").select("*, athletes(*, schools(name, school_code))").eq("id", injuryId).single(),
        by("assessments"), supabase.from("rehabilitation_plans").select("*").eq("injury_id", injuryId).order("created_at"),
        supabase.from("exercises").select("*").eq("injury_id", injuryId).order("created_at"),
        supabase.from("follow_ups").select("*").eq("injury_id", injuryId).order("review_date"),
        supabase.from("recovery_updates").select("*").eq("injury_id", injuryId).order("created_at"),
        supabase.from("referrals").select("*").eq("injury_id", injuryId).order("created_at"),
        supabase.from("appointments").select("*").eq("injury_id", injuryId).order("scheduled_at"),
        supabase.from("documents").select("*").eq("injury_id", injuryId).order("created_at"),
        supabase.from("clinical_notes").select("*").eq("injury_id", injuryId).order("created_at"),
      ]);
      return {
        injury: inj.data, assessments: asm.data ?? [], plans: rhb.data ?? [], exercises: ex.data ?? [], followUps: fu.data ?? [],
        recovery: rec.data ?? [], referrals: ref.data ?? [], appointments: apt.data ?? [], documents: docs.data ?? [], notes: notes.data ?? [],
      };
    },
  });
}

function useSaver(injuryId: string) {
  const qc = useQueryClient();
  return async (table: string, row: Record<string, unknown>, msg: string) => {
    const { error } = await supabase.from(table as "follow_ups").insert(row as never);
    if (error) { toast.error(error.message); throw error; }
    toast.success(msg);
    qc.invalidateQueries({ queryKey: ["case-record", injuryId] });
    qc.invalidateQueries({ queryKey: ["cases"] });
  };
}

function History<T extends { id: string }>({ items, render, table, injuryId }: { items: T[]; render: (i: T) => ReactNode; table?: EditableCaseTable; injuryId?: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">Nothing saved yet.</p>;
  return <ul className="space-y-2">{items.map((i) => <li key={i.id} className="rounded-lg border p-3 text-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0">{render(i)}</div>{table && injuryId && <CaseRecordEdit table={table} row={i as unknown as Record<string, unknown>} injuryId={injuryId} />}</div></li>)}</ul>;
}

const ASM_FIELDS: Field[] = [
  { name: "assessment_type", label: "Assessment type", type: "select", options: ["Initial", "Re-assessment", "Return to play", "Pre-season screening"].map((v) => ({ value: v, label: v })) },
  { name: "assessment_date", label: "Date", type: "date" },
  ...[
    ["presenting_complaint", "Presenting complaint"], ["history", "History"], ["mechanism", "Mechanism"], ["symptoms", "Symptoms"],
    ["pain", "Pain"], ["observation", "Observation"], ["range_of_motion", "Range of motion"], ["strength", "Strength"],
    ["balance", "Balance"], ["functional_tests", "Functional tests"], ["sport_specific_findings", "Sport-specific findings"],
    ["red_flags", "Red flags"], ["clinical_impression", "Clinical impression"], ["plan", "Plan"], ["referral_recommendation", "Referral recommendation"],
  ].map(([name, label]) => ({ name: name ?? "", label: label ?? "", type: "textarea" as const })),
  { name: "follow_up_date", label: "Follow-up date", type: "date" },
];

function AssessmentSub({ userId, injuryId, athleteId }: Ctx) {
  const save = useSaver(injuryId);
  const { data } = useCaseRecord(injuryId);
  return (
    <Panel title="Assessment template">
      <SimpleForm fields={ASM_FIELDS} submitLabel="Save assessment" onSubmit={(v) =>
        save("assessments", { ...clean(v), injury_id: injuryId, athlete_id: athleteId, created_by: userId }, "Assessment saved")} />
      <h3 className="mb-2 mt-6 font-semibold">Saved assessments</h3>
      <History table="assessments" injuryId={injuryId} items={data?.assessments ?? []} render={(a) => <><b className="text-primary">{a.assessment_code}</b> · {a.assessment_type ?? "Assessment"} · {a.assessment_date}<p className="text-muted-foreground">{a.clinical_impression}</p></>} />
    </Panel>
  );
}

function RehabSub({ userId, injuryId, athleteId }: Ctx) {
  const save = useSaver(injuryId);
  const { data } = useCaseRecord(injuryId);
  return (
    <Panel title="Rehabilitation plan">
      <SimpleForm submitLabel="Save plan" fields={[
        { name: "phase", label: "Phase", type: "select", options: ["Acute", "Sub-acute", "Strengthening", "Return to sport", "Maintenance"].map((v) => ({ value: v, label: v })) },
        { name: "start_date", label: "Start date", type: "date" },
        { name: "target_return_date", label: "Target return date", type: "date" },
        { name: "goals", label: "Goals", type: "textarea", required: true },
        { name: "notes", label: "Notes", type: "textarea" },
      ]} onSubmit={(v) => save("rehabilitation_plans", { ...clean(v), injury_id: injuryId, athlete_id: athleteId, created_by: userId }, "Rehab plan saved")} />
      <h3 className="mb-2 mt-6 font-semibold">Plans</h3>
      <History table="rehabilitation_plans" injuryId={injuryId} items={data?.plans ?? []} render={(p) => <><b className="text-primary">{p.plan_code}</b> · {p.phase ?? ""} · target {p.target_return_date ?? "—"}<p>{p.goals}</p></>} />
    </Panel>
  );
}

function ExercisesSub({ userId, injuryId, athleteId }: Ctx) {
  const save = useSaver(injuryId);
  const { data } = useCaseRecord(injuryId);
  return (
    <Panel title="Exercises">
      <SimpleForm submitLabel="Add exercise" fields={[
        { name: "name", label: "Exercise", required: true },
        { name: "plan_id", label: "Rehab plan", type: "select", options: (data?.plans ?? []).map((p) => ({ value: p.id, label: p.plan_code })) },
        { name: "sets", label: "Sets" },
        { name: "reps", label: "Reps / duration" },
        { name: "frequency", label: "Frequency" },
        { name: "instructions", label: "Instructions", type: "textarea" },
      ]} onSubmit={(v) => save("exercises", { ...clean(v, ["sets"]), injury_id: injuryId, athlete_id: athleteId, created_by: userId }, "Exercise added")} />
      <h3 className="mb-2 mt-6 font-semibold">Assigned exercises</h3>
      <History table="exercises" injuryId={injuryId} items={data?.exercises ?? []} render={(e) => <><b>{e.name}</b> · {e.sets ?? "—"} sets × {e.reps ?? "—"} · {e.frequency ?? ""}<p className="text-muted-foreground">{e.instructions}</p></>} />
    </Panel>
  );
}

function FollowUpSub({ userId, injuryId, athleteId }: Ctx) {
  const save = useSaver(injuryId);
  const { data } = useCaseRecord(injuryId);
  return (
    <Panel title="Follow-up review">
      <SimpleForm submitLabel="Save review" fields={[
        { name: "review_date", label: "Review date", type: "date", required: true },
        { name: "pain_score", label: "Pain score (0-10)", type: "number" },
        { name: "progress", label: "Progress", type: "textarea" },
        { name: "findings", label: "Findings", type: "textarea" },
        { name: "next_steps", label: "Next steps", type: "textarea" },
      ]} onSubmit={(v) => save("follow_ups", { ...clean(v, ["pain_score"]), injury_id: injuryId, athlete_id: athleteId, created_by: userId }, "Follow-up saved")} />
      <h3 className="mb-2 mt-6 font-semibold">Reviews</h3>
      <History table="follow_ups" injuryId={injuryId} items={data?.followUps ?? []} render={(f) => <><b>{f.review_date}</b> · pain {f.pain_score ?? "—"}/10<p>{f.progress}</p></>} />
    </Panel>
  );
}

const RECOVERY = CASE_STATUSES;

function RecoverySub({ userId, injuryId, athleteId }: Ctx) {
  const qc = useQueryClient();
  const save = useSaver(injuryId);
  const { data } = useCaseRecord(injuryId);
  return (
    <Panel title="Recovery status">
      <SimpleForm submitLabel="Update status" fields={[
        { name: "status", label: "Status", type: "select", required: true, options: RECOVERY.map((v) => ({ value: v, label: v })) },
        { name: "resolved_at", label: "Resolved / cleared date", type: "date" },
        { name: "days_lost", label: "Days lost", type: "number" },
        { name: "notes", label: "Notes", type: "textarea" },
      ]} onSubmit={async (v) => {
        const status = v["status"];
        if (!status) return;
        const injuryUpdate: Record<string, string | number> = { status };
        if (v["resolved_at"]?.trim()) injuryUpdate["resolved_at"] = v["resolved_at"];
        if (v["days_lost"]?.trim()) {
          const daysLost = Number(v["days_lost"]);
          if (!Number.isInteger(daysLost) || daysLost < 0) throw new Error("Enter a valid number of days lost.");
          injuryUpdate["days_lost"] = daysLost;
        }
        await save("recovery_updates", { status, notes: v["notes"]?.trim() || null, injury_id: injuryId, athlete_id: athleteId, created_by: userId }, "Status updated");
        const { error } = await supabase.from("injuries").update(injuryUpdate as never).eq("id", injuryId).select("id").single();
        if (error) { toast.error(error.message); throw error; }
        await Promise.all([qc.invalidateQueries({ queryKey: ["cases"] }), qc.invalidateQueries({ queryKey: ["case-record", injuryId] }), qc.invalidateQueries({ queryKey: ["dashboard"] })]);
      }} />
      <h3 className="mb-2 mt-6 font-semibold">Status history</h3>
      <History table="recovery_updates" injuryId={injuryId} items={data?.recovery ?? []} render={(r) => <><b className="text-primary">{r.status}</b> · {new Date(r.created_at).toLocaleDateString()}<p>{r.notes}</p></>} />
    </Panel>
  );
}

function ReferralsSub({ userId, injuryId, athleteId }: Ctx) {
  const save = useSaver(injuryId);
  const { data } = useCaseRecord(injuryId);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel title="Referrals">
        <SimpleForm submitLabel="Add referral" fields={[
          { name: "referred_to", label: "Referred to", required: true, full: true },
          { name: "reason", label: "Reason", type: "textarea" },
        ]} onSubmit={(v) => save("referrals", { ...clean(v), injury_id: injuryId, athlete_id: athleteId, created_by: userId }, "Referral added")} />
        <div className="mt-4"><History table="referrals" injuryId={injuryId} items={data?.referrals ?? []} render={(r) => <><b className="text-primary">{r.referral_code}</b> · {r.referred_to} · {r.status}<p>{r.reason}</p></>} /></div>
      </Panel>
      <Panel title="Appointments">
        <SimpleForm submitLabel="Schedule" fields={[
          { name: "scheduled_at", label: "Date & time", type: "datetime-local", required: true, full: true },
          { name: "location", label: "Location" },
          { name: "purpose", label: "Purpose" },
        ]} onSubmit={(v) => save("appointments", { ...clean(v), scheduled_at: new Date(v["scheduled_at"] ?? "").toISOString(), injury_id: injuryId, athlete_id: athleteId, created_by: userId }, "Appointment scheduled")} />
        <div className="mt-4"><History table="appointments" injuryId={injuryId} items={data?.appointments ?? []} render={(a) => <><b className="text-primary">{a.appointment_code}</b> · {new Date(a.scheduled_at).toLocaleString()}<p>{a.purpose} {a.location && `@ ${a.location}`}</p></>} /></div>
      </Panel>
    </div>
  );
}

function DocumentsSub({ userId, injuryId, athleteId }: Ctx) {
  const qc = useQueryClient();
  const { data } = useCaseRecord(injuryId);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload() {
    if (!file) { toast.error("Choose a PDF first."); return; }
    if (file.type !== "application/pdf") { toast.error("Only PDF files are allowed."); return; }
    setBusy(true);
    const path = `${athleteId}/${injuryId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const up = await supabase.storage.from("case-documents").upload(path, file, { contentType: "application/pdf" });
    if (up.error) { setBusy(false); { toast.error(up.error.message); return; } }
    const { error } = await supabase.from("documents").insert({ injury_id: injuryId, athlete_id: athleteId, title: title || file.name, storage_path: path, file_size: file.size, created_by: userId });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Document uploaded");
    setFile(null); setTitle("");
    qc.invalidateQueries({ queryKey: ["case-record", injuryId] });
  }

  async function open(path: string) {
    const { data: s, error } = await supabase.storage.from("case-documents").createSignedUrl(path, 300);
    if (error) { toast.error(error.message); return; }
    window.open(s.signedUrl, "_blank");
  }

  return (
    <Panel title="Documents (PDF)">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Input placeholder="Document title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <Button onClick={upload} disabled={busy}>{busy ? "Uploading…" : "Upload PDF"}</Button>
      </div>
      <div className="mt-4">
        <History table="documents" injuryId={injuryId} items={data?.documents ?? []} render={(d) => (
          <div className="flex items-center justify-between gap-2">
            <span><b>{d.title}</b> · {new Date(d.created_at).toLocaleDateString()}</span>
            <Button size="sm" variant="outline" onClick={() => open(d.storage_path)}>Open</Button>
          </div>
        )} />
      </div>
    </Panel>
  );
}

function Row({ label, value }: { label: string; value: unknown }) {
  if (value === null || value === undefined || value === "") return null;
  return <p className="text-sm"><span className="font-semibold text-muted-foreground">{label}: </span>{String(value)}</p>;
}

function RecordSub({ userId, injuryId, athleteId, schoolId, caseCode }: Ctx & { schoolId: string | null; caseCode: string }) {
  const { data } = useCaseRecord(injuryId);
  const [showMsg, setShowMsg] = useState(false);
  if (!data?.injury) return <p className="text-sm text-muted-foreground">Loading record…</p>;
  const { injury } = data;
  const a = injury.athletes;
  const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="break-inside-avoid border-t pt-3"><h3 className="mb-2 font-bold text-primary">{title}</h3>{children}</div>
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row print:hidden">
        <Button onClick={() => window.print()}>Export / print PDF summary</Button>
        <Button variant="outline" onClick={() => setShowMsg((s) => !s)}>Send communication</Button>
      </div>
      {showMsg && <div className="print:hidden"><Compose userId={userId} athleteId={athleteId} schoolId={schoolId} defaultSubject={`Update on case ${caseCode}`} /></div>}
      <article className="space-y-4 rounded-2xl border bg-card p-6 print:border-0 print:p-0">
        <header className="flex items-center gap-3">
          <img src={logo} alt="VITO Physio" className="h-14 w-14" />
          <div>
            <h2 className="text-xl font-extrabold text-primary">VITO Physio — Case summary</h2>
            <p className="text-sm text-muted-foreground">{injury.injury_code} · printed {new Date().toLocaleDateString()}</p>
          </div>
        </header>
        <Section title="Athlete">
          {a?.photo_path && <div className="col-span-full"><PhotoAvatar path={a.photo_path} name={`${a.first_name} ${a.surname}`} className="size-20" /></div>}
          <Row label="Name" value={`${a?.first_name} ${a?.surname}`} /><Row label="Athlete ID" value={a?.athlete_code} />
          <Row label="Sport" value={a?.sport} />
          <Row label="School" value={a?.schools?.name ?? "Independent"} /><Row label="Date of birth" value={a?.date_of_birth} />
        </Section>
        <Section title="Injury">
          <CaseRecordEdit table="injuries" row={injury} injuryId={injuryId} />
          <Row label="Body region" value={injury.body_region} /><Row label="Mechanism" value={injury.mechanism} />
          <Row label="Date" value={injury.injury_date} /><Row label="Pain" value={injury.pain_score != null ? `${injury.pain_score}/10` : null} />
          <Row label="Sport context" value={injury.sport_context} /><Row label="Status" value={injury.status} /><Row label="Notes" value={injury.notes} />
        </Section>
        <Section title="Assessments">
          {data.assessments.map((x) => (
            <div key={x.id} className="mb-3">
              <p className="font-semibold">{x.assessment_code} · {x.assessment_type} · {x.assessment_date}</p>
              {ASM_FIELDS.slice(2).map((f) => <Row key={f.name} label={f.label} value={(x as Record<string, unknown>)[f.name]} />)}
            </div>
          ))}
          {!data.assessments.length && <p className="text-sm text-muted-foreground">None</p>}
        </Section>
        <Section title="Rehabilitation plans">
          {data.plans.map((p) => <div key={p.id} className="mb-2"><p className="font-semibold">{p.plan_code} · {p.phase}</p><Row label="Goals" value={p.goals} /><Row label="Target return" value={p.target_return_date} /><Row label="Notes" value={p.notes} /></div>)}
          {!data.plans.length && <p className="text-sm text-muted-foreground">None</p>}
        </Section>
        <Section title="Exercises">
          {data.exercises.map((e) => <p key={e.id} className="text-sm">• <b>{e.name}</b> — {e.sets ?? "—"} × {e.reps ?? "—"}, {e.frequency ?? ""} {e.instructions && `(${e.instructions})`}</p>)}
          {!data.exercises.length && <p className="text-sm text-muted-foreground">None</p>}
        </Section>
        <Section title="Follow-up reviews">
          {data.followUps.map((f) => <div key={f.id} className="mb-2"><p className="font-semibold">{f.review_date} · pain {f.pain_score ?? "—"}/10</p><Row label="Progress" value={f.progress} /><Row label="Findings" value={f.findings} /><Row label="Next steps" value={f.next_steps} /></div>)}
          {!data.followUps.length && <p className="text-sm text-muted-foreground">None</p>}
        </Section>
        <Section title="Recovery history">
          {data.recovery.map((r) => <p key={r.id} className="text-sm">• {new Date(r.created_at).toLocaleDateString()} — <b>{r.status}</b> {r.notes && `: ${r.notes}`}</p>)}
          {!data.recovery.length && <p className="text-sm text-muted-foreground">None</p>}
        </Section>
        <Section title="Referrals & appointments">
          {data.referrals.map((r) => <p key={r.id} className="text-sm">• {r.referral_code} → {r.referred_to} ({r.status}) {r.reason}</p>)}
          {data.appointments.map((x) => <p key={x.id} className="text-sm">• {x.appointment_code} — {new Date(x.scheduled_at).toLocaleString()} {x.purpose}</p>)}
          {!data.referrals.length && !data.appointments.length && <p className="text-sm text-muted-foreground">None</p>}
        </Section>
        <Section title="Documents on file">
          {data.documents.map((d) => <p key={d.id} className="text-sm">• {d.title}</p>)}
          {!data.documents.length && <p className="text-sm text-muted-foreground">None</p>}
        </Section>
      </article>
    </div>
  );
}
