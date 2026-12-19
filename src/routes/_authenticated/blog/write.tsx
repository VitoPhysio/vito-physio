import { createFileRoute } from "@tanstack/react-router";
import { BlogEditor } from "@/components/vito/Blog";

export const Route = createFileRoute("/_authenticated/blog/write")({
  head: () => ({ meta: [
    { title: "Write a story — VITO Journal" },
    { name: "description", content: "Create a VITO Journal story about sport, care and recovery." },
    { property: "og:title", content: "Write a story — VITO Journal" },
    { property: "og:description", content: "Create a VITO Journal story about sport, care and recovery." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: WriteBlogStoryPage,
});

function WriteBlogStoryPage() {
  const { user } = Route.useRouteContext();
  return <BlogEditor user={user} />;
}
