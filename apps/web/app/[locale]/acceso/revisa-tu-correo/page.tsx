import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthCard } from "@/components/auth-card";
import { Link } from "@/i18n/navigation";

export default async function CheckEmailPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");

  return (
    <AuthCard title={t("checkTitle")}>
      <p className="mb-6 text-ink-muted" role="status">
        {t("checkText")}
      </p>
      <Link href="/acceso" className="font-semibold text-primary underline underline-offset-4">
        {t("checkAgain")}
      </Link>
    </AuthCard>
  );
}
