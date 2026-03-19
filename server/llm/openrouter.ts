interface OpenRouterTool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

interface OpenRouterToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

interface OpenRouterMessage {
  role: "system" | "user" | "assistant" | "tool";
  content?: string;
  tool_calls?: OpenRouterToolCall[];
  tool_call_id?: string;
}

interface OpenRouterResponse {
  choices?: Array<{
    message?: {
      role?: string;
      content?: string;
      tool_calls?: OpenRouterToolCall[];
    };
  }>;
}

export function isOpenRouterConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_MODEL);
}

export async function runOpenRouterToolLoop(params: {
  prompt: string;
  tools: OpenRouterTool[];
  executeTool: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  maxTurns?: number;
}): Promise<{ assistantMessage: string; calledTools: string[] }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;
  const baseUrl = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";

  if (!apiKey || !model) {
    throw new Error("OpenRouter is not configured. Set OPENROUTER_API_KEY and OPENROUTER_MODEL.");
  }

  const calledTools: string[] = [];
  const messages: OpenRouterMessage[] = [
    {
      role: "system",
      content:
        "You are the MovieChat orchestration agent. Use tools when useful. Prefer structured tool use over guessing. After tool calls, provide a concise final answer.",
    },
    {
      role: "user",
      content: params.prompt,
    },
  ];

  const maxTurns = params.maxTurns ?? 4;

  for (let turn = 0; turn < maxTurns; turn += 1) {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
        "http-referer": "http://localhost:3000",
        "x-title": "MovieChat",
      },
      body: JSON.stringify({
        model,
        messages,
        tools: params.tools,
        tool_choice: "auto",
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`OpenRouter request failed (${response.status}): ${text}`);
    }

    const data = (await response.json()) as OpenRouterResponse;
    const message = data.choices?.[0]?.message;

    if (!message) {
      throw new Error("OpenRouter returned no message in response.");
    }

    const toolCalls = message.tool_calls ?? [];
    if (toolCalls.length === 0) {
      return {
        assistantMessage: message.content?.trim() || "I completed the orchestration.",
        calledTools,
      };
    }

    messages.push({
      role: "assistant",
      content: message.content,
      tool_calls: toolCalls,
    });

    for (const toolCall of toolCalls) {
      const name = toolCall.function.name;
      let parsedArgs: Record<string, unknown> = {};

      try {
        parsedArgs = toolCall.function.arguments ? (JSON.parse(toolCall.function.arguments) as Record<string, unknown>) : {};
      } catch {
        parsedArgs = {};
      }

      calledTools.push(name);

      const result = await params.executeTool(name, parsedArgs);
      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify(result),
      });
    }
  }

  return {
    assistantMessage: "I gathered data from tools and prepared the response.",
    calledTools,
  };
}
