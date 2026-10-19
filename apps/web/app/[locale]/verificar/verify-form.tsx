"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { type VerifyState, confirmEmail } from "./actions";

/**
 * Lee el token del fragmento (#t=…), lo quita de la barra de direcciones y solo lo envía al
 * pulsar "Confirmar" (POST): abrir el enlace no consume el token (escáneres de correo).
 */
export function VerifyForm() {
  const t = useTranslations("verify");
  const te = useTranslations("errors");
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [state, action, pending] = useActionState<VerifyState, FormData>(confirmEmail, { status: "idle" });

  useEffect(() => {
    // También ante cambios solo del fragmento (abrir otro enlace con la página ya cargada)
    const read = () => {
      const value = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("t");
      if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setToken((prev) => value ?? (prev === undefined ? null : prev));
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (state.status === "verified") {
    return (
      <div role="status">
        <h1 className="mb-3 font-display text-3xl leading-tight">{t("successTitle")}</h1>
        <p className="mb-6 text-ink-muted">{t("successText")}</p>
        <Link href="/acceso" className="font-semibold text-primary underline underline-offset-4">
          {t("goPanel")}
        </Link>
      </div>
    );
  }

  if (state.status === "invalid") {
    return (
      <div>
        <h1 className="mb-3 font-display text-3xl leading-tight">{t("invalidTitle")}</h1>
        <p role="alert" className="text-ink-muted">
          {t("invalidText")}
        </p>
      </div>
    );
  }

  return (
    <form action={action}>
      <h1 className="mb-3 font-display text-3xl leading-tight">{t("title")}</h1>
      {token === undefined ? null : token === null ? (
        <p role="alert" className="text-ink-muted">
          {t("missing")}
        </p>
      ) : (
        <>
          <p className="mb-6 text-ink-muted">{t("text")}</p>
          <input type="hidden" name="token" value={token} />
          {(state.status === "rate_limited" || state.status === "error") && (
            <p role="alert" className="mb-4 rounded-field bg-danger/10 px-4 py-3 text-sm text-danger">
              {te(state.status === "rate_limited" ? "RATE_LIMITED" : "INTERNAL")}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="h-12 w-full rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong disabled:bg-primary-muted"
          >
            {pending ? t("submitting") : t("submit")}
          </button>
        </>
      )}
    </form>
  );
}
