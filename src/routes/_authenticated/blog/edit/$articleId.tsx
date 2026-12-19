import { createFileRoute } from "@tanstack/react-router";
import { BlogEditor } from "@/components/vito/Blog";

export const Route = createFileRoute("/_authenticated/blog/edit/$articleId")({
  head: () => ({ meta: [
    { title: "Edit story — VITO Journal" },
    { name: "description", content: "Update your VITO Journal story about sport, care and recovery." },
    { property: "og:title", content: "Edit story — VITO Journal" },
    { property: "og:description", content: "Update your VITO Journal story about sport, care and recovery." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: EditBlogStoryPage,
});

function EditBlogStoryPage() {
  const { user } = Route.useRouteContext();
  const { articleId } = Route.useParams();
  return <BlogEditor user={user} articleId={articleId} />;
}
