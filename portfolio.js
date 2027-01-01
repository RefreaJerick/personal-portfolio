const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-nav");
const sidebarButton = document.querySelector(".sidebar-toggle");
const mobileMenu = document.querySelector("#mobile-menu");
const closeButton = mobileMenu.querySelector(".mobile-close");
const compactLayout = window.matchMedia("(max-width: 74.99rem)");
const wideLayout = window.matchMedia("(min-width: 75rem)");
const navHome = document.createComment("Navigation home");
navigation.before(navHome);
let lockedScroll = null;

function syncSidebar() {
  const collapsed = document.documentElement.dataset.sidebar === "collapsed";
  sidebarButton.setAttribute("aria-expanded", String(!collapsed));
  sidebarButton.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
  sidebarButton.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
}

function restoreMenu() {
  if (mobileMenu.open || lockedScroll === null) return;
  navHome.after(navigation);
  navigation.hidden = compactLayout.matches;
  menuButton.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-open");
  document.body.style.removeProperty("top");
  const previousScroll = lockedScroll;
  lockedScroll = null;
  window.scrollTo({ top: previousScroll, behavior: "instant" });
  if (compactLayout.matches) menuButton.focus({ preventScroll: true });
}

function closeMenu() {
  if (mobileMenu.open) mobileMenu.close();
  restoreMenu();
}

function syncLayout() {
  const focused = document.activeElement;
  const focusWasInMenu = navigation.contains(focused) || mobileMenu.contains(focused);
  closeMenu();
  menuButton.hidden = !compactLayout.matches;
  sidebarButton.hidden = !wideLayout.matches;
  navigation.hidden = compactLayout.matches;
  if (compactLayout.matches && focusWasInMenu) {
    menuButton.focus({ preventScroll: true });
  } else if ((!compactLayout.matches && focused === menuButton) ||
      (!wideLayout.matches && focused === sidebarButton) ||
      (!compactLayout.matches && focused === closeButton)) {
    navigation.querySelector('[aria-current="page"]').focus({ preventScroll: true });
  }
  syncSidebar();
}

syncLayout();
compactLayout.addEventListener("change", syncLayout);
wideLayout.addEventListener("change", syncLayout);
sidebarButton.addEventListener("click", () => {
  const collapsed = document.documentElement.dataset.sidebar === "collapsed";
  document.documentElement.dataset.sidebar = collapsed ? "expanded" : "collapsed";
  syncSidebar();
  try {
    localStorage.setItem("portfolio-sidebar", document.documentElement.dataset.sidebar);
  } catch {
    // The sidebar can still collapse if browser storage is unavailable.
  }
});
window.addEventListener("storage", (event) => {
  if (event.key === "portfolio-sidebar" || event.key === null) {
    document.documentElement.dataset.sidebar = event.newValue === "collapsed" ? "collapsed" : "expanded";
    syncSidebar();
  }
});
menuButton.addEventListener("click", () => {
  if (!compactLayout.matches || mobileMenu.open) return;
  lockedScroll = window.scrollY;
  document.body.style.top = "-" + lockedScroll + "px";
  document.body.classList.add("menu-open");
  mobileMenu.append(navigation);
  navigation.hidden = false;
  menuButton.setAttribute("aria-expanded", "true");
  mobileMenu.showModal();
});
closeButton.addEventListener("click", closeMenu);
mobileMenu.addEventListener("close", restoreMenu);
navigation.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (link && mobileMenu.open && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) closeMenu();
});
window.addEventListener("pagehide", closeMenu);

function setupPage(main) {
  const gearButtons = [...main.querySelectorAll(".gear-visual")];
  const gearTimers = new Map();
  const resetGear = () => {
    gearTimers.forEach((timer) => clearTimeout(timer));
    gearTimers.clear();
    gearButtons.forEach((button) => button.classList.remove("is-revealed"));
  };
  const revealGear = (event) => {
    if (!compactLayout.matches && event.detail !== 0) return;
    const button = event.currentTarget;
    clearTimeout(gearTimers.get(button));
    button.classList.add("is-revealed");
    gearTimers.set(button, setTimeout(() => {
      button.classList.remove("is-revealed");
      gearTimers.delete(button);
    }, 2000));
  };
  gearButtons.forEach((button) => button.addEventListener("click", revealGear));
  if (gearButtons.length) compactLayout.addEventListener("change", resetGear);
  const portrait = main.querySelector(".portrait-frame");
  if (portrait) {
    const images = [...portrait.querySelectorAll("img")];
    Promise.all(images.map((image) => image.decode())).then(() => {
      if (portrait.isConnected) portrait.classList.add("is-ready");
    }).catch(() => {
      // Keep the normal portrait visible if the blink image cannot load.
    });
  }
  const viewer = main.querySelector("#certificate-viewer");
  if (viewer && typeof viewer.showModal === "function") {
    for (const preview of main.querySelectorAll(".certificate-preview")) {
      preview.setAttribute("aria-haspopup", "dialog");
      preview.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        const image = new Image();
        image.src = preview.href;
        image.alt = preview.querySelector("img").alt;
        viewer.querySelector(".viewer-image").replaceChildren(image);
        viewer.querySelector("#viewer-title").textContent = preview.closest("article").querySelector("h3").textContent;
        preview.focus({ preventScroll: true });
        viewer.showModal();
      });
    }
  }
  const projectGallery = main.querySelector("#system-gallery");
  const projectViewer = main.querySelector("#project-image-viewer");
  const projectStrip = projectGallery?.querySelector(".system-gallery-grid");
  const projectProgress = projectGallery?.querySelector(".gallery-progress");
  const projectControls = projectGallery?.querySelector(".gallery-controls");
  const updateProjectProgress = () => {
    if (!projectStrip || !projectProgress) return;
    const maxScroll = projectStrip.scrollWidth - projectStrip.clientWidth;
    const fraction = maxScroll > 0 ? projectStrip.scrollLeft / maxScroll : 1;
    const value = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
    projectProgress.setAttribute("aria-valuenow", value);
    projectProgress.querySelector("span").style.width = `${value}%`;
    if (projectControls) {
      projectControls.querySelector(".gallery-prev").disabled = projectStrip.scrollLeft <= 1;
      projectControls.querySelector(".gallery-next").disabled = projectStrip.scrollLeft >= maxScroll - 1;
    }
    const figures = projectStrip.querySelectorAll("figure");
    const twoRows = window.matchMedia("(max-width: 43rem)").matches;
    const midpoint = projectStrip.getBoundingClientRect().left + projectStrip.clientWidth / 2;
    for (let index = 0; index < figures.length; index += 2) {
      const column = figures[index].getBoundingClientRect();
      const colored = twoRows && (column.left + column.width / 2 <= midpoint || (index + 2 >= figures.length && value === 100));
      figures[index].classList.toggle("is-past-midpoint", colored);
      figures[index + 1]?.classList.toggle("is-past-midpoint", colored);
    }
  };
  const moveProjectGallery = (event) => {
    const figure = projectStrip?.querySelector("figure");
    if (!figure) return;
    const direction = event.target.closest(".gallery-next") ? 1 : -1;
    const step = figure.getBoundingClientRect().width + parseFloat(getComputedStyle(projectStrip).columnGap);
    projectStrip.scrollBy({ left: direction * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  if (projectStrip && projectProgress) {
    projectStrip.addEventListener("scroll", updateProjectProgress);
    window.addEventListener("resize", updateProjectProgress);
    projectControls?.addEventListener("click", moveProjectGallery);
    updateProjectProgress();
  }
  let projectPreview;
  const openProjectImage = (event) => {
    const preview = event.target.closest(".gallery-preview");
    if (!preview || !projectGallery.contains(preview) || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    projectPreview = preview;
    const image = new Image();
    image.src = preview.href;
    image.alt = preview.querySelector("img").alt;
    projectViewer.querySelector(".viewer-image").replaceChildren(image);
    projectViewer.querySelector("#project-viewer-title").textContent = preview.closest("figure").querySelector("figcaption").textContent;
    projectViewer.showModal();
  };
  const restoreProjectFocus = () => {
    if (projectPreview?.isConnected) projectPreview.focus({ preventScroll: true });
  };
  if (projectGallery && projectViewer && typeof projectViewer.showModal === "function") {
    projectGallery.addEventListener("click", openProjectImage);
    projectViewer.addEventListener("close", restoreProjectFocus);
  }

  let observer;
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      }
    });
    main.querySelectorAll(".band:not(#workflow), .project-detail").forEach((section) => observer.observe(section));
  }
  let workflowObserver;
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    workflowObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          workflowObserver.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -12% 0px" });
    main.querySelectorAll("#workflow .steps li").forEach((card) => workflowObserver.observe(card));
  }
  const gallery = main.querySelector(".bento");
  let galleryObserver;
  let updateGallery;
  let updateLastGalleryPhoto;
  let syncGalleryVideos;
  if (gallery) {
    const photos = gallery.querySelectorAll("figure");
    const videos = gallery.querySelectorAll("video");
    updateLastGalleryPhoto = () => {
      const atPageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      photos[photos.length - 1]?.classList.toggle("is-at-page-end", atPageEnd);
    };
    window.addEventListener("scroll", updateLastGalleryPhoto, { passive: true });
    window.addEventListener("resize", updateLastGalleryPhoto);
    updateLastGalleryPhoto();
    syncGalleryVideos = () => {
      videos.forEach((video) => {
        if (video.closest("figure").classList.contains("is-centered") && !document.hidden) {
          if (video.paused) video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    };
    document.addEventListener("visibilitychange", syncGalleryVideos);
    if ("IntersectionObserver" in window) {
      updateGallery = () => {
        galleryObserver?.disconnect();
        const margin = -Math.round(window.innerHeight * .4);
        galleryObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            entry.target.classList.toggle("is-centered", entry.isIntersecting);
          }
          syncGalleryVideos();
        }, { rootMargin: `${margin}px 0px ${margin}px 0px` });
        photos.forEach((photo) => galleryObserver.observe(photo));
      };
      updateGallery();
      window.addEventListener("resize", updateGallery);
    } else {
      photos.forEach((photo) => photo.classList.add("is-centered"));
      syncGalleryVideos();
    }
  }
  const stackSections = main.querySelectorAll(".stack-section");
  let stackObserver;
  let updateStackSections;
  if (stackSections.length) {
    if ("IntersectionObserver" in window) {
      updateStackSections = () => {
        stackObserver?.disconnect();
        const margin = -Math.round(window.innerHeight * .4);
        stackObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            entry.target.classList.toggle("is-centered", entry.isIntersecting);
          }
        }, { rootMargin: `${margin}px 0px ${margin}px 0px` });
        stackSections.forEach((section) => stackObserver.observe(section));
      };
      updateStackSections();
      window.addEventListener("resize", updateStackSections);
    } else {
      stackSections.forEach((section) => section.classList.add("is-centered"));
    }
  }
  const colorTargets = main.querySelectorAll("#education .tile-icon, #certifications .certificate-grid, .academix-art");
  let colorObserver;
  let updateColorTargets;
  if (colorTargets.length) {
    if ("IntersectionObserver" in window) {
      updateColorTargets = () => {
        colorObserver?.disconnect();
        const margin = -Math.round(window.innerHeight * .4);
        colorObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            entry.target.classList.toggle("is-centered", entry.isIntersecting);
          }
        }, { rootMargin: `${margin}px 0px ${margin}px 0px` });
        colorTargets.forEach((target) => colorObserver.observe(target));
      };
      updateColorTargets();
      window.addEventListener("resize", updateColorTargets);
    } else {
      colorTargets.forEach((target) => target.classList.add("is-centered"));
    }
  }
  const stopContributions = window.initContributions(main);
  return () => {
    resetGear();
    gearButtons.forEach((button) => button.removeEventListener("click", revealGear));
    if (gearButtons.length) compactLayout.removeEventListener("change", resetGear);
    if (projectStrip && projectProgress) {
      projectStrip.removeEventListener("scroll", updateProjectProgress);
      window.removeEventListener("resize", updateProjectProgress);
      projectControls?.removeEventListener("click", moveProjectGallery);
    }
    if (projectGallery && projectViewer) {
      projectGallery.removeEventListener("click", openProjectImage);
      projectViewer.removeEventListener("close", restoreProjectFocus);
    }
    observer?.disconnect();
    workflowObserver?.disconnect();
    galleryObserver?.disconnect();
    if (updateGallery) window.removeEventListener("resize", updateGallery);
    if (updateLastGalleryPhoto) {
      window.removeEventListener("scroll", updateLastGalleryPhoto);
      window.removeEventListener("resize", updateLastGalleryPhoto);
    }
    stackObserver?.disconnect();
    if (updateStackSections) window.removeEventListener("resize", updateStackSections);
    colorObserver?.disconnect();
    if (updateColorTargets) window.removeEventListener("resize", updateColorTargets);
    if (syncGalleryVideos) {
      document.removeEventListener("visibilitychange", syncGalleryVideos);
      gallery.querySelectorAll("video").forEach((video) => video.pause());
    }
    stopContributions();
  };
}

let cleanupPage = setupPage(document.querySelector("main#main"));

const portfolioPages = new Set(["index.html", "projects.html", "academix.html", "tech-stack.html", "gear.html", "archive.html"]);
let navigationRequest;
let mountedRoute = location.pathname + location.search;

function portfolioRoute(href) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin) return null;
  const page = url.pathname.endsWith("/") ? "index.html" : url.pathname.split("/").pop();
  const expectedPath = new URL(page, document.baseURI).pathname;
  const homePath = new URL("./", document.baseURI).pathname;
  if (!portfolioPages.has(page) || (url.pathname !== expectedPath && !(page === "index.html" && url.pathname === homePath))) return null;
  return { url, page };
}

async function navigate(href, { historyMode = "push", scrollY = 0 } = {}) {
  const route = portfolioRoute(href);
  if (!route) return;
  navigationRequest?.abort();
  const request = new AbortController();
  navigationRequest = request;
  try {
    const response = await fetch(route.url, { signal: request.signal });
    if (!response.ok) throw Error("Page request failed");
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    const nextMain = page.querySelector("main#main");
    const nextFooter = page.querySelector(".site-footer");
    if (!nextMain || !nextFooter || !page.title) throw Error("Invalid portfolio page");
    if (request.signal.aborted) return;

    if (historyMode === "push") {
      history.replaceState({ ...history.state, scrollY: window.scrollY }, "", location.href);
      history.pushState({ scrollY: 0 }, "", route.url);
    }
    cleanupPage();
    document.querySelector("main#main").replaceWith(nextMain);
    document.querySelector(".site-footer").replaceWith(nextFooter);
    mountedRoute = route.url.pathname + route.url.search;
    document.title = page.title;
    document.querySelector('meta[name="description"]').content = page.querySelector('meta[name="description"]')?.content || "";
    for (const link of navigation.querySelectorAll(":scope > a")) {
      if (new URL(link.href).pathname === new URL(route.page === "academix.html" ? "projects.html" : route.page, document.baseURI).pathname) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    cleanupPage = setupPage(nextMain);
    nextMain.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (request.signal.aborted) return;
      const target = route.url.hash && document.getElementById(decodeURIComponent(route.url.hash.slice(1)));
      if (target) target.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: scrollY, behavior: "instant" });
    });
  } catch (error) {
    if (error.name !== "AbortError" && !request.signal.aborted) location.assign(route.url.href);
  } finally {
    if (navigationRequest === request) navigationRequest = null;
  }
}

if (location.protocol !== "file:") {
  history.scrollRestoration = "manual";
  window.addEventListener("scroll", () => {
    history.replaceState({ ...history.state, scrollY: window.scrollY }, "", location.href);
  }, { passive: true });
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const route = portfolioRoute(link.href);
    if (!route) return;
    if (route.url.pathname === location.pathname && route.url.hash === location.hash) {
      event.preventDefault();
      if (!route.url.hash) window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (route.url.pathname === location.pathname && route.url.hash) return;
    event.preventDefault();
    navigate(route.url.href);
  });
  window.addEventListener("popstate", (event) => {
    if (location.pathname + location.search === mountedRoute) {
      navigationRequest?.abort();
      navigationRequest = null;
      requestAnimationFrame(() => {
        const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) target.scrollIntoView({ behavior: "instant" });
        else window.scrollTo({ top: event.state?.scrollY ?? 0, behavior: "instant" });
      });
      return;
    }
    navigate(location.href, { historyMode: "pop", scrollY: event.state?.scrollY ?? 0 });
  });
}
