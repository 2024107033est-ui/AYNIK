import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { apiFetch } from "./auth";
import { SESSION_COOKIE } from "./auth-policy";
import type { Survey, SurveyList } from "./survey-types";

export async function surveyRequest(path: string, privateRequest = false) {
  const token = privateRequest
    ? (await cookies()).get(SESSION_COOKIE)?.value
    : undefined;
  if (privateRequest && !token) redirect("/ingresar");
  const response = await apiFetch(path, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (response.status === 401 && privateRequest) redirect("/ingresar");
  if (response.status === 404 || response.status === 400) notFound();
  if (!response.ok) throw new Error("No pudimos cargar las encuestas.");
  return response.json();
}
export async function mySurveys(
  page = 1,
  q = "",
  status = "",
): Promise<SurveyList> {
  return surveyRequest(
    `/surveys/mine?${new URLSearchParams({ page: String(page), q, ...(status ? { status } : {}) })}`,
    true,
  );
}
export async function publicSurveys(page = 1, q = ""): Promise<SurveyList> {
  return surveyRequest(
    `/surveys/public?${new URLSearchParams({ page: String(page), q })}`,
  );
}
export async function ownedSurvey(id: string): Promise<Survey> {
  return (await surveyRequest(`/surveys/${encodeURIComponent(id)}`, true))
    .survey;
}
export async function publicSurvey(id: string): Promise<Survey> {
  return (await surveyRequest(`/surveys/public/${encodeURIComponent(id)}`))
    .survey;
}
