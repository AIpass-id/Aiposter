/** Answers of the API. They are about one user, so nothing may cache them. */
export function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function fail(error: string, status: number) {
  return reply({ error }, status);
}

/**
 * The JSON that our own pages send, or null. Other websites can't send this
 * type without asking the browser first, so they can't use our routes.
 */
export async function readJson(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("application/json")) return null;
  return request.json().catch(() => null);
}

export const notSetUp = () => fail("The database isn't set up yet.", 503);
export const notLoggedIn = () => fail("Please log in first.", 401);
