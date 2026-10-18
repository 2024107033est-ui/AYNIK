import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
  Header,
} from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import { SessionGuard, type SessionRequest } from "../auth/session.guard";
import { SurveyService } from "./survey.service";
import {
  publicListSchema,
  privateListSchema,
  surveySchema,
  updateSurveySchema,
  transitionSchema,
  SurveyPipe,
  type SurveyInput,
  type SurveyUpdate,
} from "./survey.schema";
import { shareSchema } from "../teams/team.schema";
@Controller("surveys")
@UseGuards(ThrottlerGuard)
export class SurveyController {
  constructor(@Inject(SurveyService) private readonly surveys: SurveyService) {}
  @Get("examples")
  @Header("Cache-Control", "no-store")
  examples() {
    return this.surveys.examples();
  }
  @Post(":id/example-copy")
  @UseGuards(SessionGuard)
  exampleCopy(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.surveys.copyExample(id, r.user.id);
  }
  @Get("public")
  @Header("Cache-Control", "no-store")
  published(
    @Query(new SurveyPipe(publicListSchema)) query: { page: number; q: string },
  ) {
    return this.surveys.published(query.page, query.q);
  }
  @Get("public/:id")
  @Header("Cache-Control", "no-store")
  publicDetail(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.surveys.publicDetail(id);
  }
  @Get("mine")
  @UseGuards(SessionGuard)
  @Header("Cache-Control", "no-store")
  mine(
    @Req() request: SessionRequest,
    @Query(new SurveyPipe(privateListSchema))
    query: {
      page: number;
      q: string;
      status?: "DRAFT" | "PUBLISHED" | "CLOSED";
    },
  ) {
    return this.surveys.mine(
      request.user.id,
      query.page,
      query.q,
      query.status,
    );
  }
  @Post()
  @UseGuards(SessionGuard)
  create(
    @Req() request: SessionRequest,
    @Body(new SurveyPipe(surveySchema)) body: SurveyInput,
  ) {
    return this.surveys.create(request.user.id, body);
  }
  @Get(":id")
  @UseGuards(SessionGuard)
  @Header("Cache-Control", "no-store")
  async detail(
    @Req() request: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return { survey: await this.surveys.owned(id, request.user.id) };
  }
  @Put(":id")
  @UseGuards(SessionGuard)
  update(
    @Req() request: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(updateSurveySchema)) body: SurveyUpdate,
  ) {
    return this.surveys.update(id, request.user.id, body);
  }
  @Post(":id/team")
  @UseGuards(SessionGuard)
  share(
    @Req() request: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(shareSchema))
    body: { teamId: string | null; version: number },
  ) {
    return this.surveys.share(id, request.user.id, body.teamId, body.version);
  }
  @Post(":id/duplicate")
  @UseGuards(SessionGuard)
  duplicate(
    @Req() request: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(transitionSchema)) body: { version: number },
  ) {
    return this.surveys.duplicate(id, request.user.id, body.version);
  }
  @Post(":id/publish")
  @UseGuards(SessionGuard)
  publish(
    @Req() request: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(transitionSchema)) body: { version: number },
  ) {
    return this.surveys.transition(
      id,
      request.user.id,
      body.version,
      "PUBLISHED",
    );
  }
  @Post(":id/close")
  @UseGuards(SessionGuard)
  close(
    @Req() request: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(transitionSchema)) body: { version: number },
  ) {
    return this.surveys.transition(id, request.user.id, body.version, "CLOSED");
  }
}
