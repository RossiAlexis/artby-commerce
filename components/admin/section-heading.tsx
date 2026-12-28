export function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-primary text-[11px] font-semibold tracking-[1.2px] uppercase">
        {children}
      </p>
      <div className="bg-border h-px w-full" />
    </div>
  );
}
