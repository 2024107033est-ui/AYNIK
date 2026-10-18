import {
  Body,
  Controller,
  Get,
  Header,
  Inject,
  Param,
  Query,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import { SessionGuard, type SessionRequest } from "../auth/session.guard";
import {
  SurveyPipe,
  transitionSchema,
  pageSchema,
} from "../surveys/survey.schema";
import {
  rewardSchema,
  rewardActionSchema,
  type RewardInput,
} from "./reward.schema";
import { RewardService } from "./reward.service";
@Controller("rewards")
@UseGuards(ThrottlerGuard, SessionGuard)
export class RewardController {
  constructor(@Inject(RewardService) private readonly rewards: RewardService) {}
  @Get()
  @Header("Cache-Control", "no-store")
  overview(
    @Req() r: SessionRequest,
    @Query(new SurveyPipe(pageSchema)) q: { page: number },
  ) {
    return this.rewards.overview(r.user.id, q.page);
  }
  @Post("surveys/:id")
  configure(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(rewardSchema)) body: RewardInput,
  ) {
    return this.rewards.configure(id, r.user.id, body);
  }
  @Post("surveys/:id/remove")
  remove(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(transitionSchema)) body: { version: number },
  ) {
    return this.rewards.remove(id, r.user.id, body.version);
  }
  @Post("surveys/:id/draw")
  draw(@Req() r: SessionRequest, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.rewards.draw(id, r.user.id);
  }
  @Post("entries/:id")
  action(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(rewardActionSchema))
    body: { action: "DELIVER" | "CONFIRM" | "DISPUTE"; note: string },
  ) {
    return this.rewards.action(id, r.user.id, body.action, body.note);
  }
}
