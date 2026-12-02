export async function api<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { ...options, signal: options?.signal || AbortSignal.timeout(30_000) }); }
  catch { throw new Error("Couldn't connect. Check your connection and try again."); }
  let payload: unknown;
  try { payload = await response.json(); }
  catch { throw new Error("The server couldn't complete this request. Please try again."); }
  if (!response.ok) {
    let message = "Request failed. Please try again.";
    if (payload && typeof payload === "object" && "error" in payload) {
      const error = payload.error;
      if (error && typeof error === "object" && "message" in error && typeof error.message === "string") message = error.message;
    }
    throw new Error(message);
  }
  return payload as T;
}

export function jsonOptions(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}
