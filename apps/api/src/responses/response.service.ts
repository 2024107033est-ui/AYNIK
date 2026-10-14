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
import { SurveyService } from "../surveys/survey.service";
import type { ResponseInput } from "./response.schema";

@Injectable()
export class ResponseService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(SurveyService) private readonly surveys: SurveyService,
  ) {}
  async participation(id: string, respondentId: string) {
    const survey = await this.prisma.survey.findFirst({
      where: { id, status: { in: ["PUBLISHED", "CLOSED"] } },
      select: { ownerId: true },
    });
    if (!survey) throw new NotFoundException("Encuesta no disponible.");
    const response = await this.prisma.response.findUnique({
      where: { surveyId_respondentId: { surveyId: id, respondentId } },
      select: { submittedAt: true },
    });
    return {
      submitted: !!response,
      submittedAt: response?.submittedAt ?? null,
      isOwner: survey.ownerId === respondentId,
    };
  }
  async submit(id: string, respondentId: string, input: ResponseInput) {
    try {
      return await this.prisma.$transaction(async (db) => {
        // Lifecycle updates lock this same row, so closing and submitting have a defined order.
        const rows = await db.$queryRaw<
          Array<{ id: string; status: SurveyStatus; ownerId: string | null }>
        >`SELECT "id", "status", "ownerId" FROM "Survey" WHERE "id" = ${id}::uuid FOR UPDATE`;
        const survey = rows[0];
        if (!survey || survey.status === "DRAFT")
          throw new NotFoundException("Encuesta no disponible.");
        if (survey.status !== "PUBLISHED")
          throw new ConflictException(
            "La encuesta está cerrada y no admite respuestas.",
          );
        if (survey.ownerId === respondentId)
          throw new ForbiddenException(
            "El creador no puede responder su propia encuesta.",
          );
        const questions = await db.question.findMany({
          where: { surveyId: id },
          orderBy: { position: "asc" },
        });
        const byId = new Map(
          input.answers.map((answer) => [answer.questionId, answer]),
        );
        if (
          byId.size !== input.answers.length ||
          input.answers.some(
            (answer) =>
              !questions.some((question) => question.id === answer.questionId),
          )
        )
          throw new BadRequestException(
            "Las respuestas incluyen preguntas repetidas o ajenas a esta encuesta.",
          );
        const answers: Array<{
          questionId: string;
          text: string | null;
          choices: string[];
        }> = [];
        for (const question of questions) {
          const answer = byId.get(question.id);
          const text = answer?.text ?? "";
          const choices = answer?.choices ?? [];
          if (question.type === "TEXT") {
            if (choices.length)
              throw new BadRequestException(
                "Una pregunta de texto no admite opciones.",
              );
            if (question.required && !text)
              throw new BadRequestException(
                "Completa todas las preguntas obligatorias.",
              );
            if (text)
              answers.push({ questionId: question.id, text, choices: [] });
          } else {
            if (
              text ||
              new Set(choices).size !== choices.length ||
              choices.some((choice) => !question.options.includes(choice)) ||
              (question.type === "SINGLE_CHOICE" && choices.length > 1)
            )
              throw new BadRequestException(
                "Selecciona únicamente opciones válidas para cada pregunta.",
              );
            if (question.required && !choices.length)
              throw new BadRequestException(
                "Completa todas las preguntas obligatorias.",
              );
            if (choices.length)
              answers.push({ questionId: question.id, text: null, choices });
          }
        }
        const response = await db.response.create({
          data: { surveyId: id, respondentId, answers: { create: answers } },
          select: { submittedAt: true },
        });
        return { submitted: true, submittedAt: response.submittedAt };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      )
        throw new ConflictException(
          "Ya respondiste esta encuesta. Solo se admite una respuesta por cuenta.",
        );
      throw error;
    }
  }
  async results(id: string, ownerId: string, page: number) {
    return this.prisma.$transaction(
      async (db) => {
        const survey = await this.surveys.owned(id, ownerId, db);
        const total = await db.response.count({ where: { surveyId: id } });
        const answered = await db.answer.groupBy({
          by: ["questionId"],
          where: { response: { surveyId: id } },
          _count: { _all: true },
        });
        const choices = await db.$queryRaw<
          Array<{ questionId: string; choice: string; count: number }>
        >`SELECT a."questionId", c.choice, COUNT(*)::int AS count FROM "Answer" a JOIN "Response" r ON r.id=a."responseId" CROSS JOIN LATERAL unnest(a.choices) AS c(choice) WHERE r."surveyId"=${id}::uuid GROUP BY a."questionId", c.choice`;
        const questions = await Promise.all(
          survey.questions.map(async (question) => {
            const count =
              answered.find((item) => item.questionId === question.id)?._count
                ._all ?? 0;
            const texts =
              question.type === "TEXT"
                ? await db.answer.findMany({
                    where: {
                      questionId: question.id,
                      response: { surveyId: id },
                      text: { not: null },
                    },
                    select: { text: true },
                    orderBy: [
                      { response: { submittedAt: "desc" } },
                      { id: "desc" },
                    ],
                    skip: (page - 1) * 10,
                    take: 10,
                  })
                : [];
            return {
              ...question,
              answered: count,
              skipped: total - count,
              texts: texts.map((item) => item.text),
              options: question.options.map((option) => {
                const countOption =
                  choices.find(
                    (item) =>
                      item.questionId === question.id && item.choice === option,
                  )?.count ?? 0;
                return {
                  label: option,
                  count: countOption,
                  percentage: count
                    ? Math.round((countOption / count) * 100)
                    : 0,
                };
              }),
            };
          }),
        );
        const pages = Math.max(
          1,
          ...questions
            .filter((q) => q.type === "TEXT")
            .map((q) => Math.ceil(q.answered / 10)),
        );
        return {
          survey: { id: survey.id, title: survey.title, status: survey.status },
          total,
          questions,
          page,
          pages,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
}
