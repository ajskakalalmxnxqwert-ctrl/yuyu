export type StoryEntry = {
  id: string;
  type: "image" | "video";
  thumbnailUrl: string;
  mediaUrl: string | null;
  duration: number | null;
  postedAt: string;
  caption: string | null;
  viewCount: number | null;
};

export type ProfileResult = {
  username: string;
  displayName: string;
  profileImageUrl: string | null;
  subscriberCount: number | null;
  bio: string | null;
  stories: StoryEntry[];
  storyCount: number;
  hasSpotlight: boolean;
};

export type SnapchatUrlType =
  | { kind: "direct"; url: string }
  | { kind: "profile"; username: string };

export const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  "Accept-Encoding": "gzip, deflate, br",
  "Cache-Control": "no-cache",
  Pragma: "no-cache",
  "Upgrade-Insecure-Requests": "1",
  "sec-ch-ua": '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
  "sec-fetch-dest": "document",
  "sec-fetch-mode": "navigate",
  "sec-fetch-site": "none",
  "sec-fetch-user": "?1",
};

export const ALLOWED_MEDIA_DOMAINS = [
  "snapchat.com",
  "snap.com",
  "snapcdn.com",
  "sc-cdn.net",
  "cf-st.sc-cdn.net",
  "bolt-gcdn.sc-cdn.net",
  "aps3-cf-st.sc-cdn.net",
  "ang2-cf-st.sc-cdn.net",
];

export function isAllowedMediaUrl(mediaUrl: string): boolean {
  try {
    const u = new URL(mediaUrl);
    return ALLOWED_MEDIA_DOMAINS.some(
      (d) => u.hostname === d || u.hostname.endsWith("." + d),
    );
  } catch {
    return false;
  }
}

export function parseQuery(query: string): SnapchatUrlType | null {
  const trimmed = query.trim();

  const directMatch = trimmed.match(
    /(?:story\.snapchat\.com|www\.snapchat\.com)\/p\/([0-9a-f-]+\/[0-9]+)/i,
  );
  if (directMatch) {
    return { kind: "direct", url: `https://www.snapchat.com/p/${directMatch[1]}` };
  }

  const profilePatterns = [
    /snapchat\.com\/add\/([A-Za-z0-9._-]+)/,
    /story\.snapchat\.com\/s\/([A-Za-z0-9._-]+)/,
    /snapchat\.com\/u\/([A-Za-z0-9._-]+)/,
  ];
  for (const pattern of profilePatterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return { kind: "profile", username: match[1].toLowerCase() };
  }

  if (/^[A-Za-z0-9._-]+$/.test(trimmed) && trimmed.length >= 1 && trimmed.length <= 50) {
    return { kind: "profile", username: trimmed.toLowerCase() };
  }

  return null;
}

function parseNextData(html: string): Record<string, unknown> | null {
  const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function resolveMediaPlaylist(playlistUrl: string, base: string): Promise<string | null> {
  const res = await fetch(playlistUrl, {
    headers: { "User-Agent": FETCH_HEADERS["User-Agent"], Referer: "https://story.snapchat.com/" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const text = await res.text();
  const mapMatch = text.match(/#EXT-X-MAP:URI="([^"]+)"/);
  if (!mapMatch) return null;
  const uri = mapMatch[1];
  return uri.startsWith("http") ? uri : base + uri;
}

export async function resolveM3U8Tracks(
  m3u8Url: string,
): Promise<{ videoUrl: string; audioUrl: string | null } | null> {
  try {
    const base = m3u8Url.split("?")[0].replace(/\/[^/]+$/, "/");

    const masterRes = await fetch(m3u8Url, {
      headers: { "User-Agent": FETCH_HEADERS["User-Agent"], Referer: "https://story.snapchat.com/" },
      signal: AbortSignal.timeout(8000),
    });
    if (!masterRes.ok) return null;
    const masterText = await masterRes.text();
    const lines = masterText.split("\n");

    let audioPlaylistUri = "";
    for (const line of lines) {
      const t = line.trim();
      if (t.startsWith("#EXT-X-MEDIA:") && t.includes("TYPE=AUDIO")) {
        const uriMatch = t.match(/URI="([^"]+)"/);
        if (uriMatch) { audioPlaylistUri = uriMatch[1]; break; }
      }
    }

    let bestBandwidth = -1;
    let bestVariantUri = "";
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.startsWith("#EXT-X-STREAM-INF:")) {
        const bwMatch = line.match(/BANDWIDTH=(\d+)/);
        const bandwidth = bwMatch ? parseInt(bwMatch[1], 10) : 0;
        const uriLine = lines[i + 1]?.trim();
        if (uriLine && !uriLine.startsWith("#") && bandwidth > bestBandwidth) {
          bestBandwidth = bandwidth;
          bestVariantUri = uriLine;
        }
      }
    }
    if (!bestVariantUri) return null;

    const variantUrl = bestVariantUri.startsWith("http") ? bestVariantUri : base + bestVariantUri;
    const audioUrl = audioPlaylistUri
      ? audioPlaylistUri.startsWith("http") ? audioPlaylistUri : base + audioPlaylistUri
      : "";

    const [videoMp4, audioMp4] = await Promise.all([
      resolveMediaPlaylist(variantUrl, base),
      audioUrl ? resolveMediaPlaylist(audioUrl, base) : Promise.resolve(null),
    ]);

    if (!videoMp4) return null;
    return { videoUrl: videoMp4, audioUrl: audioMp4 };
  } catch {
    return null;
  }
}

export async function fetchDirectStoryPage(url: string): Promise<ProfileResult> {
  const response = await fetch(url, {
    headers: FETCH_HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(12000),
  });

  if (response.status === 404) throw { code: "USER_NOT_FOUND", status: 404, message: "Story not found. It may have expired or been removed." };
  if (response.status === 429) throw { code: "RATE_LIMITED", status: 429, message: "Snapchat is rate limiting requests. Please try again later." };
  if (!response.ok) throw { code: "SERVICE_UNAVAILABLE", status: 503, message: "Snapchat is temporarily unavailable." };

  const html = await response.text();
  const nextData = parseNextData(html);
  if (!nextData) throw { code: "STORY_UNAVAILABLE", status: 404, message: "Could not parse story data. The story may have expired." };

  const pp = (nextData.props as Record<string, unknown>)?.pageProps as Record<string, unknown> | undefined;
  if (!pp) throw { code: "STORY_UNAVAILABLE", status: 404, message: "Story data not available." };

  const preselected = pp.preselectedStory as Record<string, unknown> | undefined;
  const premiumStory = preselected?.premiumStory as Record<string, unknown> | undefined;
  const preselectedPlayerStory = premiumStory?.playerStory as Record<string, unknown> | undefined;

  const preselectedSnapList =
    (preselectedPlayerStory?.snapList as unknown[] | undefined) ?? [];

  const storyIdVal = (preselectedPlayerStory?.storyId as Record<string, unknown> | undefined)?.value as string | undefined;
  const titleVal = (preselectedPlayerStory?.storyTitle as Record<string, unknown> | undefined)?.value as string | undefined;
  const thumbnailVal = (preselectedPlayerStory?.thumbnailUrl as Record<string, unknown> | undefined)?.value as string | undefined;
  const timestampVal = (preselectedPlayerStory?.timestampInSec as Record<string, unknown> | undefined)?.value as string | undefined;

  const channelPageProps = pp.channelPageProps as Record<string, unknown> | undefined;
  const channelInfo = (channelPageProps?.channelInfo ?? pp.channelInfo) as Record<string, unknown> | undefined;
  const username = ((channelInfo?.name as string | undefined) ?? "unknown").toLowerCase();
  const displayName = (channelInfo?.mutableName as string | undefined) ?? username;
  const profileImageUrl = (channelInfo?.profilePictureUrl as string | undefined) ?? null;
  const bio = (channelInfo?.bio as string | undefined) ?? null;

  let rawMediaUrl: string | null = null;
  let thumbnailUrl: string = thumbnailVal ?? `https://story.snapchat.com/p/${url.replace(/.*\/p\//, "")}/preview/square.jpeg`;

  for (const snap of preselectedSnapList) {
    const s = snap as Record<string, unknown>;
    const snapUrls = s.snapUrls as Record<string, unknown> | undefined;
    const raw = snapUrls?.mediaUrl as string | undefined;
    const previewRaw = (snapUrls?.mediaPreviewUrl as Record<string, unknown> | undefined)?.value as string | undefined;
    if (previewRaw && !thumbnailVal) thumbnailUrl = previewRaw;
    if (raw && raw.length > 0 && !rawMediaUrl) rawMediaUrl = raw;
  }

  const mediaUrl: string | null = rawMediaUrl;
  const stories: StoryEntry[] = [];

  if (thumbnailUrl || mediaUrl) {
    stories.push({
      id: storyIdVal ?? "0",
      type: "video",
      thumbnailUrl,
      mediaUrl,
      duration: null,
      postedAt: timestampVal
        ? new Date(parseInt(timestampVal, 10) * 1000).toISOString()
        : new Date().toISOString(),
      caption: titleVal ?? null,
      viewCount: null,
    });
  }

  if (stories.length === 0) {
    throw { code: "STORY_UNAVAILABLE", status: 404, message: "Story not found or has expired." };
  }

  return { username, displayName, profileImageUrl, subscriberCount: null, bio, stories, storyCount: stories.length, hasSpotlight: false };
}

export async function fetchProfilePage(username: string): Promise<ProfileResult> {
  const profileUrl = `https://story.snapchat.com/s/${username}`;
  const response = await fetch(profileUrl, {
    headers: FETCH_HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(12000),
  });

  if (response.status === 404) throw { code: "USER_NOT_FOUND", status: 404, message: `Snapchat user '${username}' was not found.` };
  if (response.status === 429) throw { code: "RATE_LIMITED", status: 429, message: "Snapchat is rate limiting requests. Please try again later." };
  if (!response.ok) throw { code: "SERVICE_UNAVAILABLE", status: 503, message: "Snapchat is temporarily unavailable." };

  const html = await response.text();
  const nextData = parseNextData(html);

  const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
  const ogImageMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
  const metaDescMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);

  let displayName = username;
  if (ogTitleMatch) {
    displayName = ogTitleMatch[1].replace(/\s*on Snapchat\s*/i, "").replace(/'s Story\s*/i, "").trim() || username;
  }

  let profileImageUrl: string | null = ogImageMatch?.[1] ?? null;
  let bio: string | null = metaDescMatch?.[1] ?? null;
  let subscriberCount: number | null = null;
  const stories: StoryEntry[] = [];

  if (nextData) {
    const pp = (nextData.props as Record<string, unknown>)?.pageProps as Record<string, unknown> | undefined;
    if (pp) {
      const profInfo = pp.publicProfileInfo as Record<string, unknown> | undefined;
      if (profInfo) {
        displayName = (profInfo.mutableName as string | undefined) || (profInfo.title as string | undefined) || displayName;
        profileImageUrl = (profInfo.profilePictureUrl as string | undefined) ?? profileImageUrl;
        bio = (profInfo.bio as string | undefined) ?? bio;
        const sub = profInfo.subscriberCount;
        subscriberCount = typeof sub === "string" ? parseInt(sub, 10) || null : typeof sub === "number" ? sub : null;
      }

      const storiesMeta = pp.premiumStoriesMetadata as Record<string, unknown> | undefined;
      const storyListRaw =
        (storiesMeta?.premiumStoryList as unknown[] | undefined) ??
        (pp.premiumStoryList as unknown[] | undefined) ??
        (pp.storyList as unknown[] | undefined) ??
        [];

      for (const item of storyListRaw) {
        const playerStory = (item as Record<string, unknown>).playerStory as Record<string, unknown> | undefined;
        if (!playerStory) continue;
        const storyIdVal = (playerStory.storyId as Record<string, unknown> | undefined)?.value as string | undefined;
        const thumbVal = (playerStory.thumbnailUrl as Record<string, unknown> | undefined)?.value as string | undefined;
        const titleVal = (playerStory.storyTitle as Record<string, unknown> | undefined)?.value as string | null | undefined;
        const timestampVal = (playerStory.timestampInSec as Record<string, unknown> | undefined)?.value as string | undefined;
        if (!thumbVal && !storyIdVal) continue;
        stories.push({
          id: storyIdVal ?? String(stories.length),
          type: "video",
          thumbnailUrl: thumbVal ?? "",
          mediaUrl: null,
          duration: null,
          postedAt: timestampVal ? new Date(parseInt(timestampVal, 10) * 1000).toISOString() : new Date().toISOString(),
          caption: titleVal ?? null,
          viewCount: null,
        });
      }

      if (stories.length === 0) {
        const snapListRaw =
          (pp.snapList as unknown[] | undefined) ??
          ((pp.story as Record<string, unknown> | undefined)?.snapList as unknown[] | undefined) ?? [];
        for (const snap of snapListRaw) {
          const s = snap as Record<string, unknown>;
          const snapUrls = s.snapUrls as Record<string, unknown> | undefined;
          const mediaUrlRaw = snapUrls?.mediaUrl as string | undefined;
          const previewRaw = (snapUrls?.mediaPreviewUrl as Record<string, unknown> | undefined)?.value as string | undefined;
          const thumbUrl = previewRaw ?? (typeof snapUrls?.mediaUrl === "string" ? snapUrls.mediaUrl : "");
          if (!thumbUrl && !mediaUrlRaw) continue;
          stories.push({
            id: (s.snapId as Record<string, unknown> | undefined)?.value as string ?? String(stories.length),
            type: (s.snapMediaType as number | undefined) === 1 ? "video" : "image",
            thumbnailUrl: typeof thumbUrl === "string" ? thumbUrl : "",
            mediaUrl: typeof mediaUrlRaw === "string" && mediaUrlRaw.length > 0 ? mediaUrlRaw : null,
            duration: null,
            postedAt: typeof s.captureTimeSecs === "number" ? new Date((s.captureTimeSecs as number) * 1000).toISOString() : new Date().toISOString(),
            caption: typeof s.caption === "string" ? s.caption : null,
            viewCount: null,
          });
        }
      }
    }
  }

  if (stories.length === 0) {
    throw {
      code: "STORY_UNAVAILABLE",
      status: 404,
      message: `No public stories found for '${username}'. The user may have private stories, no active stories, or this may not be a public Snapchat profile.`,
    };
  }

  return { username, displayName, profileImageUrl, subscriberCount, bio, stories, storyCount: stories.length, hasSpotlight: false };
}
