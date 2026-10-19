import { prisma } from "@inv/db";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, localePath } from "@/i18n/navigation";
import { getCoupleIdentity } from "@/server/auth/session";
import { listCoupleInvitations } from "@/server/panel/panel";

export default async function PanelPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const identity = await getCoupleIdentity();
  if (!identity) redirect(localePath(locale, "/acceso"));

  const t = await getTranslations("panel");
  const invitations = await listCoupleInvitations(prisma, identity.coupleId);
  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });

  return (
    <main>
      <h1 className="mb-6 font-display text-3xl sm:text-4xl">{t("title")}</h1>
      {invitations.length === 0 ? (
        <p className="text-ink-muted">{t("empty")}</p>
      ) : (
        <section aria-labelledby="inv-list">
          <h2 id="inv-list" className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {t("listTitle")}
          </h2>
          <ul className="flex flex-col gap-3">
            {invitations.map((inv) => (
              <li key={inv.slug}>
                <Link
                  href={`/panel/${inv.slug}`}
                  className="flex flex-col gap-1 rounded-sheet border border-line bg-surface p-5 transition hover:border-primary sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="font-display text-xl">{inv.names ? `${inv.names[0]} & ${inv.names[1]}` : inv.slug}</span>
                  <span className="text-sm text-ink-muted">
                    {t(`status.${inv.status}`)} · {inv.eventDate ? dateFmt.format(inv.eventDate) : t("noDate")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
