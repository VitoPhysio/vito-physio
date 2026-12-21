import { dispatchPendingPushes } from "@/lib/notification.functions";
import { messageUnreadKey } from "@/hooks/use-message-unread";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCanGoBack, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, Ref } from "react";
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  Forward,
  Share2,
  Filter,
  LoaderCircle,
  MessageCircle,
  MessageCirclePlus,
  MoreVertical,
  Paperclip,
  Search,
  Send,
  Smile,
  UserPlus,
  UserRound,
  Video,
  Phone,
  Plus,
  Reply,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getMessageAttachmentMetadata } from "@/lib/message-attachments";
import { PhotoAvatar } from "@/components/vito/Photo";
import { Button } from "@/components/ui/button";
import { ChatPhotoViewer } from "@/components/vito/ChatPhotoViewer";
import { isAttachmentOnly } from "@/lib/chat-media";
import { isWorkspaceThread } from "@/lib/workspace-messaging";
import { MeetingDetails, modeLabel } from "@/components/vito/ConsultationWorkspace";
import { consultationStatusLabel } from "@/lib/consultation-lifecycle";
import { notificationActionSearch } from "@/lib/notification-actions";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useMessageGesture } from "@/hooks/use-message-gesture";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

export const Route = createFileRoute("/_authenticated/messages")({
  head: () => ({
    meta: [
      { title: "Messages — VITO Physio" },
      { name: "description", content: "Your private VITO Physio conversations." },
      { property: "og:title", content: "Messages — VITO Physio" },
      { property: "og:description", content: "Your private VITO Physio conversations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { conversation?: string; alertAction?: "reply" | "read"; box?: "social" | "workspace" } => ({
    ...notificationActionSearch(search),
    ...(search["box"] === "workspace" || search["box"] === "social" ? { box: search["box"] } : {}),
  }),
  component: MessagesPage,
});

type Profile = {
  id: string;
  full_name: string | null;
  avatar_path: string | null;
  role?: string | null;
};
type Reaction = {
  message_id: string;
  user_id: string;
  emoji: string;
};
type QuotedMessage = {
  id: string;
  sender_id: string;
  body: string;
  deleted: boolean;
};
type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  reply_to_id: string | null;
  deleted_at: string | null;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_content_type: string | null;
  attachment_size: number | null;
  attachment_url?: string | null;
  consultation_request_id?: string | null;
  reply_to: QuotedMessage | null;
  reactions: Reaction[];
};

type PendingAttachment = {
  file: File;
  previewUrl: string | null;
};

const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024;
type Participant = {
  conversation_id: string;
  user_id: string;
  last_read_at: string | null;
};
type Conversation = {
  id: string;
  kind: "direct" | "group" | "workspace";
  created_at: string;
  last_message_at: string;
};
type ConversationView = Conversation & {
  participants: Participant[];
  messages: Message[];
  otherProfiles: Profile[];
  latest: Message | null;
  unread: number;
  displayName: string;
  avatarPath: string | null;
  otherUserId: string | null;
  otherRole: string | null;
  /** False until the message interactions migration is applied. */
  interactive: boolean;
};

type Filter = "all" | "unread" | "read";
type MessagingUser = {
  id: string;
  full_name: string | null;
  avatar_path: string | null;
  role: string;
};

function MessagesPage() {
  const { user } = Route.useRouteContext();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [newConversationOpen, setNewConversationOpen] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [startingConversation, setStartingConversation] = useState(false);
  const [chatToDelete, setChatToDelete] = useState<ConversationView | null>(null);
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);

  const { conversation: linkedConversation, alertAction, box: linkedBox } = Route.useSearch();
  const [box, setBox] = useState<"social" | "workspace">(linkedBox ?? "social");
  const conversations = useQuery({
    queryKey: ["messages", user.id],
    queryFn: () => loadConversations(user.id),
    staleTime: 5_000,
  });

  useEffect(() => {
    const channel = supabase
      .channel(`messages-inbox-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["messages", user.id] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["messages", user.id] });
      })
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversation_participants",
          filter: `user_id=eq.${user.id}`,
        },
        () => void queryClient.invalidateQueries({ queryKey: ["messages", user.id] }),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, user.id]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (conversations.data ?? []).filter((conversation) => {
      if (isWorkspaceThread(conversation) !== (box === "workspace")) return false;
      const matchesFilter =
        filter === "all" ||
        (filter === "unread" ? conversation.unread > 0 : conversation.unread === 0);
      const matchesQuery =
        !needle ||
        `${conversation.displayName} ${conversation.latest?.body ?? ""}`
          .toLowerCase()
          .includes(needle);
      return matchesFilter && matchesQuery;
    });
  }, [conversations.data, filter, query, box]);
  const unreadByBox = useMemo(() => {
    const out = { social: 0, workspace: 0 };
    for (const c of conversations.data ?? []) out[isWorkspaceThread(c) ? "workspace" : "social"] += c.unread;
    return out;
  }, [conversations.data]);
  useEffect(() => {
    const linked = linkedConversation ? conversations.data?.find((c) => c.id === linkedConversation) : undefined;
    if (linked) setBox(isWorkspaceThread(linked) ? "workspace" : "social");
  }, [linkedConversation, conversations.data]);


  const selected =
    (conversations.data ?? []).find((conversation) => conversation.id === selectedId) ?? null;
  useEffect(() => {
    if (!linkedConversation || !conversations.data?.some((item) => item.id === linkedConversation)) return;
    if (alertAction !== "read") setSelectedId(linkedConversation);
    void supabase.rpc("mark_conversation_read", { _conversation_id: linkedConversation }).then(({ error }) => {
      if (!error) {
        void queryClient.invalidateQueries({ queryKey: ["messages", user.id] });
        void queryClient.invalidateQueries({ queryKey: messageUnreadKey(user.id) });
        if (alertAction === "read") {
          setSelectedId(null);
          toast.success("Conversation marked as read.");
          void navigate({ to: "/messages", search: { box }, replace: true });
        }
      } else if (alertAction === "read") {
        toast.error("Could not mark this conversation as read. Please try again.");
      }
    });
  }, [linkedConversation, alertAction, Boolean(conversations.data), queryClient, user.id, navigate, box]);

  // New messages arriving in the conversation you're looking at are read immediately,
  // so the Messages count stays accurate and no device push is sent for them.
  useEffect(() => {
    if (!selected || selected.unread === 0 || document.visibilityState !== "visible") return;
    void supabase.rpc("mark_conversation_read", { _conversation_id: selected.id }).then(({ error }) => {
      if (!error) {
        void queryClient.invalidateQueries({ queryKey: ["messages", user.id] });
        void queryClient.invalidateQueries({ queryKey: messageUnreadKey(user.id) });
      }
    });
  }, [selected?.id, selected?.unread, queryClient, user.id]);
  const messagingUsers = useQuery({
    queryKey: ["messaging-users", user.id],
    queryFn: () => loadMessagingUsers(),
    enabled: newConversationOpen,
    staleTime: 60_000,
    retry: 1,
  });
  const filteredUsers = useMemo(() => {
    const needle = userSearch.trim().toLowerCase();
    return (messagingUsers.data ?? [])
      .filter((member) => {
        if (!needle) return true;
        return `${member.full_name ?? ""} ${member.role}`.toLowerCase().includes(needle);
      })
      .sort((first, second) =>
        messagingUserDisplayName(first).localeCompare(messagingUserDisplayName(second), undefined, {
          sensitivity: "base",
        }),
      );
  }, [messagingUsers.data, userSearch]);

  async function startConversation(member: MessagingUser) {
    setStartingConversation(true);
    const { data: conversationId, error } = await supabase.rpc(box === "workspace" ? "create_workspace_conversation" : "create_direct_conversation", {
      _other_user: member.id,
    });
    setStartingConversation(false);
    if (error || !conversationId) {
      toast.error(error?.message ?? "Unable to start this conversation.");
      return;
    }
    setNewConversationOpen(false);
    setUserSearch("");
    await queryClient.invalidateQueries({ queryKey: ["messages", user.id] });
    setSelectedId(conversationId);
  }

  async function openConversation(conversation: ConversationView) {
    setSelectedId(conversation.id);
    const { error } = await supabase.rpc("mark_conversation_read", {
      _conversation_id: conversation.id,
    });
    if (!error) {
      void queryClient.invalidateQueries({ queryKey: ["messages", user.id] });
      void queryClient.invalidateQueries({ queryKey: messageUnreadKey(user.id) });
    }
  }

  async function toggleConversationReadState(conversation: ConversationView) {
    const markUnread = conversation.unread === 0;
    if (markUnread && selectedId === conversation.id) setSelectedId(null);
    const { error } = await supabase
      .from("conversation_participants")
      .update({ last_read_at: markUnread ? null : new Date().toISOString() })
      .eq("conversation_id", conversation.id)
      .eq("user_id", user.id);
    if (error) {
      toast.error("The conversation’s read status could not be updated.");
      return;
    }
    toast.success(markUnread ? "Chat marked as unread." : "Chat marked as read.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["messages", user.id] }),
      queryClient.invalidateQueries({ queryKey: messageUnreadKey(user.id) }),
    ]);
  }

  async function deleteChat() {
    const conversation = chatToDelete;
    if (!conversation || deletingChatId) return;
    setDeletingChatId(conversation.id);
    await supabase.rpc("mark_conversation_read", { _conversation_id: conversation.id });
    const { error } = await supabase
      .from("conversation_participants")
      .delete()
      .eq("conversation_id", conversation.id)
      .eq("user_id", user.id);
    setDeletingChatId(null);
    if (error) {
      toast.error("The chat could not be removed. Please try again.");
      return;
    }
    setChatToDelete(null);
    setSelectedId((current) => (current === conversation.id ? null : current));
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["messages", user.id] }),
      queryClient.invalidateQueries({ queryKey: messageUnreadKey(user.id) }),
    ]);
    toast.success("Chat removed from your inbox. Other participants keep their messages.");
  }

  function closeMessages() {
    if (canGoBack) {
      router.history.back();
      return;
    }
    void navigate({ to: "/" });
  }

  return (
    <div className="fixed inset-0 z-[100] side:left-20 flex h-[100dvh] min-h-0 min-w-0 flex-col overflow-hidden bg-background text-foreground">
      {!selected && (
        <header className="grid grid-cols-[minmax(0,1fr)_auto] shrink-0 items-center gap-2 border-b bg-card px-4 py-3 shadow-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={closeMessages}
              aria-label="Go back to previous page"
              className="grid size-10 shrink-0 place-items-center rounded-full text-primary transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft className="size-5" />
            </button>
            <PhotoAvatar
              path={null}
              name="Messages"
              className="size-10 bg-primary text-primary-foreground"
            />
            <div className="min-w-0">
              <h1 className="truncate text-xl font-black tracking-tight sm:text-2xl">Messages</h1>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Conversations with your VITO Physio team
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <Filter className="size-4" />
                  <span className="hidden sm:inline">{filterLabel(filter)}</span>
                  <ChevronDown className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {(["all", "unread", "read"] as Filter[]).map((value) => (
                  <DropdownMenuItem key={value} onSelect={() => setFilter(value)}>
                    {filterLabel(value)}
                    {filter === value && <Check className="ml-auto size-4 text-primary" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
      )}

      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)]">
        <aside
          className={`${selected ? "hidden md:flex" : "flex"} min-h-0 min-w-0 overflow-hidden flex-col border-r bg-muted/20`}
        >
          <div className="shrink-0 border-b p-4">
            <label className="flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-sm text-muted-foreground shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
              <Search className="size-4 shrink-0" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
              />
            </label>
            <div role="tablist" aria-label="Message type" className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1 text-sm font-semibold">
              {(["social", "workspace"] as const).map((value) => (
                <Button
                  key={value}
                  variant="ghost"
                  type="button"
                  role="tab"
                  aria-selected={box === value}
                  onClick={() => setBox(value)}
                  className={`flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 transition ${box === value ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}
                >
                  {value === "social" ? "Social" : "Workspace"}
                  {unreadByBox[value] > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{unreadByBox[value]}</span>}
                </Button>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {conversations.isLoading ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Loading conversations…
              </div>
            ) : conversations.error ? (
              <div className="flex flex-col items-center gap-3 p-6 text-center text-sm text-destructive">
                <p>{conversationErrorMessage(conversations.error)}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void conversations.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : filtered.length ? (
              filtered.map((conversation) => (
                <ConversationRow
                  key={conversation.id}
                  conversation={conversation}
                  selected={conversation.id === selectedId}
                  onSelect={() => void openConversation(conversation)}
                  onToggleReadState={() => void toggleConversationReadState(conversation)}
                  onDelete={() => setChatToDelete(conversation)}
                  onOpenProfile={(participantId) =>
                    window.location.assign(`/members/${participantId}`)
                  }
                />
              ))
            ) : (
              <EmptyInbox hasSearch={Boolean(query || filter !== "all")} />
            )}
          </div>
        </aside>

        <main
          className={`${selected ? "flex" : "hidden md:flex"} min-h-0 min-w-0 flex-col bg-secondary/25`}
        >
          {selected ? (
            <ChatView
              conversation={selected}
              focusReply={alertAction === "reply" && selected.id === linkedConversation}
              onReplyFocused={() => void navigate({ to: "/messages", search: { conversation: selected.id }, replace: true })}
              userId={user.id}
              onBack={() => setSelectedId(null)}
              onDelete={() => setChatToDelete(selected)}
              onOpenProfile={(participantId) => window.location.assign(`/members/${participantId}`)}
              onSent={() => {
                void queryClient.invalidateQueries({ queryKey: ["messages", user.id] });
                // Wake the device-push queue so recipients get the OS alert right away.
                void dispatchPendingPushes().catch(() => {});
              }}
            />
          ) : (
            <div className="m-auto max-w-sm px-8 text-center text-muted-foreground">
              <MessageCircle className="mx-auto mb-4 size-14 text-primary/70" />
              <h2 className="text-lg font-bold text-foreground">Select a conversation</h2>
              <p className="mt-2 text-sm">
                Choose a conversation to view messages and send a reply.
              </p>
            </div>
          )}
        </main>
      </div>

      {!selected && (
        <Button
          type="button"
          onClick={() => setNewConversationOpen(true)}
          aria-label="Start a new conversation"
          title="Start a new conversation"
          className="fixed bottom-6 right-5 z-20 size-16 rounded-full bg-primary p-0 text-primary-foreground shadow-[0_10px_28px_rgba(80,35,168,0.32)] transition hover:scale-105 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 sm:bottom-8 sm:right-8 sm:size-[4.5rem]"
        >
          <MessageCirclePlus className="size-8" strokeWidth={2.25} />
        </Button>
      )}

      {newConversationOpen && (
        <section
          aria-label="Start a new conversation"
          className="fixed inset-0 z-[130] flex h-[100dvh] min-h-0 flex-col bg-background text-foreground"
        >
          <header className="flex shrink-0 items-center gap-3 border-b bg-card px-4 py-3 shadow-sm sm:px-6">
            <button
              type="button"
              onClick={() => {
                setNewConversationOpen(false);
                setUserSearch("");
              }}
              aria-label="Close registered users"
              className="grid size-10 shrink-0 place-items-center rounded-full text-primary transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft className="size-5" />
            </button>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
              <UserPlus className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-black tracking-tight sm:text-2xl">
                New conversation
              </h2>
              <p className="truncate text-xs text-muted-foreground">
                Choose a registered VITO Physio user
              </p>
            </div>
          </header>

          <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col">
            <div className="shrink-0 border-b bg-background p-4 sm:p-5">
              <label className="flex items-center gap-3 rounded-xl border bg-card px-3 py-3 text-sm text-muted-foreground shadow-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                <Search className="size-5 shrink-0 text-primary" />
                <input
                  autoFocus
                  value={userSearch}
                  onChange={(event) => setUserSearch(event.target.value)}
                  placeholder="Search Vito users by name"
                  aria-label="Search Vito registered users by name"
                  className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                />
              </label>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto bg-muted/20">
              <div className="flex items-center justify-between border-b bg-background px-4 py-3 sm:px-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  {userSearch.trim() ? "Search results" : "All VITO Physio users"}
                </p>
                {!messagingUsers.isLoading && !messagingUsers.error && (
                  <span className="text-xs text-muted-foreground">
                    {filteredUsers.length} users
                  </span>
                )}
              </div>

              {messagingUsers.isLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 p-12 text-sm text-muted-foreground">
                  <LoaderCircle className="size-6 animate-spin text-primary" />
                  Loading registered users…
                </div>
              ) : messagingUsers.error ? (
                <div className="flex flex-col items-center gap-3 p-8 text-center text-sm text-destructive">
                  <p>{userPickerErrorMessage(messagingUsers.error)}</p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void messagingUsers.refetch()}
                  >
                    Try again
                  </Button>
                </div>
              ) : filteredUsers.length ? (
                <div className="divide-y">
                  {filteredUsers.map((member) => (
                    <div
                      key={member.id}
                      className="flex w-full items-center gap-3 border-b bg-card px-4 py-4 transition hover:bg-secondary sm:px-5"
                    >
                      <button
                        type="button"
                        onClick={() => window.location.assign(`/members/${member.id}`)}
                        aria-label={`Open ${messagingUserDisplayName(member)}'s profile`}
                        className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <PhotoAvatar
                          path={member.avatar_path}
                          name={member.full_name}
                          className="size-12"
                        />
                      </button>
                      <button
                        type="button"
                        disabled={startingConversation}
                        onClick={() => void startConversation(member)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-wait disabled:opacity-60"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-base font-semibold text-foreground">
                            {messagingUserDisplayName(member)}
                          </span>
                          <span className="mt-1 block truncate text-xs capitalize text-muted-foreground">
                            {member.role.replaceAll("_", " ")}
                          </span>
                        </span>
                        <MessageCircle className="size-5 shrink-0 text-primary" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 p-12 text-center text-sm text-muted-foreground">
                  <UserPlus className="size-8 text-primary/60" />
                  <p>
                    {userSearch.trim()
                      ? `No VITO users match “${userSearch}”.`
                      : "No registered VITO users found."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <AlertDialog
        open={Boolean(chatToDelete)}
        onOpenChange={(open) => {
          if (!open && !deletingChatId) setChatToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the conversation from your inbox and leaves the chat for your account. It
              does not delete messages for other participants.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(deletingChatId)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={Boolean(deletingChatId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void deleteChat();
              }}
            >
              {deletingChatId ? "Deleting…" : "Delete chat"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ConversationRow({
  conversation,
  selected,
  onSelect,
  onToggleReadState,
  onDelete,
  onOpenProfile,
}: {
  conversation: ConversationView;
  selected: boolean;
  onSelect: () => void;
  onToggleReadState: () => void;
  onDelete: () => void;
  onOpenProfile: (participantId: string) => void;
}) {
  const profileId = conversation.otherProfiles[0]?.id;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          tabIndex={0}
          role="group"
          aria-label={`Chat with ${conversation.displayName}. Long press or open the context menu for actions.`}
          className={`flex w-full items-center gap-3 border-b px-4 py-4 transition hover:bg-secondary/80 ${selected ? "bg-secondary" : "bg-card"}`}
        >
          {profileId ? (
            <button
              type="button"
              onClick={() => onOpenProfile(profileId)}
              aria-label={`Open ${conversation.displayName}'s profile`}
              className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <PhotoAvatar
                path={conversation.avatarPath}
                name={conversation.displayName}
                className="size-12"
              />
            </button>
          ) : (
            <PhotoAvatar
              path={conversation.avatarPath}
              name={conversation.displayName}
              className="size-12 shrink-0"
            />
          )}
          <button
            type="button"
            onClick={onSelect}
            aria-label={`Open conversation with ${conversation.displayName}`}
            className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="truncate font-bold">{conversation.displayName}</span>
              <span
                className={`shrink-0 text-xs ${conversation.unread ? "font-bold text-primary" : "text-muted-foreground"}`}
              >
                {formatChatTime(conversation.last_message_at)}
              </span>
            </span>
            <span className="mt-1 flex items-center gap-2">
              <span
                className={`min-w-0 flex-1 truncate text-sm ${conversation.unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}
              >
                {conversation.latest?.body ?? "No messages yet"}
              </span>
              {conversation.unread > 0 && (
                <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                  {conversation.unread > 99 ? "99+" : conversation.unread}
                </span>
              )}
            </span>
          </button>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuLabel>{conversation.displayName}</ContextMenuLabel>
        <ContextMenuItem onSelect={onSelect}>Open chat</ContextMenuItem>
        <ContextMenuItem onSelect={onToggleReadState}>
          {conversation.unread > 0 ? "Mark as read" : "Mark as unread"}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={onDelete} className="text-destructive focus:text-destructive">
          <Trash2 className="mr-2 size-4" /> Delete chat
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

function ChatView({
  conversation,
  focusReply,
  onReplyFocused,
  userId,
  onBack,
  onDelete,
  onOpenProfile,
  onSent,
}: {
  conversation: ConversationView;
  focusReply: boolean;
  onReplyFocused: () => void;
  userId: string;
  onBack: () => void;
  onDelete: () => void;
  onOpenProfile: (participantId: string) => void;
  onSent: () => void;
}) {
  const [body, setBody] = useState("");
  const [pendingAttachment, setPendingAttachment] = useState<PendingAttachment | null>(null);
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [actionsFor, setActionsFor] = useState<Message | null>(null);
  const [viewingPhoto, setViewingPhoto] = useState<Message | null>(null);
  const [forwarding, setForwarding] = useState<Message | null>(null);
  const [forwardSearch, setForwardSearch] = useState("");
  const [forwardBusy, setForwardBusy] = useState(false);
  const forwardUsers = useQuery({ queryKey: ["messaging-users", userId], queryFn: loadMessagingUsers, enabled: Boolean(forwarding), staleTime: 60_000 });
  const queryClient = useQueryClient();
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const messageRefs = useRef(new Map<string, HTMLDivElement>());
  const profilePhotoUserId = conversation.otherProfiles[0]?.id ?? conversation.otherUserId;
  const consultationIds = [...new Set(conversation.messages.flatMap((message) => message.consultation_request_id ? [message.consultation_request_id] : []))];
  const consultationCards = useQuery({
    queryKey: ["consultation-chat-cards", conversation.id, consultationIds],
    enabled: consultationIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("consultation_requests")
        .select("id, requester_user_id, assigned_to, status, contact_name, message, preferred_mode, preferred_details, accepted_mode, scheduled_at, meeting_details, completed_at")
        .in("id", consultationIds);
      if (error) throw error;
      const assigned = [...new Set((data ?? []).flatMap((row) => row.assigned_to ? [row.assigned_to] : []))];
      const names = assigned.length ? await supabase.rpc("get_sender_names", { _ids: assigned }) : { data: [], error: null };
      if (names.error) throw names.error;
      return { rows: data ?? [], names: new Map((names.data ?? []).map((person) => [person.id, person.full_name ?? "VITO clinician"])) };
    },
    staleTime: 5_000,
  });
  const consultationIdsKey = consultationIds.join(",");
  useEffect(() => {
    if (!consultationIdsKey) return;
    let channel = supabase.channel(`consultation-card-${conversation.id}`);
    for (const id of consultationIdsKey.split(",").filter(Boolean)) {
      channel = channel.on("postgres_changes", { event: "UPDATE", schema: "public", table: "consultation_requests", filter: `id=eq.${id}` }, () => {
        void queryClient.invalidateQueries({ queryKey: ["consultation-chat-cards", conversation.id] });
      });
    }
    channel.subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [consultationIdsKey, conversation.id, queryClient]);

  useEffect(() => {
    if (!focusReply) return;
    inputRef.current?.focus();
    onReplyFocused();
  }, [focusReply, onReplyFocused]);

  useEffect(() => {
    historyRef.current?.scrollTo({ top: historyRef.current.scrollHeight });
  }, [conversation.messages.length, conversation.id]);

  useEffect(() => {
    setReplyTo(null);
    setActionsFor(null);
    setViewingPhoto(null);
    setForwarding(null);
  }, [conversation.id]);

  useEffect(() => {
    if (!highlightedId) return;
    const timer = window.setTimeout(() => setHighlightedId(null), 1600);
    return () => window.clearTimeout(timer);
  }, [highlightedId]);

  useEffect(() => {
    return () => {
      if (pendingAttachment?.previewUrl) URL.revokeObjectURL(pendingAttachment.previewUrl);
    };
  }, [pendingAttachment?.previewUrl]);

  function senderLabel(senderId: string) {
    if (senderId === userId) return "You";
    const profile = conversation.otherProfiles.find((member) => member.id === senderId);
    return profile?.full_name || "VITO Physio member";
  }

  function startReply(message: Message) {
    if (!conversation.interactive) {
      toast.info("Replies become available once message interactions are enabled.");
      return;
    }
    if (message.deleted_at) return;
    setReplyTo(message);
    inputRef.current?.focus();
  }

  function jumpToMessage(messageId: string) {
    const target = messageRefs.current.get(messageId);
    if (!target) {
      toast.info("The original message is no longer available.");
      return;
    }
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedId(messageId);
  }

  function selectAttachment(file: File | undefined) {
    if (!file) return;
    if (file.size === 0) {
      toast.error("Empty files cannot be sent.");
      return;
    }
    if (file.size > MAX_ATTACHMENT_SIZE) {
      toast.error("Pictures and files must be 25 MB or smaller.");
      return;
    }
    const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
    setPendingAttachment((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return { file, previewUrl };
    });
  }

  function clearAttachment() {
    setPendingAttachment((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
    if (attachmentInputRef.current) attachmentInputRef.current.value = "";
  }

  async function sendMessage() {
    const text = body.trim();
    if ((!text && !pendingAttachment) || sending) return;
    setSending(true);
    let uploadedPath: string | null = null;
    if (pendingAttachment) {
      const safeName = pendingAttachment.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      uploadedPath = `${conversation.id}/${userId}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from("message-attachments")
        .upload(uploadedPath, pendingAttachment.file, {
          contentType: pendingAttachment.file.type || "application/octet-stream",
          upsert: false,
        });
      if (uploadError) {
        setSending(false);
        toast.error("The picture or file could not be uploaded. Please try again.");
        return;
      }
    }
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversation.id,
      sender_id: userId,
      body: text || "Shared an attachment",
      ...getMessageAttachmentMetadata(pendingAttachment?.file ?? null, uploadedPath),
      ...(replyTo && conversation.interactive ? { reply_to_id: replyTo.id } : {}),
    });
    if (error) {
      if (uploadedPath) void supabase.storage.from("message-attachments").remove([uploadedPath]);
      setSending(false);
      toast.error("Your message could not be sent. Please try again.");
      return;
    }
    setSending(false);
    setBody("");
    setReplyTo(null);
    clearAttachment();
    onSent();
  }

  async function toggleReaction(message: Message, emoji: string) {
    if (!conversation.interactive || message.deleted_at) return;
    const current = message.reactions.find((reaction) => reaction.user_id === userId);
    const { error } =
      current?.emoji === emoji
        ? await supabase
            .from("message_reactions")
            .delete()
            .eq("message_id", message.id)
            .eq("user_id", userId)
        : await supabase
            .from("message_reactions")
            .upsert(
              { message_id: message.id, user_id: userId, emoji },
              { onConflict: "message_id,user_id" },
            );
    if (error) {
      toast.error("Your reaction could not be saved. Please try again.");
      return;
    }
    onSent();
  }

  async function deleteForMe(message: Message) {
    const { error } = await supabase
      .from("message_hidden")
      .insert({ message_id: message.id, user_id: userId });
    if (error) {
      toast.error("The message could not be deleted. Please try again.");
      return;
    }
    if (replyTo?.id === message.id) setReplyTo(null);
    toast.success("Message deleted for you.");
    onSent();
  }

  async function deleteForEveryone(message: Message) {
    const { error } = await supabase.rpc("delete_message_for_everyone", {
      _message_id: message.id,
    });
    if (error) {
      toast.error("The message could not be deleted for everyone. Please try again.");
      return;
    }
    if (replyTo?.id === message.id) setReplyTo(null);
    toast.success("Message deleted for everyone.");
    onSent();
  }

  async function copyMessage(message: Message) {
    try {
      await navigator.clipboard.writeText(message.body);
      toast.success("Message copied.");
    } catch {
      toast.error("Unable to copy this message.");
    }
  }

  async function shareMessage(message: Message) {
    if (message.attachment_url && message.attachment_content_type?.startsWith("image/")) {
      setViewingPhoto(message);
      return;
    }
    try {
      if (navigator.share) await navigator.share({ text: message.body });
      else await copyMessage(message);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Unable to share this message.");
    }
  }

  async function forwardMessage(member: MessagingUser) {
    if (!forwarding || forwardBusy || forwarding.deleted_at) return;
    setForwardBusy(true);
    let uploadedPath: string | null = null;
    try {
      const { data: targetId, error: targetError } = await supabase.rpc("create_direct_conversation", { _other_user: member.id });
      if (targetError || !targetId) throw targetError ?? new Error("Conversation unavailable");
      let file: File | null = null;
      if (forwarding.attachment_path) {
        const { data: blob, error: readError } = await supabase.storage.from("message-attachments").download(forwarding.attachment_path);
        if (readError || !blob) throw readError ?? new Error("Attachment unavailable");
        file = new File([blob], forwarding.attachment_name ?? "attachment", { type: forwarding.attachment_content_type ?? blob.type });
        uploadedPath = `${targetId}/${userId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: uploadError } = await supabase.storage.from("message-attachments").upload(uploadedPath, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
      }
      const { error } = await supabase.from("messages").insert({ conversation_id: targetId, sender_id: userId, body: forwarding.body, ...getMessageAttachmentMetadata(file, uploadedPath) });
      if (error) throw error;
      setForwarding(null);
      setForwardSearch("");
      toast.success("Message forwarded.");
      onSent();
    } catch {
      if (uploadedPath) void supabase.storage.from("message-attachments").remove([uploadedPath]);
      toast.error("Unable to forward this message. Please try again.");
    } finally { setForwardBusy(false); }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    } else if (event.key === "Escape" && replyTo) {
      setReplyTo(null);
    }
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-3 text-card-foreground shadow-sm sm:px-5">
        <button
          type="button"
          onClick={onBack}
          className="grid size-9 shrink-0 place-items-center rounded-full text-primary hover:bg-secondary md:hidden"
          aria-label="Back to messages"
        >
          <ArrowLeft className="size-5" />
        </button>
        {profilePhotoUserId ? (
          <button
            type="button"
            onClick={() => onOpenProfile(profilePhotoUserId)}
            aria-label={`Open ${conversation.displayName}'s profile`}
            className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <PhotoAvatar
              path={conversation.avatarPath}
              name={conversation.displayName}
              className="size-11"
            />
          </button>
        ) : (
          <PhotoAvatar
            path={conversation.avatarPath}
            name={conversation.displayName}
            className="size-11 shrink-0"
          />
        )}
        <div className="min-w-0 flex-1">
          {conversation.otherUserId ? (
            <button
              type="button"
              onClick={() => conversation.otherUserId && onOpenProfile(conversation.otherUserId)}
              className="block max-w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <h2 className="truncate font-bold">{conversation.displayName}</h2>
            </button>
          ) : (
            <h2 className="truncate font-bold">{conversation.displayName}</h2>
          )}
          <p className="truncate text-xs text-muted-foreground">{roleLabel(conversation.otherRole)}</p>
        </div>
        <button
          type="button"
          disabled
          title="Voice calls are coming soon"
          aria-label="Voice calls are not available"
          className="hidden rounded-full p-2 text-muted-foreground opacity-50 sm:inline-flex"
        >
          <Phone className="size-5" />
        </button>
        <button
          type="button"
          disabled
          title="Video calls are coming soon"
          aria-label="Video calls are not available"
          className="hidden rounded-full p-2 text-muted-foreground opacity-50 sm:inline-flex"
        >
          <Video className="size-5" />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Conversation options"
              className="rounded-full p-2 text-muted-foreground hover:bg-secondary"
            >
              <MoreVertical className="size-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={onDelete}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 size-4" /> Delete chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div
        ref={historyRef}
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-background px-4 py-5 sm:px-8"
        style={{
          backgroundImage: "url('/chat-wallpaper.svg')",
          backgroundSize: "520px 520px",
          backgroundRepeat: "repeat",
          backgroundAttachment: "local",
        }}
      >
        <div className="mx-auto flex min-w-0 max-w-3xl flex-col gap-3">
          {conversation.messages.length ? (
            conversation.messages.map((message, index) => {
              const mine = message.sender_id === userId;
              const previous = conversation.messages[index - 1];
              const showDate = !previous || !sameDay(previous.created_at, message.created_at);
              return (
                <div key={message.id}>
                  {showDate && (
                    <p className="mx-auto mb-3 w-fit rounded-full border border-border bg-secondary px-3 py-1 text-[11px] font-semibold text-secondary-foreground shadow-sm">
                      {formatDateCategory(message.created_at)}
                    </p>
                  )}
                  <MessageBubble
                    ref={(node) => {
                      if (node) messageRefs.current.set(message.id, node);
                      else messageRefs.current.delete(message.id);
                    }}
                    message={message}
                    mine={mine}
                    userId={userId}
                    canSwipe={conversation.interactive && !message.deleted_at}
                    highlighted={highlightedId === message.id}
                    quotedSender={message.reply_to ? senderLabel(message.reply_to.sender_id) : null}
                    onOpenActions={() => setActionsFor(message)}
                    onReply={() => startReply(message)}
                    onJumpTo={jumpToMessage}
                    onToggleReaction={(emoji) => void toggleReaction(message, emoji)}
                    onOpenPhoto={() => setViewingPhoto(message)}
                    consultation={consultationCards.data?.rows.find((row) => row.id === message.consultation_request_id)}
                    clinicianName={consultationCards.data?.names.get(consultationCards.data.rows.find((row) => row.id === message.consultation_request_id)?.assigned_to ?? "")}
                  />
                </div>
              );
            })
          ) : (
            <div className="m-auto py-20 text-center text-sm text-muted-foreground">
              Start the conversation with a message.
            </div>
          )}
        </div>
      </div>

      {replyTo && (
        <div className="flex shrink-0 items-center gap-3 border-t bg-card px-3 pt-3">
          <div className="min-w-0 flex-1 rounded-lg border-l-4 border-primary bg-secondary/60 px-3 py-2">
            <p className="text-xs font-bold text-primary">
              Replying to {senderLabel(replyTo.sender_id)}
            </p>
            <p className="truncate text-xs text-muted-foreground">{replyTo.body}</p>
          </div>
          <button
            type="button"
            onClick={() => setReplyTo(null)}
            aria-label="Cancel reply"
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {pendingAttachment && (
        <div className="flex shrink-0 items-center gap-3 border-t bg-card px-3 pt-3">
          {pendingAttachment.previewUrl ? (
            <img
              src={pendingAttachment.previewUrl}
              alt="Selected attachment preview"
              className="size-12 rounded-lg object-cover"
            />
          ) : (
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
              <Paperclip className="size-5" />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {pendingAttachment.file.name}
          </span>
          <button
            type="button"
            onClick={clearAttachment}
            aria-label="Remove selected attachment"
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-secondary"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <form
        className="flex shrink-0 items-center gap-2 border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        onSubmit={(event) => {
          event.preventDefault();
          void sendMessage();
        }}
      >
        <input
          ref={attachmentInputRef}
          type="file"
          accept="image/*,*/*"
          className="sr-only"
          onChange={(event) => {
            selectAttachment(event.target.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
        <div className="flex min-w-0 flex-1 items-center rounded-full border bg-background px-1.5 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
          <button
            type="button"
            onClick={() => attachmentInputRef.current?.click()}
            disabled={sending}
            title="Add a picture or file"
            aria-label="Add a picture or file"
            className="grid size-9 shrink-0 place-items-center rounded-full text-primary transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-5" />
          </button>
          <input
            ref={inputRef}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
            placeholder="Write a message…"
            aria-label="Message"
            className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm outline-none"
          />
        </div>
        <button
          type="button"
          disabled
          title="Emoji picker is coming soon"
          aria-label="Emoji picker is not available"
          className="hidden rounded-full p-2 text-muted-foreground opacity-50 sm:inline-flex"
        >
          <Smile className="size-5" />
        </button>
        <button
          type="submit"
          disabled={sending || (!body.trim() && !pendingAttachment)}
          aria-label="Send message"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="size-4" />
        </button>
      </form>

      {actionsFor && (
        <MessageActionSheet
          message={actionsFor}
          mine={actionsFor.sender_id === userId}
          interactive={conversation.interactive}
          myReaction={actionsFor.reactions.find((reaction) => reaction.user_id === userId)?.emoji}
          onClose={() => setActionsFor(null)}
          onReact={(emoji) => void toggleReaction(actionsFor, emoji)}
          onReply={() => startReply(actionsFor)}
          onCopy={() => void copyMessage(actionsFor)}
          onForward={() => { setForwardSearch(""); setForwarding(actionsFor); }}
          onShare={() => void shareMessage(actionsFor)}
          onDeleteForMe={() => void deleteForMe(actionsFor)}
          onDeleteForEveryone={() => void deleteForEveryone(actionsFor)}
        />
      )}
      {viewingPhoto?.attachment_url && <ChatPhotoViewer key={viewingPhoto.id} url={viewingPhoto.attachment_url} name={viewingPhoto.attachment_name ?? "Photo"} onClose={() => setViewingPhoto(null)} onForward={() => { setForwardSearch(""); setForwarding(viewingPhoto); setViewingPhoto(null); }} />}
      <Dialog open={Boolean(forwarding)} onOpenChange={(open) => { if (!open && !forwardBusy) setForwarding(null); }}>
        <DialogContent className="z-[180] w-[calc(100%_-_2rem)]" overlayClassName="z-[179]" aria-describedby={undefined}>
          <DialogTitle>Forward message</DialogTitle>
          <input value={forwardSearch} onChange={(event) => setForwardSearch(event.target.value)} aria-label="Search forwarding recipients" placeholder="Search users" className="min-w-0 w-full rounded-md border bg-background p-3 text-sm" />
          <div className="max-h-[50dvh] overflow-y-auto">
            {forwardUsers.isLoading ? <p className="py-4 text-sm">Loading users…</p> : forwardUsers.error ? <Button variant="outline" onClick={() => void forwardUsers.refetch()}>Try again</Button> : <>
              {(forwardUsers.data ?? []).filter((member) => member.id !== userId && messagingUserDisplayName(member).toLowerCase().includes(forwardSearch.toLowerCase())).map((member) => <Button key={member.id} variant="ghost" disabled={forwardBusy} className="h-auto w-full justify-start gap-3 py-3" onClick={() => void forwardMessage(member)}><PhotoAvatar path={member.avatar_path} name={member.full_name} className="size-9 shrink-0" /><span className="min-w-0 flex-1 truncate text-left">{messagingUserDisplayName(member)}</span><Forward className="size-4 shrink-0" /></Button>)}
              {!forwardUsers.data?.some((member) => member.id !== userId && messagingUserDisplayName(member).toLowerCase().includes(forwardSearch.toLowerCase())) && <p className="py-4 text-sm text-muted-foreground">No matching users.</p>}
            </>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ConsultationChatCard({
  consultation,
  clinicianName,
  userId,
}: {
  consultation: {
    id: string;
    requester_user_id: string | null;
    assigned_to: string | null;
    status: string;
    contact_name: string;
    message: string;
    preferred_mode: string;
    preferred_details: string | null;
    accepted_mode: string | null;
    scheduled_at: string | null;
    meeting_details: string | null;
    completed_at: string | null;
  };
  clinicianName?: string | undefined;
  userId: string;
}) {
  const isClinician = consultation.assigned_to === userId;
  const href = isClinician
    ? `/dashboard?section=consultations&request=${consultation.id}`
    : `/dashboard?section=requests&consultation=${consultation.id}`;
  return (
    <section className="my-1 w-full min-w-[min(17rem,75vw)] max-w-md overflow-hidden rounded-xl border border-primary/20 bg-background text-foreground shadow-sm" aria-label="Consultation request card">
      <div className="flex items-start justify-between gap-3 bg-primary/5 px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">Consultation</p>
          <p className="mt-0.5 truncate text-sm font-bold">{consultationStatusLabel(consultation.status, true)}</p>
        </div>
        <span className="rounded-full border bg-background px-2 py-1 text-[10px] font-semibold">{modeLabel(consultation.accepted_mode ?? consultation.preferred_mode)}</span>
      </div>
      <div className="space-y-2.5 p-3 text-xs">
        <div>
          <p className="font-semibold">{clinicianName ? `Clinician · ${clinicianName}` : "Awaiting clinician assignment"}</p>
          <p className="mt-0.5 text-muted-foreground">Preferred · {modeLabel(consultation.preferred_mode)}</p>
        </div>
        <p className="line-clamp-3 whitespace-pre-wrap break-words text-muted-foreground">{consultation.message}</p>
        {consultation.status === "confirmed" && consultation.accepted_mode && (
          <div className="space-y-1 rounded-lg border border-primary/15 bg-primary/5 p-2.5">
            {consultation.scheduled_at && <p className="font-semibold">{new Date(consultation.scheduled_at).toLocaleString()}</p>}
            {consultation.meeting_details && <MeetingDetails mode={consultation.accepted_mode} value={consultation.meeting_details} />}
          </div>
        )}
        {consultation.status === "completed" && <p className="font-semibold text-emerald-700">Marked successful by your clinician</p>}
        <a className="inline-flex min-h-9 items-center justify-center rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90" href={href}>
          {isClinician ? "Open consultation workspace" : "View consultation · reply here"}
        </a>
      </div>
    </section>
  );
}

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const MORE_REACTIONS = [
  "🔥",
  "👏",
  "🎉",
  "💪",
  "😍",
  "😊",
  "🤔",
  "😅",
  "😎",
  "🙌",
  "👌",
  "💯",
  "😡",
  "😴",
  "🤝",
  "✅",
];
function MessageBubble({
  ref,
  message,
  mine,
  userId,
  canSwipe,
  highlighted,
  quotedSender,
  onOpenActions,
  onReply,
  onJumpTo,
  onToggleReaction,
  onOpenPhoto,
  consultation,
  clinicianName,
}: {
  ref: Ref<HTMLDivElement>;
  message: Message;
  mine: boolean;
  userId: string;
  canSwipe: boolean;
  highlighted: boolean;
  quotedSender: string | null;
  onOpenActions: () => void;
  onReply: () => void;
  onJumpTo: (messageId: string) => void;
  onToggleReaction: (emoji: string) => void;
  onOpenPhoto: () => void;
  consultation?: {
    id: string;
    requester_user_id: string | null;
    assigned_to: string | null;
    status: string;
    contact_name: string;
    message: string;
    preferred_mode: string;
    preferred_details: string | null;
    accepted_mode: string | null;
    scheduled_at: string | null;
    meeting_details: string | null;
    completed_at: string | null;
  } | undefined;
  clinicianName?: string | undefined;
}) {
  const { offset, progress, handlers } = useMessageGesture(canSwipe, onOpenActions, onReply);
  const deleted = Boolean(message.deleted_at);
  const attachmentOnly = isAttachmentOnly(message);

  const reactionGroups = useMemo(() => {
    const groups = new Map<string, { count: number; mine: boolean }>();
    for (const reaction of message.reactions) {
      const group = groups.get(reaction.emoji) ?? { count: 0, mine: false };
      group.count += 1;
      group.mine ||= reaction.user_id === userId;
      groups.set(reaction.emoji, group);
    }
    return [...groups.entries()];
  }, [message.reactions, userId]);

  return (
    <div
      ref={ref}
      className={`relative flex min-w-0 flex-col rounded-2xl transition-colors duration-700 ${mine ? "items-end" : "items-start"} ${highlighted ? "bg-primary/15" : ""}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute left-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-secondary text-primary"
        style={{
          opacity: progress,
          transform: `translateY(-50%) scale(${progress >= 1 ? 1.1 : 0.8})`,
        }}
      >
        <Reply className="size-4" />
      </span>
      <div
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={`Message options for “${message.body.slice(0, 60)}”`}
        {...handlers}
        style={{
          transform: offset ? `translateX(${offset}px)` : undefined,
          transition: offset ? "none" : "transform 180ms ease-out",
        }}
        className={`${attachmentOnly ? "max-w-[92%] rounded-none bg-transparent p-0 shadow-none" : "max-w-[92%] rounded-[1.25rem] px-4 py-3 shadow-md"} cursor-pointer touch-pan-y select-none [-webkit-touch-callout:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:max-w-[78%] ${attachmentOnly ? "" : mine ? "rounded-br-md rounded-tr-md bg-primary text-primary-foreground" : "rounded-bl-md rounded-tl-md border bg-card"}`}
      >
        {message.reply_to && !deleted && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              if (message.reply_to) onJumpTo(message.reply_to.id);
            }}
            className={`mb-1.5 block w-full rounded-lg border-l-4 px-2.5 py-1.5 text-left text-xs ${mine ? "border-primary-foreground/70 bg-primary-foreground/15" : "border-primary bg-secondary/70"}`}
          >
            <span
              className={`block font-bold ${mine ? "text-primary-foreground" : "text-primary"}`}
            >
              {quotedSender}
            </span>
            <span
              className={`line-clamp-2 ${mine ? "text-primary-foreground/80" : "text-muted-foreground"} ${message.reply_to.deleted ? "italic" : ""}`}
            >
              {message.reply_to.body}
            </span>
          </button>
        )}
        {deleted ? (
          <p
            className={`flex items-center gap-1.5 text-sm italic ${mine ? "text-primary-foreground/80" : "text-muted-foreground"}`}
          >
            <Ban className="size-3.5" />
            {mine ? "You deleted this message" : "This message was deleted"}
          </p>
        ) : (
          <>
            {message.attachment_url && message.attachment_content_type?.startsWith("image/") && (
              <Button
                variant="ghost"
                type="button"
                aria-label={`Open photo ${message.attachment_name ?? "Shared picture"}`}
                onClick={(event) => { event.stopPropagation(); onOpenPhoto(); }}
                className="mb-1 block h-auto max-w-full overflow-hidden rounded-none bg-transparent p-0 hover:bg-transparent"
              >
                <img
                  src={message.attachment_url}
                  alt={message.attachment_name ?? "Shared picture"}
                  className="max-h-64 max-w-full object-contain"
                />
              </Button>
            )}
            {message.attachment_url && !message.attachment_content_type?.startsWith("image/") && (
              <a
                href={message.attachment_url}
                target="_blank"
                rel="noreferrer"
                onClick={(event) => event.stopPropagation()}
                className={`mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${mine ? "bg-primary-foreground/15" : "bg-secondary"}`}
              >
                <Paperclip className="size-4 shrink-0" />
                <span className="min-w-0 truncate">{message.attachment_name ?? "Shared file"}</span>
              </a>
            )}
            {consultation && (
              <ConsultationChatCard consultation={consultation} clinicianName={clinicianName} userId={userId} />
            )}
            {!message.consultation_request_id && message.body !== "Shared an attachment" && (
              <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed">{message.body}</p>
            )}
          </>
        )}
        <div
          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${mine && !attachmentOnly ? "text-primary-foreground/75" : "text-muted-foreground"}`}
        >
          {formatMessageTime(message.created_at)}
          {mine && !deleted && <CheckCheck className="size-3" />}
        </div>
      </div>
      {reactionGroups.length > 0 && (
        <div
          className={`-mt-2 flex flex-wrap gap-1 px-2 ${mine ? "justify-end" : "justify-start"}`}
        >
          {reactionGroups.map(([emoji, group]) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onToggleReaction(emoji)}
              aria-label={`${emoji} reaction, ${group.count}${group.mine ? ", including you. Tap to remove yours" : ". Tap to react"}`}
              className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs shadow-sm transition hover:scale-105 ${group.mine ? "border-primary/50 bg-secondary" : "bg-card"}`}
            >
              <span>{emoji}</span>
              {group.count > 1 && (
                <span className="font-semibold text-muted-foreground">{group.count}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MessageActionSheet({
  message,
  mine,
  interactive,
  myReaction,
  onClose,
  onReact,
  onReply,
  onCopy,
  onForward,
  onShare,
  onDeleteForMe,
  onDeleteForEveryone,
}: {
  message: Message;
  mine: boolean;
  interactive: boolean;
  myReaction: string | undefined;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onCopy: () => void;
  onForward: () => void;
  onShare: () => void;
  onDeleteForMe: () => void;
  onDeleteForEveryone: () => void;
}) {
  const [step, setStep] = useState<"menu" | "delete">("menu");
  const [showMore, setShowMore] = useState(false);
  const deleted = Boolean(message.deleted_at);
  const firstActionRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const openedAt = useRef(Date.now());

  useEffect(() => {
    firstActionRef.current?.focus();
    function handleKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") closeRef.current();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  function run(action: () => void) {
    action();
    onClose();
  }

  const itemClass =
    "flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-medium transition hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none";

  return (
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-foreground/45 backdrop-blur-[2px] sm:items-center"
      onClick={() => {
        // Ignore the release of the long press that opened the sheet.
        if (Date.now() - openedAt.current > 350) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Message options"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-2xl animate-in slide-in-from-bottom-4 fade-in sm:rounded-3xl"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-muted sm:hidden" />
        <p
          className={`mx-5 mt-4 line-clamp-3 rounded-2xl px-4 py-2.5 text-sm ${mine ? "bg-primary text-primary-foreground" : "border bg-background"} ${deleted ? "italic opacity-80" : ""}`}
        >
          {deleted ? "This message was deleted" : message.body}
        </p>

        {step === "menu" ? (
          <>
            {interactive && !deleted && (
              <div className="px-4 pt-4">
                <div className="flex items-center justify-between gap-1 rounded-full border bg-background px-2 py-1.5 shadow-sm">
                  {QUICK_REACTIONS.map((emoji) => (
                    <Button
                      variant="ghost"
                      key={emoji}
                      type="button"
                      onClick={() => run(() => onReact(emoji))}
                      aria-label={
                        myReaction === emoji ? `Remove ${emoji} reaction` : `React with ${emoji}`
                      }
                      aria-pressed={myReaction === emoji}
                      className={`grid size-10 place-items-center rounded-full text-2xl transition hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${myReaction === emoji ? "bg-secondary" : ""}`}
                    >
                      {emoji}
                    </Button>
                  ))}
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => setShowMore((value) => !value)}
                    aria-label={showMore ? "Hide more reactions" : "Show more reactions"}
                    aria-expanded={showMore}
                    className="grid size-10 place-items-center rounded-full bg-secondary text-muted-foreground transition hover:text-primary"
                  >
                    <Plus className={`size-5 transition ${showMore ? "rotate-45" : ""}`} />
                  </Button>
                </div>
                {showMore && (
                  <div className="mt-2 grid grid-cols-8 gap-1 rounded-2xl border bg-background p-2">
                    {MORE_REACTIONS.map((emoji) => (
                      <Button
                        variant="ghost"
                        key={emoji}
                        type="button"
                        onClick={() => run(() => onReact(emoji))}
                        aria-label={
                          myReaction === emoji ? `Remove ${emoji} reaction` : `React with ${emoji}`
                        }
                        aria-pressed={myReaction === emoji}
                        className={`grid aspect-square place-items-center rounded-full text-xl transition hover:scale-125 ${myReaction === emoji ? "bg-secondary" : ""}`}
                      >
                        {emoji}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-3 divide-y border-t">
              {!deleted && (
                <Button
                  variant="ghost"
                  ref={firstActionRef}
                  type="button"
                  className={itemClass}
                  onClick={() => run(onReply)}
                >
                  <Reply className="size-5 text-primary" /> Reply
                </Button>
              )}
              {!deleted && (
                <Button
                  variant="ghost"
                  type="button"
                  className={itemClass}
                  onClick={() => run(onCopy)}
                >
                  <Copy className="size-5 text-primary" /> Copy
                </Button>
              )}
              {!deleted && <>
                <Button variant="ghost" type="button" className={itemClass} onClick={() => run(onForward)}><Forward className="size-5 text-primary" /> Forward</Button>
                <Button variant="ghost" type="button" className={itemClass} onClick={() => run(onShare)}><Share2 className="size-5 text-primary" /> Share</Button>
              </>}
              {interactive && (
                <Button
                  variant="ghost"
                  ref={deleted ? firstActionRef : undefined}
                  type="button"
                  className={`${itemClass} text-destructive`}
                  onClick={() => setStep("delete")}
                >
                  <Trash2 className="size-5" /> Delete
                </Button>
              )}
              {!interactive && (
                <p className="px-5 py-3 text-xs text-muted-foreground">
                  Reactions and deleting become available once message interactions are enabled.
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="mt-3 border-t">
            <p className="px-5 pt-4 text-base font-bold">Delete message?</p>
            <p className="px-5 pt-1 text-xs text-muted-foreground">
              {mine && !deleted
                ? "Delete it just from your inbox, or remove it for everyone in this chat."
                : "This removes the message from your inbox only."}
            </p>
            <div className="mt-3 divide-y border-t">
              {mine && !deleted && (
                <Button
                  variant="ghost"
                  type="button"
                  className={`${itemClass} text-destructive`}
                  onClick={() => run(onDeleteForEveryone)}
                >
                  <Trash2 className="size-5" /> Delete for everyone
                </Button>
              )}
              <Button
                variant="ghost"
                type="button"
                className={`${itemClass} text-destructive`}
                onClick={() => run(onDeleteForMe)}
              >
                <Trash2 className="size-5" /> Delete for me
              </Button>
              <Button
                variant="ghost"
                type="button"
                className={itemClass}
                onClick={() => setStep("menu")}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

async function loadMessagingUsers(): Promise<MessagingUser[]> {
  const { data, error } = await supabase.rpc("list_messaging_users", {});
  if (error) throw error;
  return data ?? [];
}

async function loadConversations(userId: string): Promise<ConversationView[]> {
  const { data: memberships, error: membershipError } = await supabase
    .from("conversation_participants")
    .select("conversation_id,user_id,last_read_at")
    .eq("user_id", userId);
  if (membershipError) throw membershipError;
  const ids = (memberships ?? []).map((row: Participant) => row.conversation_id);
  if (!ids.length) return [];

  const [
    { data: conversations, error: conversationError },
    { data: allParticipants, error: participantError },
    { messages, interactive },
  ] = await Promise.all([
    supabase
      .from("conversations")
      .select("id,kind,created_at,last_message_at")
      .in("id", ids)
      .order("last_message_at", { ascending: false }),
    supabase
      .from("conversation_participants")
      .select("conversation_id,user_id,last_read_at")
      .in("conversation_id", ids),
    loadMessageRows(ids),
  ]);
  if (conversationError || participantError) throw conversationError ?? participantError;
  const { reactions, hidden } = await loadMessageInteractions(userId, interactive);

  const participantIds = [
    ...new Set((allParticipants ?? []).map((row: Participant) => row.user_id)),
  ];
  const [{ data: directoryUsers, error: directoryError }, conversationProfiles] = await Promise.all(
    [
      supabase.rpc("list_messaging_users", {}),
      Promise.all(
        participantIds.map(async (participantId) => {
          const { data, error } = await supabase.rpc("get_messaging_member_profile", {
            _user_id: participantId,
          });
          if (error) throw error;
          return data?.[0] ?? null;
        }),
      ),
    ],
  );
  if (directoryError) throw directoryError;
  const roleMap = new Map(
    (directoryUsers ?? []).map((member) => [member.id, member.role] as const),
  );
  const profileMap = new Map<string, Profile>(
    conversationProfiles
      .filter((profile): profile is NonNullable<typeof profile> => profile !== null)
      .map((profile) => [
        profile.id,
        {
          id: profile.id,
          full_name: profile.full_name,
          avatar_path: profile.avatar_path,
          role: profile.role ?? roleMap.get(profile.id) ?? null,
        },
      ]),
  );
  const reactionMap = new Map<string, Reaction[]>();
  for (const reaction of reactions) {
    const existing = reactionMap.get(reaction.message_id) ?? [];
    existing.push(reaction);
    reactionMap.set(reaction.message_id, existing);
  }
  const rowsById = new Map(messages.map((row) => [row.id, row] as const));
  const messageMap = new Map<string, Message[]>();
  for (const row of messages) {
    if (hidden.has(row.id)) continue;
    const quoted = row.reply_to_id ? rowsById.get(row.reply_to_id) : undefined;
    const message: Message = {
      ...row,
      reply_to: quoted
        ? {
            id: quoted.id,
            sender_id: quoted.sender_id,
            body: quoted.body,
            deleted: Boolean(quoted.deleted_at),
          }
        : null,
      reactions: row.deleted_at ? [] : (reactionMap.get(row.id) ?? []),
    };
    const existing = messageMap.get(row.conversation_id) ?? [];
    existing.push(message);
    messageMap.set(row.conversation_id, existing);
  }

  return ((conversations ?? []) as Conversation[]).map((conversation) => {
    const participants = ((allParticipants ?? []) as Participant[]).filter(
      (row) => row.conversation_id === conversation.id,
    );
    const otherProfiles = participants
      .filter((row) => row.user_id !== userId)
      .map((row) => profileMap.get(row.user_id))
      .filter(Boolean) as Profile[];
    const conversationMessages = messageMap.get(conversation.id) ?? [];
    const latest = conversationMessages.at(-1) ?? null;
    const ownMembership = participants.find((row) => row.user_id === userId);
    const unread = conversationMessages.filter(
      (message) =>
        message.sender_id !== userId &&
        (!ownMembership?.last_read_at || message.created_at > ownMembership.last_read_at),
    ).length;
    return {
      ...conversation,
      participants,
      messages: conversationMessages,
      otherProfiles,
      latest,
      unread,
      displayName:
        otherProfiles.map((profile) => profile.full_name || "VITO Physio member").join(", ") ||
        "VITO Physio member",
      avatarPath: otherProfiles[0]?.avatar_path ?? null,
      otherUserId: otherProfiles.length === 1 ? (otherProfiles[0]?.id ?? null) : null,
      otherRole: otherProfiles.length === 1 ? (otherProfiles[0]?.role ?? null) : null,
      interactive,
    };
  });
}

type MessageRow = Omit<Message, "reply_to" | "reactions">;

async function loadMessageRows(
  conversationIds: string[],
): Promise<{ messages: MessageRow[]; interactive: boolean }> {
  const extended = await supabase
    .from("messages")
    .select(
      "id,conversation_id,sender_id,body,created_at,reply_to_id,deleted_at,attachment_path,attachment_name,attachment_content_type,attachment_size,consultation_request_id",
    )
    .in("conversation_id", conversationIds)
    .order("created_at", { ascending: true });
  let rows = extended.data;
  if (extended.error && isMissingSchemaError(extended.error)) {
    const compatible = await supabase
      .from("messages")
      .select("id,conversation_id,sender_id,body,created_at,reply_to_id,deleted_at,attachment_path,attachment_name,attachment_content_type,attachment_size")
      .in("conversation_id", conversationIds)
      .order("created_at", { ascending: true });
    if (!compatible.error) rows = compatible.data?.map((row) => ({ ...row, consultation_request_id: null })) ?? null;
    else if (!isMissingSchemaError(compatible.error)) throw compatible.error;
  }
  if (!extended.error || rows) {
    const messages = await Promise.all(
      (rows ?? []).map(async (row) => {
        if (!row.attachment_path) return { ...row, attachment_url: null };
        const { data } = await supabase.storage
          .from("message-attachments")
          .createSignedUrl(row.attachment_path, 60 * 60);
        return { ...row, attachment_url: data?.signedUrl ?? null };
      }),
    );
    return { messages, interactive: true };
  }
  if (!isMissingSchemaError(extended.error)) throw extended.error;

  // The interactions migration has not been applied yet: fall back to plain messages.
  const basic = await supabase
    .from("messages")
    .select("id,conversation_id,sender_id,body,created_at")
    .in("conversation_id", conversationIds)
    .order("created_at", { ascending: true });
  if (basic.error) throw basic.error;
  return {
    messages: (basic.data ?? []).map((row) => ({
      ...row,
      reply_to_id: null,
      deleted_at: null,
      attachment_path: null,
      attachment_name: null,
      attachment_content_type: null,
      attachment_size: null,
      attachment_url: null,
      consultation_request_id: null,
    })),
    interactive: false,
  };
}

async function loadMessageInteractions(userId: string, interactive: boolean) {
  if (!interactive) return { reactions: [] as Reaction[], hidden: new Set<string>() };
  // RLS limits both tables to messages in the signed-in user's conversations.
  const [reactions, hidden] = await Promise.all([
    supabase.from("message_reactions").select("message_id,user_id,emoji"),
    supabase.from("message_hidden").select("message_id").eq("user_id", userId),
  ]);
  if (reactions.error && !isMissingSchemaError(reactions.error)) throw reactions.error;
  if (hidden.error && !isMissingSchemaError(hidden.error)) throw hidden.error;
  return {
    reactions: (reactions.data ?? []) as Reaction[],
    hidden: new Set((hidden.data ?? []).map((row) => row.message_id)),
  };
}

function isMissingSchemaError(error: { code?: string; message?: string }) {
  return (
    ["42703", "42P01", "PGRST204", "PGRST205"].includes(error.code ?? "") ||
    /column .* does not exist|relation .* does not exist|schema cache/i.test(error.message ?? "")
  );
}

function conversationErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/relation .* does not exist|schema cache|could not find|PGRST205/i.test(message)) {
    return "Messaging storage is not connected yet. Apply the messaging migration, then try again.";
  }
  return "Unable to load your conversations. Please try again.";
}

function userPickerErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/function .*list_messaging_users|schema cache|PGRST202/i.test(message)) {
    return "The member directory is not connected yet. Apply the latest messaging migration, then try again.";
  }
  return "Unable to load registered users. Please try again.";
}

const ROLE_LABEL: Record<string, string> = {
  super_admin: "VITO Physio",
  vito_admin: "VITO Physio",
  clinical_professional: "Clinical professional",
  clinical_supervisor: "Clinical supervisor",
  school_admin: "School admin",
  coach: "Coach",
  athlete: "Athlete",
  parent: "Parent / guardian",
};

function roleLabel(role: string | null | undefined) {
  if (!role) return "VITO Physio member";
  return ROLE_LABEL[role] ?? role.replaceAll("_", " ");
}

function messagingUserDisplayName(member: MessagingUser) {
  return member.full_name?.trim() || "VITO Physio member";
}

function filterLabel(filter: Filter) {
  return filter.charAt(0).toUpperCase() + filter.slice(1);
}

function formatChatTime(value: string) {
  return formatMessageTime(value);
}
function formatMessageTime(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatDateCategory(value: string) {
  const date = new Date(value);
  const now = new Date();
  const calendarDays = calendarDayDifference(date, now);

  if (sameDay(value, now.toISOString())) return "Today";
  if (calendarDays === 1) return "Yesterday";
  if (calendarDays >= 2 && calendarDays <= 7) {
    return date.toLocaleDateString([], { weekday: "long" });
  }
  return date.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function calendarDayDifference(earlier: Date, later: Date) {
  const earlierDay = new Date(earlier.getFullYear(), earlier.getMonth(), earlier.getDate());
  const laterDay = new Date(later.getFullYear(), later.getMonth(), later.getDate());
  return Math.floor((laterDay.getTime() - earlierDay.getTime()) / 86_400_000);
}

function sameDay(left: string, right: string) {
  return new Date(left).toDateString() === new Date(right).toDateString();
}

function EmptyInbox({ hasSearch }: { hasSearch: boolean }) {
  return (
    <div className="flex h-full min-h-72 flex-col items-center justify-center px-8 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
        <UserRound className="size-7" />
      </span>
      <h2 className="mt-4 font-bold">
        {hasSearch ? "No matching conversations" : "No conversations yet"}
      </h2>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground">
        {hasSearch
          ? "Try a different search or filter."
          : "Your messages with athletes, clinicians, coaches, and other VITO Physio members will appear here."}
      </p>
    </div>
  );
}
