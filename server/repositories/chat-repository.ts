import type { ChatMessagePayload } from "@/types/chat";

import { newId, nowIso, readDatabase, updateDatabase } from "@/server/database/client";
import { getSupabaseClient, isSupabaseConfigured } from "@/server/database/supabase";

export async function ensureSession(sessionId: string | undefined, userId: string, title?: string): Promise<string> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    if (sessionId) {
      const { data: existing, error: existingError } = await supabase
        .from("chat_sessions")
        .select("id")
        .eq("id", sessionId)
        .eq("user_id", userId)
        .maybeSingle();

      if (existingError) throw existingError;

      if (existing?.id) {
        const { error: updateError } = await supabase
          .from("chat_sessions")
          .update({ updated_at: nowIso() })
          .eq("id", sessionId)
          .eq("user_id", userId);

        if (updateError) throw updateError;
        return sessionId;
      }
    }

    const id = newId("session");
    const timestamp = nowIso();

    const { error: insertError } = await supabase.from("chat_sessions").insert({
      id,
      user_id: userId,
      title: title ?? "New chat",
      created_at: timestamp,
      updated_at: timestamp,
    });

    if (insertError) throw insertError;
    return id;
  }

  return updateDatabase((state) => {
    if (sessionId) {
      const existing = state.sessions.find((item) => item.id === sessionId && item.userId === userId);
      if (existing) {
        existing.updatedAt = nowIso();
        return existing.id;
      }
    }

    const id = newId("session");
    const timestamp = nowIso();
    state.sessions.push({ id, userId, title: title ?? "New chat", createdAt: timestamp, updatedAt: timestamp });
    return id;
  });
}

export async function persistChatMessage(params: {
  sessionId: string;
  role: "user" | "assistant" | "system";
  content: string;
  payload?: ChatMessagePayload;
  requestId?: string;
}): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    const { error: insertError } = await supabase.from("chat_messages").insert({
      id: newId("msg"),
      session_id: params.sessionId,
      role: params.role,
      content: params.content,
      payload_json: params.payload ?? null,
      request_id: params.requestId ?? null,
      created_at: nowIso(),
    });

    if (insertError) throw insertError;

    const { error: updateError } = await supabase.from("chat_sessions").update({ updated_at: nowIso() }).eq("id", params.sessionId);
    if (updateError) throw updateError;
    return;
  }

  await updateDatabase((state) => {
    state.messages.push({
      id: newId("msg"),
      sessionId: params.sessionId,
      role: params.role,
      content: params.content,
      payload: params.payload,
      requestId: params.requestId,
      createdAt: nowIso(),
    });

    const session = state.sessions.find((item) => item.id === params.sessionId);
    if (session) session.updatedAt = nowIso();
  });
}

export async function getSessionMessagesPaged(params: {
  sessionId: string;
  limit: number;
  offset: number;
  role?: "user" | "assistant" | "system";
  includePayload?: boolean;
}): Promise<{ role: string; content: string; createdAt: string; payload?: ChatMessagePayload }[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    let query = supabase
      .from("chat_messages")
      .select("role,content,created_at,payload_json")
      .eq("session_id", params.sessionId)
      .order("created_at", { ascending: true })
      .range(params.offset, params.offset + params.limit - 1);

    if (params.role) query = query.eq("role", params.role);

    const { data, error } = await query;
    if (error) throw error;

    return (data ?? []).map((item) => ({
      role: item.role,
      content: item.content,
      createdAt: item.created_at,
      payload: params.includePayload ? ((item.payload_json as ChatMessagePayload | null) ?? undefined) : undefined,
    }));
  }

  const state = await readDatabase();
  return state.messages
    .filter((item) => item.sessionId === params.sessionId)
    .filter((item) => (params.role ? item.role === params.role : true))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(params.offset, params.offset + params.limit)
    .map((item) => ({
      role: item.role,
      content: item.content,
      createdAt: item.createdAt,
      payload: params.includePayload ? item.payload : undefined,
    }));
}

export async function getSessionMessages(sessionId: string): Promise<{ role: string; content: string; createdAt: string }[]> {
  const messages = await getSessionMessagesPaged({ sessionId, limit: 100, offset: 0, includePayload: false });
  return messages.map((item) => ({ role: item.role, content: item.content, createdAt: item.createdAt }));
}

export async function listSessionsPaged(params: {
  userId: string;
  limit: number;
  offset: number;
  search?: string;
}): Promise<{ id: string; title: string; updatedAt: string; messageCount: number; preview: string }[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseClient();

    let query = supabase
      .from("chat_sessions")
      .select("id,title,updated_at")
      .eq("user_id", params.userId)
      .order("updated_at", { ascending: false })
      .range(params.offset, params.offset + params.limit - 1);

    if (params.search && params.search.trim().length > 0) {
      query = query.ilike("title", `%${params.search.trim()}%`);
    }

    const { data: sessions, error: sessionsError } = await query;
    if (sessionsError) throw sessionsError;

    const sessionIds = (sessions ?? []).map((session) => session.id);
    if (sessionIds.length === 0) return [];

    const { data: messages, error: messagesError } = await supabase
      .from("chat_messages")
      .select("session_id,role,content,created_at")
      .in("session_id", sessionIds)
      .order("created_at", { ascending: false });

    if (messagesError) throw messagesError;

    const grouped = new Map<string, { count: number; preview: string }>();
    for (const message of messages ?? []) {
      const existing = grouped.get(message.session_id) ?? { count: 0, preview: "" };
      existing.count += 1;
      if (message.role === "assistant" && existing.preview.length === 0) existing.preview = message.content.slice(0, 90);
      grouped.set(message.session_id, existing);
    }

    return (sessions ?? []).map((session) => ({
      id: session.id,
      title: session.title ?? "Untitled session",
      updatedAt: session.updated_at,
      messageCount: grouped.get(session.id)?.count ?? 0,
      preview: grouped.get(session.id)?.preview ?? "",
    }));
  }

  const state = await readDatabase();
  const messagesBySession = state.messages.reduce<Record<string, { count: number; preview: string }>>((acc, item) => {
    if (!acc[item.sessionId]) acc[item.sessionId] = { count: 0, preview: "" };
    acc[item.sessionId].count += 1;
    if (item.role === "assistant" && item.content && acc[item.sessionId].preview.length === 0) {
      acc[item.sessionId].preview = item.content.slice(0, 90);
    }
    return acc;
  }, {});

  return state.sessions
    .filter((session) => session.userId === params.userId)
    .filter((session) => (params.search ? (session.title ?? "").toLowerCase().includes(params.search.toLowerCase()) : true))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(params.offset, params.offset + params.limit)
    .map((session) => ({
      id: session.id,
      title: session.title ?? "Untitled session",
      updatedAt: session.updatedAt,
      messageCount: messagesBySession[session.id]?.count ?? 0,
      preview: messagesBySession[session.id]?.preview ?? "",
    }));
}

export async function listSessions(userId: string): Promise<
  { id: string; title: string; updatedAt: string; messageCount: number; preview: string }[]
> {
  return listSessionsPaged({ userId, limit: 100, offset: 0 });
}
