/**
 * Marco de teléfono para la vista de la invitación (UI_UX_SPEC §1, PhoneFrame).
 * `compact` deja visible, sin desplazar la página, la acción principal que va debajo del
 * marco (propuesta y vista completa) incluso en 375×667 y 1280×720 (auditoría P1-1, P1-2).
 */
const HEIGHTS = {
  tall: "h-[min(70dvh,680px)]",
  compact: "h-[min(42dvh,520px)]",
} as const;

export function PhoneFrame({
  children,
  label,
  size = "tall",
}: {
  children: React.ReactNode;
  label: string;
  size?: keyof typeof HEIGHTS;
}) {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[2.25rem] border-[10px] border-ink bg-ink shadow-xl">
      <div
        role="region"
        aria-label={label}
        tabIndex={0}
        className={`${HEIGHTS[size]} overflow-y-auto overscroll-contain rounded-[1.6rem] bg-surface`}
      >
        {children}
      </div>
    </div>
  );
}
