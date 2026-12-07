
const videoInput = document.getElementById("videoUrl");
const playButton = document.getElementById("playButton");
const statusBox = document.getElementById("status");
const playerArea = document.getElementById("playerArea");
const player = document.getElementById("youtubePlayer");

function getVideoId(value) {
  value = value.trim();

  // 動画IDを直接入力した場合
  if (/^[a-zA-Z0-9_-]{11}$/.test(value)) {
    return value;
  }

  try {
    const url = new URL(value);

    if (
      url.hostname === "www.youtube.com" ||
      url.hostname === "youtube.com" ||
      url.hostname === "m.youtube.com"
    ) {
      if (url.pathname === "/watch") {
        return url.searchParams.get("v");
      }

      if (url.pathname.startsWith("/embed/")) {
        return url.pathname.split("/")[2];
      }
    }

    if (url.hostname === "youtu.be") {
      return url.pathname.slice(1);
    }
  } catch {
    return null;
  }

  return null;
}

playButton.addEventListener("click", () => {
  const videoId = getVideoId(videoInput.value);

  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    statusBox.textContent = "正しいYouTube動画URLを入力してください。";
    playerArea.hidden = true;
    player.src = "about:blank";
    return;
  }

  statusBox.textContent = "動画を読み込んでいます...";

  player.src =
    "https://www.youtube-nocookie.com/embed/" +
    encodeURIComponent(videoId);

  playerArea.hidden = false;

  statusBox.textContent = "動画プレーヤーを表示しました。";
});
