/* ==========================================================================
   Allen Anant Thomas - Creator Media Kit Interactions
   Clean vanilla JS for Style D media kit: live clock, copy email, section spy,
   58-reel slideshow + grid toggle + filters + video lightbox + PDF catalog.
   ========================================================================== */

(function () {
  "use strict";

  const EMAIL = "allenthomas@thegrowthengine.net";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initClock() {
    const clockEl = document.getElementById("delhi-clock");
    if (!clockEl) return;

    const update = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
          timeZone: "Asia/Kolkata",
        }).format(new Date());
        clockEl.textContent = formatted + " IST";
      } catch (_err) {
        clockEl.textContent = "IST (UTC+5:30)";
      }
    };

    update();
    window.setInterval(update, 15000);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_err) {
      // Fallback below
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_err) {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  function initCopyButtons() {
    const buttons = document.querySelectorAll("[data-copy-email]");
    buttons.forEach((btn) => {
      const labelEl = btn.querySelector("[data-copy-label]") || btn;
      const defaultLabel = labelEl.textContent;
      let timer = null;

      btn.addEventListener("click", async () => {
        const ok = await copyText(EMAIL);
        if (!ok) return;
        labelEl.textContent = "Copied";
        btn.setAttribute("data-copied", "true");
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          labelEl.textContent = defaultLabel;
          btn.removeAttribute("data-copied");
        }, 2000);
      });
    });
  }

  function initNavbar() {
    const links = Array.from(document.querySelectorAll(".nav-link"));
    const mobileLinks = Array.from(document.querySelectorAll(".mobile-nav-link"));
    const toggle = document.getElementById("nav-toggle");
    const mobileMenu = document.getElementById("mobile-menu");

    function setActive(href) {
      links.forEach((el) => {
        const match = el.getAttribute("href") === href;
        el.classList.toggle("is-active", match);
        if (match) {
          el.setAttribute("aria-current", "page");
        } else {
          el.removeAttribute("aria-current");
        }
      });
    }

    const sections = links
      .map((el) => el.getAttribute("href"))
      .filter((h) => h && h.startsWith("#"))
      .map((h) => document.getElementById(h.slice(1)))
      .filter(Boolean);

    if ("IntersectionObserver" in window && sections.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]) {
            setActive("#" + visible[0].target.id);
          }
        },
        { rootMargin: "-25% 0px -60% 0px", threshold: 0 }
      );
      sections.forEach((sec) => observer.observe(sec));
    }

    if (links[0]) setActive(links[0].getAttribute("href"));

    if (toggle && mobileMenu) {
      toggle.addEventListener("click", () => {
        const isHidden = mobileMenu.hidden;
        mobileMenu.hidden = !isHidden;
        toggle.setAttribute("aria-expanded", String(isHidden));
      });
      mobileLinks.forEach((el) => {
        el.addEventListener("click", () => {
          mobileMenu.hidden = true;
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  function initReelsArchive() {
    const allReels = Array.isArray(window.ALLEN_REELS) ? window.ALLEN_REELS.slice() : [];
    if (allReels.length === 0) return;

    const newestFirst = allReels.slice().sort((a, b) => b.day - a.day);

    const track = document.getElementById("carousel-track");
    const prevBtn = document.getElementById("carousel-prev");
    const nextBtn = document.getElementById("carousel-next");
    const counterEl = document.getElementById("carousel-counter");
    const progressWrap = document.getElementById("carousel-progress-wrap");
    const progressBar = document.getElementById("carousel-progress-bar");
    const navControls = document.getElementById("carousel-nav");
    const filterBtns = Array.from(document.querySelectorAll("[data-filter]"));
    const viewBtns = Array.from(document.querySelectorAll("[data-archive-view]"));
    const printGrid = document.getElementById("print-archive-grid");

    let activeFilter = "all";
    let activeView = "carousel";
    let currentList = newestFirst.slice();

    function escapeHtml(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function pad2(n) {
      return n < 10 ? "0" + n : String(n);
    }

    function getFilteredList(filterKey) {
      if (filterKey === "top") {
        return newestFirst
          .filter((r) => r.viewsBadge)
          .sort((a, b) => (b.sortViews || 0) - (a.sortViews || 0));
      }
      if (filterKey === "claude" || filterKey === "video" || filterKey === "agents") {
        return newestFirst.filter((r) => r.category === filterKey);
      }
      return newestFirst.slice();
    }

    function updateCarouselUI() {
      if (!track) return;
      const total = currentList.length;
      if (activeView === "grid") {
        if (counterEl) counterEl.textContent = total + " reels";
        return;
      }
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const scrollLeft = track.scrollLeft;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollLeft / maxScroll)) : 1;
      const cardEl = track.querySelector(".slide-card");
      const step = cardEl ? cardEl.getBoundingClientRect().width + 14 : 226;
      const currentIdx = Math.min(total, Math.max(1, Math.round(scrollLeft / step) + 1));

      if (counterEl) {
        counterEl.textContent = pad2(currentIdx) + " / " + pad2(total);
      }
      if (progressBar) {
        const minW = Math.max(10, Math.round((100 / Math.max(1, total)) * 4));
        const pct = maxScroll > 0 ? minW + ratio * (100 - minW) : 100;
        progressBar.style.width = pct.toFixed(1) + "%";
      }
      if (prevBtn) prevBtn.disabled = scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = maxScroll <= 4 || scrollLeft >= maxScroll - 4;
    }

    function renderTrack() {
      if (!track) return;
      currentList = getFilteredList(activeFilter);
      track.innerHTML = currentList
        .map((r, idx) => {
          const href = r.igUrl || r.ytUrl || "#";
          const platformTag = r.igUrl && r.ytUrl ? "IG + YT" : (r.igUrl ? "IG REEL" : "YT SHORT");
          const rightTag = r.viewsBadge
            ? '<span class="slide-views pixel">' + escapeHtml(r.viewsBadge) + "</span>"
            : '<span class="slide-plat pixel">' + platformTag + "</span>";
          return (
            '<a class="slide-card" href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" data-slide-idx="' + idx + '" data-day="' + r.day + '">' +
              '<div class="slide-thumb">' +
                '<img src="' + escapeHtml(r.cover) + '" alt="Cover for Day ' + pad2(r.day) + ": " + escapeHtml(r.title) + '" width="360" height="640" loading="lazy" decoding="async" />' +
                '<span class="slide-play-cue" aria-hidden="true">' +
                  '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4" /></svg>' +
                "</span>" +
              "</div>" +
              '<div class="slide-meta-bar">' +
                '<span class="slide-day-tag pixel">DAY ' + pad2(r.day) + "</span>" +
                rightTag +
              "</div>" +
              '<div class="slide-body">' +
                '<h4 class="slide-title">' + escapeHtml(r.title) + "</h4>" +
                '<div class="slide-foot">' +
                  "<span>" + escapeHtml(r.date) + "</span>" +
                  '<span class="slide-cta">Play</span>' +
                "</div>" +
              "</div>" +
            "</a>"
          );
        })
        .join("");

      track.scrollLeft = 0;
      window.requestAnimationFrame(updateCarouselUI);
    }

    function renderPrintGrid() {
      if (!printGrid) return;
      printGrid.innerHTML = newestFirst
        .map((r) => {
          const href = r.ytUrl || r.igUrl || "#";
          const viewsSpan = r.viewsBadge
            ? '<span class="print-reel-views">' + escapeHtml(r.viewsBadge) + "</span>"
            : "<span>" + escapeHtml(r.date) + "</span>";
          const platformLabel = r.ytUrl ? "YouTube Short" : "Instagram Reel";
          return (
            '<a class="print-reel-tile" href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' +
              '<div class="print-reel-img-wrap">' +
                '<img src="' + escapeHtml(r.cover) + '" alt="Day ' + pad2(r.day) + " " + escapeHtml(r.title) + '" width="360" height="640" loading="lazy" decoding="async" />' +
              "</div>" +
              '<div class="print-reel-meta">' +
                "<span>D" + pad2(r.day) + "</span>" +
                viewsSpan +
              "</div>" +
              '<div class="print-reel-title">' + escapeHtml(r.title) + "</div>" +
              '<div class="print-reel-sub">' + platformLabel + " &#8599;</div>" +
            "</a>"
          );
        })
        .join("");
    }

    window.addEventListener("beforeprint", () => {
      if (!printGrid) return;
      printGrid.querySelectorAll("img").forEach((img) => {
        img.loading = "eager";
      });
    });

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.getAttribute("data-filter") || "all";
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });
        renderTrack();
      });
    });

    viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeView = btn.getAttribute("data-archive-view") || "carousel";
        viewBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        if (track) track.classList.toggle("is-grid", activeView === "grid");
        if (progressWrap) progressWrap.style.display = activeView === "grid" ? "none" : "";
        if (navControls) navControls.style.display = activeView === "grid" ? "none" : "";
        updateCarouselUI();
      });
    });

    function scrollCarousel(dir) {
      if (!track) return;
      const cardEl = track.querySelector(".slide-card");
      const cardW = cardEl ? cardEl.getBoundingClientRect().width + 14 : 226;
      const visibleCards = Math.max(1, Math.floor(track.clientWidth / cardW));
      const delta = Math.max(1, visibleCards - 1) * cardW * dir;
      track.scrollBy({ left: delta, behavior: reducedMotion ? "auto" : "smooth" });
    }

    if (prevBtn) prevBtn.addEventListener("click", () => scrollCarousel(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => scrollCarousel(1));
    if (track) {
      track.addEventListener("scroll", updateCarouselUI, { passive: true });
      window.addEventListener("resize", updateCarouselUI);
    }

    /* ----- Video Lightbox Modal ----- */
    const backdrop = document.getElementById("reel-lightbox");
    const closeBtn = document.getElementById("lb-close");
    const sourceBar = document.getElementById("lb-source-bar");
    const srcBtns = Array.from(document.querySelectorAll("[data-lb-source]"));
    const posterImg = document.getElementById("lb-poster");
    const embedSlot = document.getElementById("lb-embed-slot");
    const dayEl = document.getElementById("lb-day");
    const dateEl = document.getElementById("lb-date");
    const viewsEl = document.getElementById("lb-views");
    const titleEl = document.getElementById("lb-title");
    const descEl = document.getElementById("lb-desc");
    const igLink = document.getElementById("lb-ig-link");
    const ytLink = document.getElementById("lb-yt-link");
    const lbPrev = document.getElementById("lb-prev");
    const lbNext = document.getElementById("lb-next");
    const lbIndex = document.getElementById("lb-index");

    let lbList = newestFirst.slice();
    let lbPos = 0;
    let lbSource = "ig";
    let lastTriggerEl = null;

    function mountEmbed(reel, mode) {
      if (!embedSlot) return;
      embedSlot.innerHTML = "";
      const iframe = document.createElement("iframe");
      iframe.setAttribute("allowfullscreen", "");
      iframe.setAttribute("loading", "eager");
      iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      iframe.title = reel.title;

      if (mode === "yt" && reel.ytId) {
        iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(reel.ytId) + "?autoplay=1&rel=0&playsinline=1";
        iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
      } else if (reel.igCode) {
        iframe.src = "https://www.instagram.com/reel/" + encodeURIComponent(reel.igCode) + "/embed/";
        iframe.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share");
      } else if (reel.ytId) {
        iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(reel.ytId) + "?autoplay=1&rel=0&playsinline=1";
        iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
      }
      embedSlot.appendChild(iframe);
    }

    function renderLightbox() {
      const reel = lbList[lbPos];
      if (!reel || !backdrop) return;

      if (posterImg) {
        posterImg.src = reel.cover;
        posterImg.alt = reel.title;
      }
      if (dayEl) dayEl.textContent = "DAY " + pad2(reel.day);
      if (dateEl) dateEl.textContent = reel.date;
      if (viewsEl) {
        if (reel.viewsBadge) {
          viewsEl.textContent = reel.viewsBadge;
          viewsEl.hidden = false;
        } else {
          viewsEl.hidden = true;
        }
      }
      if (titleEl) titleEl.textContent = reel.title;
      if (descEl) descEl.textContent = reel.desc;
      if (lbIndex) lbIndex.textContent = pad2(lbPos + 1) + " / " + pad2(lbList.length);

      if (igLink) {
        if (reel.igUrl) {
          igLink.href = reel.igUrl;
          igLink.hidden = false;
        } else {
          igLink.hidden = true;
        }
      }
      if (ytLink) {
        if (reel.ytUrl) {
          ytLink.href = reel.ytUrl;
          ytLink.hidden = false;
        } else {
          ytLink.hidden = true;
        }
      }

      if (lbSource === "ig" && !reel.igCode) lbSource = "yt";
      if (lbSource === "yt" && !reel.ytId) lbSource = "ig";

      if (sourceBar) {
        const igBtn = sourceBar.querySelector('[data-lb-source="ig"]');
        const ytBtn = sourceBar.querySelector('[data-lb-source="yt"]');
        if (igBtn) igBtn.hidden = !reel.igCode;
        if (ytBtn) ytBtn.hidden = !reel.ytId;
        srcBtns.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-lb-source") === lbSource));
      }

      mountEmbed(reel, lbSource);
    }

    function openLightbox(list, index, triggerEl) {
      if (!backdrop) return;
      lastTriggerEl = triggerEl || null;
      lbList = list;
      lbPos = Math.max(0, Math.min(list.length - 1, index));
      lbSource = list[lbPos] && list[lbPos].ytId ? "yt" : "ig";
      backdrop.hidden = false;
      document.body.style.overflow = "hidden";
      renderLightbox();
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      if (!backdrop || backdrop.hidden) return;
      backdrop.hidden = true;
      document.body.style.overflow = "";
      if (embedSlot) embedSlot.innerHTML = "";
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        lastTriggerEl.focus();
      }
    }

    srcBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSrc = btn.getAttribute("data-lb-source");
        if (!nextSrc || nextSrc === lbSource) return;
        lbSource = nextSrc;
        srcBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        const reel = lbList[lbPos];
        if (reel) mountEmbed(reel, lbSource);
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeLightbox();
      });
    }
    if (lbPrev) {
      lbPrev.addEventListener("click", () => {
        lbPos = (lbPos - 1 + lbList.length) % lbList.length;
        renderLightbox();
      });
    }
    if (lbNext) {
      lbNext.addEventListener("click", () => {
        lbPos = (lbPos + 1) % lbList.length;
        renderLightbox();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (!backdrop || backdrop.hidden) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") {
        lbPos = (lbPos - 1 + lbList.length) % lbList.length;
        renderLightbox();
      } else if (e.key === "ArrowRight") {
        lbPos = (lbPos + 1) % lbList.length;
        renderLightbox();
      }
    });

    if (track) {
      track.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const card = e.target.closest(".slide-card");
        if (!card) return;
        e.preventDefault();
        const idx = parseInt(card.getAttribute("data-slide-idx") || "0", 10);
        openLightbox(currentList, isNaN(idx) ? 0 : idx, card);
      });
    }

    document.querySelectorAll("[data-open-day]").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const dayNum = parseInt(card.getAttribute("data-open-day") || "0", 10);
        const idx = newestFirst.findIndex((r) => r.day === dayNum);
        if (idx === -1) return;
        e.preventDefault();
        openLightbox(newestFirst, idx, card);
      });
    });

    renderTrack();
    renderPrintGrid();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initClock();
    initCopyButtons();
    initNavbar();
    initReelsArchive();
  });
})();
