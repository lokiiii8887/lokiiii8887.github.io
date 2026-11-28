/* K. Lokesh — portfolio interactions. No external JavaScript libraries. */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const header = $(".site-header");
  const progress = $("#scrollProgress");
  const backToTop = $("#backToTop");
  const menuToggle = $("#menuToggle");
  const navLinks = $("#navLinks");
  const toast = $("#toast");
  const dialog = $("#projectDialog");
  const dialogContent = $("#dialogContent");
  let toastTimer;

  $("#year").textContent = new Date().getFullYear();

  function updateScrollUI() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    progress.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    header.classList.toggle("scrolled", window.scrollY > 12);
    backToTop.classList.toggle("visible", window.scrollY > 500);
  }
  window.addEventListener("scroll", updateScrollUI, { passive: true });
  window.addEventListener("resize", updateScrollUI);
  updateScrollUI();

  // Reveal on scroll, with a safe fallback for browsers without IntersectionObserver.
  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -28px 0px" });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("visible"));
  }

  function closeMenu() {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    navLinks.classList.remove("open");
  }
  menuToggle.addEventListener("click", () => {
    const opening = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(opening));
    menuToggle.setAttribute("aria-label", opening ? "Close navigation menu" : "Open navigation menu");
    navLinks.classList.toggle("open", opening);
  });
  $$("#navLinks a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("click", event => {
    if (navLinks.classList.contains("open") && !navLinks.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMenu();
      if (dialog.open) dialog.close();
    }
  });

  // Keep the current section reflected in the navigation.
  const sections = $$("main section[id]");
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        $$("#navLinks a").forEach(link => {
          const active = link.getAttribute("href") === `#${entry.target.id}`;
          if (active) link.classList.add("active");
          else link.classList.remove("active");
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });
    sections.forEach(section => sectionObserver.observe(section));
  }

  // Filter and search projects together.
  const projectCards = $$(".project-card");
  const filterButtons = $$(".filter-button");
  const searchInput = $("#projectSearch");
  const emptyState = $("#emptyState");
  let activeFilter = "all";

  function filterProjects() {
    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;
    projectCards.forEach(card => {
      const categoryMatch = activeFilter === "all" || card.dataset.category === activeFilter;
      const searchMatch = !query || `${card.dataset.search} ${card.textContent}`.toLowerCase().includes(query);
      const show = categoryMatch && searchMatch;
      card.hidden = !show;
      if (show) visibleCount++;
    });
    emptyState.hidden = visibleCount > 0;
  }
  filterButtons.forEach(button => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    filterProjects();
  }));
  searchInput.addEventListener("input", filterProjects);

  // Accessible project detail dialog. The MRI app is deliberately described as local-only.
  const details = {
    mri: {
      title: "RSNA Knee MRI Abnormality Detection",
      category: "Applied ML · local prototype",
      description: "A demonstration application built around existing competition models. My work focused on integrating model versions and creating a more usable interface for exploring their outputs.",
      items: [
        "Select a number of slices for axial, coronal, and sagittal planes.",
        "Review prediction summaries and compare outputs from different model versions.",
        "Inspect agreement and score comparisons across 12 abnormality categories.",
        "Explore a working prototype using suitable multi-slice MRI inputs."
      ],
      note: "This prototype is currently on my laptop and is not a public live demo. The underlying models were adapted/integrated from existing work; this project should not be treated as a clinically validated diagnostic tool.",
      link: "https://github.com/lokiiii8887",
      linkLabel: "Visit GitHub profile"
    }
  };

  function openDetails(key) {
    const detail = details[key];
    if (!detail) return;
    dialogContent.innerHTML = "";
    const title = document.createElement("h2");
    title.className = "dialog-title";
    title.id = "dialogTitle";
    title.textContent = detail.title;
    const category = document.createElement("p");
    category.className = "eyebrow";
    category.textContent = detail.category;
    const description = document.createElement("p");
    description.className = "dialog-body";
    description.textContent = detail.description;
    const list = document.createElement("ul");
    list.className = "dialog-list";
    detail.items.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });
    const note = document.createElement("p");
    note.className = "dialog-warning";
    note.textContent = detail.note;
    const actions = document.createElement("div");
    actions.className = "dialog-actions";
    const link = document.createElement("a");
    link.className = "button button-primary";
    link.href = detail.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `${detail.linkLabel} ↗`;
    actions.appendChild(link);
    dialogContent.append(category, title, description, list, note, actions);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else showToast("Project details are available in the project card.");
  }
  $$("[data-detail]").forEach(button => button.addEventListener("click", () => openDetails(button.dataset.detail)));
  $("#dialogClose").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  }

  $("#copyEmail").addEventListener("click", async event => {
    const email = event.currentTarget.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast("Email address copied to clipboard.");
    } catch {
      const helper = document.createElement("textarea");
      helper.value = email;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand("copy");
      helper.remove();
      showToast(copied ? "Email address copied to clipboard." : `Email: ${email}`);
    }
  });

  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" }));

  // Subtle pointer glow on capable devices; no custom cursor that interferes with usability.
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion) {
    $$(".project-card, .hero-visual").forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--pointer-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--pointer-y", `${event.clientY - rect.top}px`);
      });
    });
  }
})();
