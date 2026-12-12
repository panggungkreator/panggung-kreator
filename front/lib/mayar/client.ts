import "server-only";

const BASE_URL = "https://api.mayar.id/hl/v2";

export class MayarError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly retryAfterSeconds?: number,
    readonly isDuplicateCreate?: boolean,
  ) {
    super(message);
    this.name = "MayarError";
  }
}

function getApiKey(): string {
  const key = process.env.MAYAR_API_KEY?.trim();
  if (!key) {
    throw new MayarError("MAYAR_API_KEY belum dikonfigurasi di server.", 500);
  }
  return key;
}

function parseRetryAfter(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const parsed = Number.parseInt(headerValue, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function isDuplicateMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("duplicate") ||
    lower.includes("duplikat") ||
    lower.includes("already created") ||
    lower.includes("same customer") ||
    lower.includes("wait 1 minute") ||
    lower.includes("1 menit")
  );
}

export async function mayarFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  let body: {
    statusCode?: number;
    messages?: string;
    message?: string;
    data?: T;
  };

  try {
    body = (await response.json()) as typeof body;
  } catch {
    throw new MayarError(
      `Respon Mayar tidak valid (HTTP ${response.status})`,
      response.status || 502,
    );
  }

  const statusCode = body.statusCode ?? response.status;
  const message = body.messages ?? body.message ?? `HTTP ${response.status}`;

  if (!response.ok || statusCode >= 400) {
    const retryAfter = parseRetryAfter(response.headers.get("retry-after"));
    const isDuplicate =
      statusCode === 429 && (!retryAfter || isDuplicateMessage(message));

    throw new MayarError(message, statusCode, retryAfter, isDuplicate);
  }

  return body.data as T;
}
