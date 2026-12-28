import { Link, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fa } from "@/lib/format";
import { useUserState } from "@/lib/store";
import { commit } from "./car-actions";

export function CompareTray() {
  const compare = useUserState((s) => s.compare);
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (!compare.length || path === "/compare") return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-md items-center gap-2 rounded-xl border border-input bg-popover p-2 ps-5 shadow-2xl shadow-background"
    >
      <p className="me-auto text-sm">
        {compare.length === 1
          ? "یک خودرو انتخاب شد؛ یکی دیگر هم اضافه کنید"
          : `${fa(compare.length)} خودرو آمادهٔ مقایسه`}
      </p>
      {compare.length > 1 && (
        <Button asChild size="sm">
          <Link to="/compare">مقایسه</Link>
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="پاک کردن فهرست مقایسه"
        onClick={() => commit((s) => ({ ...s, compare: [] }))}
      >
        <X />
      </Button>
    </div>
  );
}
