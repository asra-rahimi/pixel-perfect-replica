import { useId, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | undefined;
  hint?: string;
  children: (p: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id} className="text-sm text-silver">
        {label}
      </Label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p
          id={`${id}-note`}
          className={error ? "text-xs text-rise" : "text-xs text-muted-foreground"}
        >
          {note}
        </p>
      )}
    </div>
  );
}

const ALL = "__all";
/** Select over string options; an empty value means "all". */
export function Pick({
  value,
  onChange,
  options,
  all,
  label,
  ...rest
}: {
  value: string | undefined;
  onChange: (v: string | undefined) => void;
  options: [string, string][];
  all?: string;
  label?: string;
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string | undefined;
}) {
  return (
    <Select
      dir="rtl"
      value={value ?? (all ? ALL : "")}
      onValueChange={(v) => onChange(v === ALL ? undefined : v)}
    >
      <SelectTrigger className="h-11 w-full rounded-lg bg-background/40" aria-label={label} {...rest}>
        {/* Explicit text, so the choice shows in the first server-rendered paint too. */}
        <SelectValue placeholder="انتخاب کنید">
          {options.find(([v]) => v === value)?.[1] ?? all}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-80">
        {all && <SelectItem value={ALL}>{all}</SelectItem>}
        {options.map(([v, l]) => (
          <SelectItem key={v} value={v}>
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Filled only by bots; people never see it. */
export function Trap({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="absolute size-px overflow-hidden opacity-0" aria-hidden="true">
      <label>
        Website
        <input
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
