import type { Trailer } from "@/types/domain";

interface SearchYouTubeTrailersParams {
  query: string;
  limit?: number;
}

const YOUTUBE_SEARCH_URL = "https://www.youtube.com/results";
const YOUTUBE_OEMBED_URL = "https://www.youtube.com/oembed";

function extractVideoIdsFromSearchHtml(html: string): string[] {
  const matches = html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g);
  const seen = new Set<string>();
  const ids: string[] = [];

  for (const match of matches) {
    const id = match[1];
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }

  return ids;
}

async function resolveTrailerByVideoId(videoId: string): Promise<Trailer | null> {
  const oembed = new URL(YOUTUBE_OEMBED_URL);
  oembed.searchParams.set("url", `https://www.youtube.com/watch?v=${videoId}`);
  oembed.searchParams.set("format", "json");

  const response = await fetch(oembed.toString(), {
    headers: {
      "user-agent": "moviechat/1.0 (+https://localhost)",
    },
  });

  if (!response.ok) {
    return null;
  }

  return {
    platform: "youtube",
    videoId,
    embedUrl: `https://www.youtube.com/embed/${videoId}`,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    shortUrl: `https://youtu.be/${videoId}`,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export async function searchYouTubeTrailers(params: SearchYouTubeTrailersParams): Promise<Trailer[]> {
  if (process.env.NODE_ENV === "test") {
    return [];
  }

  const limit = Math.max(1, Math.min(params.limit ?? 3, 3));
  const url = new URL(YOUTUBE_SEARCH_URL);
  url.searchParams.set("search_query", params.query);

  const response = await fetch(url.toString(), {
    headers: {
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36",
      "accept-language": "en-US,en;q=0.9",
    },
  });

  if (!response.ok) {
    return [];
  }

  const html = await response.text();
  const videoIds = extractVideoIdsFromSearchHtml(html).slice(0, limit);
  if (videoIds.length === 0) {
    return [];
  }

  const resolved = await Promise.all(videoIds.map((id) => resolveTrailerByVideoId(id)));
  return resolved.filter((item): item is Trailer => Boolean(item)).slice(0, limit);
}
