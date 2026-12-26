import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

type GovernanceDetailsProps = {
  label: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  onToggle?: (open: boolean) => void;
};

export function GovernanceDetails({
  label,
  meta,
  children,
  onToggle,
}: GovernanceDetailsProps) {
  return (
    <details
      className="group/disclosure border-t border-border/70"
      onToggle={(event) => onToggle?.(event.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 py-3 text-sm text-text marker:content-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none">
        <span className="min-w-0 flex-1 font-medium">{label}</span>
        {meta != null && (
          <span className="text-right text-xs text-muted">{meta}</span>
        )}
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 group-open/disclosure:rotate-180"
        />
      </summary>
      <div className="pb-3">{children}</div>
    </details>
  );
}
