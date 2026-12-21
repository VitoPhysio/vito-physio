import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import logo from "@/assets/vito-logo.png";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  Activity,
  Bell,
  ChartColumn,
  Dumbbell,
  CalendarCheck2,
  HeartPulse,
  UserRound,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Menu,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useScrollVisibility } from "@/hooks/use-scroll-visibility";
import { useOnlineStatus } from "@/hooks/use-online-status";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VitoInfoPanel } from "@/components/vito/VitoInfoPanel";
import { PhotoAvatar } from "@/components/vito/Photo";
import { AppHeader } from "@/components/vito/AppHeader";
import {
  VitoBrandLockup,
  VitoLoadingOverlay,
  VitoLoadingScreen,
} from "@/components/vito/VitoBrandLockup";
import {
  SignedInBottomNavigation,
  SignedInHomeHighlights,
  SignedInHomeTabs,
} from "@/components/vito/SignedInHome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VITO Physio — Sports physiotherapy care" },
      {
        name: "description",
        content:
          "Injury cases, rehab and recovery tracking for schools, academies, clubs and athletes.",
      },
      { property: "og:title", content: "VITO Physio — Sports physiotherapy care" },
      {
        property: "og:description",
        content:
          "Injury cases, rehab and recovery tracking for schools, academies, clubs and athletes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const cycle = [
  { icon: UserRound, title: "Register", detail: "Athlete & organisation" },
  { icon: ClipboardList, title: "Open a case", detail: "Injury details" },
  { icon: Activity, title: "Assess", detail: "Clinical findings" },
  { icon: Dumbbell, title: "Rehabilitate", detail: "Plan & exercises" },
  { icon: CalendarCheck2, title: "Review", detail: "Follow-ups" },
  { icon: HeartPulse, title: "Return to sport", detail: "Recovery progress" },
];

function Index() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [headerReady, setHeaderReady] = useState(false);
  const [homeStage, setHomeStage] = useState(0);
  const currentUserId = useRef<string | null>(null);
  const markHeaderReady = useCallback(() => setHeaderReady(true), []);
  const scrollHidden = useScrollVisibility(Boolean(currentUser));
  const isOnline = useOnlineStatus();
  const activeUserId = currentUser?.id ?? null;

  useEffect(() => {
    let active = true;
    let authEventReceived = false;
    const applyUser = (nextUser: User | null) => {
      if (!active) return;
      const nextUserId = nextUser?.id ?? null;
      if (currentUserId.current !== nextUserId) {
        currentUserId.current = nextUserId;
        setHeaderReady(false);
        setHomeStage(0);
      }
      setCurrentUser(nextUser);
      setAuthReady(true);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventReceived = true;
      applyUser(session?.user ?? null);
    });
    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!authEventReceived) applyUser(error ? null : (data.session?.user ?? null));
      })
      .catch(() => {
        if (!authEventReceived) applyUser(null);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!activeUserId || !headerReady) {
      setHomeStage(0);
      return;
    }

    setHomeStage(1);
    const carouselTimer = window.setTimeout(() => setHomeStage(2), 120);
    const tabsTimer = window.setTimeout(() => setHomeStage(3), 240);
    const feedTimer = window.setTimeout(() => setHomeStage(4), 380);
    const navigationTimer = window.setTimeout(() => setHomeStage(5), 500);
    return () => {
      window.clearTimeout(carouselTimer);
      window.clearTimeout(tabsTimer);
      window.clearTimeout(feedTimer);
      window.clearTimeout(navigationTimer);
    };
  }, [activeUserId, headerReady]);

  if (!authReady) return <VitoLoadingScreen />;
  if (!isOnline) return <OfflineLimitedHome currentUser={currentUser} />;

  if (!currentUser) return <WelcomeScreen />;

  return (
    <div className="min-h-screen bg-background text-foreground pb-[calc(5rem+env(safe-area-inset-bottom))] side:pl-20 side:pb-0">
      <AppHeader user={currentUser} onReady={markHeaderReady} scrollHidden={scrollHidden} />
      <main>
        {homeStage >= 2 && (
          <div className="home-load-in">
            <SignedInHomeHighlights steps={cycle} scrollHidden={scrollHidden} />
          </div>
        )}
        {homeStage >= 3 && (
          <div className="home-load-in">
            <SignedInHomeTabs
              viewerId={currentUser.id}
              scrollHidden={scrollHidden}
              contentReady={homeStage >= 4}
            />
          </div>
        )}
      </main>
      {homeStage >= 5 && <SignedInBottomNavigation userId={currentUser.id} />}
      {!headerReady && <VitoLoadingOverlay />}
    </div>
  );
}

function WelcomeScreen() {
  return (
    <main className="vito-welcome relative isolate mx-auto h-[100svh] min-h-[640px] w-full max-w-[480px] overflow-hidden bg-[#041a11] text-white shadow-2xl">
      <div className="pointer-events-none absolute -right-28 top-[13%] h-24 w-[150%] rotate-[-18deg] rounded-full border-[14px] border-[#7d26e8]/90" />
      <div className="pointer-events-none absolute -right-24 top-[21%] h-5 w-[135%] rotate-[-18deg] rounded-full bg-[#ff7800] shadow-[0_0_30px_rgba(255,120,0,0.35)]" />
      <div className="pointer-events-none absolute -left-24 bottom-[7%] h-16 w-[125%] rotate-[-12deg] rounded-full border-[10px] border-[#7d26e8]/80" />
      <div className="pointer-events-none absolute -left-20 bottom-[3%] h-3 w-[120%] rotate-[-12deg] rounded-full bg-[#ff7800]" />
      <div className="pointer-events-none absolute right-[-12%] top-[32%] size-56 rounded-full bg-[#7d26e8]/12 blur-3xl" />

      <div className="relative z-10 flex h-full flex-col px-6 pb-6 pt-5 sm:px-8">
        <header className="flex items-center justify-between gap-3">
          <Link
            to="/"
            aria-label="VITO Physio home"
            className="flex min-w-0 items-center gap-2 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7800]"
          >
            <img src={logo} alt="" className="size-11 shrink-0 object-contain" />
            <span className="vito-wordmark whitespace-nowrap text-[1.55rem] font-bold leading-none tracking-[-0.055em]">
              <span className="text-white">VITO</span>{" "}
              <span className="text-[#c58bff]">Physio</span>
            </span>
          </Link>
          <Link
            to="/auth"
            className="shrink-0 rounded-full bg-[#ff7800] px-4 py-3 text-[0.92rem] font-semibold tracking-[-0.03em] text-white shadow-[0_10px_28px_rgba(255,120,0,0.28)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Log in <span className="ml-1 text-lg leading-none">↗</span>
          </Link>
        </header>

        <section className="mt-auto">
          <p className="mb-4 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#ff7800]">
            Sports physiotherapy, connected
          </p>
          <h1 className="vito-display max-w-[440px] text-[clamp(3.55rem,15vw,5.5rem)] font-bold leading-[0.88] tracking-[-0.06em]">
            <span className="block text-white">Your game.</span>
            <span className="block text-[#9b39ff]">Your recovery.</span>
            <span className="block text-white">Your progress.</span>
          </h1>
          <p className="vito-display mt-5 max-w-[340px] text-[1.08rem] font-medium leading-[1.08] tracking-[-0.025em] text-white/85">
            One connected platform for athletes and teams.
          </p>
          <Link
            to="/register"
            className="vito-display mt-6 flex min-h-14 w-full items-center justify-center rounded-full bg-[#ff7800] px-6 text-[1.25rem] font-semibold tracking-[-0.035em] text-white shadow-[0_14px_32px_rgba(255,120,0,0.3)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Get Started <span className="ml-3 text-[1.7rem] leading-none">→</span>
          </Link>
          <p className="vito-display mt-4 text-center text-[0.88rem] font-medium tracking-[-0.02em] text-white/78">
            Already have an account?{" "}
            <Link
              to="/auth"
              className="font-semibold text-[#c58bff] underline decoration-[#c58bff]/40 underline-offset-4 hover:text-white"
            >
              Log in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
function OfflineLimitedHome({ currentUser }: { currentUser: User | null }) {
  return (
    <main className="grid min-h-[100svh] place-items-center overflow-hidden bg-background px-5 py-8 text-foreground">
      <section className="w-full max-w-md rounded-3xl border bg-card p-6 text-center shadow-lg">
        <VitoBrandLockup compact showTagline={false} imageClassName="object-contain" />
        <p className="mt-5 text-sm text-muted-foreground">
          You are offline. Vito Physio is showing saved essentials only; new content and additional
          loading are paused until you reconnect.
        </p>
        <div className="mt-6 grid gap-2">
          {currentUser ? (
            <>
              <Button asChild className="w-full">
                <Link to="/messages">Open saved messages</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link to="/profile">Open saved profile</Link>
              </Button>
            </>
          ) : (
            <Button asChild className="w-full">
              <Link to="/">View saved home</Link>
            </Button>
          )}
        </div>
      </section>
    </main>
  );
}

const HOME_STAFF_ROLES = [
  "super_admin",
  "vito_admin",
  "clinical_professional",
  "clinical_supervisor",
];
const HOME_ADMIN_ROLES = ["super_admin", "vito_admin"];

function SignedInHomeHeader({ user }: { user: User }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<{
    full_name: string | null;
    avatar_path: string | null;
    role: string;
  }>({ full_name: user.email ?? "VITO Physio member", avatar_path: null, role: "athlete" });

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from("profiles").select("full_name, avatar_path").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id).limit(1),
    ]).then(([profileResult, roleResult]) => {
      if (!active) return;
      setProfile({
        full_name: profileResult.data?.full_name ?? user.email ?? "VITO Physio member",
        avatar_path: profileResult.data?.avatar_path ?? null,
        role: roleResult.data?.[0]?.role ?? "athlete",
      });
    });
    return () => {
      active = false;
    };
  }, [user.email, user.id]);

  const staff = HOME_STAFF_ROLES.includes(profile.role);
  const admin = HOME_ADMIN_ROLES.includes(profile.role);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  return (
    <header className="sticky top-0 z-50 bg-primary text-primary-foreground shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-5 sm:px-5">
        <VitoInfoPanel triggerClassName="focus-visible:ring-primary-foreground/70" />
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate({ to: "/dashboard" })}
            aria-label="Open home dashboard"
            title="Open home dashboard"
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
          >
            <PhotoAvatar
              path={profile.avatar_path}
              name={profile.full_name}
              className="size-10 border-2 border-primary-foreground/25 text-sm"
            />
          </button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              aria-label="Open signed-in menu"
              title="Open signed-in menu"
              className="inline-flex size-10 items-center justify-center rounded-md text-primary-foreground/90 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70 data-[state=open]:bg-primary-foreground/15"
            >
              <Menu className="size-7" strokeWidth={2.25} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={10} className="w-64 rounded-xl p-1.5">
              <DropdownMenuLabel className="flex items-center gap-2 px-2 py-2">
                <PhotoAvatar
                  path={profile.avatar_path}
                  name={profile.full_name}
                  className="size-8"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{profile.full_name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {profile.role.replaceAll("_", " ")}
                  </span>
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-lg px-2 py-2">
                <Link to="/dashboard">
                  <LayoutDashboard className="size-4 text-primary" />
                  Dashboard
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-lg px-2 py-2">
                <Link to="/messages">
                  <MessageCircle className="size-4 text-primary" />
                  Messages
                </Link>
              </DropdownMenuItem>
              {staff && (
                <>
                  <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-lg px-2 py-2">
                    <Link to="/cases">
                      <ClipboardList className="size-4 text-primary" />
                      Case workspace
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-lg px-2 py-2">
                    <Link to="/notifications">
                      <Bell className="size-4 text-primary" />
                      Notifications
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-lg px-2 py-2">
                    <Link to="/research">
                      <ChartColumn className="size-4 text-primary" />
                      Research & Analytics
                    </Link>
                  </DropdownMenuItem>
                </>
              )}
              {admin && (
                <DropdownMenuItem asChild className="cursor-pointer gap-3 rounded-lg px-2 py-2">
                  <Link to="/admin">
                    <ShieldCheck className="size-4 text-primary" />
                    Accounts & approvals
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => void signOut()}
                className="cursor-pointer gap-3 rounded-lg px-2 py-2"
              >
                <LogOut className="size-4 text-primary" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
