import { NextRequest, NextResponse } from "next/server";
import { parseQuery, fetchDirectStoryPage, fetchProfilePage } from "@/lib/snapchat";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body.", code: "INVALID_REQUEST" }, { status: 400 });
  }

  const query = (body as Record<string, unknown>)?.query;
  if (typeof query !== "string" || query.trim().length === 0) {
    return NextResponse.json({ error: "Invalid request body.", code: "INVALID_REQUEST" }, { status: 400 });
  }

  const parsedQuery = parseQuery(query);
  if (!parsedQuery) {
    return NextResponse.json(
      {
        error: "Invalid Snapchat username or URL. Enter a username like 'snapchat', a profile URL, or a story link.",
        code: "INVALID_URL",
      },
      { status: 400 },
    );
  }

  try {
    const profile =
      parsedQuery.kind === "direct"
        ? await fetchDirectStoryPage(parsedQuery.url)
        : await fetchProfilePage(parsedQuery.username);

    return NextResponse.json(profile);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err) {
      const e = err as { code: string; status: number; message: string };
      return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    }
    const error = err as Error;
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      return NextResponse.json(
        { error: "Request to Snapchat timed out. Please try again.", code: "NETWORK_ERROR" },
        { status: 503 },
      );
    }
    console.error("Failed to fetch Snapchat data:", err);
    return NextResponse.json(
      { error: "Unable to reach Snapchat at this time. Please try again later.", code: "NETWORK_ERROR" },
      { status: 503 },
    );
  }
}
