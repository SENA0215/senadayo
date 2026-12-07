const button = document.getElementById("openButton");
const status = document.getElementById("status");

button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "接続しています...";

  try {
    const response = await fetch("/health");

    if (!response.ok) {
      throw new Error("サーバーに接続できません");
    }

    const data = await response.json();

    if (!data.ok) {
      throw new Error("サーバーが停止しています");
    }

    window.location.href = "/view/";

  } catch (error) {
    status.textContent = error.message;
    button.disabled = false;
  }
});
