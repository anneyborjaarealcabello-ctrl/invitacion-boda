/**
 * Envío de correos transaccionales detrás de una interfaz.
 * - Desarrollo: `DevFileMailer` escribe cada correo como JSON en `.dev-mail/` (claramente marcado,
 *   nunca sale de la máquina).
 * - Producción: adaptador Resend (se añade en su fase, D-10).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  /** Plantilla lógica, para EmailLog (p. ej. "magic_link", "rsvp_couple"). */
  template: string;
}

export interface Mailer {
  send(message: MailMessage): Promise<{ id: string }>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function assertSendable(message: MailMessage): void {
  if (!EMAIL_RE.test(message.to)) throw new Error("Destinatario inválido");
  if (!message.subject.trim()) throw new Error("Asunto vacío");
  // Evita inyección de cabeceras
  if (/[\r\n]/.test(message.subject) || /[\r\n]/.test(message.to)) throw new Error("Saltos de línea no permitidos");
}

export class DevFileMailer implements Mailer {
  constructor(private readonly dir: string) {}

  async send(message: MailMessage): Promise<{ id: string }> {
    assertSendable(message);
    const id = `${new Date().toISOString().replace(/[:.]/g, "-")}-${crypto.randomUUID().slice(0, 8)}`;
    await mkdir(this.dir, { recursive: true });
    await writeFile(
      join(this.dir, `${id}.json`),
      JSON.stringify({ devOnly: true, id, ...message }, null, 2),
      "utf8",
    );
    return { id };
  }
}
