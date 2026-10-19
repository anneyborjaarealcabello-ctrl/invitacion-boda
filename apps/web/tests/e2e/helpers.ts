import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

export const COUPLE_A = { email: "dev-pareja-a@example.test", slug: "dev-lucia-y-tomas", names: "Lucía & Tomás" };
export const COUPLE_B = { email: "dev-pareja-b@example.test", slug: "dev-alma-y-ricardo" };
/** Pareja víctima en la prueba de INC-9 (separada para no agotar límites de las otras). */
export const COUPLE_C = { email: "dev-pareja-c@example.test", slug: "dev-ana-y-luis", names: "Ana & Luis" };

const MAIL_DIR = join(process.cwd(), ".dev-mail");

interface DevMail {
  to: string;
  subject: string;
  text: string;
  template: string;
}

/** Correos de desarrollo enviados a `to` después de `since` (ms). */
export async function mailsTo(to: string, since: number): Promise<DevMail[]> {
  let files: string[] = [];
  try {
    files = await readdir(MAIL_DIR);
  } catch {
    return [];
  }
  const mails: DevMail[] = [];
  for (const f of files.sort()) {
    const raw = JSON.parse(await readFile(join(MAIL_DIR, f), "utf8")) as DevMail & { id: string };
    const ts = Date.parse(raw.id.slice(0, 24).replace(/^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})-(\d{3})Z.*/, "$1:$2:$3.$4Z"));
    if (raw.to === to && ts >= since - 1000) mails.push(raw);
  }
  return mails;
}

export async function magicLinkFor(to: string, since: number): Promise<string> {
  let link = "";
  await expect
    .poll(async () => {
      const mails = await mailsTo(to, since);
      const last = mails.at(-1);
      link = last?.text.match(/https?:\/\/\S+\/api\/auth\/callback\/magic-link\S+/)?.[0] ?? "";
      return link;
    })
    .not.toBe("");
  return link;
}

/** Falla la prueba si la página lanza errores no capturados. */
export function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

export async function signInAs(page: Page, email: string, path = "/acceso") {
  const since = Date.now();
  await page.goto(path);
  await page.getByLabel(/email/i).fill(email);
  await page.getByRole("button", { name: /enlace|link/i }).click();
  await expect(page).toHaveURL(/revisa-tu-correo/);
  const link = await magicLinkFor(email, since);
  await page.goto(link);
  return link;
}
