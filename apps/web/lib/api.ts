const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type Role = "STUDENT" | "INSTRUCTOR" | "ADMIN";
export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl: string | null;
};
export type Session = { accessToken: string; user: User };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let accessToken: string | null = null;
export const setAccessToken = (t: string | null) => {
  accessToken = t;
};

async function parseError(res: Response): Promise<ApiError> {
  let message = res.status === 429 ? "Too many attempts. Try again later." : "Something went wrong.";
  try {
    const body = await res.json();
    const m = typeof body?.error === "string" ? body.error : body?.message;
    if (typeof m === "string") message = m;
  } catch {}
  return new ApiError(res.status, message);
}

type Opts = { method?: string; body?: unknown; auth?: boolean };

/** JSON request. With auth, attaches the access token and retries once after a refresh on 401. */
export async function api<T>(path: string, { method = "GET", body, auth = true }: Opts = {}): Promise<T> {
  const send = () =>
    fetch(`${BASE}${path}`, {
      method,
      credentials: "include",
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(auth && accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let res: Response;
  try {
    res = await send();
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection.");
  }
  if (res.status === 401 && auth) {
    const s = await refreshSession().catch(() => null);
    if (s) res = await send();
  }
  if (!res.ok) throw await parseError(res);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

let refreshing: Promise<Session> | null = null;
/** Single-flight: refresh tokens rotate, so concurrent calls must share one request. */
export function refreshSession(): Promise<Session> {
  refreshing ??= api<Session>("/api/auth/refresh", { method: "POST", auth: false })
    .then((s) => {
      accessToken = s.accessToken;
      return s;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}
