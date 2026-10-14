import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService, type PublicUser } from "./auth.service";

export interface SessionRequest {
  headers: { authorization?: string };
  user: PublicUser;
  sessionToken: string;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const match = /^Bearer ([a-f0-9]{64})$/.exec(
      request.headers.authorization ?? "",
    );
    if (!match) throw new UnauthorizedException("Ingresa para continuar.");
    request.user = await this.auth.authenticate(match[1]);
    request.sessionToken = match[1];
    return true;
  }
}
