import { NextRequest } from "next/server";
import { spawn } from "child_process";
import ffmpegStaticPath from "ffmpeg-static";
import { isAllowedMediaUrl, resolveM3U8Tracks, FETCH_HEADERS } from "@/lib/snapchat";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const mediaUrl = searchParams.get("mediaUrl");
  const filename = searchParams.get("filename") ?? "snapchat_story.mp4";

  if (!mediaUrl) {
    return Response.json({ error: "Missing mediaUrl parameter.", code: "INVALID_REQUEST" }, { status: 400 });
  }

  try {
    new URL(mediaUrl);
  } catch {
    return Response.json({ error: "Invalid media URL.", code: "INVALID_URL" }, { status: 400 });
  }

  if (!isAllowedMediaUrl(mediaUrl)) {
    return Response.json({ error: "URL must be a valid Snapchat media URL.", code: "INVALID_URL" }, { status: 400 });
  }

  const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "_");

  // HLS m3u8 — resolve video + audio tracks and merge with ffmpeg
  if (mediaUrl.includes(".m3u8")) {
    const tracks = await resolveM3U8Tracks(mediaUrl);
    if (!tracks) {
      return Response.json({ error: "Could not resolve media tracks from stream.", code: "STORY_UNAVAILABLE" }, { status: 503 });
    }

    const ffmpegBin = ffmpegStaticPath ?? "ffmpeg";
    const cdnHeaders = `User-Agent: ${FETCH_HEADERS["User-Agent"]}\r\nReferer: https://story.snapchat.com/\r\n`;

    const ffmpegArgs = [
      "-y",
      "-headers", cdnHeaders,
      "-i", tracks.videoUrl,
      ...(tracks.audioUrl ? ["-headers", cdnHeaders, "-i", tracks.audioUrl] : []),
      "-c:v", "copy",
      ...(tracks.audioUrl ? ["-c:a", "copy"] : []),
      "-movflags", "frag_keyframe+empty_moov",
      "-f", "mp4",
      "pipe:1",
    ];

    const stream = new ReadableStream({
      start(controller) {
        const proc = spawn(ffmpegBin, ffmpegArgs, { stdio: ["ignore", "pipe", "pipe"] });
        proc.stdout.on("data", (chunk: Buffer) => controller.enqueue(chunk));
        proc.stdout.on("end", () => controller.close());
        proc.stderr.on("data", () => {});
        proc.on("error", (e) => controller.error(e));
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  // Direct media file — stream straight through
  try {
    const mediaResponse = await fetch(mediaUrl, {
      headers: {
        "User-Agent": FETCH_HEADERS["User-Agent"],
        Referer: "https://story.snapchat.com/",
        Origin: "https://story.snapchat.com",
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!mediaResponse.ok) {
      return Response.json(
        { error: "Media file is no longer available or has expired.", code: "STORY_UNAVAILABLE" },
        { status: 503 },
      );
    }

    const contentType = mediaResponse.headers.get("content-type") ?? "application/octet-stream";
    const contentLength = mediaResponse.headers.get("content-length");
    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "Cache-Control": "no-store",
    };
    if (contentLength) headers["Content-Length"] = contentLength;

    return new Response(mediaResponse.body, { headers });
  } catch (err: unknown) {
    const error = err as Error;
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      return Response.json({ error: "Download timed out.", code: "NETWORK_ERROR" }, { status: 503 });
    }
    return Response.json({ error: "Unable to stream media.", code: "NETWORK_ERROR" }, { status: 503 });
  }
}
