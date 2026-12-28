import { CircleAlert, CircleCheck, CircleDashed } from "lucide-react";
import type { VerificationStatus } from "@/lib/catalog-types";
import { VERIFICATION } from "@/lib/labels";
import { cn } from "@/lib/utils";

export function Verification({
  status,
  className,
}: {
  status: VerificationStatus;
  className?: string;
}) {
  const v = VERIFICATION[status];
  const Icon = v.tone === "good" ? CircleCheck : v.tone === "mid" ? CircleDashed : CircleAlert;
  return (
    <span
      title={v.hint}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs",
        v.tone === "good" ? "text-fall" : v.tone === "mid" ? "text-primary" : "text-warning",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {v.label}
    </span>
  );
}
