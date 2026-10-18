import { summaryExcel, summaryPdf } from "./results-export";
import {
  Body,
  Res,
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
import { summaryCsv } from "./results-csv";
import { z } from "zod";
@Controller("surveys")
@UseGuards(ThrottlerGuard)
export class ResponseController {
  constructor(
    @Inject(ResponseService) private readonly responses: ResponseService,
  ) {}
  @Get("examples/:id/results")
  @Header("Cache-Control", "no-store")
  exampleResults(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.responses.exampleResults(id);
  }
  @Get("examples/:id/export")
  @Header("Cache-Control", "no-store")
  async exampleExport(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query(
      new SurveyPipe(
        z.strictObject({ format: z.enum(["csv", "xlsx", "pdf"]) }),
      ),
    )
    query: { format: "csv" | "xlsx" | "pdf" },
    @Res()
    response: {
      setHeader(name: string, value: string): void;
      send(body: string | Buffer): unknown;
    },
  ) {
    const result = await this.responses.exampleResults(id);
    const body =
      query.format === "csv"
        ? summaryCsv(result)
        : query.format === "xlsx"
          ? await summaryExcel(result)
          : await summaryPdf(result);
    response.setHeader(
      "Content-Type",
      query.format === "csv"
        ? "text/csv; charset=utf-8"
        : query.format === "pdf"
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    response.setHeader(
      "Content-Disposition",
      `attachment; filename="aynik-muestra.${query.format}"`,
    );
    response.send(body);
  }
  @Post("public/:id/responses")
  guest(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: { headers: Record<string, string> },
    @Body(new SurveyPipe(responseSchema)) input: ResponseInput,
  ) {
    return this.responses.submit(
      id,
      null,
      input,
      request.headers["x-guest-token"],
    );
  }
  @UseGuards(SessionGuard)
  @Get(":id/participation")
  @Header("Cache-Control", "no-store")
  participation(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: SessionRequest,
  ) {
    return this.responses.participation(id, request.user.id);
  }
  @UseGuards(SessionGuard)
  @Post(":id/responses")
  submit(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: SessionRequest,
    @Body(new SurveyPipe(responseSchema)) input: ResponseInput,
  ) {
    return this.responses.submit(id, request.user.id, input);
  }
  @UseGuards(SessionGuard)
  @Get(":id/results.csv")
  @Header("Cache-Control", "no-store")
  async export(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: SessionRequest,
    @Res()
    response: {
      setHeader(name: string, value: string): void;
      send(body: string): unknown;
    },
  ) {
    const csv = summaryCsv(
      await this.responses.results(id, request.user.id, 1),
    );
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader(
      "Content-Disposition",
      'attachment; filename="aynik-resultados.csv"',
    );
    response.setHeader("Cache-Control", "no-store");
    response.send(csv);
  }
  @UseGuards(SessionGuard)
  @Get(":id/results.xlsx")
  @Header("Cache-Control", "no-store")
  async excel(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: SessionRequest,
    @Res()
    response: {
      setHeader(name: string, value: string): void;
      send(body: Buffer): unknown;
    },
  ) {
    const body = await summaryExcel(
      await this.responses.results(id, request.user.id, 1),
    );
    response.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    response.setHeader(
      "Content-Disposition",
      'attachment; filename="aynik-resultados.xlsx"',
    );
    response.send(body);
  }
  @UseGuards(SessionGuard)
  @Get(":id/results.pdf")
  @Header("Cache-Control", "no-store")
  async pdf(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Req() request: SessionRequest,
    @Res()
    response: {
      setHeader(name: string, value: string): void;
      send(body: Buffer): unknown;
    },
  ) {
    const body = await summaryPdf(
      await this.responses.results(id, request.user.id, 1),
    );
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader(
      "Content-Disposition",
      'attachment; filename="aynik-resultados.pdf"',
    );
    response.send(body);
  }
  @UseGuards(SessionGuard)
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
