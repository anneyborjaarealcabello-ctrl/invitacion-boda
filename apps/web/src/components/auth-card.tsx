/** Contenedor común de las pantallas de acceso: centrado, legible en móvil y escritorio. */
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="rounded-sheet border border-line bg-surface p-6 shadow-sm sm:p-8">
        <h1 className="mb-3 font-display text-3xl leading-tight">{title}</h1>
        {children}
      </div>
    </main>
  );
}
