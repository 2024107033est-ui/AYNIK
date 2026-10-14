import {
  Body,
  Controller,
  Header,
  HttpCode,
  Inject,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { z } from "zod";
import { SessionGuard, type SessionRequest } from "./session.guard";
import { SurveyPipe } from "../surveys/survey.schema";
import { AccountSecurityService } from "./account-security.service";
const token = z.string().regex(/^[a-f0-9]{64}$/);
const emailSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).email(),
});
const tokenSchema = z.strictObject({ token });
const resetSchema = z.strictObject({
  token,
  password: z.string().min(12).max(128),
});
@Controller("account")
@UseGuards(ThrottlerGuard)
@Throttle({ default: { limit: 6, ttl: 60000 } })
export class AccountSecurityController {
  constructor(
    @Inject(AccountSecurityService)
    private readonly security: AccountSecurityService,
  ) {}
  @Post("request-reset")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  resetRequest(@Body(new SurveyPipe(emailSchema)) b: { email: string }) {
    return this.security.requestReset(b.email);
  }
  @Post("request-verification")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @UseGuards(SessionGuard)
  verifyRequest(
    @Req() r: SessionRequest,
    @Body(new SurveyPipe(z.strictObject({}))) _b: object,
  ) {
    return this.security.requestVerification(r.user.id);
  }
  @Post("verify") @HttpCode(200) @Header("Cache-Control", "no-store") verify(
    @Body(new SurveyPipe(tokenSchema)) b: { token: string },
  ) {
    return this.security.consume(b.token, "VERIFY");
  }
  @Post("reset") @HttpCode(200) @Header("Cache-Control", "no-store") reset(
    @Body(new SurveyPipe(resetSchema)) b: { token: string; password: string },
  ) {
    return this.security.consume(b.token, "RESET", b.password);
  }
}
