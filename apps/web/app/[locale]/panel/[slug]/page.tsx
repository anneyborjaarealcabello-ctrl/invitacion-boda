import { prisma } from "@inv/db";
import { forbidden, notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppError } from "@/lib/errors";
import { Link, localePath } from "@/i18n/navigation";
import { getCoupleIdentity } from "@/server/auth/session";
import { getOwnedInvitation, getPanelSummary } from "@/server/panel/panel";

export default async function InvitationSummaryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const identity = await getCoupleIdentity();
  if (!identity) redirect(localePath(locale, "/acceso"));

  let invitation;
  try {
    invitation = await getOwnedInvitation(prisma, identity.coupleId, slug);
  } catch (err) {
    if (err instanceof AppError && err.code === "FORBIDDEN") forbidden(); // AT-23: 403
    if (err instanceof AppError && err.code === "NOT_FOUND") notFound();
    throw err;
  }

  const summary = await getPanelSummary(prisma, invitation);
  const t = await getTranslations("panel");

  return (
    <main>
      <Link href="/panel" className="mb-6 inline-block text-sm font-semibold text-primary underline underline-offset-4">
        ← {t("back")}
      </Link>
      <h1 className="font-display text-3xl sm:text-4xl" data-testid="summary-names">
        {summary.names ? `${summary.names[0]} & ${summary.names[1]}` : summary.slug}
      </h1>
      <p className="mt-2 text-ink-muted">
        <span data-testid="summary-status">{t(`status.${summary.status}`)}</span>
        {" · "}
        <span data-testid="summary-days">
          {summary.daysLeft === null
            ? t("noDate")
            : summary.daysLeft < 0
              ? t("daysPast")
              : t("daysLeft", { days: summary.daysLeft })}
        </span>
      </p>
      {(summary.status === "DRAFT" || summary.status === "PUBLISHED") && (
        <Link
          href={`/editar/${summary.slug}`}
          data-testid="panel-edit"
          className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-white hover:bg-primary-strong"
        >
          {t("edit")}
        </Link>
      )}

      <section className="mt-8 rounded-sheet border border-line bg-surface p-5 sm:p-6">
        <p className="font-display text-2xl" data-testid="summary-confirmed">
          {t("confirmed", { count: summary.confirmed.people })}
        </p>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
          {(
            [
              ["adults", summary.confirmed.adults],
              ["children", summary.confirmed.children],
              ["notAttending", summary.confirmed.notAttending],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className="rounded-field bg-surface-2 p-3">
              <dt className="text-xs uppercase tracking-wider text-ink-muted">{t(key)}</dt>
              <dd className="mt-1 text-xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
