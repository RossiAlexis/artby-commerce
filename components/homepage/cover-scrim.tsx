import { cn } from "@/lib/utils";

/** Light fades that keep the dark menu and tagline readable over a dark photo. */
export function CoverScrim({
  topClassName,
  bottomClassName,
}: {
  topClassName: string;
  bottomClassName: string;
}) {
  return (
    <>
      <div
        data-fade="top"
        className={cn(
          "from-background/65 via-background/60 pointer-events-none absolute inset-x-0 top-0 h-[20%] bg-linear-to-b via-65% to-transparent",
          topClassName,
        )}
      />
      <div
        data-fade="bottom"
        className={cn(
          "from-background/75 via-background/60 pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-linear-to-t via-60% to-transparent",
          bottomClassName,
        )}
      />
    </>
  );
}
