/**
 * GitHub OAuth code -> access token exchange (Cloudflare Worker).
 *
 * Keeps the OAuth client secret on the server so the static site no longer
 * needs it in the browser bundle, and replaces the unreliable public CORS
 * proxy. Deploy steps: see worker/README.md.
 *
 * Environment variables:
 *   CLIENT_ID        OAuth App client id
 *   CLIENT_SECRET    OAuth App client secret (store as a secret)
 *   ALLOWED_ORIGINS  comma-separated origins allowed to call this worker,
 *                    e.g. https://<owner>.github.io,http://localhost:3000
 */

const TOKEN_URL = "https://github.com/login/oauth/access_token";

function corsHeaders(origin, allowed) {
  const headers = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Max-Age": "86400",
  };
  const ok = Boolean(origin) && allowed.includes(origin);
  if (ok) headers["Access-Control-Allow-Origin"] = origin;
  return { ok, headers };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export default {
  async fetch(request, env) {
    const allowed = String(env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((item) => item.trim().replace(/\/+$/, ""))
      .filter(Boolean);
    const origin = (request.headers.get("Origin") || "").replace(/\/+$/, "");
    const { ok: originOk, headers } = corsHeaders(origin, allowed);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (!originOk) {
      return json({ error: "forbidden_origin", error_description: "来源不在允许列表中" }, 403, headers);
    }
    if (request.method !== "POST") {
      return json({ error: "method_not_allowed" }, 405, { ...headers, Allow: "POST, OPTIONS" });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid_request", error_description: "请求格式错误" }, 400, headers);
    }
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const redirectUri = typeof body?.redirect_uri === "string" ? body.redirect_uri.trim() : "";
    if (!code) {
      return json({ error: "invalid_request", error_description: "缺少授权码" }, 400, headers);
    }
    if (!env.CLIENT_ID || !env.CLIENT_SECRET) {
      return json({ error: "server_misconfigured" }, 500, headers);
    }

    let gh;
    try {
      gh = await fetch(TOKEN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "blog-oauth-exchange",
        },
        body: JSON.stringify({
          client_id: env.CLIENT_ID,
          client_secret: env.CLIENT_SECRET,
          code,
          ...(redirectUri ? { redirect_uri: redirectUri } : {}),
        }),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      return json({ error: "upstream_unreachable", error_description: "无法连接 GitHub" }, 502, headers);
    }

    const data = await gh.json().catch(() => null);
    if (data && typeof data.access_token === "string" && data.access_token) {
      return json({ access_token: data.access_token }, 200, headers);
    }
    const error = (data && typeof data.error === "string" && data.error) || "exchange_failed";
    const description = data && typeof data.error_description === "string" ? data.error_description : undefined;
    return json({ error, error_description: description }, 200, headers);
  },
};
