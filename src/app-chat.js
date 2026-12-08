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
  const sections = [...document.querySelectorAll("main > section[id]")];
  const masthead = document.querySelector(".masthead");
  const history = [];
  let pendingQuestion;

  function currentPage() {
    const readingLine = masthead.getBoundingClientRect().bottom + innerHeight * 0.15;
    const section = (sections.findLast(part => part.getBoundingClientRect().top <= readingLine) ?? sections[0]).id;
    const tab = document.querySelector('#qRail [aria-selected="true"]');
    const view = { state: window.__A03__.activeState };
    const activeQuestion = section === "explorer" && tab ? Number(tab.dataset.q) + 1 : null;
    if (section === "explorer") {
      view.q1Overlay = document.getElementById("q1Sel")?.value;
      view.controls = [...document.querySelectorAll("#qToolbar button.active, #qToolbar label b, #qToolbar [id$='HrsLbl']")]
        .filter(control => control.getClientRects().length)
        .map(control => control.textContent.trim());
      const summary = document.querySelector("#qCanvas > .mono > span");
      if (summary) view.results = [summary.textContent.trim()];
    } else if (section === "findings") {
      view.yearIndex = Number(document.getElementById("yearScrubber").value);
    } else if (section === "atlas") {
      view.controls = [document.querySelector("#atlasMetrics button.active")?.textContent.trim()];
    } else if (section === "calculator") {
      view.results = [...document.querySelectorAll("#burdenNum, #burdenRank, #earnNum, #earnBadge")]
        .map(output => `${output.closest(".sim-card").querySelector("h3").textContent}: ${output.textContent.trim()}`);
    }
    return { section, activeQuestion, view };
  }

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
        link.className = "ask-cite";
        if (source.section) {
          if (!sections.some(part => part.id === source.section)) continue;
          link.href = `#${source.section}`;
          link.textContent = `Go to ${source.label} ↗`;
          link.addEventListener("click", () => {
            if (source.section === "explorer" && Number.isInteger(source.question)
              && document.querySelector(`#qRail [data-q="${source.question - 1}"]`)) {
              window.__A03__.selectQ(source.question - 1);
            }
            setOpen(false);
          });
        } else {
          const url = new URL(notebookUrl);
          url.hash = source.id ? `scrollTo=${source.id}` : "";
          link.href = url;
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = `Colab · Cell ${source.cell}`;
        }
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
    if (location.protocol === "file:") {
      status.textContent = "Open the live website to ask Gemini.";
      return;
    }
    send.disabled = true;
    if (pendingQuestion !== question) {
      appendMessage("user", question);
      pendingQuestion = question;
    }
    input.value = "";
    status.textContent = "Looking up the website guide…";

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history, ...currentPage() }),
        signal: AbortSignal.timeout(27000)
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.error === "not_configured") {
          status.textContent = "Gemini has not been configured on this site.";
        } else if (response.status === 429) {
          status.textContent = "Too many requests. Try again shortly.";
        } else {
          throw new Error("Research Desk request failed");
        }
        if (!input.value) input.value = question;
        return;
      }
      appendMessage("assistant", result.answer, result.sources);
      history.push({ question, answer: result.answer, concept: result.concept });
      if (history.length > 3) history.shift();
      pendingQuestion = undefined;
      status.textContent = "";
    } catch {
      status.textContent = "Couldn't get an answer. Try again.";
      if (!input.value) input.value = question;
    } finally {
      send.disabled = false;
    }
  });
})();
