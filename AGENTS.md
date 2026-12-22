<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Rules
- Professional categories use the shared validated category list and community_profiles.professional_category; signup captures it without granting roles, and institution search reads it directly. Why: keep registration, profile edits and referral filters consistent without inferring qualifications from prose.
- Institution and coach workspace identity uses the shared InstitutionWorkspaceHeader with wrapping names and a separate icon-only institution switcher. Why: long institution names must not compete with repeated selector text on mobile.
- Institution-admin signup uses the shared registration path and validated institution metadata; membership approval and database identity synchronization derive names/logos from schools, never grant access from editable metadata. Why: keep administrator identity institutional without bypassing approval.
- Android action-capable tokens are prefixed only after installed build detection and stripped before FCM delivery; legacy APKs retain notification payloads. Why: remotely updated web code must not silence older native apps.
- Community navigation reserves matching side-rail space on signed-in Home and authenticated community pages; staff workspace paths use the shared isWorkspacePath predicate to omit both navigation and its spacing. Why: avoid covered content and community icons inside clinical/admin workspaces.
- Staff workspaces share dropdown navigation and case grouping; saved case edits whitelist clinical fields and use the existing signed-in client/RLS with row IDs preserved. Why: keep navigation consistent and prevent edits from relinking records or changing ownership.
- Chat gestures use a shared tested hook; messaging reads and writes use the signed-in Supabase client with participant-scoped policies. Why: preserve existing chats while avoiding actions during scrolling and access outside a conversation.
- Forward chat attachments by downloading and re-uploading into the recipient conversation; never reuse the original private storage path. Why: recipient access must stay scoped to their own conversation.
- Chat photo viewing uses react-zoom-pan-pinch in a modal above the message screen. Why: support in-app pinch zoom without external navigation.
- Non-athlete profile editing reuses shared community fields through user-scoped server functions and never calls the athlete-save RPC; profile kind comes from user_roles. Why: preserve athlete records and prevent identity or role escalation without schema changes.
- Preserve the legacy /index preview address as a redirect to /. Why: saved editor navigation must open the existing homepage rather than a missing page.
- Backend is the user-connected external Supabase project; never enable Lovable Cloud. Why: user owns the data there.
- Roles live only in user_roles, assigned by the handle_new_user trigger. Why: prevents privilege escalation.
- Profile/athlete/organisation photos live in the private 'avatars' bucket, uploaded via the uploadPhoto server fn and shown with signed URLs. Why: workspace blocks public buckets.
- Sign-in aliases use each profile's unique VITO account ID; athlete and organisation IDs remain record-linking identifiers. Why: shared record IDs cannot safely identify one login account.

- Athlete Home, Discover and Profile share a portal presentation layer and reuse clinical data/functions; the existing staff dashboard remains separate. Why: preserve management flows while keeping community identity isolated from clinical records.
- Unavailable community features render honest empty states without querying undeployed tables. Why: avoid broken schemas and accidental clinical-directory exposure.
- Institution workspace (/workspace) scopes every view to one selected institution in the URL; institution roles live in school_users.role/status, and membership, registration, approvals and counts go through institution-checking SECURITY DEFINER functions. Why: one account can hold different roles across institutions without mixing data or granting global roles.
- Native push tokens are saved to the signed-in account on every auth change and app launch; Android alerts ask permission on first launch; no in-app APK update prompt (web content loads live from Vercel). Why: tokens arriving before sign-in were silently dropped.
- Every communications row and care-request response is delivered into participant-scoped workspace conversations; dashboard inbox summaries read those threads, while personal direct/group chats stay social. Why: clinical and institution interactions remain separate and replyable.

- Athlete care screens reuse the shared care-request destination rules and clinical data, with their own tabbed presentation. Why: modernize access without duplicating records or staff workflows.
- The athlete phone app lives in expo/ as its own install, separate from the Capacitor Android download, and reuses the existing Supabase accounts under signed-in access rules without adding website routes or schema. Why: the site, data and current APK must stay untouched.
- Reads from the private photo bucket pass the can_view_photo storage policy (referenced, viewer-permitted paths, plus a short window after upload); never widen it to all signed-in users. Why: athlete photos must follow athlete access rules.
- AI-written text is produced in server functions through @lovable.dev/ai-gateway from totals built by src/lib/injury-summary.ts (group filters only, small groups folded, minimum record count), and stays a draft until a staff member approves it. Why: no identifiable athlete data may reach the AI service, and nothing it writes is used unreviewed.
- Games content and scores are database-driven; server functions strip answer keys, score attempts and enforce Games-specific roles, with clinical approval required before health publication. Why: reusable activities without fabricated XP or unreviewed medical advice.
