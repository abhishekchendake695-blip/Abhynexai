import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { portfolio as staticPortfolio, services as staticServices } from "../data/content";
import type { PortfolioProject, Service } from "../types";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const supabaseConfigured = Boolean(url && key);
/** Browser client uses the PUBLIC anon key only; row access is enforced by RLS. */
export const supabase = createClient(url || "http://localhost:54321", key || "public-anon-key-not-configured");

const API = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").replace(/\/$/, "");

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  let res: Response;
  try { res = await fetch(`${API}/api${path}`, { ...init, headers }); }
  catch { throw new Error("Cannot reach the server. Check your connection and try again."); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  return body as T;
}
export const post = <T,>(p: string, b: unknown) => api<T>(p, { method: "POST", body: JSON.stringify(b) });
export const patch = <T,>(p: string, b: unknown) => api<T>(p, { method: "PATCH", body: JSON.stringify(b) });
export const put = <T,>(p: string, b: unknown) => api<T>(p, { method: "PUT", body: JSON.stringify(b) });
export const del = <T,>(p: string) => api<T>(p, { method: "DELETE" });

/** Small data hook: { data, loading, error, reload }. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [state, set] = useState<{ data: T | null; loading: boolean; error: string }>({ data: null, loading: true, error: "" });
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    set((s) => ({ ...s, loading: true, error: "" }));
    fn().then((data) => live && set({ data, loading: false, error: "" })).catch((e: Error) => live && set({ data: null, loading: false, error: e.message }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { ...state, reload: () => setN((x) => x + 1) };
}

/** Public content: from Supabase when configured and populated, otherwise the bundled defaults. */
export const useServices = () => useLoad<Service[]>(async () => {
  if (!supabaseConfigured) return staticServices;
  const { data } = await supabase.from("services").select("*").eq("is_active", true).order("sort_order");
  return data?.length ? (data as Service[]) : staticServices;
});
export const usePortfolio = () => useLoad<PortfolioProject[]>(async () => {
  if (!supabaseConfigured) return staticPortfolio;
  const { data } = await supabase.from("portfolio_projects").select("*").eq("is_published", true).order("year", { ascending: false });
  return data?.length ? (data as PortfolioProject[]) : staticPortfolio;
});
