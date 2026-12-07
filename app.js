
const siteUrlInput = document.getElementById("siteUrl");
const openButton = document.getElementById("openButton");
const statusBox = document.getElementById("status");

openButton.addEventListener("click", () => {
  const value = siteUrlInput.value.trim();

  if (!value) {
    statusBox.textContent = "URLを入力してください。";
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

  const allowedHosts = [
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be"
  ];

  if (!allowedHosts.includes(target.hostname.toLowerCase())) {
    statusBox.textContent = "現在はYouTubeのURLだけ開けます。";
    return;
  }

  statusBox.textContent = "YouTubeを開いています...";

  window.open(target.href, "_blank", "noopener,noreferrer");
});
