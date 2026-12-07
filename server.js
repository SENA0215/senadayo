import express from "express";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const PORT = process.env.PORT || 3000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.disable("x-powered-by");

app.use(helmet({
  contentSecurityPolicy: false
}));

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

// トップページを表示
app.use(express.static(path.join(__dirname, "public")));

function getUpstream() {
  const value = process.env.UPSTREAM_ORIGIN;

  if (!value) {
    throw new Error("接続先サイトが設定されていません");
  }

  const url = new URL(value);

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("接続先URLの設定が正しくありません");
  }

  const host = url.hostname.toLowerCase();

  if (
    host === "localhost" ||
    host === "::1" ||
    host === "127.0.0.1" ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2[0-9]|3[01])\./.test(host)
  ) {
    throw new Error("この接続先は利用できません");
  }

  return url;
}

// 動作確認
app.get("/", (_req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="ja">
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width">
    <title>日本語 WEB PROXY</title>
    <body style="font-family:sans-serif;text-align:center;padding:60px">
      <h1>🌐 日本語 WEB PROXY</h1>
      <p>ゲートウェイサーバーは正常に動作しています。</p>
      <a href="/health">サーバー状態を確認</a>
    </body>
    </html>
  `);
});
app.get("/health", (req, res) => {
  res.json({
    ok: true,
    message: "日本語 WEB PROXY 稼働中"
  });
});

async function proxyHandler(req, res) {
  if (!["GET", "HEAD"].includes(req.method)) {
    return res.status(405).send("GET/HEADのみ利用できます");
  }

  let origin;

  try {
    origin = getUpstream();
  } catch (error) {
    return res.status(503).send(error.message);
  }

  const rawPath = req.params[0] || "";

  if (
    rawPath.split("/").includes("..") ||
    rawPath.includes("\\")
  ) {
    return res.status(400).send("不正なパスです");
  }

  const target = new URL(origin.origin);

  target.pathname = "/" + rawPath;

  target.search = new URL(
    req.originalUrl,
    "https://local.invalid"
  ).search;

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers: {
        Accept: req.get("Accept") || "*/*",
        "Accept-Language": "ja,en;q=0.8"
      },
      redirect: "manual",
      signal: AbortSignal.timeout(12000)
    });

    // 接続先と異なるドメインへの転送は許可しない
    const location = upstream.headers.get("location");

    if (location) {
      const redirectUrl = new URL(location, origin);

      if (redirectUrl.origin !== origin.origin) {
        return res.status(502).send(
          "別のドメインへの転送は許可されていません"
        );
      }

      res.setHeader(
        "Location",
        "/view" + redirectUrl.pathname + redirectUrl.search
      );
    }

    res.status(upstream.status);

    res.setHeader(
      "Content-Type",
      upstream.headers.get("content-type") ||
      "application/octet-stream"
    );

    res.setHeader("Cache-Control", "no-store");

    res.setHeader("X-Content-Type-Options", "nosniff");

    if (req.method === "HEAD" || !upstream.body) {
      return res.end();
    }

    await upstream.body.pipeTo(
      new WritableStream({
        write(chunk) {
          res.write(Buffer.from(chunk));
        },
        close() {
          res.end();
        },
        abort() {
          res.end();
        }
      })
    );

  } catch (error) {
    if (!res.headersSent) {
      res.status(502).send(
        "接続できませんでした。接続先を確認してください。"
      );
    } else {
      res.end();
    }
  }
}

app.all("/view", proxyHandler);
app.all("/view/*", proxyHandler);

app.listen(PORT, "0.0.0.0", () => {
  console.log("Japanese WEB PROXY started on port " + PORT);
});
