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
    }, { threshold: 0.12 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  // research: school cards
  var schools = $$(".school");
  function openSchool(id, scroll) {
    schools.forEach(function (b) { b.setAttribute("aria-expanded", b.dataset.school === id ? "true" : "false"); });
    $$(".school-panel").forEach(function (p) { p.classList.toggle("active", p.id === id); });
    if (scroll) { var p = document.getElementById(id); if (p) p.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); }
  }
  if (schools.length) {
    schools.forEach(function (b) {
      b.addEventListener("click", function () { openSchool(b.dataset.school, true); history.replaceState(null, "", "#" + b.dataset.school); });
    });
    var h = location.hash.replace("#", "");
    openSchool(schools.some(function (b) { return b.dataset.school === h; }) ? h : schools[0].dataset.school, false);
  }

  // timeline state
  var eras = $$(".era"), curEra = "all", curCat = "all";
  function applyTimeline() {
    eras.forEach(function (e) { e.setAttribute("aria-pressed", e.dataset.era === curEra ? "true" : "false"); });
    $$(".tl-item").forEach(function (it) {
      var okEra = curEra === "all" || it.dataset.era === curEra;
      var okCat = curCat === "all" || (it.dataset.cat || "").split(" ").indexOf(curCat) !== -1;
      it.hidden = !(okEra && okCat);
    });
    $$(".era-label").forEach(function (l) {
      var shown = $$('.tl-item[data-era="' + l.dataset.era + '"]').some(function (it) { return !it.hidden; });
      l.hidden = !shown;
    });
  }
  eras.forEach(function (e) {
    e.addEventListener("click", function () { curEra = e.getAttribute("aria-pressed") === "true" ? "all" : e.dataset.era; applyTimeline(); });
  });

  // filters (projects + timeline categories)
  $$(".filter").forEach(function (group) {
    $$("button", group).forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$("button", group).forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        var v = btn.dataset.value;
        if (group.dataset.timeline) { curCat = v; applyTimeline(); return; }
        $$(group.dataset.target).forEach(function (el) {
          var vals = (el.dataset[group.dataset.attr] || "").split(" ");
          el.hidden = !(v === "all" || vals.indexOf(v) !== -1);
        });
      });
    });
  });
  $$(".tl-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var body = document.getElementById(btn.getAttribute("aria-controls"));
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      body.classList.toggle("open", !open);
    });
  });

  // project modal
  var modal = $("#modal"), modalBody = $("#modal-body"), lastFocus = null;
  function closeModal() {
    if (!modal) return;
    modal.classList.remove("open");
    document.body.classList.remove("no-scroll");
    modalBody.innerHTML = "";
    if (lastFocus) lastFocus.focus();
    history.replaceState(null, "", location.pathname);
  }
  function openModal(id, from) {
    var tpl = document.getElementById("tpl-" + id);
    if (!tpl || !modal) return;
    lastFocus = from || null;
    modalBody.innerHTML = "";
    modalBody.appendChild(tpl.content.cloneNode(true));
    modal.classList.add("open");
    document.body.classList.add("no-scroll");
    $(".modal-close", modal).focus();
    history.replaceState(null, "", "#" + id);
    initAlpha(modalBody);
    initYouTube(modalBody);
  }
  $$(".project").forEach(function (b) { b.addEventListener("click", function () { openModal(b.dataset.project, b); }); });
  if (modal) {
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    $(".modal-close", modal).addEventListener("click", closeModal);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal.classList.contains("open")) closeModal(); });
    var ph = location.hash.replace("#", "");
    if (ph && document.getElementById("tpl-" + ph)) openModal(ph, null);
  }

  // copy buttons
  $$(".copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = b.dataset.copy;
      var done = function () { var t = b.textContent; b.textContent = "Copied"; setTimeout(function () { b.textContent = t; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
    });
  });

  // lite YouTube embeds
  function initYouTube(root) {
    $$(".yt", root).forEach(function (el) {
      if (el.dataset.ready) return; el.dataset.ready = "1";
      el.addEventListener("click", function () {
        var f = document.createElement("iframe");
        f.src = "https://www.youtube-nocookie.com/embed/" + el.dataset.id + "?autoplay=1&rel=0";
        f.title = el.getAttribute("aria-label") || "YouTube video";
        f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
        f.allowFullscreen = true;
        el.innerHTML = ""; el.appendChild(f); el.style.cursor = "default";
      }, { once: true });
    });
  }
  initYouTube(document);

  // alpha-wave illustration
  function initAlpha(root) {
    var box = $(".alpha", root); if (!box) return;
    var c = $("canvas", box), ctx = c.getContext("2d"), mode = "closed", t = 0, amp = 1;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    function size() { var r = c.getBoundingClientRect(); c.width = r.width * dpr; c.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener("resize", size);
    $$(".toggle button", box).forEach(function (b) {
      b.addEventListener("click", function () {
        mode = b.dataset.mode;
        $$(".toggle button", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      });
    });
    var seed = []; for (var i = 0; i < 400; i++) seed.push(Math.random() - 0.5);
    function draw() {
      if (!document.body.contains(c)) return;
      var w = c.width / dpr, h = c.height / dpr, target = mode === "closed" ? 1 : 0.28;
      amp += (target - amp) * 0.05; t += reduce ? 0 : 0.016;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(148,163,184,.15)"; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
      ctx.strokeStyle = "#2dd4bf"; ctx.lineWidth = 1.6; ctx.beginPath();
      for (var x = 0; x <= w; x += 2) {
        var sec = x / w * 2 + t, env = 0.75 + 0.25 * Math.sin(sec * 1.7);
        var noise = seed[Math.floor(x / 2) % seed.length] * 0.25 + Math.sin(sec * 2 * Math.PI * 23) * 0.08;
        var y = h / 2 - (Math.sin(sec * 2 * Math.PI * 10) * amp * env + noise * (1.2 - amp * 0.5)) * (h * 0.36);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      requestAnimationFrame(draw);
    }
    draw();
  }
})();
