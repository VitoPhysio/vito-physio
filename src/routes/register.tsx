import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import logo from "@/assets/vito-logo.png";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Building2, UserRound, Stethoscope, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CountryPhoneInput } from "@/components/ui/country-phone-input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestConsultation, listOrganisations } from "@/lib/intake.functions";
import { PhotoPicker, fileToPhotoPath } from "@/components/vito/Photo";
import { selectClass } from "@/components/vito/SimpleForm";
import { WhatsAppConsultationButton } from "@/components/vito/WhatsAppConsultationButton";
import { institutionSignupMetadata } from "@/lib/institution-registration";

type Mode = "organisation" | "athlete" | "consult" | "generic";
type RegisterRole =
  | "athlete"
  | "parent"
  | "coach"
  | "clinical_professional"
  | "school_admin"
  | "school_admin:club"
  | "vito_admin"
  | "sports_lover";
type ConsultationMode = "physical" | "phone" | "google_meet" | "whatsapp_call";
export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>) => ({
    institution: typeof search["institution"] === "string" ? search["institution"] : "",
    category:
      search["category"] === "club" || search["category"] === "academy"
        ? search["category"]
        : "school",
  }),
  head: () => ({
    meta: [
      { title: "Get started — VITO Physio" },
      {
        name: "description",
        content: "Choose how you want to use the VITO sports health care platform.",
      },
      { property: "og:title", content: "Get started — VITO Physio" },
      {
        property: "og:description",
        content: "Choose an athlete, team, club, or sports lover path on VITO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});
function RegisterPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("organisation");
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  const [registerRole, setRegisterRole] = useState<RegisterRole>("athlete");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [consultMode, setConsultMode] = useState<ConsultationMode>("physical");
  const [step, setStep] = useState<1 | 2>(1);
  const [joinId, setJoinId] = useState(search.institution);
  const orgs = useQuery({ queryKey: ["org-list"], queryFn: () => listOrganisations() });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (key: string) => String(fd.get(key) ?? "").trim();
    try {
      if (mode === "generic") {
        const email = get("email").toLowerCase();
        const requestedRole =
          registerRole === "sports_lover" ? "athlete" : registerRole.split(":")[0];
        const { error: err } = await supabase.auth.signUp({
          email,
          password: get("password"),
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: {
              full_name: get("name"),
              requested_role: requestedRole,
              account_kind: registerRole === "sports_lover" ? "sports_lover" : null,
            },
          },
        });
        if (err) throw err;
        setResult(
          `Almost done! We sent a confirmation link to ${email}. Check your inbox to activate your VITO account.`,
        );
        form.reset();
        setStep(1);
        return;
      }
      if (mode === "consult" && fd.has("whatsapp_updates_opt_in") && !get("phone")) {
        throw new Error("Add a WhatsApp number to receive consultation updates.");
      }
      const file = fd.get("photo") as File | null;
      const photo =
        mode !== "consult" && !(mode === "organisation" && joinId) && file && file.size
          ? { photo_path: await fileToPhotoPath(file) }
          : {};
      if (mode !== "consult") {
        if (get("password") !== get("confirm")) throw new Error("Passwords do not match.");
        const avatar = (photo as { photo_path?: string }).photo_path;
        const meta =
          mode === "athlete"
            ? {
                requested_role: "athlete",
                full_name: `${get("first_name")} ${get("surname")}`,
                first_name: get("first_name"),
                surname: get("surname"),
                sport: get("sport"),
                phone: get("phone"),
                date_of_birth: get("date_of_birth"),
                school_id: get("school_id"),
                avatar_path: avatar,
              }
            : institutionSignupMetadata({
                name: joinId ? (orgs.data?.find((o) => o.id === joinId)?.name ?? "") : get("name"),
                type: (joinId
                  ? orgs.data?.find((o) => o.id === joinId)?.school_type
                  : get("school_type")) as "school" | "club" | "academy",
                institutionId: joinId || undefined,
                emailAuthorized: fd.has("email_authorized") as true,
                phone: get("phone"),
                location: get("location"),
                notes: get("notes"),
                photo: avatar,
              });
        if (
          mode === "organisation" &&
          !joinId &&
          orgs.data?.some((o) => o.name.toLowerCase() === get("name").toLowerCase())
        )
          throw new Error(
            "That organisation is already registered with VITO. Sign in, or ask the VITO team to link your account to it.",
          );
        const email = get("email").toLowerCase();
        const { error: err } = await supabase.auth.signUp({
          email,
          password: get("password"),
          options: { emailRedirectTo: `${window.location.origin}/dashboard`, data: meta },
        });
        if (err) throw err;
        setResult(
          joinId
            ? `Confirm your email using the link sent to ${email}. The institution's administrator will review your administrator access request.`
            : `Almost done! We sent a confirmation link to ${email}. Click it to activate your account — your VITO ${mode === "athlete" ? "athlete" : "organisation"} ID is created automatically and shown on your dashboard.`,
        );
      } else {
        await requestConsultation({
          data: {
            contact_name: get("name"),
            email: get("email"),
            phone: get("phone"),
            organisation_type: get("organisation_type") as
              "individual" | "school" | "academy" | "club",
            message: get("message"),
            preferred_mode: get("preferred_mode") as ConsultationMode,
            preferred_details: get("preferred_details"),
            whatsapp_updates_opt_in: fd.has("whatsapp_updates_opt_in"),
          },
        });
        setResult("Your consultation request has been saved. The VITO team can review it.");
      }
      form.reset();
      setJoinId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-h-screen bg-background">
      <div className="fixed bottom-5 right-5 z-40">
        <WhatsAppConsultationButton compact />
      </div>
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logo} alt="" className="size-9 object-contain" />
            <span className="vito-wordmark text-lg font-bold tracking-tight">VITO Physio</span>
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft className="mr-2 size-4" /> Home
            </Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-5 py-8">
        {stage === 0 ? (
          <section className="flex min-h-[70vh] flex-col items-center justify-center text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Sports Health Care
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
              Get started with VITO
            </h2>
            <p className="mt-2 max-w-sm text-muted-foreground">Choose what you want to do first.</p>
            <div className="mt-8 grid w-full max-w-sm gap-3">
              <Button type="button" className="h-14 w-full text-base" onClick={() => setStage(1)}>
                Register
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-14 w-full text-base"
                onClick={() => {
                  setMode("consult");
                  setStep(1);
                  setStage(2);
                }}
              >
                Consult
              </Button>
            </div>
          </section>
        ) : stage === 1 ? (
          <section className="mx-auto max-w-lg text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Register
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
              Choose your role
            </h2>
            <p className="mt-2 text-muted-foreground">
              Select the account type that best describes you.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-3">
              {(
                [
                  ["athlete", "Athlete", UserRound],
                  ["parent", "Parent / guardian", UserRound],
                  ["coach", "Coach", Trophy],
                  ["clinical_professional", "Clinician", Stethoscope],
                  ["school_admin", "School admin", Building2],
                  ["school_admin:club", "Club / academy admin", Building2],
                  ["vito_admin", "VITO admin", ShieldCheck],
                  ["sports_lover", "Sports lover", HeartHandshake],
                ] as const
              ).map(([roleValue, label, Icon]) => (
                <Button
                  key={roleValue}
                  type="button"
                  variant="outline"
                  className="h-auto min-h-16 justify-start gap-2 px-3 text-left"
                  onClick={() => {
                    setRegisterRole(roleValue);
                    setMode(
                      roleValue === "athlete"
                        ? "athlete"
                        : roleValue === "school_admin" || roleValue === "school_admin:club"
                          ? "organisation"
                          : "generic",
                    );
                    setStep(1);
                    setStage(2);
                  }}
                >
                  <Icon className="size-5 shrink-0 text-primary" />
                  <span className="text-xs sm:text-sm">{label}</span>
                </Button>
              ))}
            </div>
            <Button type="button" variant="ghost" className="mt-6" onClick={() => setStage(0)}>
              ← Back
            </Button>
          </section>
        ) : (
          <>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                Sports Health Care
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
                Enter your details
              </h2>
              <p className="mx-auto mt-2 max-w-md text-muted-foreground">
                Start with one choice. The next details will stay focused and easy to complete.
              </p>
            </div>
            <div className="hidden">
              {(
                [
                  ["organisation", "Team / club", Building2],
                  ["athlete", "Athlete", UserRound],
                  ["consult", "Sports lover", Stethoscope],
                ] as const
              ).map(([value, label, Icon]) => (
                <Button
                  key={value}
                  type="button"
                  className="h-auto min-h-16 whitespace-normal px-2 text-center text-xs sm:text-sm"
                  variant={mode === value ? "default" : "outline"}
                  onClick={() => {
                    setMode(value);
                    setStep(1);
                    setResult("");
                    setError("");
                  }}
                >
                  <Icon className="mr-1 size-4 shrink-0" />
                  {label}
                </Button>
              ))}
            </div>
            <div className="mt-7 flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground">
              <span className={step === 1 ? "text-primary" : "text-muted-foreground"}>
                1. Your path
              </span>
              <span aria-hidden="true">·</span>
              <span className={step === 2 ? "text-primary" : "text-muted-foreground"}>
                2. Your details
              </span>
            </div>
            <form onSubmit={submit} className="mt-5 grid gap-5">
              <div hidden={step !== 1} className="grid gap-5">
                {mode === "generic" ? (
                  <Field label="Full name" name="name" required />
                ) : mode === "athlete" ? (
                  <>
                    <Field label="First name" name="first_name" required />
                    <Field label="Surname" name="surname" required />
                    <Field label="Sport" name="sport" />
                    <Field label="Date of birth" name="date_of_birth" type="date" />
                    <Field label="Phone" name="phone" type="tel" />
                    <div>
                      <Label htmlFor="school_id">
                        Your school, club or academy (if registered with VITO)
                      </Label>
                      <select id="school_id" name="school_id" className={`${selectClass} mt-1`}>
                        <option value="">Not listed / none</option>
                        {(["school", "academy", "club"] as const).map((t) => (
                          <optgroup
                            key={t}
                            label={
                              t === "academy"
                                ? "Academies"
                                : ({ school: "Schools", club: "Clubs" } as Record<string, string>)[
                                    t
                                  ]
                            }
                          >
                            {orgs.data
                              ?.filter((o) => o.school_type === t)
                              .map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.name}
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    {mode === "organisation" && (
                      <div className=" rounded-lg border bg-secondary p-3">
                        <Label htmlFor="join">
                          Is your school, club or academy already registered with VITO?
                        </Label>
                        <select
                          id="join"
                          value={joinId}
                          onChange={(e) => setJoinId(e.target.value)}
                          className={`${selectClass} mt-1`}
                        >
                          <option value="">No — register a new one</option>
                          {(["school", "academy", "club"] as const).map((t) => (
                            <optgroup
                              key={t}
                              label={
                                (
                                  {
                                    school: "Schools",
                                    academy: "Academies",
                                    club: "Clubs",
                                  } as Record<string, string>
                                )[t]
                              }
                            >
                              {orgs.data
                                ?.filter((o) => o.school_type === t)
                                .map((o) => (
                                  <option key={o.id} value={o.id}>
                                    {o.name}
                                  </option>
                                ))}
                            </optgroup>
                          ))}
                        </select>
                        {joinId && (
                          <div className="mt-2">
                            <p className="mt-1 text-xs text-muted-foreground">
                              Join as an institution administrator. An existing administrator must
                              approve your access. Your profile uses the institution's name and
                              logo.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                    {!(mode === "organisation" && joinId) && (
                      <>
                        <Field
                          label={mode === "consult" ? "Your name" : "Institution name"}
                          name="name"
                          required
                        />
                        <div>
                          <Label htmlFor="organisation_type">
                            {mode === "consult" ? "I am contacting as" : "Organisation type"}
                          </Label>
                          <select
                            id="organisation_type"
                            name={mode === "consult" ? "organisation_type" : "school_type"}
                            className={`${selectClass} mt-1`}
                            required
                            defaultValue={search.category}
                          >
                            {mode === "consult" && <option value="individual">Individual</option>}
                            <option value="school">School</option>
                            <option value="academy">Academy</option>
                            <option value="club">Club</option>
                          </select>
                        </div>
                      </>
                    )}
                    {mode === "consult" ? (
                      <>
                        <Field label="Email" name="email" type="email" required />
                        <Field label="Phone / WhatsApp number" name="phone" type="tel" />
                        <label className="flex items-start gap-2 text-sm">
                          <input type="checkbox" name="whatsapp_updates_opt_in" className="mt-1" />
                          <span>
                            I agree to receive consultation status and meeting updates on WhatsApp
                            at this number.
                          </span>
                        </label>
                        <div>
                          <Label htmlFor="preferred_mode">Preferred meeting mode</Label>
                          <select
                            id="preferred_mode"
                            name="preferred_mode"
                            className={`${selectClass} mt-1`}
                            value={consultMode}
                            onChange={(event) =>
                              setConsultMode(event.target.value as ConsultationMode)
                            }
                          >
                            <option value="physical">In person</option>
                            <option value="phone">Phone call</option>
                            <option value="google_meet">Google Meet</option>
                            <option value="whatsapp_call">WhatsApp call</option>
                          </select>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Your clinician will confirm the final mode and appointment details.
                          </p>
                        </div>
                        <div>
                          <Label htmlFor="preferred_details">
                            {consultMode === "physical"
                              ? "Preferred location or access details"
                              : consultMode === "phone"
                                ? "Best number or call-time notes"
                                : consultMode === "google_meet"
                                  ? "Google Meet preferences (optional)"
                                  : "WhatsApp call preferences or notes"}
                          </Label>
                          <Input
                            id="preferred_details"
                            name="preferred_details"
                            maxLength={500}
                            className="mt-1"
                            placeholder={
                              consultMode === "physical"
                                ? "Town, clinic or accessibility needs"
                                : "Add any useful details (optional)"
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor="message">What do you need help with?</Label>
                          <Textarea
                            id="message"
                            name="message"
                            required
                            minLength={10}
                            maxLength={2000}
                            className="mt-1"
                            rows={4}
                          />
                        </div>
                      </>
                    ) : joinId ? (
                      <Field label="Contact phone" name="phone" type="tel" />
                    ) : (
                      <>
                        <Field label="Location" name="location" />
                        <Field label="Contact phone" name="phone" type="tel" />
                        <div>
                          <Label htmlFor="notes">Notes</Label>
                          <Textarea
                            id="notes"
                            name="notes"
                            maxLength={1000}
                            className="mt-1"
                            rows={3}
                          />
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
              <div hidden={step !== 2} className="grid gap-5">
                {mode !== "consult" && (
                  <>
                    <div className="mt-2 border-t pt-4">
                      <p className="font-semibold">Your sign-in details</p>
                      <p className="text-xs text-muted-foreground">
                        You will confirm this email before signing in.
                      </p>
                    </div>
                    <Field
                      label={mode === "organisation" ? "Working or institution email" : "Email"}
                      name="email"
                      type="email"
                      required
                    />
                    {mode === "organisation" && (
                      <Label className="flex items-start gap-2 text-sm">
                        <input type="checkbox" name="email_authorized" required className="mt-1" />I
                        am authorized to represent this institution and use this email. A personal
                        email is acceptable if the institution is aware and agrees.
                      </Label>
                    )}
                    <Field label="Password" name="password" type="password" required />
                    <Field label="Confirm password" name="confirm" type="password" required />
                  </>
                )}
                {mode !== "consult" &&
                  mode !== "generic" &&
                  !(mode === "organisation" && joinId) && (
                    <div>
                      <PhotoPicker
                        key={mode}
                        label={mode === "athlete" ? "Athlete photo" : "Institution logo or photo"}
                      />
                    </div>
                  )}
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              {result && (
                <p
                  role="status"
                  className="border-l-4 border-accent bg-secondary p-4 font-semibold text-foreground"
                >
                  {result}
                </p>
              )}
              {step === 1 ? (
                <Button type="button" className="w-full" onClick={() => setStep(2)}>
                  Continue to your details <span className="ml-2">→</span>
                </Button>
              ) : (
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Saving…" : mode === "consult" ? "Request consultation" : "Register"}
                </Button>
              )}
            </form>
            <p className="mt-8 text-sm text-muted-foreground">
              Already registered?{" "}
              <Link to="/auth" className="font-semibold text-primary underline">
                Sign in or create your account
              </Link>
            </p>
          </>
        )}
      </main>
    </div>
  );
}
function Field({
  label,
  name,
  type = "text",
  required = false,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={name}>{label}</Label>
      {type === "password" ? (
        <PasswordInput
          id={name}
          name={name}
          required={required}
          maxLength={160}
          minLength={8}
          autoComplete="new-password"
          className="mt-1"
        />
      ) : type === "tel" ? (
        <CountryPhoneInput id={name} name={name} required={required} />
      ) : (
        <Input
          id={name}
          name={name}
          type={type}
          required={required}
          maxLength={type === "date" ? undefined : 160}
          className="mt-1"
        />
      )}
    </div>
  );
}
