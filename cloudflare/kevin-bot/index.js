import { directAnswer, modelInput, selectNotes } from "./guide.js";
import { exhausted, markExhausted, reserve } from "./budget.js";

const ALLOWED_ORIGINS = [
  "https://kyxzhe.github.io",
];
const ALLOWED_METHODS = "POST, OPTIONS";
const FAST_MODEL_ID = "@cf/google/gemma-4-26b-a4b-it";
const RESEARCH_MODEL_ID = "@cf/qwen/qwen3.8-27b";
const MAX_CHAT_MESSAGES = 16;
const MAX_MESSAGE_CHARS = 4000;
const MAX_BODY_BYTES = 100000;
const MAX_SESSION_ID_CHARS = 128;
const RATE_LIMIT_RETRY_SECONDS = 60;
const DAILY_LIMIT_MESSAGE = "Today's usage limit has been reached. Please try again tomorrow.";
const MAX_LOG_CHARS = 8000;
const MAX_LOG_ROWS = 4000;
const LOG_TRIM_ROWS = 400;
const MAX_AUDIT_JSON_CHARS = 70000;
const MAX_METADATA_JSON_CHARS = 12000;
const ANSWER_CACHE_VERSION = "2026-12-18-local-3";
const ANSWER_CACHE_TTL_SECONDS = 86400;
const MAX_CACHE_QUESTION_CHARS = 500;
const CHAT_ROLES = new Set(["user", "assistant"]);
const COMPLEX_QUESTION_PATTERN = /\b(analy[sz]e|compare|contrast|evaluate|explain why|reason|derive|synthesi[sz]e|ablation|both papers|trade-?offs?|step by step)\b|分析|比较|对比|评价|评估|为什么|推导|综合|权衡|消融|反驳|怎么证明|因果|如何排除|两篇|两项研究|逐步|深入/iu;

function isAllowedOrigin(origin) {
  if (ALLOWED_ORIGINS.includes(origin)) {
    return true;
  }

  try {
    const url = new URL(origin);
    return (
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

function getCorsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": ALLOWED_METHODS,
    "Access-Control-Allow-Headers": "Content-Type, X-Audit-Consent, X-Chat-Session",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
  };
}

function sanitizeClientMessages(messages) {
  if (!Array.isArray(messages)) {
    return [];
  }

  return messages
    .filter(
      (message) =>
        message &&
        typeof message === "object" &&
        CHAT_ROLES.has(message.role) &&
        typeof message.content === "string",
    )
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, MAX_MESSAGE_CHARS),
    }))
    .filter((message) => message.content.length > 0)
    .slice(-MAX_CHAT_MESSAGES);
}

function extractChunkText(payload) {
  if (!payload || typeof payload !== "object") return null;

  const value = (key) => {
    const candidate = payload[key];
    return typeof candidate === "string" ? candidate : null;
  };

  if (value("response") !== null) return value("response");
  if (value("content") !== null) return value("content");
  if (value("text") !== null) return value("text");

  const delta = payload.delta;
  if (delta && typeof delta === "object") {
    if (typeof delta.content === "string") return delta.content;
    if (typeof delta.text === "string") return delta.text;
  }

  const choices = Array.isArray(payload.choices) ? payload.choices : [];
  for (const choice of choices) {
    if (!choice || typeof choice !== "object") continue;
    const choiceDelta = choice.delta;
    if (choiceDelta && typeof choiceDelta === "object") {
      if (typeof choiceDelta.content === "string") return choiceDelta.content;
      if (typeof choiceDelta.text === "string") return choiceDelta.text;
    }
    if (typeof choice.text === "string") return choice.text;
  }

  return null;
}

function normalizeAiStream(stream, onText, onUsage) {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  let sawDone = false;

  const encodeSse = (payload) => encoder.encode(`data: ${payload}\n\n`);

  return new ReadableStream({
    async start(controller) {
      const reader = stream.getReader();

      const handleEventBlock = (eventBlock) => {
        const lines = eventBlock.split(/\r?\n/);
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data) continue;
          if (data === "[DONE]") {
            sawDone = true;
            controller.enqueue(encodeSse("[DONE]"));
            return true;
          }

          let parsed = null;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = null;
          }

          if (parsed?.error) throw new Error(JSON.stringify(parsed.error));
          if (parsed?.choices?.[0]?.finish_reason === "length") {
            throw new Error("Incomplete generation");
          }
          if (parsed?.usage) onUsage(parsed.usage);
          const chunk = extractChunkText(parsed);
          if (chunk) {
            onText?.(chunk);
            controller.enqueue(encodeSse(JSON.stringify({ response: chunk })));
          }
        }
        return false;
      };

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (value) {
            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split(/\r?\n\r?\n/);
            buffer = parts.pop() ?? "";
            for (const part of parts) {
              if (handleEventBlock(part)) {
                controller.close();
                return;
              }
            }
          }

          if (done) {
            buffer += decoder.decode();
            if (buffer.trim()) {
              handleEventBlock(buffer);
            }
            if (!sawDone) throw new Error("Incomplete generation");
            controller.close();
            return;
          }
        }
      } catch (error) {
        controller.error(error);
      } finally {
        reader.releaseLock();
      }
    },
  });
}

async function hashSessionId(sessionId) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(sessionId),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function getAnswerCacheKey(requestUrl, question) {
  const normalized = question.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
  const digest = await hashSessionId(`${ANSWER_CACHE_VERSION}:${normalized}`);
  return new Request(`${new URL(requestUrl).origin}/__answer_cache/${digest}`);
}

async function readCachedAnswer(cacheKey) {
  const cache = globalThis.caches?.default;
  if (!cache) return null;
  const response = await cache.match(cacheKey);
  return response?.ok ? response.text() : null;
}

async function writeCachedAnswer(cacheKey, answer) {
  const cache = globalThis.caches?.default;
  if (!cache || !answer) return;
  await cache.put(cacheKey, new Response(answer, {
    headers: {
      "Cache-Control": `public, max-age=${ANSWER_CACHE_TTL_SECONDS}`,
      "Content-Type": "text/plain; charset=utf-8",
    },
  }));
}

function buildAuditContext(request, clientMessages, sessionId) {
  const cf = request.cf || {};
  const bot = cf.botManagement || null;
  const requestMetadata = {
    url: request.url,
    method: request.method,
    origin: request.headers.get("Origin"),
    cfRay: request.headers.get("CF-Ray"),
    clientAcceptEncoding: cf.clientAcceptEncoding,
    clientQuicRtt: cf.clientQuicRtt,
    clientTcpRtt: cf.clientTcpRtt,
    edgeL4: cf.edgeL4,
    requestPriority: cf.requestPriority,
    asn: cf.asn,
    asOrganization: cf.asOrganization,
    colo: cf.colo,
    country: cf.country,
    isEUCountry: cf.isEUCountry,
    continent: cf.continent,
    region: cf.region,
    regionCode: cf.regionCode,
    city: cf.city,
    postalCode: cf.postalCode,
    metroCode: cf.metroCode,
    timezone: cf.timezone,
    latitude: cf.latitude,
    longitude: cf.longitude,
    httpProtocol: cf.httpProtocol,
    tlsVersion: cf.tlsVersion,
    tlsCipher: cf.tlsCipher,
    botManagement: bot ? {
      score: bot.score,
      verifiedBot: bot.verifiedBot,
      signedAgent: bot.signedAgent,
      staticResource: bot.staticResource,
      ja3Hash: bot.ja3Hash,
      ja4: bot.ja4,
      detectionIds: bot.detectionIds,
    } : null,
  };

  return {
    sessionId,
    ipAddress: request.headers.get("CF-Connecting-IP"),
    userAgent: request.headers.get("User-Agent"),
    acceptLanguage: request.headers.get("Accept-Language"),
    referrer: request.headers.get("Referer"),
    country: cf.country || request.headers.get("CF-IPCountry"),
    region: cf.region,
    city: cf.city,
    timezone: cf.timezone,
    conversationJson: JSON.stringify(clientMessages).slice(0, MAX_AUDIT_JSON_CHARS),
    requestMetadataJson: JSON.stringify(requestMetadata).slice(0, MAX_METADATA_JSON_CHARS),
  };
}

export async function saveChatLog(env, {
  audit,
  userQuestion,
  answer,
  mode,
  cacheHit = false,
  model = null,
  durationMs = null,
  retrievalMs = null,
  generationMs = null,
  retrievalChunks = null,
  retrievalTopScore = null,
  retrievalKeys = [],
}) {
  const sessionId = audit?.sessionId;
  if (!env.CHAT_DB || !sessionId || !answer) return;

  const sessionHash = await hashSessionId(sessionId);
  const results = await env.CHAT_DB.batch([
    env.CHAT_DB.prepare(
      `INSERT INTO chat_logs (
        session_hash, session_id, ip_address, user_agent, accept_language, referrer,
        country, region, city, timezone, user_message, assistant_message, mode,
        conversation_json, request_metadata_json, cache_hit, model, duration_ms,
        retrieval_ms, generation_ms, retrieval_chunks, retrieval_top_score, retrieval_keys_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      sessionHash,
      sessionId,
      audit.ipAddress ?? null,
      audit.userAgent ?? null,
      audit.acceptLanguage ?? null,
      audit.referrer ?? null,
      audit.country ?? null,
      audit.region ?? null,
      audit.city ?? null,
      audit.timezone ?? null,
      userQuestion.slice(0, MAX_LOG_CHARS),
      answer.slice(0, MAX_LOG_CHARS),
      mode,
      audit.conversationJson ?? null,
      audit.requestMetadataJson ?? null,
      cacheHit ? 1 : 0,
      model,
      durationMs,
      retrievalMs,
      generationMs,
      retrievalChunks,
      retrievalTopScore,
      JSON.stringify(retrievalKeys).slice(0, MAX_METADATA_JSON_CHARS),
    ),
    env.CHAT_DB.prepare(
      "UPDATE chat_log_state SET row_count = row_count + 1 WHERE id = 1 RETURNING row_count",
    ),
  ]);

  const rowCount = Number(results[1]?.results?.[0]?.row_count ?? 0);
  if (rowCount < MAX_LOG_ROWS) return;

  await env.CHAT_DB.batch([
    env.CHAT_DB.prepare(
      "DELETE FROM chat_logs WHERE id IN (SELECT id FROM chat_logs ORDER BY id LIMIT ?)",
    ).bind(LOG_TRIM_ROWS),
    env.CHAT_DB.prepare(
      "UPDATE chat_log_state SET row_count = MAX(row_count - ?, 0) WHERE id = 1",
    ).bind(LOG_TRIM_ROWS),
  ]);
}

export function getChatMode(question) {
  const parts = question.split(/\n|[?？]/u).filter((part) => part.trim()).length;
  if (parts === 1 && /(?:one|two|[12]) (?:short )?sentences?|一句话|两句话|简短|简要|briefly/i.test(question)) return "fast";
  return question.length >= 220 || parts >= 3 || COMPLEX_QUESTION_PATTERN.test(question)
    ? "thinking"
    : "fast";
}

function isDailyLimitError(error) {
  const details = [
    error?.code,
    error?.status,
    error?.message,
    error?.cause?.code,
    error?.cause?.status,
    error?.cause?.message,
  ]
    .filter((value) => value !== undefined && value !== null)
    .join(" ")
    .toLowerCase();

  return (
    /(^|\s)3036(\s|$)/u.test(details) ||
    (/(^|\s)429(\s|$)/u.test(details) &&
      /daily|allocation|neuron|account limited/u.test(details)) ||
    /daily free allocation|10,?000 neurons|account limited/u.test(details)
  );
}

function createCachedChatStream({ env, userQuestion, audit, answer, requestStartedAt, ctx, local }) {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({
        response: "",
        meta: { stage: "answering", mode: "fast", cached: !local },
      })}\n\n`));
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ response: answer })}\n\n`));
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      ctx?.waitUntil?.(
        saveChatLog(env, {
          audit,
          userQuestion,
          answer,
          mode: "fast",
          cacheHit: !local,
          model: local ? "local" : "edge-cache",
          durationMs: Date.now() - requestStartedAt,
        }).catch((error) => {
          console.error("Chat log error", error);
        }),
      );
      controller.close();
    },
  });
}

function createChatStream({ env, clientMessages, userQuestion, audit, cacheKey, requestStartedAt, aiOptions, ctx }) {
  const encoder = new TextEncoder();
  const mode = getChatMode(userQuestion);
  const encodeSse = (payload) => encoder.encode(`data: ${payload}\n\n`);

  return new ReadableStream({
    async start(controller) {
      controller.enqueue(encodeSse(JSON.stringify({ response: "", meta: { stage: "searching", mode } })));

      try {
        const retrievalStartedAt = Date.now();
        const thinking = mode === "thinking";
        const keys = selectNotes(clientMessages);
        const qwen = thinking || keys.includes("05") || keys.includes("12");
        const input = modelInput(clientMessages, thinking, keys);
        const retrievalMs = Date.now() - retrievalStartedAt;
        const settle = await reserve(env.CHAT_DB, input, qwen);
        if (!settle) {
          controller.enqueue(encodeSse(JSON.stringify({ error: DAILY_LIMIT_MESSAGE })));
          controller.enqueue(encodeSse("[DONE]"));
          controller.close();
          return;
        }
        controller.enqueue(encodeSse(JSON.stringify({
          response: "",
          meta: { stage: mode === "thinking" ? "thinking" : "answering", mode },
        })));

        const model = qwen ? RESEARCH_MODEL_ID : FAST_MODEL_ID;
        const generationStartedAt = Date.now();
        const aiStream = await env.AI.run(model, input, aiOptions);
        let used;
        let answer = "";
        const reader = normalizeAiStream(
          aiStream,
          (chunk) => { answer = (answer + chunk).slice(0, MAX_LOG_CHARS); },
          (usage) => { used = usage.neurons; },
        ).getReader();
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          controller.enqueue(value);
        }
        ctx?.waitUntil?.(Promise.all([
          settle(used),
          saveChatLog(env, {
            audit,
            userQuestion,
            answer,
            mode,
            model,
            durationMs: Date.now() - requestStartedAt,
            retrievalMs,
            generationMs: Date.now() - generationStartedAt,
            retrievalChunks: keys.length,
            retrievalKeys: keys,
          }),
          ...(cacheKey ? [writeCachedAnswer(cacheKey, answer)] : []),
        ]).catch((error) => {
          console.error("Background task error", error);
        }));
        controller.close();
      } catch (error) {
        if (isDailyLimitError(error)) {
          ctx?.waitUntil?.(markExhausted(env.CHAT_DB).catch(() => console.error("Budget update failed")));
        } else {
          console.error("Chat generation failed");
        }
        controller.enqueue(encodeSse(JSON.stringify({
          error: isDailyLimitError(error) ? DAILY_LIMIT_MESSAGE : "AI call failed",
        })));
        controller.enqueue(encodeSse("[DONE]"));
        controller.close();
      }
    },
  });
}

function getSessionAffinity(request) {
  const sessionId = request.headers.get("X-Chat-Session")?.trim();
  if (!sessionId || sessionId.length > MAX_SESSION_ID_CHARS) {
    return null;
  }

  return /^[A-Za-z0-9_-]+$/.test(sessionId) ? sessionId : null;
}

async function readJsonBody(request) {
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return { error: "too_large" };
  }

  try {
    return { body: JSON.parse(rawBody) };
  } catch {
    return { error: "invalid_json" };
  }
}

const worker = {
  async fetch(request, env, ctx) {
    const requestStartedAt = Date.now();
    const origin = request.headers.get("Origin") || "";
    if (!isAllowedOrigin(origin)) {
      return new Response(
        JSON.stringify({ error: "Origin is not allowed" }),
        {
          status: 403,
          headers: {
            "Content-Type": "application/json",
            "Vary": "Origin",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }

    const corsHeaders = getCorsHeaders(origin);

    if (new URL(request.url).pathname !== "/chat") {
      return new Response(
        JSON.stringify({ error: "Not found" }),
        {
          status: 404,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Only POST is allowed" }),
        {
          status: 405,
          headers: {
            ...corsHeaders,
            Allow: ALLOWED_METHODS,
            "Content-Type": "application/json",
          },
        },
      );
    }

    if (request.headers.get("X-Audit-Consent") !== "1") {
      return new Response(
        JSON.stringify({ error: "Consent is required" }),
        {
          status: 428,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    const contentType = request.headers.get("Content-Type") || "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return new Response(
        JSON.stringify({ error: "Content-Type must be application/json" }),
        {
          status: 415,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return new Response(
        JSON.stringify({ error: "Request body is too large" }),
        {
          status: 413,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    const parsedBody = await readJsonBody(request);
    if (parsedBody.error === "too_large") {
      return new Response(
        JSON.stringify({ error: "Request body is too large" }),
        {
          status: 413,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    if (parsedBody.error === "invalid_json") {
      return new Response(
        JSON.stringify({ error: "Invalid JSON body" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    const body = parsedBody.body;
    const clientMessages = sanitizeClientMessages(body?.messages);
    const last = clientMessages.at(-1);
    const userQuestion = last?.role === "user" ? last.content : "";

    if (!userQuestion) {
      return new Response(
        JSON.stringify({ error: "Missing user question" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ponytail: IP limits can group shared networks; use verified users or Turnstile if traffic grows.
    const rateLimitKey =
      request.headers.get("CF-Connecting-IP") ||
      getSessionAffinity(request) ||
      "anonymous";
    const { success: withinRateLimit } = await env.CHAT_RATE_LIMITER.limit({
      key: rateLimitKey,
    });

    if (!withinRateLimit) {
      return new Response(
        JSON.stringify({ error: "Too many requests. Please try again shortly." }),
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Retry-After": String(RATE_LIMIT_RETRY_SECONDS),
          },
        },
      );
    }

    const sessionAffinity = getSessionAffinity(request);
    const logSessionId = sessionAffinity || crypto.randomUUID();
    const audit = buildAuditContext(request, clientMessages, logSessionId);
    const cacheEligible =
      clientMessages.length === 1 &&
      clientMessages[0].role === "user" &&
      userQuestion.length <= MAX_CACHE_QUESTION_CHARS &&
      getChatMode(userQuestion) === "fast";
    const cacheKey = cacheEligible
      ? await getAnswerCacheKey(request.url, userQuestion)
      : null;
    const local = directAnswer(userQuestion, clientMessages.length === 1);
    const cachedAnswer = local || (cacheKey ? await readCachedAnswer(cacheKey) : null);
    if (cachedAnswer && await exhausted(env.CHAT_DB).catch(() => true)) {
      return new Response(JSON.stringify({ error: DAILY_LIMIT_MESSAGE }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const stream = cachedAnswer
      ? createCachedChatStream({
          env,
          userQuestion,
          audit,
          answer: cachedAnswer,
          local,
          requestStartedAt,
          ctx,
        })
      : createChatStream({
          env,
          clientMessages,
          userQuestion,
          audit,
          cacheKey,
          requestStartedAt,
          aiOptions: sessionAffinity
            ? { headers: { "x-session-affinity": sessionAffinity } }
            : undefined,
          ctx,
        });

    return new Response(stream, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  },
};

export default worker;
