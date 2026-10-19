import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthCard } from "@/components/auth-card";
import { localePath } from "@/i18n/navigation";
import { getCoupleIdentity } from "@/server/auth/session";
import { MagicLinkForm } from "./magic-link-form";

export const dynamic = "force-dynamic";

export default async function AccessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await getCoupleIdentity()) redirect(localePath(locale, "/panel"));
  const t = await getTranslations("auth");

  return (
    <AuthCard title={t("title")}>
      <p className="mb-6 text-ink-muted">{t("intro")}</p>
      <MagicLinkForm locale={locale} />
    </AuthCard>
  );
}
