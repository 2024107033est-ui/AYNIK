import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../prisma.service";
import { hashPassword, verifyPassword } from "./password";
import type { LoginInput, RegisterInput } from "./auth.schema";

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  emailVerifiedAt: true,
} as const;
export type PublicUser = Prisma.UserGetPayload<{
  select: typeof publicUserSelect;
}>;
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
export function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

@Injectable()
export class AuthService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async register(input: RegisterInput) {
    const passwordHash = await hashPassword(input.password);
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + SESSION_MS);
    try {
      const user = await this.prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
          sessions: { create: { tokenHash: tokenDigest(token), expiresAt } },
        },
        select: publicUserSelect,
      });
      return { user, token, expiresAt };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "No se pudo crear esta cuenta. Si ya tienes una, prueba ingresar.",
        );
      }
      throw error;
    }
  }

  async login(input: LoginInput) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
    });
    const valid = await verifyPassword(
      input.password,
      user?.passwordHash ?? null,
    );
    if (!user || !valid)
      throw new UnauthorizedException("Correo o contraseña incorrectos.");
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + SESSION_MS);
    await this.prisma.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM "User" WHERE id=${user.id}::uuid FOR UPDATE`;
      const current = await db.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      if (current.passwordHash !== user.passwordHash)
        throw new UnauthorizedException("Correo o contraseña incorrectos.");
      await db.session.deleteMany({
        where: { userId: user.id, expiresAt: { lte: new Date() } },
      });
      await db.session.create({
        data: { userId: user.id, tokenHash: tokenDigest(token), expiresAt },
      });
    });
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        emailVerifiedAt: user.emailVerifiedAt,
      },
      token,
      expiresAt,
    };
  }

  async authenticate(token: string): Promise<PublicUser> {
    if (!/^[a-f0-9]{64}$/.test(token))
      throw new UnauthorizedException("Sesión inválida.");
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: tokenDigest(token) },
      include: { user: { select: publicUserSelect } },
    });
    if (!session || session.expiresAt.getTime() <= Date.now())
      throw new UnauthorizedException("Tu sesión terminó. Ingresa nuevamente.");
    return session.user;
  }

  async logout(token: string) {
    await this.prisma.session.deleteMany({
      where: { tokenHash: tokenDigest(token) },
    });
  }
}
