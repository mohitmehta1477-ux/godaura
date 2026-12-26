import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function StarRating({
  rating,
  count,
  size = "sm",
  className,
}: {
  rating: number;
  count?: number | null | undefined;
  size?: "xs" | "sm";
  className?: string | undefined;
}) {
  if (!rating || rating <= 0) return null;
  const icon = size === "xs" ? "h-3 w-3" : "h-4 w-4";
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className="flex text-primary" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
        {Array.from({ length: 5 }).map((_, i) => {
          const fill = Math.max(0, Math.min(1, rating - i));
          return (
            <span key={i} className={cn("relative", icon)}>
              <Star className={cn("absolute inset-0 text-primary/30", icon)} fill="currentColor" strokeWidth={0} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={icon} fill="currentColor" strokeWidth={0} />
              </span>
            </span>
          );
        })}
      </span>
      <span className={cn("tabular-nums text-muted-foreground", size === "xs" ? "text-[0.65rem] sm:text-xs" : "text-sm")}>
        {rating.toFixed(1)}
        {count ? ` (${count})` : ""}
      </span>
    </span>
  );
}
