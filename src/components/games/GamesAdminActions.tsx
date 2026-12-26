import { Copy, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  deleteCourse,
  deleteGame,
  duplicateCourse,
  duplicateGame,
} from "@/lib/games.functions";
import type { ContentStatus } from "@/lib/games";

type Props = {
  kind: "game" | "course";
  id: string;
  title: string;
  status: ContentStatus;
  disabled?: boolean;
};

/** Duplication always creates an unreviewed draft; deletion is confirmed and history-safe. */
export function GamesAdminActions({ kind, id, title, status, disabled = false }: Props) {
  const client = useQueryClient();
  const duplicateGameFn = useServerFn(duplicateGame);
  const duplicateCourseFn = useServerFn(duplicateCourse);
  const deleteGameFn = useServerFn(deleteGame);
  const deleteCourseFn = useServerFn(deleteCourse);
  const label = kind === "game" ? "Game" : "Course";

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["games-admin"] });
    void client.invalidateQueries({ queryKey: ["games-overview"] });
    void client.invalidateQueries({ queryKey: ["game"] });
    void client.invalidateQueries({ queryKey: ["academy"] });
  };
  const duplicate = useMutation({
    mutationFn: (contentId: string) =>
      kind === "game"
        ? duplicateGameFn({ data: { id: contentId } })
        : duplicateCourseFn({ data: { id: contentId } }),
    onSuccess: () => {
      refresh();
      toast.success(`${label} duplicated as an unreviewed draft.`);
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: (contentId: string) =>
      kind === "game"
        ? deleteGameFn({ data: { id: contentId } })
        : deleteCourseFn({ data: { id: contentId } }),
    onSuccess: () => {
      refresh();
      toast.success(`${label} removed.`);
    },
    onError: (error) => toast.error(error.message),
  });
  const busy = disabled || duplicate.isPending || remove.isPending;
  const canDelete = status === "draft" || status === "archived";

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={busy}
        aria-label={`Duplicate ${title}`}
        onClick={() => duplicate.mutate(id)}
      >
        <Copy /> {duplicate.isPending ? "Duplicating…" : "Duplicate"}
      </Button>
      {canDelete && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              aria-label={`Remove ${title}`}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 /> Remove
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove “{title}”?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes this {kind} and its {kind === "game" ? "questions" : "modules and lessons"}.
                Content with learning history must be archived instead. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep {kind}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={remove.isPending}
                onClick={() => remove.mutate(id)}
              >
                {remove.isPending ? "Removing…" : `Remove ${kind}`}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
