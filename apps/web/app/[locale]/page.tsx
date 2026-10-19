import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { Link } from "@/i18n/navigation";

/**
 * Página provisional. Solo enlaza a funciones que existen (acceso al panel);
 * la landing real llega con su fase.
 */
export default function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("home");

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-4xl leading-tight sm:text-5xl">{t("title")}</h1>
      <p className="text-ink-muted text-lg">{t("subtitle")}</p>
      <Link
        href="/crear"
        className="flex h-12 items-center rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong"
      >
        {t("createLink")}
      </Link>
      <Link href="/acceso" className="font-semibold text-primary underline underline-offset-4">
        {t("panelLink")}
      </Link>
      {process.env.NODE_ENV !== "production" && (
        <p className="rounded-full border border-line px-4 py-1 text-sm text-ink-muted">{t("devNotice")}</p>
      )}
    </main>
  );
}
