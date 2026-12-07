
const siteUrlInput = document.getElementById("siteUrl");
const openButton = document.getElementById("openButton");
const statusBox = document.getElementById("status");

openButton.addEventListener("click", async () => {
  const value = siteUrlInput.value.trim();

  if (!value) {
    statusBox.textContent = "接続先URLを入力してください。";
    return;
  }

  let target;

  try {
    target = new URL(value);
  } catch {
    statusBox.textContent = "正しいURLを入力してください。";
    return;
  }

  if (target.protocol !== "https:") {
    statusBox.textContent = "HTTPSのURLを入力してください。";
    return;
  }

  statusBox.textContent = "接続しています...";

  try {
    const response = await fetch("/health");

    if (!response.ok) {
      throw new Error("サーバーに接続できません。");
    }

    // 接続先はサーバー側で設定したUPSTREAM_ORIGINに固定
    const configured = await fetch("/view/");

    if (!configured.ok) {
      throw new Error("接続先サイトを開けませんでした。");
    }

    window.location.href = "/view/";
  } catch (error) {
    statusBox.textContent =
      error.message || "接続に失敗しました。";
  }
});
