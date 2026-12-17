/* CodeInsightLab — site behaviour (no dependencies) */
(function () {
  "use strict";

  /* ---------- sticky header ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-stuck", window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- mobile navigation ---------- */
  var toggle = document.querySelector(".nav__toggle");
  var links = document.querySelector(".nav__links");

  if (toggle && links) {
    var closeMenu = function () {
      links.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("is-scroll-locked");
    };

    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.classList.toggle("is-scroll-locked", open);
    });

    links.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMenu();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && links.classList.contains("is-open")) {
        closeMenu();
        toggle.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (!links.classList.contains("is-open")) return;
      if (links.contains(e.target) || toggle.contains(e.target)) return;
      closeMenu();
    });
  }

  /* ---------- reveal on scroll ---------- */
  var revealItems = document.querySelectorAll("[data-reveal]");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (revealItems.length) {
    if (reduced || !("IntersectionObserver" in window)) {
      revealItems.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var delay = Number(entry.target.dataset.reveal) || 0;
          entry.target.style.transitionDelay = delay + "ms";
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.14, rootMargin: "0px 0px -60px 0px" });

      revealItems.forEach(function (el) { observer.observe(el); });
    }
  }

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".faq__q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panel = btn.nextElementSibling;
      var open = btn.getAttribute("aria-expanded") === "true";

      document.querySelectorAll(".faq__q").forEach(function (other) {
        if (other === btn) return;
        other.setAttribute("aria-expanded", "false");
        var p = other.nextElementSibling;
        if (p) p.style.maxHeight = "0px";
      });

      btn.setAttribute("aria-expanded", open ? "false" : "true");
      if (panel) panel.style.maxHeight = open ? "0px" : panel.scrollHeight + "px";
    });
  });

  /* ---------- stat count-up ---------- */
  var counters = document.querySelectorAll("[data-count]");
  if (counters.length && !reduced && "IntersectionObserver" in window) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var target = Number(el.dataset.count);
        var suffix = el.dataset.suffix || "";
        var start = performance.now();
        var duration = 1200;

        var tick = function (now) {
          var p = Math.min((now - start) / duration, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        countObserver.unobserve(el);
      });
    }, { threshold: 0.5 });

    counters.forEach(function (el) { countObserver.observe(el); });
  }

  /* ---------- contact form ---------- */
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    var status = form.querySelector(".form-status");

    var setStatus = function (message, isError) {
      if (!status) return;
      status.textContent = message;
      status.setAttribute("role", "status");
      status.classList.add("is-visible");
      status.classList.toggle("is-error", Boolean(isError));
    };

    var markInvalid = function (field, bad) {
      var wrap = field.closest(".field");
      if (wrap) wrap.classList.toggle("is-invalid", bad);
      if (bad) field.setAttribute("aria-invalid", "true");
      else field.removeAttribute("aria-invalid");
    };

    form.querySelectorAll("input, textarea, select").forEach(function (field) {
      field.addEventListener("input", function () { markInvalid(field, false); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var firstBad = null;

      form.querySelectorAll("[required]").forEach(function (field) {
        var value = (field.value || "").trim();
        var bad = value === "" ||
          (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value));
        markInvalid(field, bad);
        if (bad && !firstBad) firstBad = field;
      });

      if (firstBad) {
        var label = firstBad.labels && firstBad.labels[0]
          ? firstBad.labels[0].textContent.trim().toLowerCase()
          : "the missing details";
        setStatus("Please check " + label + " and send again.", true);
        firstBad.focus();
        return;
      }

      // Static site: hand the brief to the visitor's mail client rather than a backend.
      var data = new FormData(form);
      var fields = [
        ["name", "Name"],
        ["email", "Email"],
        ["company", "Company"],
        ["interest", "Needs"],
        ["budget", "Budget"],
        ["message", "Message"]
      ];
      var lines = [];
      fields.forEach(function (pair) {
        var value = String(data.get(pair[0]) || "").trim();
        if (value) lines.push(pair[1] + ": " + value);
      });

      var subject = "Project enquiry — " +
        (String(data.get("company") || "").trim() || String(data.get("name") || "").trim() || "new enquiry");

      window.location.href = "mailto:hello@codeinsightlab.com" +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(lines.join("\n"));

      setStatus(
        "Opening your email app with this brief filled in. If nothing opens, send the same details to " +
        "hello@codeinsightlab.com — an engineer replies within one business day.",
        false
      );
    });
  }

  /* ---------- back to top ---------- */

  var backToTop = document.querySelector(".back-to-top");
  if (backToTop) {
    var toggleBackToTop = function () {
      backToTop.classList.toggle("is-visible", window.scrollY > 300);
    };
    window.addEventListener("scroll", toggleBackToTop, { passive: true });
    toggleBackToTop();

    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
