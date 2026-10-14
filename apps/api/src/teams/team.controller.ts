import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import { SessionGuard, type SessionRequest } from "../auth/session.guard";
import { SurveyPipe } from "../surveys/survey.schema";
import { TeamService } from "./team.service";
import { teamSchema, roleSchema, joinSchema } from "./team.schema";
@Controller("teams")
@UseGuards(ThrottlerGuard, SessionGuard)
export class TeamController {
  constructor(@Inject(TeamService) private readonly teams: TeamService) {}
  @Get() @Header("Cache-Control", "no-store") list(@Req() r: SessionRequest) {
    return this.teams.list(r.user.id);
  }
  @Post() create(
    @Req() r: SessionRequest,
    @Body(new SurveyPipe(teamSchema)) b: { name: string },
  ) {
    return this.teams.create(r.user.id, b.name);
  }
  @Post("join") join(
    @Req() r: SessionRequest,
    @Body(new SurveyPipe(joinSchema)) b: { code: string },
  ) {
    return this.teams.join(r.user.id, b.code);
  }
  @Get(":id") @Header("Cache-Control", "no-store") detail(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.teams.detail(id, r.user.id);
  }
  @Post(":id/invite") @Header("Cache-Control", "no-store") invite(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new SurveyPipe(roleSchema)) b: { role: "VIEWER" | "EDITOR" },
  ) {
    return this.teams.invite(id, r.user.id, b.role);
  }
  @Delete(":id/invite") revoke(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.teams.invite(id, r.user.id, null);
  }
  @Put(":id/members/:userId") member(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("userId", new ParseUUIDPipe()) userId: string,
    @Body(new SurveyPipe(roleSchema)) b: { role: "VIEWER" | "EDITOR" },
  ) {
    return this.teams.member(id, r.user.id, userId, b.role);
  }
  @Delete(":id/members/:userId") remove(
    @Req() r: SessionRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("userId", new ParseUUIDPipe()) userId: string,
  ) {
    return this.teams.member(id, r.user.id, userId, null);
  }
}
