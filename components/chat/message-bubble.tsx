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
  const bubbleTone = isUser ? "bg-slate-900 text-white" : "bg-white/85 text-slate-900 ring-1 ring-slate-200/80";
  const bubbleError = item.isError ? " ring-rose-300" : "";
  const textClass = item.isPending ? "whitespace-pre-wrap animate-pulse text-slate-500" : "whitespace-pre-wrap";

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
