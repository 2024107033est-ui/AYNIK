import { requireRewardGoodStanding } from "../rewards/reward.service";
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
  minSelections: true,
  maxSelections: true,
} as const;
const summarySelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  version: true,
  participationMode: true,
  closesAt: true,
  maxResponses: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { questions: true } },
} as const;
const detailSelect = {
  reward: true,
  isDemo: true,
  id: true,
  title: true,
  description: true,
  status: true,
  version: true,
  participationMode: true,
  closesAt: true,
  maxResponses: true,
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
  private async expire() {
    await this.prisma.survey.updateMany({
      where: { status: "PUBLISHED", closesAt: { lte: new Date() } },
      data: { status: "CLOSED", version: { increment: 1 } },
    });
  }
  private async list(where: Prisma.SurveyWhereInput, page: number) {
    await this.expire();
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

  async examples() {
    return this.list({ isDemo: true, status: "CLOSED" }, 1);
  }
  async copyExample(id: string, userId: string) {
    const example = await this.prisma.survey.findFirst({
      where: { id, isDemo: true, status: "CLOSED" },
      select: detailSelect,
    });
    if (!example) throw new NotFoundException();
    return this.create(userId, {
      title: example.title.replace("[MUESTRA] ", ""),
      description:
        "Adapta el objetivo y la información de privacidad antes de publicar.",
      participationMode: "PUBLIC",
      closesAt: null,
      maxResponses: null,
      questions: example.questions.map(({ id: _, position: __, ...q }) => q),
    });
  }
  async publicDetail(id: string) {
    await this.expire();
    const survey = await this.prisma.survey.findFirst({
      where: { id, status: { in: ["PUBLISHED", "CLOSED"] } },
      select: detailSelect,
    });
    if (!survey) throw new NotFoundException("Encuesta no disponible.");
    return {
      survey: {
        ...survey,
        acceptingResponses:
          survey.status === "PUBLISHED" &&
          (!survey.closesAt || survey.closesAt > new Date()) &&
          (!survey.maxResponses ||
            (await this.prisma.response.count({ where: { surveyId: id } })) <
              survey.maxResponses),
      },
    };
  }
  async owned(
    id: string,
    ownerId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    if (db === this.prisma) await this.expire();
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
      responseCount: await db.response.count({ where: { surveyId: id } }),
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
          participationMode: source.participationMode,
          maxResponses: source.maxResponses,
          questions: {
            create: source.questions.map(
              ({
                title,
                type,
                required,
                options,
                position,
                minSelections,
                maxSelections,
              }) => ({
                title,
                type,
                required,
                options,
                position,
                minSelections,
                maxSelections,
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
    if (input.closesAt && new Date(input.closesAt) <= new Date())
      throw new BadRequestException("El cierre debe estar en el futuro.");
    const survey = await this.prisma.survey.create({
      data: {
        ownerId,
        title: input.title,
        description: input.description,
        participationMode: input.participationMode,
        closesAt: input.closesAt,
        maxResponses: input.maxResponses,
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
      if (
        access.reward &&
        (access.status !== "DRAFT" ||
          input.participationMode !== "ACCOUNT" ||
          !input.maxResponses ||
          input.maxResponses > 10000 ||
          !input.closesAt ||
          new Date(input.closesAt) >= access.reward.deliveryAt ||
          (access.reward.drawAt &&
            new Date(input.closesAt) > access.reward.drawAt) ||
          (access.reward.kind === "FIXED" &&
            (!input.maxResponses || input.maxResponses > access.reward.slots)))
      )
        throw new ConflictException(
          "Conserva las condiciones del incentivo o quítalo del borrador antes de cambiar la participación.",
        );
      if (access.status !== "DRAFT" && !access.access.canManage)
        throw new ForbiddenException(
          "Solo el creador puede editar una encuesta publicada sin respuestas.",
        );
      if (!access.access.canEdit)
        throw new ForbiddenException(
          "Tu rol permite consultar, pero no editar.",
        );
      if (access.status === "CLOSED" || access.responseCount > 0)
        throw new ConflictException(
          "Las preguntas están bloqueadas porque la encuesta está cerrada o ya recibió respuestas. Duplícala para crear otra versión.",
        );
      if (access.status === "PUBLISHED" && !input.questions.length)
        throw new BadRequestException(
          "Una encuesta publicada necesita preguntas.",
        );
      if (input.closesAt && new Date(input.closesAt) <= new Date())
        throw new BadRequestException("El cierre debe estar en el futuro.");
      const changed = await db.survey.updateMany({
        where: { id, status: access.status, version: input.version },
        data: {
          title: input.title,
          description: input.description,
          participationMode: input.participationMode,
          closesAt: input.closesAt,
          maxResponses: input.maxResponses,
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
      if (next === "PUBLISHED" && survey.reward) {
        await requireRewardGoodStanding(db, ownerId);
        if (
          survey.reward.deliveryAt <= new Date() ||
          (survey.reward.drawAt && survey.reward.drawAt <= new Date())
        )
          throw new BadRequestException(
            "Actualiza las fechas del incentivo antes de publicar.",
          );
      }
      if (
        next === "CLOSED" &&
        survey.reward &&
        survey.closesAt &&
        survey.closesAt > new Date()
      )
        throw new ConflictException(
          "Una encuesta con incentivos conserva el plazo publicado; se cerrará por fecha o cupo.",
        );
      const expected: SurveyStatus =
        next === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
      if (survey.status !== expected)
        throw new ConflictException(
          next === "PUBLISHED"
            ? "Solo se pueden publicar borradores."
            : "Solo se pueden cerrar encuestas publicadas.",
        );
      if (
        next === "PUBLISHED" &&
        survey.closesAt &&
        survey.closesAt <= new Date()
      )
        throw new BadRequestException(
          "Actualiza la fecha de cierre antes de publicar.",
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
