import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Public Firebase Web Config (shared across all Knoree sites — zero secrets)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAMMEbG1NdHgsD4G1jIdd_On0uigzlVoo0",
  appId: "1:253608277315:web:f9ede33601b02ecab4abf6",
  authDomain: "lutdesk-prod-2026.firebaseapp.com",
  messagingSenderId: "253608277315",
  projectId: "lutdesk-prod-2026",
  storageBucket: "lutdesk-prod-2026.firebasestorage.app",
};

// Optional per-product Razorpay Payment Links (populated once created in Razorpay Dashboard)
const RAZORPAY_LINKS = {
  vision: {
    starter: "",
    growth: "",
    enterprise: "",
  },
  jewelguard: {
    single_showroom: "",
    multi_branch: "",
  },
};

const PRODUCT_CATALOG = {
  lutdesk: {
    id: "lutdesk",
    name: "LUTDesk",
    subtitle: "Export GST, LUT & Sec 58 Tax",
    externalUrl: "https://lutdesk.knoree.com/pricing",
    tiers: [
      { id: "free", label: "Free", price: 0, rank: 0, desc: "All core tools unlocked" },
      { id: "pro", label: "Pro Exporter", price: 999, rank: 1, desc: "Saved vault, JSON, e-FIRC & ZIP" },
      { id: "ca_firm", label: "CA / Agency", price: 3499, rank: 2, desc: "Up to 15 client workspaces" },
    ],
  },
  vision: {
    id: "vision",
    name: "Knoree Vision",
    subtitle: "CCTV Footage Intelligence",
    tiers: [
      { id: "free", label: "Free Trial", price: 0, rank: 0, desc: "Pilot evaluation" },
      { id: "starter", label: "Starter", price: 4999, rank: 1, desc: "Up to 4 cameras · RTSP/ONVIF alerts" },
      { id: "growth", label: "Growth", price: 12999, rank: 2, desc: "Up to 16 cameras · NL footage search" },
      { id: "enterprise", label: "Enterprise", price: 29999, rank: 3, desc: "Multi-site · dedicated edge support" },
    ],
  },
  jewelguard: {
    id: "jewelguard",
    name: "JewelGuard AI",
    subtitle: "Showroom Theft Detection",
    tiers: [
      { id: "free", label: "Free Pilot", price: 0, rank: 0, desc: "7-day showroom pilot" },
      { id: "single_showroom", label: "Single Showroom", price: 6999, rank: 1, desc: "Counter theft, night intrusion & VIP alerts" },
      { id: "multi_branch", label: "Multi-Branch", price: 18999, rank: 2, desc: "Up to 3 branches · daily roll-up summaries" },
    ],
  },
};

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app, "lutdesk-db");

let currentUser = null;
let subsMap = {};
let unsubSubs = null;
let modalProductId = null;
let selectedTierId = null;

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tierInfo(productId, tierId) {
  const cat = PRODUCT_CATALOG[productId];
  return cat.tiers.find((t) => t.id === tierId) || cat.tiers[0];
}

function currentTierId(productId) {
  if (!currentUser) return "free";
  return subsMap[`${currentUser.uid}__${productId}`]?.tier || "free";
}

function showAuthToast(msg) {
  const existing = document.getElementById("toast");
  if (existing) {
    existing.textContent = msg;
    existing.classList.add("is-visible");
    window.setTimeout(() => existing.classList.remove("is-visible"), 2600);
    return;
  }
  alert(msg);
}

const SSO_BASE = "https://lutdesk.knoree.com/api/sso";
const SSO_LOGGED_OUT_KEY = "knoree_sso_logged_out";
let lastSyncedSsoUid = null;
let ssoAttempted = false;

async function syncSsoSession(user, force = false) {
  if (!user) return;
  if (!force && lastSyncedSsoUid === user.uid) return;
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${SSO_BASE}/session`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (res.ok) {
      lastSyncedSsoUid = user.uid;
      try { sessionStorage.removeItem(SSO_LOGGED_OUT_KEY); } catch {}
    }
  } catch {}
}

async function tryRestoreSsoSession() {
  if (auth.currentUser) return;
  try {
    if (sessionStorage.getItem(SSO_LOGGED_OUT_KEY) === "1") return;
  } catch {}
  try {
    const res = await fetch(`${SSO_BASE}/token`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.authenticated && data?.customToken) {
      await signInWithCustomToken(auth, data.customToken);
    }
  } catch {}
}

async function clearSsoSession() {
  lastSyncedSsoUid = null;
  try { sessionStorage.setItem(SSO_LOGGED_OUT_KEY, "1"); } catch {}
  try {
    await fetch(`${SSO_BASE}/logout`, { method: "POST", credentials: "include" });
  } catch {}
}

async function handleSignIn() {
  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    try { sessionStorage.removeItem(SSO_LOGGED_OUT_KEY); } catch {}
    await syncSsoSession(cred.user, true);
  } catch (err) {
    const msg = err?.code === "auth/popup-closed-by-user"
      ? "Sign-in cancelled."
      : "Could not complete Knoree sign-in. Please allow popups and try again.";
    showAuthToast(msg);
  }
}

async function handleSignOut() {
  await clearSsoSession();
  await signOut(auth);
  closeAuthMenu();
}

function closeAuthMenu() {
  const wrap = document.getElementById("knoree-auth-wrap");
  if (wrap) {
    wrap.classList.remove("is-open");
    const btn = wrap.querySelector(".knoree-auth-pill");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
}

function closeModal() {
  const modal = document.getElementById("knoree-plan-modal");
  if (modal) modal.remove();
  modalProductId = null;
  selectedTierId = null;
}

function openPlansModal(productId) {
  closeAuthMenu();
  if (!currentUser) {
    handleSignIn();
    return;
  }
  const cat = PRODUCT_CATALOG[productId];
  if (!cat || cat.externalUrl) {
    window.location.href = cat?.externalUrl || "https://lutdesk.knoree.com/pricing";
    return;
  }
  modalProductId = productId;
  const activeTier = tierInfo(productId, currentTierId(productId));
  const nextUpgrade = cat.tiers.find((t) => t.rank > activeTier.rank) || cat.tiers[cat.tiers.length - 1];
  selectedTierId = nextUpgrade.id;
  renderPlansModal();
}

function renderPlansModal() {
  if (!modalProductId) return;
  const cat = PRODUCT_CATALOG[modalProductId];
  const activeTier = tierInfo(modalProductId, currentTierId(modalProductId));
  const selected = tierInfo(modalProductId, selectedTierId);
  const payLink = RAZORPAY_LINKS[modalProductId]?.[selected.id] || "";

  let overlay = document.getElementById("knoree-plan-modal");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "knoree-plan-modal";
    overlay.className = "knoree-modal-backdrop";
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });
    document.body.appendChild(overlay);
  }

  overlay.innerHTML = `
    <div class="knoree-modal" role="dialog" aria-modal="true" aria-labelledby="knoree-modal-title">
      <div class="knoree-modal-head">
        <div>
          <div class="knoree-modal-kicker">Per-Product Subscription · Nothing Bundled</div>
          <h3 id="knoree-modal-title">${esc(cat.name)}</h3>
          <p class="knoree-modal-sub">Current tier: <strong>${esc(activeTier.label)}</strong> · Pick a tier to subscribe or upgrade.</p>
        </div>
        <button type="button" class="knoree-modal-close" aria-label="Close" id="knoree-modal-close">×</button>
      </div>

      <div class="knoree-tier-grid">
        ${cat.tiers
          .filter((t) => t.price > 0)
          .map((t) => {
            const isCurrent = t.id === activeTier.id;
            const isLower = t.rank < activeTier.rank;
            const isSel = t.id === selected.id && !isCurrent && !isLower;
            return `
              <button type="button" class="knoree-tier-card ${isSel ? "is-selected" : ""}" data-tier="${esc(t.id)}" ${isCurrent || isLower ? "disabled" : ""}>
                <div class="knoree-tier-top">
                  <strong>${esc(t.label)}</strong>
                  ${isCurrent ? '<span class="knoree-tier-badge">Current</span>' : isLower ? '<span class="knoree-tier-badge">Included</span>' : ""}
                </div>
                <div class="knoree-tier-price">₹${t.price.toLocaleString("en-IN")}<span>/mo</span></div>
                <div class="knoree-tier-desc">${esc(t.desc)}</div>
              </button>
            `;
          })
          .join("")}
      </div>

      ${payLink && selected.price > 0 && selected.rank > activeTier.rank
        ? `<a href="${esc(payLink)}" target="_blank" rel="noopener" class="knoree-modal-pay">Pay ₹${selected.price.toLocaleString("en-IN")}/mo via Razorpay</a>`
        : ""}

      <form id="knoree-upgrade-form" class="knoree-modal-form">
        <label>
          <span>GSTIN (optional, for tax invoice)</span>
          <input id="knoree-gstin" type="text" maxlength="15" placeholder="29ABCDE1234F1Z5" />
        </label>
        <label>
          <span>UPI / Razorpay UTR Ref (leave blank to get payment link by email)</span>
          <input id="knoree-ref" type="text" maxlength="120" placeholder="UTR or 'Send payment link'" />
        </label>
        <button type="submit" class="knoree-modal-submit" ${selected.rank <= activeTier.rank ? "disabled" : ""}>
          ${selected.rank <= activeTier.rank
            ? "Already on highest tier"
            : `Request ${esc(selected.label)} (₹${selected.price.toLocaleString("en-IN")}/mo)`}
        </button>
      </form>
    </div>
  `;

  overlay.querySelector("#knoree-modal-close")?.addEventListener("click", closeModal);
  overlay.querySelectorAll(".knoree-tier-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      selectedTierId = btn.dataset.tier;
      renderPlansModal();
    });
  });

  const form = overlay.querySelector("#knoree-upgrade-form");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser || !selected || selected.rank <= activeTier.rank) return;
    const gstin = (overlay.querySelector("#knoree-gstin")?.value || "").trim().toUpperCase();
    const paymentRef = (overlay.querySelector("#knoree-ref")?.value || "").trim() || "REQUESTED_UPI_LINK";
    const submitBtn = overlay.querySelector(".knoree-modal-submit");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";
    }
    const now = new Date().toISOString();
    try {
      await addDoc(collection(db, "upgradeRequests"), {
        ownerId: currentUser.uid,
        email: currentUser.email || "",
        productId: cat.id,
        currentTier: activeTier.id,
        planRequested: selected.id,
        billingCycle: "monthly",
        amountInr: selected.price,
        gstin,
        paymentRef,
        status: "pending",
        createdAt: now,
        updatedAt: now,
      });
      closeModal();
      showAuthToast(`Upgrade request sent for ${cat.name} (${selected.label}).`);
    } catch {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = `Request ${selected.label} (₹${selected.price.toLocaleString("en-IN")}/mo)`;
      }
      showAuthToast("Could not submit request. Check GSTIN format and try again.");
    }
  });
}

function renderAuthSlot() {
  const nav = document.querySelector(".nav");
  if (!nav) return;

  let wrap = document.getElementById("knoree-auth-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.id = "knoree-auth-wrap";
    wrap.className = "knoree-auth-wrap";
    nav.appendChild(wrap);
  }

  if (!currentUser) {
    wrap.innerHTML = `<button type="button" class="knoree-auth-btn" id="knoree-signin-btn">Sign In</button>`;
    wrap.querySelector("#knoree-signin-btn")?.addEventListener("click", handleSignIn);
    return;
  }

  const initials = (currentUser.displayName || currentUser.email || "K")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const rows = Object.values(PRODUCT_CATALOG)
    .map((cat) => {
      const active = tierInfo(cat.id, currentTierId(cat.id));
      const action = cat.externalUrl
        ? `<a href="${esc(cat.externalUrl)}" class="knoree-acct-action">Open / Upgrade ↗</a>`
        : `<button type="button" class="knoree-acct-action" data-upgrade-product="${esc(cat.id)}">Plans / Upgrade</button>`;
      return `
        <div class="knoree-acct-product">
          <div>
            <div class="knoree-acct-pname">${esc(cat.name)}</div>
            <div class="knoree-acct-ptier">Tier: <span>${esc(active.label)}</span></div>
          </div>
          ${action}
        </div>
      `;
    })
    .join("");

  wrap.innerHTML = `
    <button type="button" class="knoree-auth-pill" aria-expanded="false" aria-haspopup="true">
      <span class="knoree-auth-avatar">${esc(initials)}</span>
      <span class="knoree-auth-name">Account</span>
    </button>
    <div class="knoree-auth-menu" role="menu">
      <div class="knoree-acct-head">
        <div class="knoree-acct-user">${esc(currentUser.displayName || "Knoree User")}</div>
        <div class="knoree-acct-email">${esc(currentUser.email || "")}</div>
      </div>
      <div class="knoree-acct-label">Your Products · Billed Separately</div>
      ${rows}
      <button type="button" class="knoree-acct-signout" id="knoree-signout-btn">Sign Out</button>
    </div>
  `;

  const pill = wrap.querySelector(".knoree-auth-pill");
  pill?.addEventListener("click", (e) => {
    e.stopPropagation();
    const next = !wrap.classList.contains("is-open");
    wrap.classList.toggle("is-open", next);
    pill.setAttribute("aria-expanded", String(next));
  });

  wrap.querySelectorAll("[data-upgrade-product]").forEach((btn) => {
    btn.addEventListener("click", () => openPlansModal(btn.dataset.upgradeProduct));
  });
  wrap.querySelector("#knoree-signout-btn")?.addEventListener("click", handleSignOut);
}

document.addEventListener("click", (e) => {
  const wrap = document.getElementById("knoree-auth-wrap");
  if (wrap && !wrap.contains(e.target)) closeAuthMenu();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAuthMenu();
    closeModal();
  }
});

renderAuthSlot();

onAuthStateChanged(auth, async (user) => {
  if (unsubSubs) {
    unsubSubs();
    unsubSubs = null;
  }
  currentUser = user;
  subsMap = {};
  renderAuthSlot();

  if (!user) {
    if (!ssoAttempted) {
      ssoAttempted = true;
      void tryRestoreSsoSession();
    }
    return;
  }

  void syncSsoSession(user);

  try {
    const acctRef = doc(db, "knoreeAccounts", user.uid);
    const snap = await getDoc(acctRef);
    const now = new Date().toISOString();
    const nextName = (user.displayName || "").slice(0, 150);
    const nextPhoto = (user.photoURL || "").slice(0, 500);
    if (!snap.exists()) {
      await setDoc(acctRef, {
        uid: user.uid,
        email: user.email || "",
        displayName: nextName,
        photoURL: nextPhoto,
        createdAt: now,
        updatedAt: now,
      });
    } else if (snap.data().displayName !== nextName || snap.data().photoURL !== nextPhoto) {
      await updateDoc(acctRef, { displayName: nextName, photoURL: nextPhoto, updatedAt: now });
    }
  } catch {
    // Non-blocking
  }

  unsubSubs = onSnapshot(
    query(collection(db, "productSubscriptions"), where("ownerId", "==", user.uid)),
    (snap) => {
      const next = {};
      snap.docs.forEach((d) => {
        next[d.id] = d.data();
      });
      subsMap = next;
      renderAuthSlot();
      if (modalProductId) renderPlansModal();
    },
    () => {}
  );
});
