import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CreateWizard } from "@/features/wizard/create-wizard";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "wizard" });
  // El enlace de edición lleva datos privados: nunca indexar
  return { title: t("title"), robots: { index: false, follow: false } };
}

/** Política de privacidad publicada (F-165); en producción env.ts la exige. */
function privacyPolicyUrl(): string | null {
  const url = process.env.PRIVACY_POLICY_URL?.trim();
  return url && /^https?:\/\/\S+$/.test(url) ? url : null;
}

export default async function CreatePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CreateWizard locale={locale === "en" ? "en" : "es"} privacyPolicyUrl={privacyPolicyUrl()} />;
}
