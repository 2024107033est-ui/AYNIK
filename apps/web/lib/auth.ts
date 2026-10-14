import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { SESSION_COOKIE } from "./auth-policy";

export interface Account {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  emailVerifiedAt: string | null;
}
export const API_URL = process.env.API_URL ?? "http://localhost:3001/api";

export function apiFetch(path: string, init: RequestInit = {}) {
  return fetch(`${API_URL}${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
}

export const currentAccount = cache(async (): Promise<Account | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const response = await apiFetch("/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) return null;
  if (!response.ok)
    throw new Error("No se pudo comprobar tu sesión. Intenta nuevamente.");
  const data = await response.json();
  return data.user;
});
