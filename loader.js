(() => {
  const key = "portfolio-first-visit-loaded";
  try {
    if (sessionStorage.getItem(key)) return;
  } catch {
    // The loader still dismisses when storage is unavailable.
  }

  document.documentElement.setAttribute("data-first-visit-loading", "");

  let ready = false;
  let minimumPassed = false;
  let finished = false;

  function finish() {
    if (finished || !ready || !minimumPassed) return;
    finished = true;
    clearTimeout(fallback);
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      // Continue without a saved visit when storage is unavailable.
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.removeAttribute("data-first-visit-loading");
      return;
    }
    document.documentElement.setAttribute("data-loader-exiting", "");
    setTimeout(() => {
      document.documentElement.removeAttribute("data-first-visit-loading");
      document.documentElement.removeAttribute("data-loader-exiting");
    }, 550);
  }

  window.addEventListener("load", () => {
    ready = true;
    finish();
  }, { once: true });
  setTimeout(() => {
    minimumPassed = true;
    finish();
  }, 2000);
  const fallback = setTimeout(() => {
    ready = true;
    minimumPassed = true;
    finish();
  }, 5000);
})();
