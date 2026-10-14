import {
  Body,
  Controller,
  Get,
  Header,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import { SessionGuard, type SessionRequest } from "../auth/session.guard";
import { pageSchema, SurveyPipe } from "../surveys/survey.schema";
import { responseSchema, type ResponseInput } from "./response.schema";
import { ResponseService } from "./response.service";
@Controller("surveys")
@UseGuards(ThrottlerGuard, SessionGuard)
export class ResponseController {
  constructor(
    @Inject(ResponseService) private readonly responses: ResponseService,
  ) {}
  @Get(":id/participation")
  @Header("Cache-Control", "no-store")
  participation(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: SessionRequest,
  ) {
    return this.responses.participation(id, request.user.id);
  }
  @Post(":id/responses")
  submit(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: SessionRequest,
    @Body(new SurveyPipe(responseSchema)) input: ResponseInput,
  ) {
    return this.responses.submit(id, request.user.id, input);
  }
  @Get(":id/results")
  @Header("Cache-Control", "no-store")
  results(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: SessionRequest,
    @Query(new SurveyPipe(pageSchema)) query: { page: number },
  ) {
    return this.responses.results(id, request.user.id, query.page);
  }
}
