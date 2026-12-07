/* Para a Beti — interações da landing page */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  root.classList.add("js");

  /* ---------- Header ---------- */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("menu-principal");

  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function closeMenu() {
    if (!header || !toggle) return;
    header.classList.remove("menu-open");
    document.body.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menu");
  }

  function openMenu() {
    if (!header || !toggle) return;
    header.classList.add("menu-open");
    document.body.classList.add("menu-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Fechar menu");
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      if (header.classList.contains("menu-open")) closeMenu();
      else openMenu();
    });
  }

  if (nav) {
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 900) closeMenu();
  });

  /* ---------- Vagalumes ---------- */
  document.querySelectorAll("[data-fireflies]").forEach(function (host) {
    if (reduceMotion) return;
    var count = Math.min(parseInt(host.getAttribute("data-fireflies"), 10) || 12, 40);
    var fragment = document.createDocumentFragment();

    for (var i = 0; i < count; i++) {
      var firefly = document.createElement("i");
      firefly.style.left = (Math.random() * 100).toFixed(2) + "%";
      firefly.style.top = (Math.random() * 100).toFixed(2) + "%";
      firefly.style.opacity = (0.25 + Math.random() * 0.65).toFixed(2);
      firefly.style.animationDuration = (3.4 + Math.random() * 4.2).toFixed(2) + "s";
      firefly.style.animationDelay = (-Math.random() * 8).toFixed(2) + "s";
      firefly.style.transform = "scale(" + (0.6 + Math.random() * 0.9).toFixed(2) + ")";
      fragment.appendChild(firefly);
    }

    host.appendChild(fragment);
  });

  /* ---------- Reveal ao rolar ---------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  if ("IntersectionObserver" in window && !reduceMotion) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  }

  /* ---------- Ano do rodapé ---------- */
  var year = document.getElementById("ano");
  if (year) year.textContent = String(new Date().getFullYear());
})();
