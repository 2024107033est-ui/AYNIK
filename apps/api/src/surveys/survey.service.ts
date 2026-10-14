import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, SurveyStatus } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import type { SurveyInput, SurveyUpdate } from "./survey.schema";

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
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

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
  mine(ownerId: string, page: number) {
    return this.list({ ownerId }, page);
  }
  published(page: number) {
    return this.list({ status: "PUBLISHED" }, page);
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
      where: { id, ownerId },
      select: detailSelect,
    });
    if (!survey) throw new NotFoundException("Encuesta no encontrada.");
    return survey;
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
      const changed = await db.survey.updateMany({
        where: { id, ownerId, status: "DRAFT", version: input.version },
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
      const survey = await this.owned(id, ownerId, db);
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
