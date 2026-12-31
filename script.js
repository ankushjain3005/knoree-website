(() => {
  const SYLLABLES = {
    kno: {
      index: "01 / 03",
      word: "Knowledge",
      desc: "Turning raw signals, data, and first-principles mathematics into clear, durable decisions."
    },
    re: {
      index: "02 / 03",
      word: "Research",
      desc: "Testing bold hypotheses against reality, stress-testing edge cases, and keeping only what holds up."
    },
    e: {
      index: "03 / 03",
      word: "Engineering",
      desc: "Shipping resilient software, autonomous systems, and market infrastructure that perform under pressure."
    }
  };

  const buttons = Array.from(document.querySelectorAll(".syllable"));
  const panelIndex = document.getElementById("panel-index");
  const panelWord = document.getElementById("panel-word");
  const panelDesc = document.getElementById("panel-desc");

  function selectSyllable(key) {
    const data = SYLLABLES[key];
    if (!data) return;

    buttons.forEach((btn) => {
      const active = btn.dataset.key === key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (panelIndex) panelIndex.textContent = data.index;
    if (panelWord) panelWord.textContent = data.word;
    if (panelDesc) {
      panelDesc.style.opacity = "0";
      window.setTimeout(() => {
        panelDesc.textContent = data.desc;
        panelDesc.style.opacity = "1";
      }, 90);
    }
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => selectSyllable(btn.dataset.key));
    btn.addEventListener("mouseenter", () => selectSyllable(btn.dataset.key));
  });

  // Nav Solutions dropdown (click / touch / Escape / outside-click)
  const dropdowns = Array.from(document.querySelectorAll("[data-dropdown]"));
  dropdowns.forEach((dropdown) => {
    const trigger = dropdown.querySelector(".nav-dropdown-trigger");
    if (!trigger) return;

    const setOpen = (open) => {
      dropdown.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", String(open));
    };

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !dropdown.classList.contains("is-open");
      dropdowns.forEach((other) => {
        if (other !== dropdown) {
          other.classList.remove("is-open");
          const otherTrigger = other.querySelector(".nav-dropdown-trigger");
          if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
        }
      });
      setOpen(willOpen);
    });

    dropdown.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.focus();
      }
    });
  });

  document.addEventListener("click", (e) => {
    dropdowns.forEach((dropdown) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove("is-open");
        const trigger = dropdown.querySelector(".nav-dropdown-trigger");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
      }
    });
  });

  // Industry switcher (Vision page)
  const INDUSTRIES = {
    manufacturing: {
      index: "01 / 07",
      title: "Manufacturing",
      summary: "Keep shop floors safer, spot bottlenecks early, and maintain continuous compliance without manual audits.",
      outcome: "Fewer safety incidents and faster root-cause review across shifts",
      usecases: [
        "PPE compliance monitoring for helmets, vests, gloves, and safety zones",
        "Restricted machinery-zone intrusion alerts when guards or lines are active",
        "Line downtime, unplanned stoppage, and cycle-time bottleneck detection",
        "Spill, smoke, and early fire-hazard alerts before escalation"
      ]
    },
    warehousing: {
      index: "02 / 07",
      title: "Warehousing",
      summary: "Improve dock throughput, reduce blind spots between forklifts and pedestrians, and verify shipments visually.",
      outcome: "Faster dock turnaround and verifiable chain-of-custody clips",
      usecases: [
        "Forklift near-miss detection and pedestrian walkway alerts",
        "Loading bay occupancy, dwell-time, and truck turnaround tracking",
        "Parcel handling anomalies, damaged-box flags, and mis-sort checks",
        "After-hours perimeter intrusion and unscheduled dock-door openings"
      ]
    },
    retail: {
      index: "03 / 07",
      title: "Retail",
      summary: "Turn overhead store feeds into live queue intelligence, cleaner aisles, and stronger loss prevention.",
      outcome: "Shorter checkout waits and lower shrinkage across store locations",
      usecases: [
        "Live footfall counting, entry-exit trends, and dwell-area heatmaps",
        "Checkout queue-length monitoring with instant staff-rebalance alerts",
        "Empty-shelf and aisle spill alerts for faster floor recovery",
        "Suspicious loitering, tailgating, and cash-counter exception flags"
      ]
    },
    construction: {
      index: "04 / 07",
      title: "Construction",
      summary: "Monitor active job sites remotely for safety compliance, heavy equipment utilization, and progress tracking.",
      outcome: "Tighter site safety governance and lower equipment idle cost",
      usecases: [
        "Hard-hat, harness, and high-visibility vest detection in active zones",
        "Heavy machinery idling, movement logging, and crane-zone exclusion alerts",
        "Unauthorized entry alerts outside shift hours across open perimeters",
        "Automated daily site-progress snapshots and milestone timelapses"
      ]
    },
    healthcare: {
      index: "05 / 07",
      title: "Healthcare & Campuses",
      summary: "Protect patients, students, and staff with privacy-first alerting that reduces response time during critical events.",
      outcome: "Faster incident response while keeping video strictly on-premise",
      usecases: [
        "Slip, fall, and sudden-collapse alerts in corridors and common areas",
        "Crowd density and emergency-exit obstruction monitoring",
        "Unattended baggage or restricted-wing access notifications",
        "Visitor flow and gate-entry logging across large multi-building campuses"
      ]
    },
    parking: {
      index: "06 / 07",
      title: "Parking & Smart Cities",
      summary: "Automate vehicle flow, spot occupancy, and roadway anomaly detection using existing pole and gate cameras.",
      outcome: "Smoother traffic flow and instant alerting for blocked lanes or incidents",
      usecases: [
        "Automatic number plate recognition (ANPR) and gate-log indexing",
        "Real-time parking-bay occupancy and illegally parked vehicle flags",
        "Wrong-way driving, stalled vehicle, and sudden congestion alerts",
        "Perimeter breach, illegal dumping, and street-lighting outage detection"
      ]
    },
    jewellery: {
      index: "07 / 07",
      title: "Jewellery Showrooms",
      summary: "JewelGuard AI catches subtle counter theft, swaps, and after-hours intrusion on your existing showroom CCTV — with zero false alarms during normal browsing.",
      outcome: "Instant photo alerts in ~2 seconds and 10-second session lookup instead of 6+ hours of DVR scrubbing",
      usecases: [
        "Counter concealment, palming, and staff-side showcase reach detection",
        "Zero-false-alarm tray custody tracking — normal inspection never alerts",
        "24/7 after-hours intrusion monitoring with critical WhatsApp/Telegram alerts",
        "VIP arrival notifications and >90s unattended customer rescue alerts"
      ]
    }
  };

  const industryTabs = Array.from(document.querySelectorAll(".industry-tab"));
  const industryPanel = document.getElementById("industry-panel");
  const industryIndex = document.getElementById("industry-index");
  const industryTitle = document.getElementById("industry-title");
  const industrySummary = document.getElementById("industry-summary");
  const industryOutcome = document.getElementById("industry-outcome-text");
  const industryUsecases = document.getElementById("industry-usecases");

  function selectIndustry(key) {
    const data = INDUSTRIES[key];
    if (!data || !industryPanel) return;

    industryTabs.forEach((tab) => {
      const active = tab.dataset.industry === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    industryPanel.style.opacity = "0";
    window.setTimeout(() => {
      if (industryIndex) industryIndex.textContent = data.index;
      if (industryTitle) industryTitle.textContent = data.title;
      if (industrySummary) industrySummary.textContent = data.summary;
      if (industryOutcome) industryOutcome.textContent = data.outcome;
      if (industryUsecases) {
        industryUsecases.innerHTML = data.usecases
          .map(
            (text, i) =>
              `<li><span class="usecase-num">0${i + 1}</span><span>${text}</span></li>`
          )
          .join("");
      }
      industryPanel.style.opacity = "1";
    }, 90);
  }

  industryTabs.forEach((tab) => {
    tab.addEventListener("click", () => selectIndustry(tab.dataset.industry));
  });

  // One-click copy email
  const copyBtn = document.getElementById("copy-email-btn");
  const copyLabel = document.getElementById("copy-label");
  const toast = document.getElementById("toast");
  const email = "hello@knoree.com";
  let toastTimer = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2000);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = email;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }

      if (copyLabel) {
        copyLabel.textContent = "Copied";
        window.setTimeout(() => (copyLabel.textContent = "Copy"), 1800);
      }
      showToast(`Copied ${email}`);
    });
  }

  // Smooth scroll-reveal
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
    );
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  // Cross-site funnel beacon (privacy-safe aggregate counts only)
  (() => {
    const TRACK_URL = "https://lutdesk.knoree.com/api/track";
    const host = window.location.hostname.toLowerCase();
    if (host !== "knoree.com" && host !== "www.knoree.com" && host !== "vision.knoree.com") {
      return;
    }
    try {
      if (navigator.webdriver) return;
      const nt = new URLSearchParams(window.location.search).get("notrack");
      if (nt === "1") {
        localStorage.setItem("knoree_no_track", "1");
        return;
      }
      if (nt === "0") localStorage.removeItem("knoree_no_track");
      if (localStorage.getItem("knoree_no_track") === "1") return;
    } catch {
      // Ignore storage errors
    }
    const site = host === "vision.knoree.com" ? "vision" : "knoree";
    const INTERNAL_HOSTS = new Set(["knoree.com", "vision.knoree.com", "lutdesk.knoree.com", "auth.knoree.com"]);

    function istDateKey() {
      return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
    }

    function resolveRef() {
      try {
        const params = new URLSearchParams(window.location.search);
        const utm = (params.get("utm_source") || "").trim().toLowerCase();
        if (utm) {
          sessionStorage.setItem("knoree_utm_source", utm.slice(0, 32));
          return utm.slice(0, 32);
        }
        const cached = sessionStorage.getItem("knoree_utm_source");
        if (cached) return cached;
        if (document.referrer) {
          const refHost = new URL(document.referrer).hostname.replace(/^www\./, "").toLowerCase();
          if (refHost && !INTERNAL_HOSTS.has(refHost)) return refHost.slice(0, 32);
        }
      } catch {
        // Ignore storage/URL parsing errors
      }
      return "direct";
    }

    function sendMetric(event, pathOverride, refOverride) {
      try {
        const payload = JSON.stringify({
          site,
          event,
          path: pathOverride || window.location.pathname || "/",
          ref: refOverride || ""
        });
        if (typeof navigator.sendBeacon === "function") {
          const blob = new Blob([payload], { type: "application/json" });
          if (navigator.sendBeacon(TRACK_URL, blob)) return;
        }
        fetch(TRACK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true
        }).catch(() => {});
      } catch {
        // Ignore tracking errors
      }
    }

    const source = resolveRef();
    try {
      const today = istDateKey();
      if (localStorage.getItem("knoree_visit_day") !== today) {
        localStorage.setItem("knoree_visit_day", today);
        sendMetric("session_start", window.location.pathname, source);
      }
    } catch {
      // Ignore storage errors
    }
    sendMetric("page_view", window.location.pathname, source);

    document.addEventListener("click", (e) => {
      const link = e.target.closest("a");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (href.includes("lutdesk.knoree.com")) {
        sendMetric("cta_click", `${site}_to_lutdesk`);
      } else if (href.includes("vision.knoree.com") && site === "knoree") {
        sendMetric("cta_click", "knoree_to_vision");
      } else if (href.includes("jewelguard")) {
        sendMetric("cta_click", `${site}_to_jewelguard`);
      } else if (href.startsWith("mailto:")) {
        sendMetric("cta_click", `${site}_pilot_email`);
      }
    });
  })();
})();
