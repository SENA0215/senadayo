// Renderで公開したサーバーURLに置き換えてください（末尾の / は不要）
const API_BASE = "https://YOUR-APP.onrender.com";
const form = document.querySelector("#form");
const input = document.querySelector("#path");
const frame = document.querySelector("#frame");
const empty = document.querySelector("#empty");
const status = document.querySelector("#status");
const newtab = document.querySelector("#newtab");

function makeTarget(raw) {
  let path = raw.trim();
  if (!path) path = "/";
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith("//")) {
    throw new Error("URL全体ではなく、サイト内のパスを入力してください。");
  }
  path = "/" + path.replace(/^\/+/, "");
  if (path.split("/").includes("..") || /[\\\\\u0000-\u001f]/.test(path)) {
    throw new Error("このパスは使用できません。");
  }
  return new URL("/view" + path, API_BASE).toString();
}
form.addEventListener("submit", event => {
  event.preventDefault();
  try {
    if (API_BASE.includes("YOUR-APP")) throw new Error("app.js の API_BASE にRenderのURLを設定してください。");
    const url = makeTarget(input.value);
    frame.src = url;
    frame.hidden = false;
    empty.hidden = true;
    newtab.href = url;
    newtab.setAttribute("aria-disabled", "false");
    status.textContent = "設定したサイトに接続しています。";
  } catch (e) { status.textContent = e.message; }
});
