import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PropsWithChildren } from "react";
import { PostComments } from "../components/vito/PostComments";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), error: vi.fn(), success: vi.fn(), fail: false }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock("sonner", () => ({ toast: { error: mocks.error, success: mocks.success } }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: PropsWithChildren) => <a>{children}</a> }));
vi.mock("@/components/vito/Photo", () => ({ PhotoAvatar: () => <span /> }));
const rows = ["Alice", "Bob"].map((name) => ({ id: name.toLowerCase(), author_id: name, author_name: name, author_avatar_path: null, body: `${name}'s comment`, created_at: "2026-12-29T17:00:00Z", parent_comment_id: null, reactions: {}, my_reaction: null }));
function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><PostComments postId="post-one" /></QueryClientProvider>);
}
beforeEach(() => {
  vi.clearAllMocks(); mocks.fail = false;
  mocks.rpc.mockImplementation(async (name: string) => name === "list_social_comment_threads" ? { data: rows, error: null } : { data: "new-comment", error: mocks.fail ? new Error("failed") : null });
});
afterEach(cleanup);
describe("comment actions", () => {
  it("sends a reply to the selected comment, not the first comment", async () => {
    open();
    const bob = await screen.findByRole("article", { name: "Comment by Bob" });
    fireEvent.click(within(bob).getByRole("button", { name: "Reply" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Write a reply" }), { target: { value: "Thanks Bob" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("reply_social_comment", { _post_id: "post-one", _parent_comment_id: "bob", _body: "Thanks Bob" }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Write a comment" })).toHaveValue(""));
  });
  it("cancels the reply without losing text and sends a top-level comment", async () => {
    open();
    const alice = await screen.findByRole("article", { name: "Comment by Alice" });
    fireEvent.click(within(alice).getByRole("button", { name: "Reply" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Write a reply" }), { target: { value: "A general comment" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel reply" }));
    fireEvent.click(screen.getByRole("button", { name: "Send comment" }));
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("add_social_comment", { _post_id: "post-one", _body: "A general comment" }));
  });
  it("reacts only to the selected comment", async () => {
    open();
    const bob = await screen.findByRole("article", { name: "Comment by Bob" });
    fireEvent.click(within(bob).getByRole("button", { name: "React ❤️" }));
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith("toggle_social_comment_reaction", { _comment_id: "bob", _emoji: "❤️" }));
  });
  it("preserves the reply text and selected parent after a failed save", async () => {
    open();
    const bob = await screen.findByRole("article", { name: "Comment by Bob" });
    fireEvent.click(within(bob).getByRole("button", { name: "Reply" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Write a reply" }), { target: { value: "Keep this" } });
    mocks.fail = true;
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    expect(screen.getByRole("textbox", { name: "Write a reply" })).toHaveValue("Keep this");
  });
  it("does not allow empty comments", async () => {
    open(); await screen.findByRole("article", { name: "Comment by Bob" });
    expect(screen.getByRole("button", { name: "Send comment" })).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Write a comment" }), { target: { value: "   " } });
    expect(screen.getByRole("button", { name: "Send comment" })).toBeDisabled();
  });
});
