/**
 * Zero-framework enhancements for the prerendered public landing pages.
 * Kept external (not inline) because the production CSP allows 'self' scripts
 * but forbids inline script attributes. The markup mirrors the React toggles;
 * this file reproduces their visual states and behaviour.
 */
(function () {
  var STORAGE_KEY = "mealtrack:theme";
  var button = document.querySelector("[data-seo-theme]");
  var knob = button && button.querySelector("[data-seo-theme-knob]");
  var sun = button && button.querySelector("[data-seo-theme-sun]");
  var moon = button && button.querySelector("[data-seo-theme-moon]");

  function setClasses(el, add, remove) {
    if (!el) return;
    remove.forEach(function (c) { el.classList.remove(c); });
    add.forEach(function (c) { el.classList.add(c); });
  }

  function apply(theme) {
    var dark = theme === "dark";
    document.documentElement.classList.toggle("dark", dark);

    if (button) {
      var label = dark
        ? button.getAttribute("data-seo-theme-label-light")
        : button.getAttribute("data-seo-theme-label-dark");
      button.setAttribute("aria-pressed", dark ? "true" : "false");
      if (label) button.setAttribute("aria-label", label);
    }

    if (dark) {
      setClasses(knob, ["translate-x-[1.25rem]"], ["translate-x-0"]);
      setClasses(sun, ["rotate-90", "scale-75", "opacity-0"], ["rotate-0", "scale-100", "opacity-100"]);
      setClasses(moon, ["rotate-0", "scale-100", "opacity-100"], ["-rotate-90", "scale-75", "opacity-0"]);
    } else {
      setClasses(knob, ["translate-x-0"], ["translate-x-[1.25rem]"]);
      setClasses(sun, ["rotate-0", "scale-100", "opacity-100"], ["rotate-90", "scale-75", "opacity-0"]);
      setClasses(moon, ["-rotate-90", "scale-75", "opacity-0"], ["rotate-0", "scale-100", "opacity-100"]);
    }
  }

  var saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    /* storage disabled — light theme is the default */
  }
  apply(saved === "dark" ? "dark" : "light");

  if (button) {
    button.addEventListener("click", function () {
      var next = document.documentElement.classList.contains("dark") ? "light" : "dark";
      apply(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {
        /* keep in-memory only */
      }
    });
  }

  /* Header elevation once the page scrolls. */
  var header = document.querySelector("[data-seo-header]");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 16);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Native <details> FAQ: expose state and connect trigger to answer. */
  var faqItems = document.querySelectorAll("[data-seo-faq] details");
  Array.prototype.forEach.call(faqItems, function (details, index) {
    var summary = details.querySelector("summary");
    var answer = details.querySelector("[id^='faq-answer-']");
    if (!summary) return;

    var questionId = "faq-question-" + (index + 1);
    summary.id = questionId;
    summary.setAttribute("aria-expanded", details.open ? "true" : "false");

    if (answer) {
      summary.setAttribute("aria-controls", answer.id);
      answer.setAttribute("aria-labelledby", questionId);
    }

    details.addEventListener("toggle", function () {
      summary.setAttribute("aria-expanded", details.open ? "true" : "false");
    });
  });
})();
