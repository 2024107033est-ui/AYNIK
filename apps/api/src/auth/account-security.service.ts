import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { randomBytes } from "node:crypto";
import { AccountTokenKind } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import { tokenDigest } from "./auth.service";
import { hashPassword } from "./password";
import { MailService } from "./mail.service";
const generic = {
  message:
    "Si existe una cuenta con ese correo, recibirás un enlace para recuperar el acceso. Revisa también la carpeta de spam.",
};
@Injectable()
export class AccountSecurityService {
  constructor(
    @Inject(PrismaService) private readonly db: PrismaService,
    @Inject(MailService) private readonly mail: MailService,
  ) {}
  private async issue(userId: string, kind: AccountTokenKind) {
    const prepared = await this.db.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM "User" WHERE id=${userId}::uuid FOR UPDATE`;
      const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
      if (kind === "VERIFY" && user.emailVerifiedAt) return null;
      const existing = await db.accountToken.findUnique({
        where: { userId_kind: { userId, kind } },
      });
      if (existing && existing.createdAt.getTime() > Date.now() - 60000)
        return null;
      const token = randomBytes(32).toString("hex");
      const tokenHash = tokenDigest(token);
      const data = {
        tokenHash,
        createdAt: new Date(),
        expiresAt: new Date(
          Date.now() + (kind === "VERIFY" ? 86400000 : 1800000),
        ),
        usedAt: null,
      };
      await db.accountToken.upsert({
        where: { userId_kind: { userId, kind } },
        create: { userId, kind, ...data },
        update: data,
      });
      return { token, tokenHash, email: user.email };
    });
    if (!prepared) return;
    try {
      await this.mail.account(prepared.email, kind, prepared.token);
    } catch {
      await this.db.accountToken.deleteMany({
        where: { tokenHash: prepared.tokenHash },
      });
      throw new ServiceUnavailableException(
        "No pudimos enviar el correo. Intenta nuevamente más tarde.",
      );
    }
  }
  async requestReset(email: string) {
    const start = Date.now();
    const user = await this.db.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (user)
      try {
        await this.issue(user.id, "RESET");
      } catch {
        console.error("AYNIK recovery email could not be delivered.");
      }
    // Keep fast successful/local requests and absent accounts on the same response floor.
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, 500 - (Date.now() - start))),
    );
    return generic;
  }
  async requestVerification(userId: string) {
    await this.issue(userId, "VERIFY");
    return {
      message:
        "Si tu correo está pendiente, enviamos un enlace de verificación. Espera un minuto antes de solicitar otro.",
    };
  }
  async consume(token: string, kind: AccountTokenKind, password?: string) {
    const tokenHash = tokenDigest(token);
    const found = await this.db.accountToken.findUnique({
      where: { tokenHash },
      select: { userId: true, kind: true, expiresAt: true, usedAt: true },
    });
    const invalid = () =>
      new BadRequestException(
        "El enlace ya no está disponible. Solicita uno nuevo.",
      );
    if (
      !found ||
      found.kind !== kind ||
      found.usedAt ||
      found.expiresAt.getTime() <= Date.now()
    )
      throw invalid();
    const passwordHash =
      kind === "RESET" ? await hashPassword(password!) : undefined;
    await this.db.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM "User" WHERE id=${found.userId}::uuid FOR UPDATE`;
      const changed = await db.accountToken.updateMany({
        where: { tokenHash, kind, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (changed.count !== 1) throw invalid();
      await db.user.update({
        where: { id: found.userId },
        data:
          kind === "VERIFY"
            ? { emailVerifiedAt: new Date() }
            : { passwordHash },
      });
      if (kind === "RESET")
        await db.session.deleteMany({ where: { userId: found.userId } });
    });
    return {
      message:
        kind === "VERIFY"
          ? "Correo verificado. Ya puedes volver a tu espacio."
          : "Contraseña actualizada. Ingresa nuevamente con tu nueva contraseña.",
    };
  }
}
