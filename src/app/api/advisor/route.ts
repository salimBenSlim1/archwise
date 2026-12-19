import { NextResponse } from "next/server";

const MAX_BODY_BYTES = 16_000;

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI advisor is not configured yet. Add GROQ_API_KEY to your environment." },
      { status: 503 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "The architecture payload is too large." }, { status: 413 });
  }

  let payload: unknown;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "The architecture payload is too large." }, { status: 413 });
    }
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Architecture details are required." }, { status: 400 });
  }

  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_completion_tokens: 1200,
        reasoning_effort: "low",
        messages: [
          {
            role: "system",
            content:
              "You are a pragmatic software architecture reviewer. Review the supplied components, connections, traffic profile, and deterministic estimate. Treat result fields as authoritative. In the first bullet, explain how the requested concurrent users and requests per minute translate to incoming RPS, compare it with system capacity, and include the estimated supported concurrent users at the same request rate when provided. The simulator models request capacity only for API and database nodes; it does not calculate capacity for CDN, load balancers, caches, queues, or object storage. Never infer capacity or saturation for those unmodeled components. Cache hits and database read replicas affect database reads only, not API capacity. Return exactly four concise bullets: traffic outlook, the modeled limiting tier, and two actionable improvements. Distinguish the limiting tier from a saturated tier; only call the system overloaded when utilization is at least 100%. Recommendations must directly address the modeled limiting tier. Use complete sentences, no tables, and stay under 120 words. Do not invent capacity figures. State that this is an assumption-based estimate, not a benchmark.",
          },
          {
            role: "user",
            content: JSON.stringify(payload),
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Groq advisor request failed.", response.status, errorBody.slice(0, 1000));
      return NextResponse.json(
        { error: `AI advisor request failed with status ${response.status}. Check the Groq key and model configuration.` },
        { status: 502 },
      );
    }

    const result: unknown = await response.json();
    if (
      !result ||
      typeof result !== "object" ||
      !("choices" in result) ||
      !Array.isArray(result.choices) ||
      !result.choices[0] ||
      typeof result.choices[0] !== "object" ||
      !("message" in result.choices[0]) ||
      !result.choices[0].message ||
      typeof result.choices[0].message !== "object" ||
      !("content" in result.choices[0].message) ||
      typeof result.choices[0].message.content !== "string"
    ) {
      console.error("Groq advisor returned an unexpected response shape.");
      return NextResponse.json({ error: "AI advisor returned an unexpected response." }, { status: 502 });
    }

    return NextResponse.json({ advice: result.choices[0].message.content });
  } catch (error) {
    console.error("Could not reach the Groq advisor.", error);
    return NextResponse.json(
      { error: "Could not reach the AI advisor. Check your connection and try again." },
      { status: 502 },
    );
  }
}
