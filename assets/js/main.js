(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // mobile nav
  var toggle = $(".nav-toggle"), links = $(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // reveal on scroll
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  // project dropdowns: open the one named in the address, and keep the address in step
  function openFromHash() {
    var id = location.hash.replace("#", "");
    var d = id && document.getElementById(id);
    if (d && d.tagName === "DETAILS") { d.open = true; d.scrollIntoView({ block: "start" }); }
  }
  openFromHash();
  window.addEventListener("hashchange", openFromHash);
  $$("details.proj").forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) history.replaceState(null, "", "#" + d.id);
      else if (location.hash === "#" + d.id) history.replaceState(null, "", location.pathname);
    });
  });

  // copy buttons
  $$("button.copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = b.dataset.copy;
      var done = function () { var t = b.textContent; b.textContent = "Copied"; setTimeout(function () { b.textContent = t; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
    });
  });

  // YouTube: load the player only on click
  $$(".yt").forEach(function (el) {
    el.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + el.dataset.id + "?autoplay=1&rel=0";
      f.title = el.getAttribute("aria-label") || "YouTube video";
      f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      el.innerHTML = ""; el.appendChild(f); el.style.cursor = "default";
    }, { once: true });
  });
  // photo viewer
  var lb = $("#lightbox"), shots = $$(".gallery .ph");
  if (lb && shots.length) {
    var img = $("img", lb), cap = $("figcaption", lb), cur = 0, last = null;
    var show = function (i) {
      cur = (i + shots.length) % shots.length;
      var a = shots[cur], t = $("img", a);
      img.src = a.getAttribute("href"); img.alt = t.alt;
      cap.textContent = (cur + 1) + " / " + shots.length;
    };
    var open = function (i) { last = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lb-close", lb).focus(); };
    var close = function () { lb.hidden = true; document.body.style.overflow = ""; img.src = ""; if (last) last.focus(); };
    shots.forEach(function (a, i) { a.addEventListener("click", function (e) { e.preventDefault(); open(i); }); });
    $(".lb-close", lb).addEventListener("click", close);
    $(".lb-prev", lb).addEventListener("click", function () { show(cur - 1); });
    $(".lb-next", lb).addEventListener("click", function () { show(cur + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "FIGURE") close(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(cur - 1);
      else if (e.key === "ArrowRight") show(cur + 1);
    });
    var x0 = null;
    lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
    });
  }
})();
