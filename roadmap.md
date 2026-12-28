# Roadmap

## APK / Vercel workspace loading
- [x] Stop failed account-detail requests from silently switching dashboard identity; show a retryable error instead of endless loading.
- [x] Keep failed institution-membership requests separate from access denial; add retry controls for membership and overview figures.
- [x] Check three failed-request recovery paths in a phone-width browser with isolated responses; all 168 existing tests and deployment type checks pass.
- [ ] Reproduce and resolve the owner's exact signed-in error. Blocked: account/workspace type and full error screenshot are requested; external Supabase signed-in testing is unavailable here.

## Meeting scheduling
- [ ] Replace calendar-link scheduling with Google Meet links and free-form meeting notes.
- [ ] Show scheduled consultations and joining details in the athlete dashboard.
- [ ] Test meeting-link validation and athlete schedule visibility; deliver changes to GitHub main.
- [ ] Verify scheduling with signed-in staff and athlete accounts. Blocked: external authenticated test session unavailable.

## Professional categories
- [x] Align institution searches with clinician-selected categories rather than inferred profile wording.
- [x] Require a category during clinician registration and allow existing clinicians to set it in profile settings, accessible from Settings → Edit profile.
- [x] Apply category storage and signup validation; verify saved-category filtering definitions, mobile signup and all 127 tests; consultation work is paused for this request.
- [ ] Verify saved categories through signed-in clinician settings and institution searches. Blocked: external authenticated test session unavailable.

## Institution and coach dashboard header
- [x] Show complete institution names, minimise secondary badges and switching controls, and align mobile navigation without overlap; checked at 320px, 360px and desktop widths with institution and coach identities.
- [ ] Verify the updated header within a signed-in institution account. Blocked: external authenticated test session unavailable.

## Institution administrator registration
- [ ] Use institution names, logos and authorized working emails in both registration paths.
- [ ] Correct the reported administrator role and preserve approval-based onboarding of additional admins.
- [ ] Keep administrator profiles aligned with institution identity; test registration and permissions.
- [ ] Verify signed-in onboarding. Blocked: external authenticated test session unavailable.

## Institutional workspace upgrade (brief)
- [x] Phase 1: workspace entry, institution chooser, join requests, registration, multi-institution switching, institution roles enforced in the database.
- [x] Phase 2: athlete directory, profiles, team and coach assignments (PR #101).
- [x] Phase 3: injury management, statistics, surveillance, pattern detection, prevention guidance (PR #101).
- [x] Phase 4: messaging screen (PR #112).
- [x] Phase 5: referral, consent and professional inbox screens (PR #112).
- [x] Phase 6: printable institution/surveillance report and per-team report (PR #112).
- [x] Institution Communications: fix sent-message history; deliver institution, VITO staff and clinician messages into two-way chats; add direct chat contacts.
- [x] Athlete alignment: athletes send requests/messages to VITO clinicians or their institution; staff and institutions answer from their dashboards; answers reach athletes.
- [x] Keep workspace interactions (requests, institution/clinical messages) in a separate Workspace inbox, distinct from social chats.
- [x] Add replyable Workspace message lists to athlete Requests and staff dashboards, with actual participant names.
- [x] Upload the combined athlete workspace files to GitHub main without replacing unrelated work; all 118 tests pass.
- [x] Rebuild the athlete workspace: status hero, quick actions, Overview/Recovery/Schedule/Requests/Records tabs.
- [ ] Verify two-way chats with real institution, staff and athlete accounts. Blocked: no signed-in test session available here.
- [ ] Phase 7: verify all workspace flows with real admin, coach, guardian and professional accounts. Blocked: no signed-in test session available here.

- [x] Add expandable branded Android alerts with Reply and Mark as read actions, keeping older APK delivery intact.
- [x] Test notification action routing and deployment lockfile compatibility (previous GitHub checks).
- [ ] Verify alerts on a physical phone. Blocked: new APK installation and signed-in Android device unavailable here.

- [x] Fit shared message screens to phone widths with shrinkable columns, names and message content.
- [x] Open chat photos in-app with pinch zoom, download and forwarding; share and forward messages.
- [x] Run focused checks (20 tests pass; preview redirects signed-out messages to sign-in without runtime errors).
- [ ] Verify these changes in signed-in phone chats. Blocked: external authenticated test session unavailable.

- [x] Organise clinician and admin dashboards with horizontal dropdown menus.
- [x] Group cases by status and sort by newest or athlete name.
- [x] Enable editing saved case opening and management information using existing access rules.
- [x] Test case organisation and editing rules (14 focused tests pass, including save failure and original-row update).
- [x] Deliver dashboard and case-workspace changes as open GitHub PR #62; main remains unchanged.
- [ ] Verify signed-in case saving. Blocked: external authenticated test session unavailable.

- [x] Enable tap/long-press replies and reactions, and swipe-right replies in chats.
- [x] Apply existing message interaction schema and test interaction rules (25 focused tests pass).
- [x] Include Delete for me and sender-only Delete for everyone (database enforces sender ownership).
- [ ] Verify interactions in a signed-in chat. Blocked: external authenticated test session unavailable.
- [x] Deliver chat changes as separate open GitHub PR #61; main remains unchanged.
- [ ] Verify final production diagnostics. Blocked: current diagnostic logs are absent; earlier strictness errors are not confirmed resolved.
- [ ] Add deletion-specific regression coverage and make repeated Delete for me idempotent. Review limitation recorded in PR #61.

- [x] Align post author photos with their names.
- [x] Provide role-specific profile settings while preserving athlete settings.
- [x] Deliver only these changes on role-specific-profiles with open GitHub PR #60.
- [ ] Verify signed-in role-specific profile saving and author alignment. Blocked: external authenticated test session unavailable; review limitations are recorded in PR #60.

- [x] Restore the saved /index preview address to the existing GitHub Vito homepage and verify sign-in navigation.

- [x] Add secure email-or-personal-ID sign-in.
- [x] Add editable profile, athlete, and organisation photos.
- [x] Keep account approvals and removals available to VITO administrators.
- [x] Store the full VITO logo in the GitHub-tracked project.
- [ ] Verify the signed-in experience and final security/build state. Blocked: external sign-in session unavailable; existing code diagnostics and unapplied messaging schema require further repair and database approval.
- [x] Complete athlete Home, Discover and Profile interface architecture while preserving the staff dashboard.
- [x] Connect existing health records, reporting, appointments and private clinician messages.
- [x] Provide honest empty states for community features awaiting integration.
- [x] Record MVP, future phases and acceptance criteria.- [x] Registration: email+password sign-up, choose existing school/club/academy, athletes searchable on admin
- [x] Remove clinician-entered athlete number; only generated athlete ID

## Athlete phone app (Android and iPhone)
- [x] Add the phone app beside the website with VITO Physio name, colours and icon; existing Android download untouched.
- [ ] Sign in with existing accounts. Supabase is reconnected; screens not built yet.
- [ ] Request care, care status and physio messages screens. Waits on sign-in.
- [ ] Install on the owner's Android phone for testing. Waits on the screens above.
- [ ] Store publishing. Deferred by the owner until store accounts exist.

## Meeting scheduling
- [x] Bring the consultation workspace from GitHub into this copy, keeping professional categories.
- [x] Accept only Google Meet links (no calendar links) when confirming a meeting; no pre-written meeting text.
- [x] Show scheduled consultation meetings on the athlete dashboard (Overview and Schedule).
- [ ] Verify confirming a meeting signed in as a clinician and seeing it as the athlete. Blocked: no signed-in test session.

## Dashboard links and security audit
- [x] Upload institution administrator/coach separation, athlete institution name and the daily database wake-up to GitHub main.
- [x] Limit photo storage so athlete photos follow athlete access rules.
- [x] Remind clinicians without a professional category on their dashboard; link coaches and administrators to the institution workspace.
- [ ] Verify photos, the category reminder and institution settings while signed in. Blocked: no signed-in test session.
- [ ] Turn on leaked-password protection. Waits on the owner (Supabase sign-in settings).
- [x] Injury trend summary on institution Reports (totals only, staff approval before print).
- [ ] Live site (Vercel) needs the AI key before the summary works there — waits on the owner.

## VITO Games and Academy
- [x] Replace the Home Learn placeholder with the Games centre and reusable database-driven activity engine.
- [x] Add server-scored attempts, XP, daily challenges, anonymous leaderboards and learning progress.
- [x] Add Academy course outlines, lesson delivery, final assessments and review-safe completion badges.
- [x] Add protected Games administration for content, clinical review, challenges, media, analytics and team permissions.
- [x] Add draft-safe duplicate and remove actions for games and courses; preserve learning history and course assessment references.
- [x] Polish the Games home, shared Academy/player layout, progress cards and content status presentation.
- [x] Fix current Games build/type errors; all 170 project tests and the platform build check pass.
- [ ] Verify real signed-in play, duplication/removal and administration. Blocked: external authenticated test session unavailable.

## Games design improvements
- [x] Simplify shared headers, strengthen daily challenges and add category browsing.
- [x] Focus gameplay on one question with progress, navigation and readable feedback.
- [x] Add lesson-by-lesson Academy reading, progress and expandable sources.
- [x] Organise admin editors with expandable outlines, sticky saving and content filters.
- [ ] Check phone and desktop layouts and run the project tests.
- [ ] Verify live signed-in gameplay and editing. Blocked: external authenticated test session unavailable.
- [ ] Add a stored media library and device-specific draft preview. Deferred: needs separate media-management work.
