// Vercel Serverless Function — OpenRouter proxy.
// A chave existe somente no ambiente do servidor, nunca no navegador.
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 24;
const recentRequests = new Map();

function reject(res, status, message) {
  return res.status(status).json({ error: message });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Origin");

  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return reject(res, 405, "Método não permitido.");
  }

  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin) {
    try {
      if (new URL(origin).host !== host) return reject(res, 403, "Origem não autorizada.");
    } catch {
      return reject(res, 403, "Origem inválida.");
    }
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return reject(res, 503, "A IA ainda não foi configurada. Adicione OPENROUTER_API_KEY nas variáveis de ambiente da Vercel.");

  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const bucket = recentRequests.get(ip) || { start: now, count: 0 };
  if (now - bucket.start >= WINDOW_MS) { bucket.start = now; bucket.count = 0; }
  bucket.count += 1;
  recentRequests.set(ip, bucket);
  if (bucket.count > MAX_REQUESTS_PER_WINDOW) return reject(res, 429, "Muitas ações em pouco tempo. Aguarde um minuto.");

  const body = req.body || {};
  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 24) {
    return reject(res, 400, "Histórico de conversa inválido.");
  }
  const cleanMessages = [];
  let totalChars = 0;
  for (const item of messages) {
    if (!item || !["system", "user", "assistant"].includes(item.role) || typeof item.content !== "string") {
      return reject(res, 400, "Mensagem inválida.");
    }
    totalChars += item.content.length;
    if (item.content.length > 18_000 || totalChars > 42_000) {
      return reject(res, 413, "A aventura enviou contexto demais. Exporte e reduza o histórico antes de continuar.");
    }
    cleanMessages.push({ role: item.role, content: item.content });
  }

  try {
    const model = process.env.OPENROUTER_MODEL || "openrouter/auto";
    const request = (selectedModel, reasoning, maxTokens) => fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://a-ultima-vela-rpg-site.vercel.app/",
        "X-OpenRouter-Title": "A Ultima Vela - RPG Infinito"
      },
      body: JSON.stringify({
        model: selectedModel,
        messages: cleanMessages,
        temperature: Number.isFinite(body.temperature) ? Math.min(1.2, Math.max(0, body.temperature)) : 0.82,
        reasoning,
        max_tokens: maxTokens,
        stream: false
      }),
      signal: AbortSignal.timeout(55_000)
    });

    let upstream = await request(
      model,
      { effort: "low", exclude: true },
      Number.isFinite(body.max_tokens) ? Math.min(4000, Math.max(300, body.max_tokens)) : 3000
    );
    let payload = await upstream.json().catch(() => ({}));

    // Alguns modelos gastam todo o orçamento em raciocínio e não entregam narrativa.
    // Nesse caso, tenta uma única vez um modelo alternativo de resposta textual.
    const firstChoice = payload?.choices?.[0];
    const firstMessage = firstChoice?.message || {};
    const firstText = typeof firstMessage.content === "string" ? firstMessage.content.trim() : "";
    if (upstream.ok && !firstText && model !== (process.env.OPENROUTER_FALLBACK_MODEL || "openai/gpt-4o-mini")) {
      console.warn("Primary model returned no text; retrying with fallback.", {
        model: payload?.model || model,
        completionTokens: payload?.usage?.completion_tokens ?? null,
        reasoningTokens: payload?.usage?.completion_tokens_details?.reasoning_tokens ?? null
      });
      upstream = await request(process.env.OPENROUTER_FALLBACK_MODEL || "openai/gpt-4o-mini", undefined, 3200);
      payload = await upstream.json().catch(() => ({}));
    }
    if (!upstream.ok) {
      const detail = payload?.error?.message || "O provedor recusou a solicitação.";
      console.error("OpenRouter error:", upstream.status, detail);
      return reject(res, upstream.status === 429 ? 429 : 502,
        upstream.status === 401 || upstream.status === 403
          ? "A chave OpenRouter é inválida ou não tem créditos disponíveis."
          : upstream.status === 429
            ? "Limite do OpenRouter atingido. Aguarde e tente novamente."
            : "O OpenRouter não conseguiu processar a jogada. Tente novamente.");
    }
    const choice = payload?.choices?.[0];
    const message = choice?.message || {};
    const rawContent = message.content;
    // OpenRouter normalmente retorna texto como string, mas alguns modelos
    // retornam blocos multimodais/estruturados em um array.
    let content = "";
    if (typeof rawContent === "string") {
      content = rawContent;
    } else if (Array.isArray(rawContent)) {
      content = rawContent
        .filter(part => part && (part.type === "text" || typeof part.text === "string"))
        .map(part => typeof part === "string" ? part : (part.text || ""))
        .join("\\n");
    } else if (typeof message.output_text === "string") {
      content = message.output_text;
    }

    if (!content.trim()) {
      const finishReason = choice?.finish_reason || "desconhecido";
      console.warn("OpenRouter returned no text:", JSON.stringify({
        model: payload?.model || process.env.OPENROUTER_MODEL || "openrouter/auto",
        finishReason,
        hasChoices: Array.isArray(payload?.choices) && payload.choices.length > 0,
        messageKeys: Object.keys(message),
        hasRefusal: Boolean(message.refusal),
        completionTokens: payload?.usage?.completion_tokens ?? null,
        reasoningTokens: payload?.usage?.completion_tokens_details?.reasoning_tokens ?? null
      }));
      if (typeof message.refusal === "string" && message.refusal.trim()) {
        return reject(res, 502, "O modelo recusou esta resposta. Reformule a ação e tente novamente.");
      }
      if (finishReason === "length") {
        return reject(res, 502, "A resposta da IA foi interrompida pelo limite de tokens. Tente novamente.");
      }
      return reject(res, 502, "O provedor retornou uma resposta vazia. Tente novamente em instantes.");
    }
    return res.status(200).json({
      choices: [{ message: { role: "assistant", content: content.trim() } }],
      model: payload.model || process.env.OPENROUTER_MODEL || "openrouter/auto"
    });
  } catch (error) {
    console.error("OpenRouter request failed:", error?.message || error);
    return reject(res, 504, "Tempo limite ao consultar a IA. Sua aventura continua salva; tente novamente.");
  }
}
