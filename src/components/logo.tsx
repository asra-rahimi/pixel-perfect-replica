export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} dir="ltr">
      <svg viewBox="8 14 48 34" className="h-6 w-auto" aria-hidden="true">
        <path d="M12 46 28 16h8l16 30h-9L32 25 21 46z" className="fill-foreground" />
        <path d="M28 40h8l3 6H25z" className="fill-primary" />
      </svg>
      <span className="badge-type text-lg leading-none tracking-tight">AutoTech</span>
    </span>
  );
}
