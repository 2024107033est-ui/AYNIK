import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma.service";
import type { RewardInput } from "./reward.schema";

export async function lockRewardSurvey(
  db: Prisma.TransactionClient,
  id: string,
) {
  await db.$queryRaw`SELECT id FROM "Survey" WHERE id=${id}::uuid FOR UPDATE`;
}
export async function requireRewardGoodStanding(
  db: Prisma.TransactionClient,
  userId: string,
) {
  const overdue = await db.rewardCampaign.count({
    where: {
      survey: { ownerId: userId },
      OR: [
        { entries: { some: { state: "DISPUTED" } } },
        {
          deliveryAt: { lte: new Date() },
          entries: {
            some: { state: { in: ["SELECTED", "DELIVERED", "WAITING"] } },
          },
        },
        {
          kind: "DRAW",
          drawAt: { lte: new Date() },
          drawnAt: null,
          survey: { status: { not: "DRAFT" } },
          entries: { some: {} },
        },
      ],
    },
  });
  if (overdue)
    throw new ConflictException(
      "Resuelve las recompensas vencidas o reclamadas antes de publicar otra campaña con incentivos.",
    );
}
@Injectable()
export class RewardService {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async configure(id: string, userId: string, input: RewardInput) {
    return this.db.$transaction(async (db) => {
      await lockRewardSurvey(db, id);
      const survey = await db.survey.findUnique({ where: { id } });
      if (!survey || survey.ownerId !== userId)
        throw new NotFoundException("Encuesta no encontrada.");
      if (survey.status !== "DRAFT" || survey.version !== input.version)
        throw new ConflictException(
          "Configura las recompensas en el borrador actualizado; quedan bloqueadas al publicar.",
        );
      if (
        !survey.closesAt ||
        survey.closesAt <= new Date() ||
        new Date(input.deliveryAt) <= survey.closesAt ||
        (input.kind === "DRAW" && new Date(input.drawAt!) < survey.closesAt)
      )
        throw new BadRequestException(
          "Fija un cierre futuro; el sorteo debe ser después del cierre y la entrega posterior al cierre y al sorteo.",
        );
      if (!survey.maxResponses || survey.maxResponses > 10000)
        throw new BadRequestException(
          "Configura un máximo de 10000 respuestas para una campaña con incentivos.",
        );
      if (survey.participationMode !== "ACCOUNT")
        throw new BadRequestException(
          "Selecciona participación con cuenta para ofrecer incentivos.",
        );
      if (
        input.kind === "FIXED" &&
        (!survey.maxResponses || survey.maxResponses > input.slots)
      )
        throw new BadRequestException(
          "El límite de respuestas no puede superar los pagos disponibles.",
        );
      const { version: _, ...data } = input;
      await db.rewardCampaign.upsert({
        where: { surveyId: id },
        create: { surveyId: id, ...data },
        update: data,
      });
      await db.survey.update({
        where: { id },
        data: { version: { increment: 1 } },
      });
      return { saved: true };
    });
  }
  async remove(id: string, userId: string, version: number) {
    return this.db.$transaction(async (db) => {
      await lockRewardSurvey(db, id);
      const survey = await db.survey.findUnique({ where: { id } });
      if (!survey || survey.ownerId !== userId) throw new NotFoundException();
      if (survey.status !== "DRAFT" || survey.version !== version)
        throw new ConflictException(
          "Solo puedes quitar recompensas de un borrador actualizado.",
        );
      await db.rewardCampaign.deleteMany({ where: { surveyId: id } });
      await db.survey.update({
        where: { id },
        data: { version: { increment: 1 } },
      });
      return { saved: true };
    });
  }
  async overview(userId: string, page = 1) {
    const entries = await this.db.rewardEntry.findMany({
      where: {
        OR: [{ userId }, { campaign: { survey: { ownerId: userId } } }],
      },
      include: {
        campaign: {
          include: {
            survey: { select: { id: true, title: true, ownerId: true } },
          },
        },
        events: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 50,
      skip: (page - 1) * 50,
    });
    const total = await this.db.rewardEntry.count({
      where: {
        OR: [{ userId }, { campaign: { survey: { ownerId: userId } } }],
      },
    });
    return {
      entries: entries.map(({ userId: participant, campaign, ...entry }) => ({
        ...entry,
        campaign: {
          ...campaign,
          survey: { id: campaign.survey.id, title: campaign.survey.title },
        },
        isOwner: campaign.survey.ownerId === userId,
        isParticipant: participant === userId,
        overdue:
          campaign.deliveryAt <= new Date() &&
          ["WAITING", "SELECTED", "DELIVERED", "DISPUTED"].includes(
            entry.state,
          ),
      })),
      page,
      pages: Math.max(1, Math.ceil(total / 50)),
      total,
    };
  }
  async draw(id: string, userId: string) {
    return this.db.$transaction(
      async (db) => {
        await lockRewardSurvey(db, id);
        const campaign = await db.rewardCampaign.findUnique({
          where: { surveyId: id },
          include: { survey: true },
        });
        if (!campaign || campaign.survey.ownerId !== userId)
          throw new NotFoundException();
        if (
          campaign.kind !== "DRAW" ||
          campaign.drawnAt ||
          !campaign.drawAt ||
          campaign.drawAt > new Date() ||
          campaign.survey.status === "DRAFT"
        )
          throw new ConflictException(
            "El sorteo solo puede ejecutarse una vez, desde la fecha comprometida.",
          );
        const entries = await db.rewardEntry.findMany({
          where: { campaignId: campaign.id, state: "WAITING" },
          orderBy: { id: "asc" },
          select: { id: true },
        });
        // Fisher-Yates with cryptographic random indices; the committed outcome cannot be rerolled.
        for (let i = entries.length - 1; i > 0; i--) {
          const j = randomInt(i + 1);
          [entries[i], entries[j]] = [entries[j], entries[i]];
        }
        const winners = new Set(
          entries.slice(0, campaign.slots).map((e) => e.id),
        );
        await db.rewardEntry.updateMany({
          where: { campaignId: campaign.id },
          data: { state: "NOT_SELECTED" },
        });
        await db.rewardEntry.updateMany({
          where: { id: { in: [...winners] } },
          data: { state: "SELECTED" },
        });
        if (entries.length)
          await db.rewardEvent.createMany({
            data: entries.map((e) => ({
              entryId: e.id,
              action: "DRAW",
              note: winners.has(e.id)
                ? "Seleccionado en sorteo."
                : "No seleccionado en sorteo.",
            })),
          });
        await db.rewardCampaign.update({
          where: { id: campaign.id },
          data: { drawnAt: new Date() },
        });
        await db.survey.update({ where: { id }, data: { status: "CLOSED" } });
        return {
          drawn: true,
          participants: entries.length,
          winners: winners.size,
        };
      },
      { timeout: 20000 },
    );
  }
  async action(
    id: string,
    userId: string,
    action: "DELIVER" | "CONFIRM" | "DISPUTE",
    note: string,
  ) {
    return this.db.$transaction(async (db) => {
      await db.$queryRaw`SELECT id FROM "RewardEntry" WHERE id=${id}::uuid FOR UPDATE`;
      const entry = await db.rewardEntry.findUnique({
        where: { id },
        include: { campaign: { include: { survey: true } } },
      });
      if (
        !entry ||
        (entry.userId !== userId && entry.campaign.survey.ownerId !== userId)
      )
        throw new NotFoundException();
      const owner = entry.campaign.survey.ownerId === userId;
      if (
        (action === "DELIVER" && !owner) ||
        (action !== "DELIVER" && entry.userId !== userId)
      )
        throw new ForbiddenException();
      const allowed =
        action === "DELIVER"
          ? ["SELECTED", "DISPUTED"]
          : action === "CONFIRM"
            ? ["SELECTED", "DELIVERED", "DISPUTED"]
            : ["SELECTED", "DELIVERED"];
      if (!allowed.includes(entry.state))
        throw new ConflictException(
          "Esta acción no corresponde al estado actual. Actualiza la página.",
        );
      // A creator cannot clear a participant's complaint by declaring another delivery.
      const state =
        action === "DELIVER"
          ? entry.state === "DISPUTED"
            ? "DISPUTED"
            : "DELIVERED"
          : action === "CONFIRM"
            ? "CONFIRMED"
            : "DISPUTED";
      await db.rewardEntry.update({
        where: { id },
        data: { state, events: { create: { action, note } } },
      });
      return { saved: true };
    });
  }
}
