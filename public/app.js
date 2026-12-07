document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("videoUrl");
  const button = document.getElementById("playButton");
  const status = document.getElementById("status");
  const area = document.getElementById("playerArea");
  const player = document.getElementById("youtubePlayer");

  button.addEventListener("click", () => {
    const value = input.value.trim();
    let id = "";

    if (/^[\w-]{11}$/.test(value)) {
      id = value;
    } else {
      try {
        const url = new URL(value);
        if (url.hostname === "youtu.be") {
          id = url.pathname.slice(1);
        } else if (
          ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)
        ) {
          id = url.searchParams.get("v") || "";
        }
      } catch {}
    }

    if (!/^[\w-]{11}$/.test(id)) {
      status.textContent = "正しいYouTube動画URLを入力してください。";
      return;
    }

    player.src = "https://www.youtube-nocookie.com/embed/" + id;
    area.hidden = false;
    status.textContent = "動画を読み込みました。";
  });
});
