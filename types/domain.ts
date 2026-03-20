export interface ExternalIds {
  tmdb?: string;
  imdb?: string;
  provider?: string;
  [key: string]: string | undefined;
}

export interface Movie {
  id: string;
  title: string;
  year: number;
  overview: string;
  posterUrl: string;
  backdropUrl?: string;
  genres: string[];
  runtimeMinutes?: number;
  rating?: number;
  externalIds: ExternalIds;
}

export interface Trailer {
  platform: "youtube" | "other";
  videoId: string;
  embedUrl: string;
  watchUrl?: string;
  shortUrl?: string;
  thumbnailUrl?: string;
}

export interface ReviewSummary {
  score: number;
  sentiment: "positive" | "mixed" | "negative";
  highlights: string[];
  sources: string[];
}

export interface AvailabilityOption {
  providerName: string;
  type: "stream" | "rent" | "buy" | "download";
  url: string;
  quality?: string;
  verified: boolean;
}
