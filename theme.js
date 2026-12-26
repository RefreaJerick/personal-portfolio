// Apply the saved choice before the stylesheet paints the page.
(() => {
  try {
    document.documentElement.dataset.sidebar = localStorage.getItem("portfolio-sidebar") === "collapsed" ? "collapsed" : "expanded";
  } catch {
    document.documentElement.dataset.sidebar = "expanded";
  }
  const key = "portfolio-theme";
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let preference;
  let toggle;

  function applyTheme() {
    const dark = preference ? preference === "dark" : system.matches;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.setAttribute("aria-label", dark ? "Dark mode on" : "Dark mode off");
      toggle.title = dark ? "Switch to light mode" : "Switch to dark mode";
      toggle.querySelector("img").src = dark ? "assets/icons/sun.svg" : "assets/icons/moon.svg";
      toggle.querySelector(".preference-state").textContent = dark ? "On" : "Off";
    }
  }

  function readPreference() {
    try {
      const stored = localStorage.getItem(key);
      preference = stored === "light" || stored === "dark" ? stored : null;
    } catch {
      // If storage is blocked, use the choice made on this page.
    }
    applyTheme();
  }

  readPreference();
  system.addEventListener("change", applyTheme);
  window.addEventListener("storage", readPreference);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) readPreference();
  });
  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.querySelector(".theme-toggle");
    applyTheme();
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      preference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme();
      try {
        localStorage.setItem(key, preference);
      } catch {
        // Switching still works when the browser cannot save the preference.
      }
    });
  });
})();
