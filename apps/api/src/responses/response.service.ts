import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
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
  async submit(
    id: string,
    respondentId: string | null,
    input: ResponseInput,
    guestToken?: string,
  ) {
    try {
      return await this.prisma.$transaction(async (db) => {
        // Lifecycle updates lock this same row, so closing and submitting have a defined order.
        const rows = await db.$queryRaw<
          Array<{
            id: string;
            status: SurveyStatus;
            ownerId: string | null;
            participationMode: string;
            closesAt: Date | null;
            maxResponses: number | null;
          }>
        >`SELECT "id", "status", "ownerId", "participationMode", "closesAt", "maxResponses" FROM "Survey" WHERE "id" = ${id}::uuid FOR UPDATE`;
        const survey = rows[0];
        if (!survey || survey.status === "DRAFT")
          throw new NotFoundException("Encuesta no disponible.");
        if (survey.status !== "PUBLISHED")
          throw new ConflictException(
            "La encuesta está cerrada y no admite respuestas.",
          );
        if (
          !respondentId &&
          (survey.participationMode !== "PUBLIC" ||
            !guestToken ||
            !/^[a-f0-9]{64}$/.test(guestToken))
        )
          throw new UnauthorizedException(
            "Ingresa para responder esta encuesta.",
          );
        if (
          (survey.closesAt && survey.closesAt <= new Date()) ||
          (survey.maxResponses &&
            (await db.response.count({ where: { surveyId: id } })) >=
              survey.maxResponses)
        )
          throw new ConflictException(
            "La encuesta alcanzó su fecha de cierre o el límite de respuestas.",
          );
        if (respondentId && survey.ownerId === respondentId)
          throw new ForbiddenException(
            "El creador no puede responder su propia encuesta.",
          );
        const reward = await db.rewardCampaign.findUnique({
          where: { surveyId: id },
        });
        if (input.rewardConsent) {
          if (!reward || !respondentId)
            throw new BadRequestException(
              "La inscripción requiere incentivo y cuenta.",
            );
          const user = await db.user.findUnique({
            where: { id: respondentId },
            select: { emailVerifiedAt: true },
          });
          if (!user?.emailVerifiedAt)
            throw new ForbiddenException(
              "Verifica tu correo en Mi cuenta antes de inscribirte al incentivo.",
            );
          if (reward.deliveryAt <= new Date() || reward.drawnAt)
            throw new ConflictException(
              "El incentivo ya no admite inscripciones.",
            );
        }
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
          if (
            ["TEXT", "SHORT_TEXT", "NUMBER", "DATE"].includes(question.type)
          ) {
            if (choices.length)
              throw new BadRequestException(
                "Una pregunta de texto no admite opciones.",
              );
            if (question.required && !text)
              throw new BadRequestException(
                "Completa todas las preguntas obligatorias.",
              );
            if (text && question.type === "SHORT_TEXT" && text.length > 300)
              throw new BadRequestException(
                "El texto corto admite hasta 300 caracteres.",
              );
            if (
              text &&
              question.type === "NUMBER" &&
              (!/^-?\d+(\.\d+)?$/.test(text) ||
                !Number.isFinite(Number(text)) ||
                Math.abs(Number(text)) > 1e12)
            )
              throw new BadRequestException(
                "Escribe un número válido entre -1 billón y 1 billón.",
              );
            if (
              text &&
              question.type === "DATE" &&
              (!/^\d{4}-\d{2}-\d{2}$/.test(text) ||
                !Number.isFinite(Date.parse(text)) ||
                new Date(text).toISOString().slice(0, 10) !== text)
            )
              throw new BadRequestException("Escribe una fecha válida.");
            if (text)
              answers.push({ questionId: question.id, text, choices: [] });
          } else {
            if (
              text ||
              new Set(choices).size !== choices.length ||
              choices.some((choice) => !question.options.includes(choice)) ||
              (question.type !== "MULTIPLE_CHOICE" && choices.length > 1) ||
              (choices.length > 0 &&
                question.type === "MULTIPLE_CHOICE" &&
                (choices.length < (question.minSelections ?? 1) ||
                  choices.length >
                    (question.maxSelections ?? question.options.length)))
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
          data: {
            surveyId: id,
            respondentId,
            guestHash: respondentId
              ? null
              : createHash("sha256")
                  .update(`${id}:${guestToken}`)
                  .digest("hex"),
            answers: { create: answers },
          },
          select: { submittedAt: true },
        });
        if (reward && input.rewardConsent && respondentId) {
          await db.rewardEntry.create({
            data: {
              campaignId: reward.id,
              userId: respondentId,
              state: reward.kind === "FIXED" ? "SELECTED" : "WAITING",
              events: {
                create: {
                  action: "ENROLL",
                  note: "Inscripción voluntaria al enviar una respuesta válida.",
                },
              },
            },
          });
        }
        if (
          survey.maxResponses &&
          (await db.response.count({ where: { surveyId: id } })) >=
            survey.maxResponses
        )
          await db.survey.update({
            where: { id },
            data: { status: "CLOSED", version: { increment: 1 } },
          });
        return { submitted: true, submittedAt: response.submittedAt };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      )
        throw new ConflictException(
          "Ya respondiste esta encuesta. Solo se admite una respuesta por cuenta o navegador.",
        );
      throw error;
    }
  }
  async exampleResults(id: string) {
    const survey = await this.prisma.survey.findFirst({
      where: { id, isDemo: true, status: "CLOSED" },
      select: { ownerId: true },
    });
    if (!survey?.ownerId) throw new NotFoundException("Ejemplo no encontrado.");
    return this.results(id, survey.ownerId, 1);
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
        const numericStats = await db.$queryRaw<
          Array<{
            questionId: string;
            count: number;
            mean: number;
            median: number;
            min: number;
            max: number;
            standardDeviation: number | null;
          }>
        >`WITH values_by_question AS (
          SELECT a."questionId", CASE WHEN q.type='NUMBER' THEN a.text::double precision
            ELSE a.choices[1]::double precision END AS value
          FROM "Answer" a JOIN "Response" r ON r.id=a."responseId"
          JOIN "Question" q ON q.id=a."questionId"
          WHERE r."surveyId"=${id}::uuid AND q.type IN ('NUMBER','RATING','SATISFACTION','NPS')
        ) SELECT "questionId", COUNT(value)::int AS count, AVG(value) AS mean,
          percentile_cont(0.5) WITHIN GROUP (ORDER BY value) AS median,
          MIN(value) AS min, MAX(value) AS max, STDDEV_SAMP(value) AS "standardDeviation"
          FROM values_by_question GROUP BY "questionId"`;
        const questions = await Promise.all(
          survey.questions.map(async (question) => {
            const count =
              answered.find((item) => item.questionId === question.id)?._count
                ._all ?? 0;
            const texts = ["TEXT", "SHORT_TEXT", "NUMBER", "DATE"].includes(
              question.type,
            )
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
              statistics: ["NUMBER", "RATING", "SATISFACTION", "NPS"].includes(
                question.type,
              )
                ? (numericStats.find(
                    (item) => item.questionId === question.id,
                  ) ?? {
                    count: 0,
                    mean: null,
                    median: null,
                    min: null,
                    max: null,
                    standardDeviation: null,
                  })
                : null,
              average:
                ["RATING", "NPS", "SATISFACTION"].includes(question.type) &&
                count
                  ? Math.round(
                      (choices
                        .filter((c) => c.questionId === question.id)
                        .reduce(
                          (sum, c) => sum + Number(c.choice) * c.count,
                          0,
                        ) /
                        count) *
                        100,
                    ) / 100
                  : null,
              nps:
                question.type === "NPS" && count
                  ? Math.round(
                      (choices
                        .filter((c) => c.questionId === question.id)
                        .reduce(
                          (sum, c) =>
                            sum +
                            (Number(c.choice) >= 9
                              ? c.count
                              : Number(c.choice) <= 6
                                ? -c.count
                                : 0),
                          0,
                        ) /
                        count) *
                        100,
                    )
                  : null,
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
            .filter((q) =>
              ["TEXT", "SHORT_TEXT", "NUMBER", "DATE"].includes(q.type),
            )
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
