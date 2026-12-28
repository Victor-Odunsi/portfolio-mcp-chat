/* Gold particle field with cursor interaction.
   2D canvas rather than WebGL: a few hundred additive points do not justify
   a 3D dependency. See DESIGN.md. */

(function () {
  'use strict';

  var canvas = document.getElementById('field');
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext('2d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var GOLD = [217, 179, 108];
  var BRIGHT = [240, 212, 147];

  var PULL_RADIUS = 150;   // cursor influence
  var LINK_RADIUS = 96;    // constellation links, cursor-local only
  var MAX_PARTICLES = 300;

  var particles = [];
  var w = 0, h = 0, dpr = 1;
  var pointer = { x: -9999, y: -9999, active: false };
  var running = false;
  var frame = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function seed() {
    var target = Math.min(MAX_PARTICLES, Math.max(60, Math.round((w * h) / 7000)));
    particles = [];
    for (var i = 0; i < target; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.5 + 0.45,
        a: Math.random() * 0.45 + 0.25,
        vx: (Math.random() - 0.5) * 0.14,
        vy: (Math.random() - 0.5) * 0.14,
        phase: Math.random() * Math.PI * 2,
        tw: Math.random() * 0.6 + 0.35
      });
    }
  }

  function rgba(c, alpha) {
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')';
  }

  function mix(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    var lit = [];
    var t = frame * 0.01;

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];

      var px = p.x;
      var py = p.y;
      var alpha = p.a;
      var radius = p.r;
      var tint = 0;

      if (pointer.active) {
        var dx = pointer.x - p.x;
        var dy = pointer.y - p.y;
        var d2 = dx * dx + dy * dy;

        if (d2 < PULL_RADIUS * PULL_RADIUS) {
          var d = Math.sqrt(d2) || 1;
          var f = 1 - d / PULL_RADIUS;
          // Offset at render time, not a mutation, so the field springs back
          // instead of permanently clumping around the cursor.
          px += (dx / d) * f * 16;
          py += (dy / d) * f * 16;
          alpha += f * 0.55;
          radius += f * 1.2;
          tint = f;
          lit.push({ x: px, y: py, f: f });
        }
      }

      if (!reduced) {
        alpha *= 0.72 + 0.28 * Math.sin(t * p.tw + p.phase);
      }

      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = rgba(mix(GOLD, BRIGHT, tint), Math.min(alpha, 0.95));
      ctx.fill();
    }

    // Links only between particles already under the cursor's influence, so a
    // constellation forms there and nowhere else.
    if (lit.length > 1) {
      ctx.lineWidth = 0.6;
      for (var a = 0; a < lit.length; a++) {
        for (var b = a + 1; b < lit.length; b++) {
          var lx = lit[a].x - lit[b].x;
          var ly = lit[a].y - lit[b].y;
          var ld = Math.sqrt(lx * lx + ly * ly);
          if (ld < LINK_RADIUS) {
            var strength = (1 - ld / LINK_RADIUS) * Math.min(lit[a].f, lit[b].f);
            ctx.strokeStyle = rgba(GOLD, strength * 0.5);
            ctx.beginPath();
            ctx.moveTo(lit[a].x, lit[a].y);
            ctx.lineTo(lit[b].x, lit[b].y);
            ctx.stroke();
          }
        }
      }
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  function step() {
    if (!running) return;
    frame++;

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -10) p.x = w + 10;
      else if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10;
      else if (p.y > h + 10) p.y = -10;
    }

    draw();
    requestAnimationFrame(step);
  }

  function start() {
    if (running || reduced) return;
    running = true;
    requestAnimationFrame(step);
  }

  function stop() { running = false; }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resize();
      if (reduced) draw();
    }, 160);
  });

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
    if (reduced) draw();
  }, { passive: true });

  window.addEventListener('pointerleave', function () {
    pointer.active = false;
    if (reduced) draw();
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });

  resize();
  if (reduced) draw();
  else start();
})();

/* Cursor glow, trailing slightly behind the pointer. */
(function () {
  'use strict';

  var glow = document.getElementById('glow');
  if (!glow || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  var current = { x: target.x, y: target.y };
  var ticking = false;

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    target.x = e.clientX;
    target.y = e.clientY;
    glow.style.opacity = '1';
    if (!ticking) { ticking = true; requestAnimationFrame(follow); }
  }, { passive: true });

  window.addEventListener('pointerleave', function () {
    glow.style.opacity = '0';
  }, { passive: true });

  function follow() {
    current.x += (target.x - current.x) * 0.12;
    current.y += (target.y - current.y) * 0.12;
    glow.style.transform = 'translate3d(' + current.x + 'px,' + current.y + 'px,0)';

    if (Math.abs(target.x - current.x) > 0.5 || Math.abs(target.y - current.y) > 0.5) {
      requestAnimationFrame(follow);
    } else {
      ticking = false;
    }
  }
})();
