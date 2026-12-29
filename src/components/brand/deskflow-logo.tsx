import { cn } from "@/lib/utils";

export function DeskflowLogo({
  brandColor,
  logoUrl,
  name = "Deskflow",
  className,
}: {
  brandColor?: string;
  logoUrl?: string | null;
  name?: string;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt={name}
          className="h-6 w-6 rounded-md object-cover border border-zinc-200 dark:border-zinc-700"
        />
      ) : (
        <span
          className="flex h-6 w-6 items-center justify-center rounded-md text-white shadow-subtle"
          style={{ backgroundColor: brandColor || "#18181b" }}
        >
          <svg
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="2" y="2.5" width="12" height="3" rx="1" fill="currentColor" />
            <rect x="2" y="7" width="7.5" height="2.5" rx="1" fill="currentColor" fillOpacity="0.85" />
            <rect x="2" y="11" width="10" height="2.5" rx="1" fill="currentColor" fillOpacity="0.55" />
          </svg>
        </span>
      )}
      <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
        {name}
      </span>
    </div>
  );
}
