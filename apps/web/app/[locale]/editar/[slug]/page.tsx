import { prisma } from "@inv/db";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EditorApp } from "@/features/editor/editor-app";
import { listPublishedTemplates } from "@/server/templates/catalog";

// El catálogo publicado se lee de la BD; el contenido de la invitación lo carga el cliente
// con su sesión de edición (nunca va en el HTML de esta página)
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "editor" });
  return { title: t("pageTitle"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function EditPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!/^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/.test(slug)) notFound();
  const published = await listPublishedTemplates(prisma);
  return <EditorApp slug={slug} locale={locale === "en" ? "en" : "es"} publishedTemplateIds={published.map((t) => t.id)} />;
}
