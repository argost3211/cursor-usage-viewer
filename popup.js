const statusEl = document.getElementById("status");
const openPanelButton = document.getElementById("openPanel");
const scanAllButton = document.getElementById("scanAll");

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function setStatus(text, tone = "normal") {
  statusEl.textContent = text;
  statusEl.dataset.tone = tone;
}

async function sendToContent(message) {
  const tab = await getActiveTab();
  if (!tab?.id) {
    throw new Error("Не нашел активную вкладку.");
  }

  const response = await chrome.tabs.sendMessage(tab.id, message);
  if (!response?.ok) {
    throw new Error(response?.error || "Страница не ответила.");
  }
  return response;
}

async function run(action) {
  try {
    setStatus("Подключаюсь к странице...");
    await sendToContent({ type: action });
    setStatus("Готово.", "success");
  } catch (error) {
    setStatus("Откройте https://cursor.com/dashboard/usage и обновите вкладку.", "error");
  }
}

openPanelButton.addEventListener("click", () => run("CURSOR_USAGE_OPEN_PANEL"));
scanAllButton.addEventListener("click", () => run("CURSOR_USAGE_SCAN_ALL"));

getActiveTab().then((tab) => {
  if (tab?.url && /:\/\/([^/]+\.)?cursor\.com\/dashboard\/usage/.test(tab.url)) {
    setStatus("Можно считать текущую страницу.");
  }
}).catch(() => {});
