import type { ZodType } from "zod";
import { config } from "../config";
import { HttpError } from "./errors";

type Msg = { role: "system" | "user" | "assistant"; content: string };

export const aiEnabled = () => !!config.NVIDIA_API_KEY;

/** Calls NVIDIA NIM (OpenAI-compatible chat completions). */
export async function chat(messages: Msg[], opts: { temperature?: number; maxTokens?: number } = {}) {
  if (!config.NVIDIA_API_KEY) throw new HttpError(503, "AI features are not configured");
  let r: Response;
  try {
    r = await fetch(`${config.NVIDIA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.NVIDIA_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.NVIDIA_MODEL,
        messages,
        temperature: opts.temperature ?? 0.3,
        max_tokens: opts.maxTokens ?? 2048,
        stream: false,
      }),
      signal: AbortSignal.timeout(90_000),
    });
  } catch {
    throw new HttpError(504, "AI service timed out");
  }
  if (!r.ok) {
    console.error("[ai]", r.status, (await r.text()).slice(0, 300));
    throw new HttpError(502, "AI service error");
  }
  const data = (await r.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new HttpError(502, "AI returned an empty response");
  return text;
}

function extractJson(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.search(/[{[]/);
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  if (start < 0 || end < start) throw new Error("no JSON found");
  return JSON.parse(body.slice(start, end + 1));
}

/** Asks for JSON and validates it against a schema; retries once on malformed output. */
export async function chatJson<T>(messages: Msg[], schema: ZodType<T>, opts?: { maxTokens?: number }): Promise<T> {
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await chat(
      attempt === 0 ? messages : [...messages, { role: "user", content: `Your previous reply was invalid (${lastError}). Reply with only valid JSON matching the requested shape.` }],
      { temperature: 0.2, maxTokens: opts?.maxTokens ?? 3000 },
    );
    try {
      const parsed = schema.safeParse(extractJson(text));
      if (parsed.success) return parsed.data;
      lastError = parsed.error.issues[0]?.message ?? "schema mismatch";
    } catch (e) {
      lastError = (e as Error).message;
    }
  }
  throw new HttpError(502, "AI returned malformed output, please retry");
}

/** Keep prompts bounded. */
export const clip = (s: string, max = 12_000) => (s.length > max ? s.slice(0, max) : s);
