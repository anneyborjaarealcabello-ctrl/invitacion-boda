"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { type RequestLinkState, requestMagicLink } from "./actions";

export function MagicLinkForm({ locale }: { locale: string }) {
  const t = useTranslations();
  const [state, action, pending] = useActionState<RequestLinkState, FormData>(requestMagicLink, {});
  const emailError = state.error === "email";

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {t("auth.emailLabel")}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={state.email ?? ""}
          placeholder={t("auth.emailPlaceholder")}
          aria-invalid={emailError || undefined}
          aria-describedby={emailError ? "email-error" : undefined}
          className="h-12 rounded-field border border-line bg-surface px-4 text-base outline-none focus:border-primary aria-[invalid]:border-danger"
        />
        {emailError && (
          <p id="email-error" role="alert" className="text-sm text-danger">
            {t("fields.email")}
          </p>
        )}
      </div>
      {(state.error === "RATE_LIMITED" || state.error === "INTERNAL") && (
        <p role="alert" className="rounded-field bg-danger/10 px-4 py-3 text-sm text-danger">
          {t(`errors.${state.error}`)}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-full bg-primary px-6 font-semibold text-white transition hover:bg-primary-strong disabled:bg-primary-muted"
      >
        {pending ? t("auth.submitting") : t("auth.submit")}
      </button>
    </form>
  );
}
