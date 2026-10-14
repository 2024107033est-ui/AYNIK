import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Req,
  UseGuards,
  Header,
} from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  AuthBodyPipe,
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "./auth.schema";
import { AuthService } from "./auth.service";
import { SessionGuard, type SessionRequest } from "./session.guard";

@Controller("auth")
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post("register")
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  register(@Body(new AuthBodyPipe(registerSchema)) body: RegisterInput) {
    return this.auth.register(body);
  }

  @Post("login")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 8, ttl: 60000 } })
  login(@Body(new AuthBodyPipe(loginSchema)) body: LoginInput) {
    return this.auth.login(body);
  }

  @Get("me")
  @Header("Cache-Control", "no-store")
  @UseGuards(SessionGuard)
  me(@Req() request: SessionRequest) {
    return { user: request.user };
  }

  @Post("logout")
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async logout(@Req() request: SessionRequest) {
    await this.auth.logout(request.sessionToken);
  }
}
