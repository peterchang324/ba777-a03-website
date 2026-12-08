(function () {
  "use strict";

  const fab = document.getElementById("askFab");
  const panel = document.getElementById("askPanel");
  const form = document.getElementById("askForm");
  const input = document.getElementById("askInput");
  const send = document.getElementById("askSend");
  const log = document.getElementById("askLog");
  const status = document.getElementById("askStatus");
  const notebookUrl = document.getElementById("colabNotebook").href;
  let previousExchange;

  function setOpen(open) {
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    (open ? input : fab).focus();
  }

  function appendMessage(role, text, sources = []) {
    const message = document.createElement("div");
    message.className = `ask-msg ${role}`;
    const bubble = document.createElement("div");
    bubble.className = "ask-bubble";
    bubble.textContent = text;
    message.append(bubble);
    if (sources.length) {
      const links = document.createElement("div");
      links.className = "ask-cites";
      for (const source of sources) {
        const link = document.createElement("a");
        const url = new URL(notebookUrl);
        url.hash = source.id ? `scrollTo=${source.id}` : "";
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener";
        link.className = "ask-cite";
        link.textContent = `Colab · Cell ${source.cell}`;
        links.append(link);
      }
      message.append(links);
    }
    log.append(message);
    log.scrollTop = log.scrollHeight;
  }

  fab.addEventListener("click", () => setOpen(panel.hidden));
  document.getElementById("askCloseBtn").addEventListener("click", () => setOpen(false));
  panel.querySelector(".ask-foot a").addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === "Escape" && !panel.hidden && panel.contains(document.activeElement)) {
      setOpen(false);
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
      event.preventDefault();
      setOpen(panel.hidden);
    }
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      if (!send.disabled) form.requestSubmit();
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const question = input.value.trim();
    if (send.disabled || !question) return;
    const zh = /[\u3400-\u9fff]/.test(question);
    if (location.protocol === "file:") {
      status.textContent = zh ? "請使用網站線上版提問。" : "Open the live website to ask Gemini.";
      return;
    }
    send.disabled = true;
    appendMessage("user", question);
    input.value = "";
    status.textContent = zh ? "正在查閱 Colab 筆記本…" : "Reading the Colab notebook…";

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, previousExchange }),
        signal: AbortSignal.timeout(27000)
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.error === "not_configured") {
          status.textContent = zh ? "網站尚未啟用 Gemini。" : "Gemini has not been configured on this site.";
        } else if (response.status === 429) {
          status.textContent = zh ? "提問太頻繁，請稍後再試。" : "Too many requests. Try again shortly.";
        } else {
          throw new Error("Research Desk request failed");
        }
        if (!input.value) input.value = question;
        return;
      }
      appendMessage("assistant", result.answer, result.sources);
      previousExchange = { question, answer: result.answer };
      status.textContent = "";
    } catch {
      status.textContent = zh ? "暫時無法取得回答，請再試一次。" : "Couldn't get an answer. Try again.";
      if (!input.value) input.value = question;
    } finally {
      send.disabled = false;
    }
  });
})();
