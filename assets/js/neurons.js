(function () {
  var canvas = document.getElementById("neurons");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, nodes = [], pulses = [], LINK = 150;
  var mouse = { x: -9999, y: -9999, active: false };
  var TEAL = [45, 212, 191], VIOLET = [167, 139, 250];

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    LINK = W < 600 ? 110 : 150;
    var target = Math.min(150, Math.max(40, Math.round((W * H) / 9500)));
    while (nodes.length < target) nodes.push(makeNode());
    nodes.length = target;
    nodes.forEach(function (n) { n.x = Math.min(n.x, W); n.y = Math.min(n.y, H); });
  }

  function makeNode() {
    var a = Math.random() * Math.PI * 2, s = 0.08 + Math.random() * 0.22;
    return { x: Math.random() * (W || 1200), y: Math.random() * (H || 800), vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      r: 1.4 + Math.random() * 2.2, glow: 0, refractory: 0, hue: Math.random() < 0.18 ? 1 : 0 };
  }

  function nearest(x, y) {
    var best = null, bd = Infinity;
    for (var i = 0; i < nodes.length; i++) {
      var dx = nodes[i].x - x, dy = nodes[i].y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  var firedCount = 0, countEl = document.getElementById("fire-count"), shown = -1;

  function fire(i, gen) {
    var n = nodes[i];
    if (n.refractory > 0) return;
    n.glow = 1; n.refractory = 60; firedCount++;
    if (gen > 7) return;
    for (var j = 0; j < nodes.length; j++) {
      if (j === i) continue;
      var m = nodes[j], dx = m.x - n.x, dy = m.y - n.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < LINK && m.refractory <= 0 && Math.random() < 0.55) {
        pulses.push({ a: i, b: j, t: 0, speed: 2.2 / Math.max(d, 30), gen: gen + 1 });
      }
    }
  }

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  function step() {
    if (countEl && shown !== firedCount) { shown = firedCount; countEl.textContent = firedCount.toLocaleString(); }
    ctx.clearRect(0, 0, W, H);
    var i, j, n, m, dx, dy, d;
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      if (!reduce) {
        if (mouse.active) {
          dx = mouse.x - n.x; dy = mouse.y - n.y; d = Math.sqrt(dx * dx + dy * dy);
          if (d < 180 && d > 1) { n.vx += (dx / d) * 0.004; n.vy += (dy / d) * 0.004; }
        }
        n.vx *= 0.995; n.vy *= 0.995;
        var sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
        if (sp < 0.06) { n.vx *= 1.05; n.vy *= 1.05; }
        if (sp > 0.6) { n.vx *= 0.9; n.vy *= 0.9; }
        n.x += n.vx; n.y += n.vy;
        if (n.x < -20) n.x = W + 20; if (n.x > W + 20) n.x = -20;
        if (n.y < -20) n.y = H + 20; if (n.y > H + 20) n.y = -20;
      }
      if (n.glow > 0) n.glow *= 0.94;
      if (n.refractory > 0) n.refractory--;
    }
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      for (j = i + 1; j < nodes.length; j++) {
        m = nodes[j]; dx = m.x - n.x; dy = m.y - n.y;
        if (Math.abs(dx) > LINK || Math.abs(dy) > LINK) continue;
        d = Math.sqrt(dx * dx + dy * dy);
        if (d < LINK) {
          var a = (1 - d / LINK) * 0.22 + Math.max(n.glow, m.glow) * 0.35;
          ctx.strokeStyle = rgba(TEAL, a.toFixed(3));
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
        }
      }
      if (mouse.active) {
        dx = mouse.x - n.x; dy = mouse.y - n.y; d = Math.sqrt(dx * dx + dy * dy);
        if (d < 170) {
          ctx.strokeStyle = rgba(VIOLET, ((1 - d / 170) * 0.45).toFixed(3));
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }
    for (i = pulses.length - 1; i >= 0; i--) {
      var p = pulses[i];
      p.t += p.speed * (reduce ? 3 : 1);
      n = nodes[p.a]; m = nodes[p.b];
      if (!n || !m) { pulses.splice(i, 1); continue; }
      if (p.t >= 1) { pulses.splice(i, 1); if (Math.random() < 0.8) fire(p.b, p.gen); continue; }
      var x = n.x + (m.x - n.x) * p.t, y = n.y + (m.y - n.y) * p.t;
      ctx.fillStyle = "rgba(230,255,250,0.95)";
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba(TEAL, 0.25);
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (pulses.length > 900) pulses.splice(0, pulses.length - 900);
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      var c = n.hue ? VIOLET : TEAL;
      if (n.glow > 0.05) {
        ctx.fillStyle = rgba(c, (n.glow * 0.25).toFixed(3));
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 10 * n.glow, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = n.glow > 0.3 ? "rgba(235,255,252,0.95)" : rgba(c, 0.85);
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r + n.glow * 2, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(step);
  }

  function pos(e) {
    var r = canvas.getBoundingClientRect();
    var t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }
  canvas.addEventListener("mousemove", function (e) { var p = pos(e); mouse.x = p.x; mouse.y = p.y; mouse.active = true; });
  canvas.addEventListener("mouseleave", function () { mouse.active = false; });
  canvas.addEventListener("click", function (e) { var p = pos(e); var k = nearest(p.x, p.y); if (k !== null) { nodes[k].refractory = 0; fire(k, 0); } });
  canvas.addEventListener("touchstart", function (e) { var p = pos(e); var k = nearest(p.x, p.y); if (k !== null) { nodes[k].refractory = 0; fire(k, 0); } }, { passive: true });

  window.addEventListener("resize", resize);
  resize();
  if (!reduce) {
    setInterval(function () { if (document.hidden) return; var k = Math.floor(Math.random() * nodes.length); fire(k, 3); }, 2600);
  }
  setTimeout(function () { var k = nearest(W * 0.72, H * 0.45); if (k !== null) fire(k, 0); }, 900);
  requestAnimationFrame(step);
})();
