import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthCard } from "@/components/auth-card";
import { Link } from "@/i18n/navigation";

/** Destino de Auth.js para enlaces inválidos, usados o caducados (?error=Verification, etc.). */
export default async function AuthErrorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");

  return (
    <AuthCard title={t("errorTitle")}>
      <p className="mb-6 text-ink-muted" role="alert">
        {t("errorText")}
      </p>
      <Link href="/acceso" className="font-semibold text-primary underline underline-offset-4">
        {t("errorRetry")}
      </Link>
    </AuthCard>
  );
}
