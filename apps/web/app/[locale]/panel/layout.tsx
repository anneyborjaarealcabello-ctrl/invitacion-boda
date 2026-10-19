import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { localePath } from "@/i18n/navigation";
import { signOut } from "@/server/auth/auth";
import { getCoupleIdentity } from "@/server/auth/session";

export const dynamic = "force-dynamic";

/**
 * Todo /panel exige una sesión de pareja. La comprobación se hace aquí (servidor) y se repite
 * en cada servicio/endpoint que lee datos (getOwnedInvitation), no solo en el layout.
 */
export default async function PanelLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const identity = await getCoupleIdentity();
  if (!identity) redirect(localePath(locale, "/acceso"));
  const t = await getTranslations("auth");

  async function doSignOut() {
    "use server";
    await signOut({ redirectTo: localePath(locale, "/acceso") });
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-6 sm:px-6">
      <header className="mb-8 flex items-center justify-between gap-4 border-b border-line pb-4">
        <span className="truncate text-sm text-ink-muted" data-testid="session-email">
          {identity.email}
        </span>
        <form action={doSignOut}>
          <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-surface-2">
            {t("signOut")}
          </button>
        </form>
      </header>
      {children}
    </div>
  );
}
