import { Injectable } from "@nestjs/common";
import nodemailer from "nodemailer";
import { z } from "zod";
export function mailConfig(env: NodeJS.ProcessEnv) {
  const local =
    z.enum(["local", "smtp"]).default("local").parse(env.MAIL_MODE) === "local";
  if (env.NODE_ENV === "production" && local)
    throw new Error("Production requires MAIL_MODE=smtp.");
  const origin = new URL(env.WEB_ORIGIN ?? "http://localhost:3000");
  if (
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash ||
    origin.pathname !== "/" ||
    !["https:", "http:"].includes(origin.protocol)
  )
    throw new Error("WEB_ORIGIN must be an HTTP origin.");
  if (!local && origin.protocol !== "https:")
    throw new Error("SMTP delivery requires an HTTPS WEB_ORIGIN.");
  const from = z.email().parse(env.MAIL_FROM ?? "aynik@example.invalid");
  const host = local ? "127.0.0.1" : z.string().min(1).parse(env.SMTP_HOST);
  const port = z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .parse(env.SMTP_PORT ?? (local ? 1025 : 587));
  const secure =
    !local &&
    z.enum(["true", "false"]).default("false").parse(env.SMTP_SECURE) ===
      "true";
  if (!local && (!env.SMTP_USER || !env.SMTP_PASSWORD))
    throw new Error("SMTP credentials are required.");
  return {
    origin: origin.origin,
    from,
    transport: {
      host,
      port,
      secure,
      requireTLS: !local,
      auth: local
        ? undefined
        : { user: env.SMTP_USER!, pass: env.SMTP_PASSWORD! },
      connectionTimeout: 3000,
      greetingTimeout: 3000,
      socketTimeout: 5000,
      disableFileAccess: true,
      disableUrlAccess: true,
    },
  };
}
@Injectable()
export class MailService {
  private readonly config = mailConfig(process.env);
  private readonly transport = nodemailer.createTransport(
    this.config.transport,
  );
  async account(to: string, kind: "VERIFY" | "RESET", token: string) {
    const verify = kind === "VERIFY";
    const url = `${this.config.origin}/${verify ? "verificar-correo" : "restablecer-contrasena"}#token=${token}`;
    await this.transport.sendMail({
      from: { name: "AYNIK", address: this.config.from },
      to,
      subject: verify
        ? "Confirma tu correo en AYNIK"
        : "Recupera tu acceso a AYNIK",
      text: `${verify ? "Confirma tu correo" : "Elige una nueva contraseña"} abriendo este enlace:\n\n${url}\n\nVálido durante ${verify ? "24 horas" : "30 minutos"} y para un solo uso. Si no solicitaste este mensaje, puedes ignorarlo. Nunca compartas este enlace.`,
    });
  }
}
