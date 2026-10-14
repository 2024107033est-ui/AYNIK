import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, TeamRole } from "@prisma/client";
import { randomBytes, createHash } from "node:crypto";
import { PrismaService } from "../prisma.service";
export const teamAccess = (userId: string): Prisma.TeamWhereInput => ({
  OR: [{ ownerId: userId }, { members: { some: { userId } } }],
});
const digest = (code: string) =>
  createHash("sha256").update(code).digest("hex");
@Injectable()
export class TeamService {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}
  async lock(id: string, db: Prisma.TransactionClient) {
    await db.$queryRaw`SELECT id FROM "Team" WHERE id=${id}::uuid FOR UPDATE`;
  }
  async require(
    id: string,
    userId: string,
    db: Prisma.TransactionClient = this.db,
    owner = false,
  ) {
    const team = await db.team.findFirst({
      where: { id, ...(owner ? { ownerId: userId } : teamAccess(userId)) },
    });
    if (!team) throw new NotFoundException("Equipo no encontrado.");
    return team;
  }
  async list(userId: string) {
    const teams = await this.db.team.findMany({
      where: teamAccess(userId),
      select: { id: true, name: true, ownerId: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
    });
    return {
      teams: teams.map(({ ownerId, ...team }) => ({
        ...team,
        isOwner: ownerId === userId,
      })),
    };
  }
  async create(userId: string, name: string) {
    return this.db.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM "User" WHERE id=${userId}::uuid FOR UPDATE`;
      if ((await db.team.count({ where: teamAccess(userId) })) >= 100)
        throw new ConflictException("Límite de 100 equipos alcanzado.");
      return {
        team: await db.team.create({
          data: { name, ownerId: userId },
          select: { id: true, name: true },
        }),
      };
    });
  }
  async detail(id: string, userId: string) {
    const team = await this.db.team.findFirst({
      where: { id, ...teamAccess(userId) },
      select: {
        id: true,
        name: true,
        ownerId: true,
        owner: { select: { id: true, name: true } },
        members: {
          select: { role: true, user: { select: { id: true, name: true } } },
          orderBy: { joinedAt: "asc" },
        },
        surveys: {
          select: { id: true, title: true, status: true },
          orderBy: { createdAt: "desc" },
          take: 100,
        },
      },
    });
    if (!team) throw new NotFoundException("Equipo no encontrado.");
    const { ownerId, ...safe } = team;
    return { team: { ...safe, isOwner: ownerId === userId } };
  }
  async invite(id: string, userId: string, role: TeamRole | null) {
    return this.db.$transaction(async (db) => {
      await this.lock(id, db);
      await this.require(id, userId, db, true);
      const code = role ? randomBytes(32).toString("hex") : null;
      const expiresAt = code ? new Date(Date.now() + 7 * 86400000) : null;
      await db.team.update({
        where: { id },
        data: {
          inviteHash: code ? digest(code) : null,
          inviteExpiresAt: expiresAt,
          ...(role ? { inviteRole: role } : {}),
        },
      });
      return { code, expiresAt };
    });
  }
  async join(userId: string, code: string) {
    return this.db.$transaction(async (db) => {
      const found = await db.team.findUnique({
        where: { inviteHash: digest(code) },
        select: { id: true },
      });
      if (!found)
        throw new NotFoundException("Invitación no disponible o caducada.");
      await this.lock(found.id, db);
      const team = await db.team.findFirst({
        where: {
          id: found.id,
          inviteHash: digest(code),
          inviteExpiresAt: { gt: new Date() },
        },
      });
      if (!team)
        throw new NotFoundException("Invitación no disponible o caducada.");
      if (
        team.ownerId === userId ||
        (await db.teamMember.findUnique({
          where: { teamId_userId: { teamId: team.id, userId } },
        }))
      )
        return { team: { id: team.id, name: team.name } };
      await db.$queryRaw`SELECT id FROM "User" WHERE id=${userId}::uuid FOR UPDATE`;
      if (
        (await db.team.count({ where: teamAccess(userId) })) >= 100 ||
        (await db.teamMember.count({ where: { teamId: team.id } })) >= 50
      )
        throw new ConflictException(
          "Se alcanzó el límite de equipos o integrantes.",
        );
      await db.teamMember.create({
        data: { teamId: team.id, userId, role: team.inviteRole },
      });
      return { team: { id: team.id, name: team.name } };
    });
  }
  async member(
    id: string,
    userId: string,
    target: string,
    role: TeamRole | null,
  ) {
    return this.db.$transaction(async (db) => {
      await this.lock(id, db);
      const team = await this.require(id, userId, db);
      if (target === team.ownerId)
        throw new ForbiddenException(
          "El propietario conserva la administración del equipo.",
        );
      if (team.ownerId !== userId && !(target === userId && role === null))
        throw new ForbiddenException(
          "Solo el propietario administra integrantes.",
        );
      const where = { teamId: id, userId: target };
      const result = role
        ? await db.teamMember.updateMany({ where, data: { role } })
        : await db.teamMember.deleteMany({ where });
      if (!result.count)
        throw new NotFoundException("Integrante no encontrado.");
      if (!role)
        await db.team.update({
          where: { id },
          data: { inviteHash: null, inviteExpiresAt: null },
        });
      return { ok: true };
    });
  }
}
