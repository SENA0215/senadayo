import express from "express";
import helmet from "helmet";

const app = express();
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

const PORT = process.env.PORT || 3000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "";
const UPSTREAM_ORIGIN = process.env.UPSTREAM_ORIGIN || "";

function configuredOrigin() {
  let u;
  try { u = new URL(UPSTREAM_ORIGIN); } catch { throw new Error("UPSTREAM_ORIGINを設定してください"); }
  if (u.protocol !== "https:" || u.username || u.password || u.pathname !== "/" || u.search || u.hash) {
    throw new Error("UPSTREAM_ORIGINには https://ドメイン の形式だけを設定してください");
  }
  const host = u.hostname.toLowerCase();
  if (["localhost", "127.0.0.1", "::1"].includes(host) ||
      host.startsWith("10.") || host.startsWith("192.168.") ||
      host.startsWith("169.254.") || host.startsWith("172.")) {
    throw new Error("ローカル・プライベートネットワークは接続先にできません");
  }
  return u;
}

app.use((req, res, next) => {
  const origin = req.get("Origin");
  if (origin && FRONTEND_ORIGIN && origin === FRONTEND_ORIGIN) {
    res.setHeader("Access-Control-Allow-Origin", FRONTEND_ORIGIN);
    res.setHeader("Vary", "Origin");
  }
  next();
});

app.get("/", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");

  res.send(`<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>日本語 WEB PROXY</title>
<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: sans-serif;
  background: #f3f6fc;
  color: #202b40;
}
header {
  background: #fff;
  padding: 20px;
  font-size: 21px;
  font-weight: bold;
  box-shadow: 0 2px 12px #0001;
}
main {
  max-width: 650px;
  margin: 90px auto;
  padding: 20px;
}
.panel {
  background: white;
  padding: 35px;
  border-radius: 18px;
  box-shadow: 0 8px 35px #0000000c;
  text-align: center;
}
h1 { color: #2878db; }
p { color: #667085; line-height: 1.8; }
button {
  background: #2878db;
  color: white;
  border: 0;
  padding: 15px 35px;
  border-radius: 9px;
  font-size: 16px;
  cursor: pointer;
}
button:hover { background: #185bb0; }
footer {
  text-align: center;
  color: #929aaa;
  margin-top: 35px;
  font-size: 12px;
}
</style>
</head>
<body>
<header>🌐 日本語 WEB PROXY</header>
<main>
<div class="panel">
<h1>日本語 WEB PROXY</h1>
<p>自分が管理するWebサイトに接続するためのゲートウェイです。</p>
<p>設定済みの接続先サイトを表示できます。</p>
<button onclick="location.href='/view'">
サイトを開く
</button>
</div>
<footer>
安全なWebアクセス環境
</footer>
</main>
</body>
</html>`);
});

app.get("/health", (_req, res) => res.json({ ok: true, message: "サーバー稼働中" }));

app.all("/view", async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) return res.status(405).send("GET/HEADのみ利用できます。");
  let origin;
  try { origin = configuredOrigin(); } catch (e) { return res.status(503).send(e.message); }

  const target = new URL(origin.origin);
  target.search = new URL(req.originalUrl, "https://local.invalid").search;

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers: { "Accept": req.get("Accept") || "text/html,*/*" },
      redirect: "manual",
      signal: AbortSignal.timeout(12000)
    });
    return relay(upstream, req, res, origin);
  } catch {
    return res.status(502).send("接続できませんでした。接続先ドメインとサイトの状態を確認してください。");
  }
});

app.all("/view/*", async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) return res.status(405).send("GET/HEADのみ利用できます。");
  let origin;
  try { origin = configuredOrigin(); } catch (e) { return res.status(503).send(e.message); }

  const rawPath = req.params[0] || "";
  if (rawPath.split("/").includes("..") || rawPath.includes("\\")) return res.status(400).send("不正なパスです。");
  const target = new URL(origin.origin);
  target.pathname = "/" + rawPath;
  target.search = new URL(req.originalUrl, "https://local.invalid").search;

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers: { "Accept": req.get("Accept") || "*/*" },
      redirect: "manual",
      signal: AbortSignal.timeout(12000)
    });
    return relay(upstream, req, res, origin);
  } catch {
    return res.status(502).send("接続できませんでした。接続先ドメインとサイトの状態を確認してください。");
  }
});

function relay(upstream, req, res, origin) {
  const type = upstream.headers.get("content-type") || "application/octet-stream";
  // HTMLの表示を拒否するX-Frame-Options/CSPは削除せず、安全側に倒す。
  // そのため、接続先がiframe埋め込みを許可していない場合は表示されないことがあります。
  res.status(upstream.status);
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method === "HEAD" || !upstream.body) return res.end();
  upstream.body.pipeTo(new WritableStream({
    write(chunk) { res.write(Buffer.from(chunk)); },
    close() { res.end(); },
    abort() { res.end(); }
  })).catch(() => res.end());
}

app.listen(PORT, () => console.log(`Gateway listening on ${PORT}`));
