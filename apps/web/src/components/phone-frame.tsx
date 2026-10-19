/** Marco de teléfono para la vista de la invitación (UI_UX_SPEC §1, PhoneFrame). */
export function PhoneFrame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[2.25rem] border-[10px] border-ink bg-ink shadow-xl">
      <div
        role="region"
        aria-label={label}
        tabIndex={0}
        className="h-[min(70dvh,680px)] overflow-y-auto overscroll-contain rounded-[1.6rem] bg-surface"
      >
        {children}
      </div>
    </div>
  );
}
