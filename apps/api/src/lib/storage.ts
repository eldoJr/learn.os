import crypto from "node:crypto";
import { config } from "../config";
import { HttpError } from "./errors";

/** Minimal Supabase Storage client (REST) using the service role key. Server-side only. */
function base() {
  if (!config.SUPABASE_URL || !config.SUPABASE_SERVICE_ROLE_KEY) {
    throw new HttpError(503, "File storage is not configured");
  }
  return `${config.SUPABASE_URL.replace(/\/$/, "")}/storage/v1`;
}

const headers = () => ({
  Authorization: `Bearer ${config.SUPABASE_SERVICE_ROLE_KEY}`,
  apikey: config.SUPABASE_SERVICE_ROLE_KEY!,
  "Content-Type": "application/json",
});

const safeName = (n: string) => n.replace(/[^\w.-]+/g, "_").slice(-80);
export const newObjectPath = (folder: string, filename: string) =>
  `${folder}/${crypto.randomUUID()}-${safeName(filename)}`;

/** Returns a URL the browser can PUT the file to directly (no file bytes pass through the API). */
export async function createSignedUploadUrl(path: string) {
  const root = base();
  const r = await fetch(`${root}/object/upload/sign/${config.SUPABASE_BUCKET}/${path}`, { method: "POST", headers: headers(), body: "{}" });
  if (!r.ok) {
    console.error("[storage] upload sign", r.status, (await r.text()).slice(0, 200));
    throw new HttpError(502, "Could not create upload URL");
  }
  const { url } = (await r.json()) as { url: string };
  return { path, uploadUrl: `${root}${url}` };
}

export async function createSignedDownloadUrl(path: string, expiresIn = 3600) {
  const root = base();
  const r = await fetch(`${root}/object/sign/${config.SUPABASE_BUCKET}/${path}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ expiresIn }),
  });
  if (!r.ok) {
    console.error("[storage] download sign", r.status, (await r.text()).slice(0, 200));
    throw new HttpError(502, "Could not create download URL");
  }
  const { signedURL } = (await r.json()) as { signedURL: string };
  return `${root}${signedURL}`;
}

export async function removeObject(path: string) {
  try {
    await fetch(`${base()}/object/${config.SUPABASE_BUCKET}/${path}`, { method: "DELETE", headers: headers() });
  } catch {}
}
