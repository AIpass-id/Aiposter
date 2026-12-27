import { liveType, type LiveLine, type Progress } from "@/lib/progress";

async function send(path: string, options?: RequestInit) {
  try {
    return await fetch(`/api/${path}`, options);
  } catch {
    throw new Error("No connection. Please try again.");
  }
}

async function read<T>(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

/** Calls our own API from the browser. Throws an Error with a clear message. */
export async function api<T>(path: string, options?: RequestInit) {
  return read<T>(await send(path, options));
}

/** The same, for an answer that comes in parts: see lib/live.ts. */
export async function apiLive<T>(
  path: string,
  options: RequestInit,
  onProgress: (progress: Progress) => void,
) {
  const response = await send(path, { ...options, headers: { Accept: liveType } });
  // A refusal comes at once, as normal JSON.
  if (response.headers.get("content-type") !== liveType || !response.body) {
    return read<T>(response);
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read().catch(() => ({ done: true, value: "" }));
    if (done) throw new Error("The connection was lost, but your poster may still be finished. Refresh the list in a few minutes.");
    const lines = (rest + value).split("\n");
    rest = lines.pop() ?? "";
    for (const text of lines) {
      if (!text) continue;
      const line: LiveLine = JSON.parse(text);
      if ("progress" in line) {
        onProgress(line.progress);
        continue;
      }
      if ("error" in line.result) throw new Error(String(line.result.error));
      return line.result as T;
    }
  }
}

export function postJson<T>(path: string, body: unknown) {
  return api<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function messageOf(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}
