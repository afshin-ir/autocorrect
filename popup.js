const status = document.getElementById("status");
const toggle = document.getElementById("toggle");
const settings = document.getElementById("settings");
let activeTabId = null;

async function getActiveTab() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

async function sendToActiveTab(message) {
  if (activeTabId === null) throw new Error("برگهٔ فعالی پیدا نشد.");
  return browser.tabs.sendMessage(activeTabId, message);
}

function render(paused, hasEditable = true) {
  status.textContent = !hasEditable
    ? "در این صفحه کادر نوشتنِ پشتیبانی‌شده‌ای نیست؛ وضعیت وب‌سایت را می‌توانی از همین‌جا تغییر بدهی."
    : paused
      ? "تصحیح خودکار در این وب‌سایت متوقف است."
      : "تصحیح خودکار در این وب‌سایت فعال است.";
  toggle.textContent = paused ? "فعال‌کردن تصحیح خودکار در این وب‌سایت" : "توقف تصحیح خودکار در این وب‌سایت";
  toggle.disabled = false;
  toggle.dataset.paused = String(paused);
}

async function initialize() {
  try {
    const tab = await getActiveTab();
    if (!tab || typeof tab.id !== "number") throw new Error("برگهٔ فعالی پیدا نشد.");
    activeTabId = tab.id;
    const state = await sendToActiveTab({ type: "autocorrect:get-pause-state" });
    render(Boolean(state?.paused), state?.hasEditable !== false);
  } catch {
    status.textContent = "در این صفحه امکان اجرای دستورخط وجود ندارد.";
    toggle.hidden = true;
  }
}

toggle.addEventListener("click", async () => {
  toggle.disabled = true;
  try {
    const paused = toggle.dataset.paused !== "true";
    const state = await sendToActiveTab({ type: "autocorrect:set-paused", paused });
    render(Boolean(state?.paused), state?.hasEditable !== false);
  } catch {
    status.textContent = "تغییر وضعیت در این صفحه ممکن نیست.";
    toggle.disabled = true;
  }
});

settings.addEventListener("click", (event) => {
  event.preventDefault();
  browser.runtime.openOptionsPage();
  window.close();
});

initialize();
