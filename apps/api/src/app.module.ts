import {Controller,Get,Module,Inject,ServiceUnavailableException} from '@nestjs/common';
import {PrismaService} from './prisma.service';
@Controller('health')
export class HealthController {@Get() health(){return {status:'ok',service:'AYNIK API',database:'not_checked'}}}
@Controller('ready')
export class ReadyController {
  constructor(@Inject(PrismaService) private readonly prisma:PrismaService){}
  @Get() async ready(){
    try { await this.prisma.$queryRaw`SELECT 1`; return {status:'ok',database:'connected'}; }
    catch { throw new ServiceUnavailableException('Database unavailable'); }
  }
}
@Module({controllers:[HealthController,ReadyController],providers:[PrismaService]})
export class AppModule {}
