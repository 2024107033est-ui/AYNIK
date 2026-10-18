import { RewardController } from "./rewards/reward.controller";
import { RewardService } from "./rewards/reward.service";
import {
  Controller,
  Get,
  Module,
  Inject,
  ServiceUnavailableException,
} from "@nestjs/common";
import { PrismaService } from "./prisma.service";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthController } from "./auth/auth.controller";
import { AuthService } from "./auth/auth.service";
import { SessionGuard } from "./auth/session.guard";
import { SurveyController } from "./surveys/survey.controller";
import { SurveyService } from "./surveys/survey.service";
import { ResponseController } from "./responses/response.controller";
import { ResponseService } from "./responses/response.service";
import { TeamController } from "./teams/team.controller";
import { TeamService } from "./teams/team.service";
import { MailService } from "./auth/mail.service";
import { AccountSecurityService } from "./auth/account-security.service";
import { AccountSecurityController } from "./auth/account-security.controller";
@Controller("health")
export class HealthController {
  @Get() health() {
    return { status: "ok", service: "AYNIK API", database: "not_checked" };
  }
}
@Controller("ready")
export class ReadyController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}
  @Get() async ready() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: "ok", database: "connected" };
    } catch {
      throw new ServiceUnavailableException("Database unavailable");
    }
  }
}
@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }])],
  controllers: [
    RewardController,
    HealthController,
    ReadyController,
    AuthController,
    SurveyController,
    ResponseController,
    TeamController,
    AccountSecurityController,
  ],
  providers: [
    RewardService,
    PrismaService,
    AuthService,
    SessionGuard,
    SurveyService,
    ResponseService,
    TeamService,
    MailService,
    AccountSecurityService,
  ],
})
export class AppModule {}
