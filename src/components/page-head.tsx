import type { ReactNode } from "react";

export function PageHead({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string | undefined;
  children?: ReactNode;
}) {
  return (
    <header className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pt-12 pb-10 lg:pt-20 lg:pb-14">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold sm:text-5xl">{title}</h1>
        {lead && <p className="mt-4 text-base text-muted-foreground sm:text-lg">{lead}</p>}
      </div>
      {children}
    </header>
  );
}

export function EmptyState({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-input px-6 py-14 sm:px-12">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="max-w-lg text-muted-foreground">{text}</p>
      {children && <div className="mt-2 flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}
