import { useTranslations } from "next-intl";
import { AuthCard } from "@/components/auth-card";
import { Link } from "@/i18n/navigation";

/** Respuesta 403 de páginas (AT-23). Las API devuelven el contrato de error JSON. */
export default function Forbidden() {
  const t = useTranslations("panel");
  return (
    <AuthCard title={t("forbiddenTitle")}>
      <p className="mb-6 text-ink-muted" role="alert">
        {t("forbiddenText")}
      </p>
      <Link href="/panel" className="font-semibold text-primary underline underline-offset-4">
        {t("back")}
      </Link>
    </AuthCard>
  );
}
