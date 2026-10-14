import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, SurveyStatus } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import type { SurveyInput, SurveyUpdate } from "./survey.schema";
import { TeamService, teamAccess } from "../teams/team.service";
const accessible = (userId: string): Prisma.SurveyWhereInput => ({
  OR: [{ ownerId: userId }, { team: { is: teamAccess(userId) } }],
});
const questionSelect = {
  id: true,
  title: true,
  type: true,
  required: true,
  options: true,
  position: true,
} as const;
const summarySelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  version: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { questions: true } },
} as const;
const detailSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  version: true,
  createdAt: true,
  updatedAt: true,
  questions: { orderBy: { position: "asc" as const }, select: questionSelect },
} as const;
const PAGE_SIZE = 12;
@Injectable()
export class SurveyService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(TeamService) private readonly teams: TeamService,
  ) {}
  private async list(where: Prisma.SurveyWhereInput, page: number) {
    const [surveys, total] = await this.prisma.$transaction([
      this.prisma.survey.findMany({
        where,
        select: summarySelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      this.prisma.survey.count({ where }),
    ]);
    return {
      surveys,
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
  }
  private search(q: string): Prisma.SurveyWhereInput {
    return q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
          ],
        }
      : {};
  }
  mine(ownerId: string, page: number, q = "", status?: SurveyStatus) {
    return this.list(
      {
        AND: [accessible(ownerId), this.search(q)],
        ...(status ? { status } : {}),
      },
      page,
    );
  }
  published(page: number, q = "") {
    return this.list({ AND: [{ status: "PUBLISHED" }, this.search(q)] }, page);
  }

  async publicDetail(id: string) {
    const survey = await this.prisma.survey.findFirst({
      where: { id, status: { in: ["PUBLISHED", "CLOSED"] } },
      select: detailSelect,
    });
    if (!survey) throw new NotFoundException("Encuesta no disponible.");
    return { survey };
  }
  async owned(
    id: string,
    ownerId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const survey = await db.survey.findFirst({
      where: { id, ...accessible(ownerId) },
      select: {
        ...detailSelect,
        ownerId: true,
        teamId: true,
        team: {
          select: {
            ownerId: true,
            members: { where: { userId: ownerId }, select: { role: true } },
          },
        },
      },
    });
    if (!survey) throw new NotFoundException("Encuesta no encontrada.");
    const { ownerId: creator, team, ...safe } = survey;
    return {
      ...safe,
      access: {
        canManage: creator === ownerId,
        canEdit:
          creator === ownerId ||
          team?.ownerId === ownerId ||
          team?.members[0]?.role === "EDITOR",
      },
    };
  }
  private async lock(id: string, db: Prisma.TransactionClient) {
    const rows = await db.$queryRaw<
      Array<{ teamId: string | null }>
    >`SELECT "teamId" FROM "Survey" WHERE id=${id}::uuid FOR UPDATE`;
    if (rows[0]?.teamId) await this.teams.lock(rows[0].teamId, db);
  }
  async share(
    id: string,
    userId: string,
    teamId: string | null,
    version: number,
  ) {
    return this.prisma.$transaction(async (db) => {
      await this.lock(id, db);
      const survey = await this.owned(id, userId, db);
      if (!survey.access.canManage)
        throw new ForbiddenException(
          "Solo el creador decide con quién compartir.",
        );
      if (survey.version !== version)
        throw new ConflictException(
          "La encuesta cambió. Recarga antes de continuar.",
        );
      if (teamId) {
        // Lock target separately only when it differs; shared surveys cannot switch directly between teams.
        if (survey.teamId && survey.teamId !== teamId)
          throw new ConflictException(
            "Deja de compartir antes de elegir otro equipo.",
          );
        if (survey.teamId !== teamId) await this.teams.lock(teamId, db);
        await this.teams.require(teamId, userId, db);
      }
      await db.survey.update({
        where: { id },
        data: { teamId, version: { increment: 1 } },
      });
      return { survey: await this.owned(id, userId, db) };
    });
  }
  async duplicate(id: string, userId: string, version: number) {
    return this.prisma.$transaction(async (db) => {
      await this.lock(id, db);
      const source = await this.owned(id, userId, db);
      if (!source.access.canManage)
        throw new ForbiddenException(
          "Solo el creador puede duplicar esta encuesta.",
        );
      if (source.version !== version)
        throw new ConflictException(
          "La encuesta cambió. Recarga antes de duplicarla.",
        );
      const survey = await db.survey.create({
        data: {
          ownerId: userId,
          title: `Copia de ${source.title}`.slice(0, 200),
          description: source.description,
          questions: {
            create: source.questions.map(
              ({ title, type, required, options, position }) => ({
                title,
                type,
                required,
                options,
                position,
              }),
            ),
          },
        },
        select: detailSelect,
      });
      return { survey };
    });
  }
  async create(ownerId: string, input: SurveyInput) {
    const survey = await this.prisma.survey.create({
      data: {
        ownerId,
        title: input.title,
        description: input.description,
        questions: {
          create: input.questions.map((question, position) => ({
            ...question,
            position,
          })),
        },
      },
      select: detailSelect,
    });
    return { survey };
  }
  async update(id: string, ownerId: string, input: SurveyUpdate) {
    return this.prisma.$transaction(async (db) => {
      await this.lock(id, db);
      const access = await this.owned(id, ownerId, db);
      if (!access.access.canEdit)
        throw new ForbiddenException(
          "Tu rol permite consultar, pero no editar.",
        );
      const changed = await db.survey.updateMany({
        where: { id, status: "DRAFT", version: input.version },
        data: {
          title: input.title,
          description: input.description,
          version: { increment: 1 },
        },
      });
      if (!changed.count) {
        await this.owned(id, ownerId, db);
        throw new ConflictException(
          "El borrador cambió o ya no se puede editar. Recarga la página antes de continuar.",
        );
      }
      await db.question.deleteMany({ where: { surveyId: id } });
      if (input.questions.length)
        await db.question.createMany({
          data: input.questions.map((question, position) => ({
            ...question,
            position,
            surveyId: id,
          })),
        });
      return { survey: await this.owned(id, ownerId, db) };
    });
  }
  async transition(
    id: string,
    ownerId: string,
    version: number,
    next: "PUBLISHED" | "CLOSED",
  ) {
    return this.prisma.$transaction(async (db) => {
      await this.lock(id, db);
      const survey = await this.owned(id, ownerId, db);
      if (!survey.access.canManage)
        throw new ForbiddenException(
          "Solo el creador puede publicar o cerrar la encuesta.",
        );
      const expected: SurveyStatus =
        next === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
      if (survey.status !== expected)
        throw new ConflictException(
          next === "PUBLISHED"
            ? "Solo se pueden publicar borradores."
            : "Solo se pueden cerrar encuestas publicadas.",
        );
      if (next === "PUBLISHED" && !survey.questions.length)
        throw new BadRequestException(
          "Añade al menos una pregunta antes de publicar.",
        );
      const changed = await db.survey.updateMany({
        where: { id, ownerId, status: expected, version },
        data: { status: next, version: { increment: 1 } },
      });
      if (!changed.count)
        throw new ConflictException(
          "La encuesta cambió. Recarga antes de continuar.",
        );
      return { survey: await this.owned(id, ownerId, db) };
    });
  }
}
