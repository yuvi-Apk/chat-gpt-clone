import { cn } from "@/lib/utils";

// The app's logo: two arcs around a dot, on the primary color.
export function BrandMark({ className = "size-7" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center rounded-lg bg-linear-to-br from-primary to-[oklch(from_var(--primary)_calc(l-0.12)_c_calc(h-20))] text-primary-foreground shadow-sm", className)}
    >
      <svg viewBox="0 0 24 24" className="size-[60%]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M5 12a7 7 0 0 1 12-4.9M19 12a7 7 0 0 1-12 4.9" />
        <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}
