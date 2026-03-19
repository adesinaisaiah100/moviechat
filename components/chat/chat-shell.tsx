"use client";

import { FormEvent, KeyboardEvent, TouchEvent, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { History, Loader2, MessageSquare, Plus, SendHorizontal } from "lucide-react";

import { MessageBubble } from "@/components/chat/message-bubble";
import { TrailerModal } from "@/components/chat/trailer-modal";
import type { TimelineEntry } from "@/components/chat/types";
import { sendChatPrompt } from "@/lib/api/chat";
import { getChatHistory, getChatSessions, type ChatSessionSummary, type HistoryMessage } from "@/lib/api/history";
import { saveMovieToLibrary } from "@/lib/api/library";
import type { ChatAction, ChatMessagePayload } from "@/types/chat";
import type { Movie } from "@/types/domain";

interface TrailerState {
  isOpen: boolean;
  title?: string;
  embedUrl?: string;
}

const SESSION_STORAGE_KEY = "moviechat.sessionId";

const assistantIntro: TimelineEntry = {
  id: "assistant-intro",
  role: "assistant",
  text: "Tell me what mood you want tonight. I can return movie cards, trailers, and quick follow-up actions.",
};

function formatSessionTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString();
}

function mapHistoryToTimeline(messages: HistoryMessage[]): TimelineEntry[] {
  return messages.map((message, index) => {
    const payload = message.payload as ChatMessagePayload | undefined;
    return {
      id: `history-${index}-${message.createdAt}`,
      role: message.role === "assistant" ? "assistant" : "user",
      text: message.content,
      payload,
      uiBlocks: payload?.uiBlocks,
      actions: payload?.actions,
    };
  });
}

export function ChatShell() {
  const [input, setInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([assistantIntro]);
  const [trailer, setTrailer] = useState<TrailerState>({ isOpen: false });
  const [savedMovieIds, setSavedMovieIds] = useState<Set<string>>(new Set());
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [isSessionsLoading, setIsSessionsLoading] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const pendingIdRef = useRef<string | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const canSend = input.trim().length > 0 && !isSubmitting;

  const statusText = useMemo(() => {
    if (isHistoryLoading) return "Restoring session...";
    if (isSubmitting) return "Searching and assembling cards...";
    return "Ready";
  }, [isSubmitting, isHistoryLoading]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  }, [timeline, isSubmitting]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "Escape") {
        setIsMobileDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapSessions() {
      setIsSessionsLoading(true);

      try {
        const hasToken = Boolean(window.localStorage.getItem("moviechat.auth.token"));
        if (!hasToken && !window.localStorage.getItem("moviechat.dev.userId")) {
          window.localStorage.setItem("moviechat.dev.userId", "dev-user");
        }

        const storedSessionId = window.localStorage.getItem(SESSION_STORAGE_KEY) ?? undefined;
        if (storedSessionId && isMounted) {
          setSessionId(storedSessionId);
          await loadSessionHistory(storedSessionId);
        }
      } finally {
        if (isMounted) {
          await refreshSessions();
          setIsSessionsLoading(false);
        }
      }
    }

    void bootstrapSessions();

    return () => {
      isMounted = false;
    };
  }, []);

  async function refreshSessions() {
    try {
      const next = await getChatSessions();
      setSessions(next);
    } catch {
      // Non-blocking UI; keep current session even if list fails.
    }
  }

  async function loadSessionHistory(targetSessionId: string) {
    setIsHistoryLoading(true);

    try {
      const history = await getChatHistory({
        sessionId: targetSessionId,
        limit: 200,
        offset: 0,
        includePayload: true,
      });
      const nextTimeline = mapHistoryToTimeline(history.messages);
      setTimeline(nextTimeline.length > 0 ? nextTimeline : [assistantIntro]);
      setSessionId(history.sessionId);
      window.localStorage.setItem(SESSION_STORAGE_KEY, history.sessionId);
      setIsMobileDrawerOpen(false);
    } catch (error) {
      setTimeline([
        assistantIntro,
        {
          id: `history-error-${Date.now()}`,
          role: "assistant",
          text: error instanceof Error ? error.message : "Unable to load selected session.",
          isError: true,
        },
      ]);
    } finally {
      setIsHistoryLoading(false);
    }
  }

  function startNewChat() {
    setSessionId(undefined);
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    setTimeline([assistantIntro]);
    setInput("");
    setIsMobileDrawerOpen(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = input.trim();
    if (!prompt || isSubmitting) return;

    const userEntry: TimelineEntry = {
      id: `user-${Date.now()}`,
      role: "user",
      text: prompt,
    };

    const pendingEntry: TimelineEntry = {
      id: `assistant-pending-${Date.now()}`,
      role: "assistant",
      text: "Working on it...",
      isPending: true,
    };

    pendingIdRef.current = pendingEntry.id;
    setTimeline((previous) => [...previous, userEntry, pendingEntry]);
    setInput("");
    setIsSubmitting(true);

    try {
      const response = await sendChatPrompt({ prompt, sessionId });
      const nextSessionId = response.meta.sessionId;

      if (nextSessionId) {
        setSessionId(nextSessionId);
        window.localStorage.setItem(SESSION_STORAGE_KEY, nextSessionId);
      }

      setTimeline((previous) =>
        previous.map((entry) => {
          if (entry.id !== pendingIdRef.current) return entry;
          return {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            text: response.message,
            payload: response,
            uiBlocks: response.uiBlocks,
            actions: response.actions,
          };
        }),
      );

      await refreshSessions();
    } catch (error) {
      setTimeline((previous) =>
        previous.map((entry) => {
          if (entry.id !== pendingIdRef.current) return entry;
          return {
            id: `assistant-error-${Date.now()}`,
            role: "assistant",
            text: error instanceof Error ? error.message : "Something went wrong while fetching results.",
            isError: true,
          };
        }),
      );
    } finally {
      pendingIdRef.current = null;
      setIsSubmitting(false);
    }
  }

  function openTrailerForMovie(movie: Movie) {
    const assistantEntry = [...timeline].reverse().find((entry) => entry.payload);
    const assistantPayload = assistantEntry?.payload;
    const actionTrailerUrl = assistantEntry?.actions?.find(
      (action) => action.action === "watch_trailer" && action.movieId === movie.id && action.url,
    )?.url;
    const trailerMatch = assistantPayload?.trailers?.find((item) => item.videoId);
    const embedUrl = actionTrailerUrl ?? trailerMatch?.embedUrl;

    if (!embedUrl) {
      setTimeline((previous) => [
        ...previous,
        {
          id: `assistant-note-${Date.now()}`,
          role: "assistant",
          text: `No trailer available yet for ${movie.title}.`,
          isError: true,
        },
      ]);
      return;
    }

    setTrailer({
      isOpen: true,
      title: `${movie.title} Trailer`,
      embedUrl,
    });
  }

  async function saveMovie(movie: Movie) {
    const alreadySaved = savedMovieIds.has(movie.id);
    try {
      const result = await saveMovieToLibrary(movie);
      setSavedMovieIds((previous) => {
        const next = new Set(previous);
        next.add(movie.id);
        return next;
      });

      setTimeline((previous) => [
        ...previous,
        {
          id: `assistant-saved-${Date.now()}`,
          role: "assistant",
          text: `${movie.title} has been saved to your library queue${alreadySaved || result.alreadySaved ? " (already saved)." : "."}`,
        },
      ]);
    } catch (error) {
      setTimeline((previous) => [
        ...previous,
        {
          id: `assistant-save-error-${Date.now()}`,
          role: "assistant",
          text: error instanceof Error ? error.message : `Could not save ${movie.title} right now.`,
          isError: true,
        },
      ]);
    }
  }

  function handleActionClick(action: ChatAction) {
    if (action.action === "open_provider" && action.url) {
      window.open(action.url, "_blank", "noopener,noreferrer");
      return;
    }

    if (action.action === "watch_trailer") {
      const assistantPayload = [...timeline].reverse().find((entry) => entry.payload)?.payload;
      const movie = assistantPayload?.movies.find((item) => item.id === action.movieId) ?? assistantPayload?.movies[0];
      if (movie) {
        if (action.url) {
          setTrailer({ isOpen: true, title: `${movie.title} Trailer`, embedUrl: action.url });
        } else {
          openTrailerForMovie(movie);
        }
      }
      return;
    }

    if (action.action === "save_movie") {
      const assistantPayload = [...timeline].reverse().find((entry) => entry.payload)?.payload;
      const movie = assistantPayload?.movies.find((item) => item.id === action.movieId);
      if (movie) {
        void saveMovie(movie);
      }
      return;
    }
  }

  const hasOnlyIntro = timeline.length === 1;

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) {
        event.currentTarget.form?.requestSubmit();
      }
    }
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    const touch = event.changedTouches[0];

    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (startX === null || startY === null) {
      return;
    }

    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;
    const horizontal = Math.abs(deltaX) > Math.abs(deltaY);

    if (!horizontal) {
      return;
    }

    if (!isMobileDrawerOpen && startX < 28 && deltaX > 72) {
      setIsMobileDrawerOpen(true);
      return;
    }

    if (isMobileDrawerOpen && deltaX < -64) {
      setIsMobileDrawerOpen(false);
    }
  }

  return (
    <div
      className="relative mx-auto flex min-h-screen w-full max-w-7xl gap-4 px-4 py-6 sm:px-8"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {isMobileDrawerOpen ? (
        <button
          type="button"
          aria-label="Close sessions drawer"
          onClick={() => setIsMobileDrawerOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[1px] lg:hidden"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[86vw] max-w-80 border-r border-white/50 bg-[linear-gradient(170deg,rgba(255,255,255,0.98),rgba(243,250,255,0.95))] p-4 shadow-2xl transition-transform duration-300 lg:hidden ${
          isMobileDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <History size={16} className="text-slate-700" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-700">Sessions</p>
          </div>
          <button
            type="button"
            onClick={startNewChat}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-white"
          >
            <Plus size={14} /> New
          </button>
        </div>

        <div className="space-y-2 overflow-y-auto pr-1">
          {isSessionsLoading ? <p className="text-xs text-slate-500">Loading sessions...</p> : null}
          {sessions.length === 0 && !isSessionsLoading ? <p className="text-xs text-slate-500">No sessions yet.</p> : null}

          {sessions.map((session) => {
            const selected = session.id === sessionId;
            return (
              <button
                key={`mobile-${session.id}`}
                type="button"
                onClick={() => void loadSessionHistory(session.id)}
                className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                  selected
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white/90 text-slate-800 hover:bg-white"
                }`}
              >
                <p className="line-clamp-1 text-sm font-semibold">{session.title}</p>
                <p className={`mt-1 line-clamp-2 text-xs ${selected ? "text-slate-200" : "text-slate-500"}`}>
                  {session.preview || "No assistant preview yet"}
                </p>
                <p className={`mt-1 text-[11px] ${selected ? "text-slate-300" : "text-slate-400"}`}>
                  {session.messageCount} msgs - {formatSessionTime(session.updatedAt)}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      <aside className="hidden w-80 flex-col rounded-3xl border border-white/50 bg-[linear-gradient(170deg,rgba(255,255,255,0.95),rgba(243,250,255,0.9))] p-4 shadow-[0_24px_70px_-45px_rgba(8,16,44,0.6)] lg:flex">
        <div className="mb-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2">
            <History size={16} className="text-slate-700" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-700">Sessions</p>
          </div>
          <button
            type="button"
            onClick={startNewChat}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-white"
          >
            <Plus size={14} /> New
          </button>
        </div>

        <div className="space-y-2 overflow-y-auto pr-1">
          {isSessionsLoading ? <p className="text-xs text-slate-500">Loading sessions...</p> : null}
          {sessions.length === 0 && !isSessionsLoading ? <p className="text-xs text-slate-500">No sessions yet.</p> : null}

          {sessions.map((session) => {
            const selected = session.id === sessionId;
            return (
              <button
                key={session.id}
                type="button"
                onClick={() => void loadSessionHistory(session.id)}
                className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                  selected
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white/90 text-slate-800 hover:bg-white"
                }`}
              >
                <p className="line-clamp-1 text-sm font-semibold">{session.title}</p>
                <p className={`mt-1 line-clamp-2 text-xs ${selected ? "text-slate-200" : "text-slate-500"}`}>
                  {session.preview || "No assistant preview yet"}
                </p>
                <p className={`mt-1 text-[11px] ${selected ? "text-slate-300" : "text-slate-400"}`}>
                  {session.messageCount} msgs - {formatSessionTime(session.updatedAt)}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex min-h-screen w-full flex-col">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">MovieChat Console</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Conversational Movie Discovery</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white/90 px-3 py-1 text-xs font-semibold text-slate-800 transition hover:bg-white lg:hidden"
            >
              <History size={13} /> Sessions
            </button>
            <p className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">{statusText}</p>
          </div>
        </header>

        <section className="relative flex-1 overflow-hidden rounded-3xl border border-white/50 bg-[linear-gradient(160deg,rgba(255,255,255,0.95),rgba(255,246,228,0.9))] p-4 shadow-[0_24px_70px_-45px_rgba(8,16,44,0.6)] sm:p-6">
          <div ref={messagesContainerRef} className="h-[62vh] space-y-3 overflow-y-auto pr-1 sm:h-[66vh]">
            {hasOnlyIntro ? (
              <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-4 text-sm text-amber-900">
                Try: "Find me a psychological thriller from the 90s"
              </div>
            ) : null}

            {timeline.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: index * 0.02 }}
              >
                <MessageBubble item={item} onWatchTrailer={openTrailerForMovie} onSaveMovie={(movie) => void saveMovie(movie)} onActionClick={handleActionClick} />
              </motion.div>
            ))}
          </div>

          <form onSubmit={onSubmit} className="mt-4 flex items-end gap-2 rounded-2xl border border-slate-200 bg-white/90 p-2 shadow-sm">
            <div className="flex min-h-12 flex-1 items-center gap-2 rounded-xl px-2">
              <MessageSquare size={16} className="text-slate-400" />
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onComposerKeyDown}
                rows={2}
                placeholder="Ask for movies by mood, era, genre, or rating threshold..."
                className="w-full resize-none bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
            <button
              type="submit"
              disabled={!canSend}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <SendHorizontal size={16} />}
              Send
            </button>
          </form>
        </section>
      </div>

      <TrailerModal isOpen={trailer.isOpen} title={trailer.title} embedUrl={trailer.embedUrl} onClose={() => setTrailer({ isOpen: false })} />
    </div>
  );
}
