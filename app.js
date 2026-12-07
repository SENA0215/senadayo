
document.addEventListener("DOMContentLoaded", () => {
  const videoInput = document.getElementById("videoUrl");
  const playButton = document.getElementById("playButton");
  const statusBox = document.getElementById("status");
  const playerArea = document.getElementById("playerArea");
  const player = document.getElementById("youtubePlayer");

  if (!videoInput || !playButton || !statusBox || !playerArea || !player) {
    console.error("必要なHTML要素が見つかりません");
    return;
  }

  playButton.addEventListener("click", () => {
    statusBox.textContent = "ボタンの動作を確認しました！";

    const value = videoInput.value.trim();
    let videoId = "";

    if (/^[a-zA-Z0-9_-]{11}$/.test(value)) {
      videoId = value;
    } else {
      try {
        const url = new URL(value);

        if (url.hostname === "youtu.be") {
          videoId = url.pathname.slice(1);
        } else if (
          ["youtube.com", "www.youtube.com", "m.youtube.com"]
            .includes(url.hostname)
        ) {
          videoId = url.searchParams.get("v") || "";
        }
      } catch {
        videoId = "";
      }
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      statusBox.textContent = "YouTubeの動画URLを正しく入力してください。";
      return;
    }

    player.src =
      "https://www.youtube-nocookie.com/embed/" +
      encodeURIComponent(videoId);

    playerArea.hidden = false;
    statusBox.textContent = "動画プレーヤーを表示しました。";
  });
});
