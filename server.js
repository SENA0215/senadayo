
import express from "express";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));

app.use(express.static(path.join(__dirname, "public")));

function getUpstream() {
  const value = process.env.UPSTREAM_ORIGIN;
  if (!value) throw new Error("接続先サイトが設定されていません");

  const url = new URL(value);

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("UPSTREAM_ORIGINの設定を確認してください");
  }

  return url;
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, message: "日本語 WEB PROXY 稼働中" });
});

app.get("/proxy-status", (_req, res) => {
  try {
    const origin = getUpstream();
    res.json({
      ok: true,
      message: "接続先が設定されています",
      host: origin.hostname
    });
  } catch (error) {
    res.status(503).json({
      ok: false,
      message: error.message
    });
  }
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

  if (rawPath.split("/").includes("..") || rawPath.includes("\\")) {
    return res.status(400).send("不正なパスです");
  }

  const target = new URL(origin.origin);
  target.pathname = "/" + rawPath;
  target.search = new URL(req.originalUrl, "https://local.invalid").search;

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers: {
        Accept: req.get("Accept") || "*/*",
        "Accept-Language": "ja,en;q=0.8"
      },
      redirect: "manual",
      signal: AbortSignal.timeout(15000)
    });

    const location = upstream.headers.get("location");

    if (location) {
      const redirectUrl = new URL(location, origin);

      if (redirectUrl.origin !== origin.origin) {
        return res.status(502).send("別ドメインへの転送には対応していません");
      }

      res.setHeader(
        "Location",
        "/view" + redirectUrl.pathname + redirectUrl.search
      );
    }

    res.status(upstream.status);
    res.setHeader(
      "Content-Type",
      upstream.headers.get("content-type") || "application/octet-stream"
    );
    res.setHeader("Cache-Control", "no-store");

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
  } catch {
    if (!res.headersSent) {
      res.status(502).send("接続に失敗しました。接続先を確認してください。");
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
