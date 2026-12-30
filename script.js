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
})();
