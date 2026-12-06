(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var staticNav = document.body.getAttribute("data-static-nav") === "true";

  /* ---------- scroll, progress, to top ---------- */
  var nav = document.getElementById("nav");
  var progressEl = document.getElementById("progress");
  var toTop = document.getElementById("toTop");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));
  var watched = ["about", "work", "companies", "process", "contact"]
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  function markActive(id) {
    if ((window.scrollY || document.documentElement.scrollTop) < 160) {
      navLinks.forEach(function (a) { a.classList.remove("active"); });
      return;
    }
    navLinks.forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("href") === "#" + id);
    });
  }

  function onScroll() {
    var st = window.scrollY || document.documentElement.scrollTop;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressEl) progressEl.style.width = (max > 0 ? (st / max) * 100 : 0) + "%";
    if (nav) nav.classList.toggle("scrolled", st > 20);
    if (toTop) toTop.classList.toggle("show", st > 600);

    if (staticNav) return;
    if (max > 0 && st >= max - 4) {
      navLinks.forEach(function (a) {
        a.classList.toggle("active", a.getAttribute("href") === "#contact");
      });
    } else if (st < 160) {
      navLinks.forEach(function (a) { a.classList.remove("active"); });
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
  }

  /* ---------- mobile menu ---------- */
  var menuBtn = document.getElementById("menuBtn");
  var mobileMenu = document.getElementById("mobileMenu");

  function setMenu(open) {
    if (!mobileMenu || !menuBtn) return;
    mobileMenu.classList.toggle("open", open);
    mobileMenu.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("menu-open", open);
    var use = menuBtn.querySelector("use");
    if (use) use.setAttribute("href", open ? "#i-close" : "#i-menu");
  }

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      setMenu(!mobileMenu.classList.contains("open"));
    });
    mobileMenu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }

  /* ---------- reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- active nav on the one-pager ---------- */
  if (!staticNav && "IntersectionObserver" in window && watched.length) {
    var navIO = new IntersectionObserver(function (entries) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY >= max - 4) { markActive("contact"); return; }
      entries.forEach(function (entry) {
        if (entry.isIntersecting) markActive(entry.target.id);
      });
    }, { rootMargin: "-42% 0px -54% 0px", threshold: 0 });
    watched.forEach(function (s) { navIO.observe(s); });
  }

  /* ---------- typed role ---------- */
  var typedEl = document.getElementById("typed");
  var phrases = ["identity and access", "application logic", "api access control", "account takeover"];

  if (typedEl) {
    if (reduced) {
      typedEl.textContent = phrases[0];
    } else {
      var pi = 0, ci = 0, deleting = false;
      (function typeLoop() {
        var word = phrases[pi];
        if (!deleting) {
          ci++;
          typedEl.textContent = word.slice(0, ci);
          if (ci === word.length) { deleting = true; window.setTimeout(typeLoop, 1500); return; }
          window.setTimeout(typeLoop, 60 + Math.random() * 45);
        } else {
          ci--;
          typedEl.textContent = word.slice(0, ci);
          if (ci === 0) {
            deleting = false;
            pi = (pi + 1) % phrases.length;
            window.setTimeout(typeLoop, 280);
            return;
          }
          window.setTimeout(typeLoop, 26);
        }
      })();
    }
  }

  /* ---------- local clock ---------- */
  var clockEl = document.getElementById("clock");
  function pad(n) { return String(n).padStart(2, "0"); }
  if (clockEl) {
    var tick = function () {
      var now = new Date();
      clockEl.textContent = pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
    };
    tick();
    window.setInterval(tick, 1000);
  }

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- contact tile spotlight ---------- */
  document.querySelectorAll(".contact-tile").forEach(function (tile) {
    tile.addEventListener("pointermove", function (e) {
      var r = tile.getBoundingClientRect();
      tile.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
      tile.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
    });
  });

  /* ---------- cursor glow ---------- */
  var glow = document.getElementById("cursorGlow");
  if (glow && !reduced && window.matchMedia("(pointer: fine)").matches) {
    var gx = 50, gy = 50, tgx = 50, tgy = 50, glowRaf = 0;
    document.body.classList.add("has-pointer");

    function glowLoop() {
      gx += (tgx - gx) * 0.14;
      gy += (tgy - gy) * 0.14;
      glow.style.setProperty("--gx", gx.toFixed(2) + "%");
      glow.style.setProperty("--gy", gy.toFixed(2) + "%");
      if (Math.abs(tgx - gx) > 0.15 || Math.abs(tgy - gy) > 0.15) {
        glowRaf = requestAnimationFrame(glowLoop);
      } else {
        glowRaf = 0;
      }
    }

    window.addEventListener("pointermove", function (e) {
      tgx = (e.clientX / window.innerWidth) * 100;
      tgy = (e.clientY / window.innerHeight) * 100;
      if (!glowRaf) glowRaf = requestAnimationFrame(glowLoop);
    }, { passive: true });

    glowLoop();
  }

  /* ---------- matrix rain ---------- */
  var canvas = document.getElementById("rain");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var dpr = 1, w = 0, hgt = 0, cols = 0, drops = [], fontSize = 16;
  var glyphs = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワ0123456789ABCDEF#$%&*+=<>/?";
  var lastFrame = 0, raf = 0;

  function sizeRain() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    hgt = canvas.clientHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(hgt * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fontSize = w < 640 ? 13 : 16;
    cols = Math.ceil(w / fontSize);
    drops = [];
    for (var i = 0; i < cols; i++) drops[i] = Math.random() * -40;
    ctx.fillStyle = "#060708";
    ctx.fillRect(0, 0, w, hgt);
  }

  function drawRain(ts) {
    if (!lastFrame) lastFrame = ts;
    if (ts - lastFrame < 55) { raf = requestAnimationFrame(drawRain); return; }
    lastFrame = ts;

    ctx.fillStyle = "rgba(6, 7, 8, 0.12)";
    ctx.fillRect(0, 0, w, hgt);
    ctx.font = fontSize + "px monospace";

    for (var i = 0; i < cols; i++) {
      var ch = glyphs.charAt(Math.floor(Math.random() * glyphs.length));
      var x = i * fontSize;
      var y = drops[i] * fontSize;
      ctx.fillStyle = "rgba(198, 255, 0, 0.7)";
      ctx.fillText(ch, x, y);
      ctx.fillStyle = "rgba(198, 255, 0, 0.18)";
      ctx.fillText(glyphs.charAt(Math.floor(Math.random() * glyphs.length)), x, y - fontSize);
      if (y > hgt && Math.random() > 0.975) drops[i] = 0;
      drops[i] += 1;
    }
    raf = requestAnimationFrame(drawRain);
  }

  function initRain() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    sizeRain();
    if (reduced) {
      ctx.fillStyle = "rgba(198, 255, 0, 0.3)";
      ctx.font = fontSize + "px monospace";
      for (var i = 0; i < cols; i += 2) {
        ctx.fillText(glyphs.charAt(i % glyphs.length), i * fontSize, Math.random() * hgt);
      }
    } else {
      lastFrame = 0;
      raf = requestAnimationFrame(drawRain);
    }
  }

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(initRain, 180);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    } else if (!reduced) {
      lastFrame = 0;
      raf = requestAnimationFrame(drawRain);
    }
  });

  initRain();
})();
