import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PhotoAvatar } from "@/components/vito/Photo";
import { Compose, Inbox } from "@/components/vito/Communications";
import { AthletePortal } from "@/components/athlete/Portal";
import { CareRequests } from "@/components/vito/CareRequests";
import { ConsultationWorkspace } from "@/components/vito/ConsultationWorkspace";
import { ClinicianInstitutionWorkspace } from "@/components/vito/ClinicianInstitutionWorkspace";
import logo from "@/assets/vito-logo.png";
import { useState } from "react";
import { WorkspaceMenus } from "@/components/vito/WorkspaceMenus";
import { groupCases, type CaseSort } from "@/lib/case-organisation";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Home & care overview — VITO Physio" },
      {
        name: "description",
        content: "Your VITO Physio care overview, recovery and professional sports network.",
      },
      { property: "og:title", content: "Home & care overview — VITO Physio" },
      {
        property: "og:description",
        content: "Health, rehabilitation and connected care within VITO Physio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super admin",
  vito_admin: "VITO admin",
  clinical_professional: "Clinician",
  clinical_supervisor: "Clinical supervisor",
  school_admin: "School admin",
  coach: "Coach",
  athlete: "Athlete",
  parent: "Parent / guardian",
};
const STAFF = ["super_admin", "vito_admin", "clinical_professional", "clinical_supervisor"];

function Dashboard() {
  const { user } = Route.useRouteContext();
  const search = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const [section, setSection] = useState(search.get("section") ?? "overview");
  const initialConsultationStatus = search.get("status");
  const [consultationFilter, setConsultationFilter] = useState<"all" | "new" | "in_progress" | "confirmed" | "completed" | "closed">(
    initialConsultationStatus === "new" || initialConsultationStatus === "in_progress" || initialConsultationStatus === "confirmed" || initialConsultationStatus === "completed" || initialConsultationStatus === "closed" ? initialConsultationStatus : "all",
  );
  const [sort, setSort] = useState<CaseSort>("newest");

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["dashboard", user.id],
    retry: 1,
    queryFn: async () => {
      const [profileResult, rolesResult] = await Promise.all([
        supabase.from("profiles").select("full_name, avatar_path").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      if (profileResult.error) throw profileResult.error;
      if (rolesResult.error) throw rolesResult.error;
      const profile = profileResult.data;
      const roles = rolesResult.data;
      const role = roles?.[0]?.role ?? "athlete";
      const staff = STAFF.includes(role);
      const clinician = role === "clinical_professional" || role === "clinical_supervisor";
      const category = clinician
        ? ((
            await supabase
              .from("community_profiles")
              .select("professional_category")
              .eq("user_id", user.id)
              .maybeSingle()
          ).data?.professional_category ?? null)
        : null;
      const count = async (t: "athletes" | "injuries" | "referrals", f?: [string, string]) => {
        let q = supabase.from(t).select("id", { count: "exact", head: true });
        if (f) q = q.eq(f[0], f[1]);
        return (await q).count ?? 0;
      };
      const [schools, athletes, cases, openRefs, consultationCounts, recent, partners] =
        await Promise.all([
          supabase
            .from("schools")
            .select("id", { count: "exact", head: true })
            .then((r) => r.count ?? 0),
          count("athletes"),
          count("injuries"),
          staff ? count("referrals", ["status", "open"]) : Promise.resolve(0),
          staff
            ? Promise.all(["new", "in_progress", "confirmed", "completed", "closed"].map(async (status) => {
                const result = await supabase.from("consultation_requests").select("id", { count: "exact", head: true }).eq("status", status);
                return result.count ?? 0;
              }))
            : Promise.resolve([0, 0, 0, 0, 0]),
          supabase
            .from("injuries")
            .select(
              "id, injury_code, body_region, status, created_at, athletes(first_name, surname, athlete_code, photo_path)",
            )
            .order("created_at", { ascending: false }),
          staff
            ? supabase.from("schools").select("id, name, school_code, school_type").order("name")
            : Promise.resolve({
                data: [] as {
                  id: string;
                  name: string;
                  school_code: string;
                  school_type: string;
                }[],
              }),
        ]);
      const stats = staff
        ? [
            { label: "Schools, academies & clubs", value: schools },
            { label: "Athletes", value: athletes },
            { label: "Injury cases", value: cases },
            { label: "Open referrals", value: openRefs },
            { label: "Active consultations", value: (consultationCounts[0] ?? 0) + (consultationCounts[1] ?? 0) + (consultationCounts[2] ?? 0) },
          ]
        : [
            { label: "Athletes", value: athletes },
            { label: "Injury cases", value: cases },
          ];
      return {
        avatar: profile?.avatar_path ?? null,
        name: profile?.full_name ?? user.email,
        role,
        staff,
        needsCategory: clinician && !category,
        stats,
        consultationStages: [
          { status: "new", label: "New · unclaimed", value: consultationCounts[0] ?? 0 },
          { status: "in_progress", label: "In progress", value: consultationCounts[1] ?? 0 },
          { status: "confirmed", label: "Confirmed", value: consultationCounts[2] ?? 0 },
          { status: "completed", label: "Successful", value: consultationCounts[3] ?? 0 },
          { status: "closed", label: "Closed", value: consultationCounts[4] ?? 0 },
        ],
        recent: recent.data ?? [],
        partners: partners.data ?? [],
      };
    },
  });

  if (isError) {
    return (
      <main className="mx-auto max-w-lg space-y-4 px-5 py-16 text-center" role="alert">
        <h1 className="text-xl font-bold">Your dashboard could not be loaded</h1>
        <p className="text-sm text-muted-foreground">
          We could not retrieve your account details. Check your connection and try again.
        </p>
        <Button disabled={isFetching} onClick={() => void refetch()}>
          {isFetching ? "Retrying…" : "Retry dashboard"}
        </Button>
        <Button asChild variant="outline" className="ml-2"><Link to="/">Go home</Link></Button>
      </main>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <img src={logo} alt="Loading" className="h-20 w-20 animate-pulse" />
      </div>
    );
  }

  if (data.role === "athlete" || data.role === "parent")
    return (
      <AthletePortal
        user={user}
        initialTab={search.get("section") === "requests" ? "requests" : undefined}
      />
    );

  const isAdmin = data.role === "super_admin" || data.role === "vito_admin";

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-brand-gradient text-primary-foreground">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <PhotoAvatar
              path={data.avatar}
              name={data.name}
              className="size-12 border-2 border-card"
            />
            <div>
              <p className="text-sm opacity-80">Welcome back</p>
              <h1 className="text-xl font-bold">{data.name}</h1>
            </div>
          </div>
          <span className="self-start rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground sm:self-auto">
            {ROLE_LABEL[data.role] ?? data.role}
          </span>
        </div>
      </section>
      <main className="mx-auto max-w-5xl space-y-8 px-5 py-8">
        <WorkspaceMenus
          value={section}
          onSelect={setSection}
          menus={[
            {
              label: "Overview",
              items: [
                { label: "Summary", value: "overview" },
                { label: "Caseload", value: "cases" },
              ],
            },
            {
              label: "Care & communication",
              items: [
                { label: "Consultations", value: "consultations" },
                { label: "Athlete requests", value: "requests" },
                { label: "Workspace messages", value: "messages" },
              ],
            },
            ...(data.staff
              ? [
                  {
                    label: "Athletes & institutions",
                    items: [{ label: "Institution & team explorer", value: "institutions" }],
                  },
                ]
              : []),
            ...(isAdmin
              ? [
                  {
                    label: "Organisation",
                    items: [
                      { label: "Partners", value: "partners" },
                      { label: "Accounts & approvals", value: "accounts" },
                    ],
                  },
                ]
              : []),
          ]}
        />
        {!data.staff && (
          <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4">
            <div className="min-w-0">
              <h2 className="font-semibold">Institution workspace</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Athletes, teams, injuries, requests and messages for your institution.
              </p>
            </div>
            <Button asChild size="sm" className="shrink-0">
              <Link to="/workspace">Open workspace</Link>
            </Button>
          </section>
        )}
        {data.needsCategory && (
          <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-4">
            <div className="min-w-0">
              <h2 className="font-semibold">Choose your professional category</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Institutions search for professionals by category. Until you choose yours, they
                cannot find you or send you referrals.
              </p>
            </div>
            <Button asChild size="sm" className="shrink-0">
              <Link to="/profile">Choose category</Link>
            </Button>
          </section>
        )}
        {(section === "overview" || section === "cases") && data.staff && (
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/cases">Go to case workspace</Link>
          </Button>
        )}
        {isAdmin && (section === "overview" || section === "accounts") && (
          <Button asChild size="lg" variant="outline" className="ml-0 w-full sm:ml-3 sm:w-auto">
            <Link to="/admin">Accounts & approvals</Link>
          </Button>
        )}
        {data.staff && section === "messages" && (
          <section className="py-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                  Staff communications
                </p>
                <h2 className="mt-1 text-xl font-bold">Workspace messages</h2>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to="/messages" search={{ box: "workspace" }}>
                  Open Workspace inbox
                </Link>
              </Button>
            </div>
            <h3 className="mb-2 font-semibold">Received messages & replies</h3>
            <Inbox userId={user.id} />
            <h3 className="mb-2 mt-6 font-semibold">New message</h3>
            <Compose userId={user.id} staffOnly />
          </section>
        )}
        {section === "overview" && (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {data.stats.map((s) => (
              <div key={s.label} className="rounded-2xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className="mt-1 text-3xl font-extrabold text-primary">{s.value}</p>
              </div>
            ))}
            {data.staff && (
              <section className="col-span-full rounded-2xl border bg-card p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="font-bold">Consultation pipeline</h2>
                    <p className="text-sm text-muted-foreground">Follow every request from intake through outcome.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setSection("consultations")}>Open consultation workspace</Button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {data.consultationStages.map((stage) => (
                    <button key={stage.status} type="button" onClick={() => { setConsultationFilter(stage.status as typeof consultationFilter); setSection("consultations"); }} className="rounded-xl border bg-background p-3 text-left transition hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      <span className="block text-xs font-medium text-muted-foreground">{stage.label}</span>
                      <span className="mt-1 block text-2xl font-black text-primary">{stage.value}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {data.staff && section === "requests" && (
          <section>
            <h2 className="mb-3 text-lg font-bold">
              Athlete requests (from the athlete home page)
            </h2>
            <CareRequests staff userId={user.id} />
          </section>
        )}
        {data.staff && section === "consultations" && (
          <section className="space-y-3 py-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                Consultation & appointment workspace
              </p>
              <h2 className="mt-1 text-xl font-bold">Requests, assignments and outcomes</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Claim an open request to assign it to yourself, confirm the accepted meeting mode
                and details, then mark it successful when completed.
              </p>
            </div>
            <ConsultationWorkspace
              userId={user.id}
              focusRequestId={search.get("request") ?? undefined}
              initialFilter={consultationFilter === "all" ? undefined : consultationFilter}
            />
          </section>
        )}
        {data.staff && section === "institutions" && <ClinicianInstitutionWorkspace />}
        {section === "cases" && (
          <section>
            <label className="mb-4 flex items-center gap-3 text-sm font-medium">
              Arrange cases
              <select
                aria-label="Arrange cases"
                value={sort}
                onChange={(event) => setSort(event.target.value as CaseSort)}
                className="rounded-md border border-input bg-background px-3 py-2"
              >
                <option value="newest">Newest first</option>
                <option value="alphabetical">Athlete name A–Z</option>
              </select>
            </label>
            <h2 className="mb-3 text-lg font-bold">
              {data.staff ? "Caseload & recovery monitoring" : "Injuries & recovery status"}
            </h2>
            {data.recent.length ? (
              <div className="space-y-4">
                {groupCases(data.recent, sort).map((group) => (
                  <details key={group.status} open>
                    <summary className="mb-2 cursor-pointer font-semibold capitalize">
                      {group.status} ({group.cases.length})
                    </summary>
                    <ul className="space-y-2">
                      {group.cases.map((c) => (
                        <li
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 text-sm"
                        >
                          <span className="flex items-center gap-2">
                            <PhotoAvatar
                              path={c.athletes?.photo_path}
                              name={`${c.athletes?.first_name} ${c.athletes?.surname}`}
                              className="size-7"
                            />
                            <b className="text-primary">{c.injury_code}</b> ·{" "}
                            {c.athletes?.first_name} {c.athletes?.surname} · {c.body_region}
                          </span>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">
                            {c.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No cases to show yet.</p>
            )}
          </section>
        )}

        {isAdmin && section === "partners" && (
          <section className="grid gap-4 md:grid-cols-3">
            {(["school", "academy", "club"] as const).map((t) => (
              <div key={t} className="rounded-2xl border bg-card p-4">
                <h3 className="mb-2 font-bold capitalize">
                  Partner {t === "academy" ? "academies" : `${t}s`}
                </h3>
                <ul className="space-y-1 text-sm">
                  {data.partners
                    .filter((p) => p.school_type === t)
                    .map((p) => (
                      <li key={p.id}>
                        {p.name} <span className="text-xs text-primary">{p.school_code}</span>
                      </li>
                    ))}
                  {!data.partners.some((p) => p.school_type === t) && (
                    <li className="text-muted-foreground">None yet.</li>
                  )}
                </ul>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
