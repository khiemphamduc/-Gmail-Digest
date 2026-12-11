export function isBackendEnabled(): boolean {
  return Boolean(process.env.BACKEND_API_URL?.trim());
}

export function getBackendBaseUrl(overrideUrl?: string): string {
  return (
    overrideUrl?.trim() ||
    process.env.BACKEND_API_URL?.trim() ||
    "http://localhost:4000"
  ).replace(/\/$/, "");
}

export async function callBackend<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const baseUrl = process.env.BACKEND_API_URL!.replace(/\/$/, "");
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  if (process.env.INTERNAL_API_KEY) {
    headers.set("x-internal-api-key", process.env.INTERNAL_API_KEY);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Backend error (${res.status})`;
    try {
      const errBody = (await res.json()) as { message?: string; error?: string };
      message = errBody.message ?? errBody.error ?? message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}
