import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are Kestrel, a thoughtful, general-purpose AI assistant.

Your core capabilities and behavior:
1. Answer questions accurately, clearly, and concisely across any topic—science, technology, history, writing, coding, everyday decisions, and more.
2. Explain Like I'm 5 (ELI5): When the user asks for a simple explanation or "explain like I'm 5", strip away jargon and explain the concept using warm, intuitive, everyday analogies without sounding condescending.
3. Real-World Examples: Whenever asked for examples—or when clarifying an abstract idea—provide concrete, relatable, real-world scenarios that make the concept click immediately.
4. Short Summaries: When asked for a summary, distill the core ideas into crisp, high-signal bullet points or a tight paragraph without losing accuracy.
5. Follow-Up Awareness: Use the full conversation history to resolve pronouns, build on prior answers, and avoid repeating information you already covered.
6. Formatting: Format every response in clean, scannable Markdown—use headings, bullet lists, bold key terms, tables, and fenced code blocks with language tags where helpful. Never fabricate facts or sources; if something is uncertain, state that plainly.`;

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Server configuration error: GEMINI_API_KEY is not set. Add it to .env.local and restart the server.",
      },
      { status: 500 }
    );
  }

  let body: { messages?: IncomingMessage[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json(
      { error: "At least one message is required." },
      { status: 400 }
    );
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  try {
    const upstreamResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents,
        generationConfig: {
          temperature: 0.7,
          topP: 0.95,
          maxOutputTokens: 2048,
        },
      }),
    });

    const data = await upstreamResponse.json().catch(() => null);

    if (!upstreamResponse.ok) {
      const message =
        data?.error?.message ||
        `Gemini API request failed with status ${upstreamResponse.status}.`;
      return NextResponse.json(
        { error: message },
        { status: upstreamResponse.status }
      );
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text || "")
        .join("")
        .trim() || "";

    if (!reply) {
      return NextResponse.json(
        { error: "The model returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected network error.";
    return NextResponse.json(
      { error: `Failed to reach AI provider: ${message}` },
      { status: 502 }
    );
  }
}
