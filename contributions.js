window.initContributions = (root = document) => {
  const section = root.querySelector("#github-contributions");
  if (!section) return () => {};
  const status = section.querySelector(".contribution-status");
  const content = section.querySelector(".contribution-content");
  const retry = section.querySelector(".contribution-retry");
  const calendar = section.querySelector(".calendar-days");
  const detail = section.querySelector(".calendar-detail");
  const endpoint = "https://github-contributions-api.jogruber.de/v4/RefreaJerick?y=last";
  const dayLength = 86400000;
  const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone: "UTC" });
  let selectedDay;
  let activeController;
  let disposed = false;

  function selectDay(button) {
    if (selectedDay) {
      selectedDay.tabIndex = -1;
      selectedDay.classList.remove("is-selected");
      selectedDay.removeAttribute("aria-current");
    }
    selectedDay = button;
    button.tabIndex = 0;
    button.classList.add("is-selected");
    button.setAttribute("aria-current", "true");
    detail.textContent = button.getAttribute("aria-label");
  }

  function render(days) {
    const firstDate = new Date(days[0].date + "T00:00:00Z");
    const visibleDays = days.slice((7 - firstDate.getUTCDay()) % 7);
    const columns = Math.ceil(visibleDays.length / 7);
    section.style.setProperty("--calendar-columns", String(columns));
    const dayNodes = document.createDocumentFragment();

    visibleDays.forEach((day) => {
      const date = new Date(day.date + "T00:00:00Z");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "contribution-day";
      button.dataset.level = String(day.level);
      button.tabIndex = -1;
      button.setAttribute("aria-label",
        day.count.toLocaleString() + (day.count === 1 ? " contribution on " : " contributions on ") + dateLabel.format(date));
      button.title = button.getAttribute("aria-label");
      dayNodes.append(button);
    });

    calendar.replaceChildren(dayNodes);
    selectedDay = null;
    selectDay(calendar.lastElementChild);
    const total = days.reduce((sum, day) => sum + day.count, 0);
    status.textContent = total.toLocaleString() + " contributions in the past year";
    content.hidden = false;
  }

  async function load() {
    retry.disabled = true;
    section.setAttribute("aria-busy", "true");
    status.textContent = "Loading contributions…";
    const controller = new AbortController();
    activeController = controller;
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(endpoint, { signal: controller.signal });
      if (!response.ok) throw new Error("Contribution request failed");
      const data = await response.json();
      if (disposed) return;
      if (!Array.isArray(data.contributions) || !data.contributions.length || data.contributions.length > 400) {
        throw new Error("Invalid contribution data");
      }
      const dates = new Set();
      for (const day of data.contributions) {
        const timestamp = Date.parse(day.date + "T00:00:00Z");
        if (typeof day.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day.date) ||
            !Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== day.date ||
            !Number.isSafeInteger(day.count) || day.count < 0 ||
            !Number.isInteger(day.level) || day.level < 0 || day.level > 4 || dates.has(day.date)) {
          throw new Error("Invalid contribution day");
        }
        dates.add(day.date);
      }
      const today = new Date();
      // Anchor to the latest available date so a cached response still covers a complete year.
      const latest = Math.max(...data.contributions.map((day) => Date.parse(day.date)));
      const end = Math.min(latest, Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
      const start = end - 364 * dayLength;
      const days = data.contributions.filter((day) => {
        const date = Date.parse(day.date + "T00:00:00Z");
        return date >= start && date <= end;
      }).sort((a, b) => a.date.localeCompare(b.date));
      if (days.length !== 365 || Date.parse(days[0].date) !== start || days.some((day, index) =>
        index > 0 && Date.parse(day.date) - Date.parse(days[index - 1].date) !== dayLength)) {
        throw new Error("Incomplete contribution data");
      }
      const retryHadFocus = document.activeElement === retry;
      render(days);
      if (retryHadFocus) selectedDay.focus({ preventScroll: true });
      retry.hidden = true;
    } catch {
      if (!disposed) {
        status.textContent = "Contributions could not be loaded. Try again or visit my GitHub profile.";
        content.hidden = true;
        retry.hidden = false;
      }
    } finally {
      clearTimeout(timeout);
      if (activeController === controller) activeController = null;
      if (!disposed) {
        retry.disabled = false;
        section.setAttribute("aria-busy", "false");
      }
    }
  }

  calendar.addEventListener("focusin", (event) => {
    if (event.target.matches(".contribution-day")) selectDay(event.target);
  });
  calendar.addEventListener("pointerover", (event) => {
    if (event.target.matches(".contribution-day")) detail.textContent = event.target.getAttribute("aria-label");
  });
  calendar.addEventListener("pointerleave", () => {
    if (selectedDay) detail.textContent = selectedDay.getAttribute("aria-label");
  });
  calendar.addEventListener("click", (event) => {
    if (event.target.matches(".contribution-day")) selectDay(event.target);
  });
  calendar.addEventListener("keydown", (event) => {
    if (!event.target.matches(".contribution-day")) return;
    const buttons = [...calendar.children];
    const index = buttons.indexOf(event.target);
    const moves = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
    let next;
    if (event.key in moves) next = Math.max(0, Math.min(buttons.length - 1, index + moves[event.key]));
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = buttons.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    buttons[next].focus({ preventScroll: true });
    buttons[next].scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  });
  retry.addEventListener("click", load);
  load();
  return () => { disposed = true; activeController?.abort(); };
};
