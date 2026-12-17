import type { ErrorRequestHandler, Request, RequestHandler, Response } from "express";
import { ZodError } from "zod";
import { db } from "../config/env";

export type Role = "client" | "admin";
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: string; email: string; role: Role };
    }
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Wraps an async handler so rejected promises reach the error handler. */
export const ah = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler => (req, res, next) => {
  fn(req, res).catch(next);
};

/** Unwraps a Supabase result or throws a safe 500 (details are logged, not leaked). */
export function must<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) {
    console.error("[db]", r.error.message);
    throw new HttpError(500, "Something went wrong while saving your data. Please try again.");
  }
  return r.data as T;
}

/** Verifies the Supabase JWT and loads the role from the database (never from the client). */
export const requireAuth: RequestHandler = (req, _res, next) => {
  (async () => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Sign in to continue.");
    const { data, error } = await db.auth.getUser(header.slice(7));
    if (error || !data.user) throw new HttpError(401, "Your session has expired. Sign in again.");
    const { data: row } = await db.from("user_roles").select("role").eq("user_id", data.user.id).maybeSingle();
    req.user = { id: data.user.id, email: (data.user.email ?? "").toLowerCase(), role: row?.role === "admin" ? "admin" : "client" };
    next();
  })().catch(next);
};

export const requireAdmin: RequestHandler = (req, _res, next) =>
  req.user?.role === "admin" ? next() : next(new HttpError(403, "Administrator access is required."));

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const fields = Object.fromEntries(err.issues.map((i) => [i.path.join(".") || "form", i.message]));
    return res.status(400).json({ error: Object.values(fields)[0] ?? "Invalid request", fields });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.name === "MulterError") return res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "Each file must be 10 MB or smaller." : "Invalid file upload." });
  console.error("[error]", err);
  res.status(500).json({ error: "Unexpected server error. Please try again." });
};
