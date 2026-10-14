import "reflect-metadata";
import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { ValidationPipe } from "@nestjs/common";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { readConfig } from "./config";
async function bootstrap() {
  const config = readConfig(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser("json", { limit: "256kb" });
  app.use(helmet());
  app.enableCors({ origin: config.CORS_ORIGIN });
  app.setGlobalPrefix("api");
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();
  await app.listen(config.PORT, "127.0.0.1");
}
bootstrap().catch(() => {
  console.error("AYNIK API could not start. Check local configuration.");
  process.exit(1);
});
