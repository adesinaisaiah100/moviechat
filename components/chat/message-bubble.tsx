"use client";

import { BlockRenderer } from "@/components/chat/block-renderer";
import type { TimelineEntry } from "@/components/chat/types";
import type { ChatAction } from "@/types/chat";
import type { Movie } from "@/types/domain";

interface MessageBubbleProps {
  item: TimelineEntry;
  onWatchTrailer: (movie: Movie) => void;
  onSaveMovie: (movie: Movie) => void;
  onActionClick: (action: ChatAction) => void;
}

export function MessageBubble({ item, onWatchTrailer, onSaveMovie, onActionClick }: MessageBubbleProps) {
  const isUser = item.role === "user";
  const containerClass = isUser ? "flex justify-end" : "flex justify-start";
  const bubbleBase = "max-w-3xl rounded-2xl px-4 py-3 text-sm shadow-sm";
  const bubbleTone = isUser
    ? "bg-white text-black"
    : "border border-emerald-700/70 bg-emerald-700 text-white";
  const bubbleError = item.isError ? " border-rose-700 bg-rose-900/60 text-rose-100" : "";
  const textClass = item.isPending ? "whitespace-pre-wrap animate-pulse text-emerald-100" : "whitespace-pre-wrap";

  return (
    <div className={`w-full ${containerClass}`}>
      <div className={`${bubbleBase} ${bubbleTone}${bubbleError}`}>
        <p className={textClass}>{item.text}</p>
        {item.payload ? (
          <BlockRenderer
            blocks={item.uiBlocks ?? []}
            movies={item.payload.movies}
            reviews={item.payload.reviews}
            actions={item.actions}
            onWatchTrailer={onWatchTrailer}
            onSaveMovie={onSaveMovie}
            onActionClick={onActionClick}
          />
        ) : null}
      </div>
    </div>
  );
}
