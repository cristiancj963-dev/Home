(function () {
  "use strict";

  const ICONS = {
    home: '<path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-6v6H4.5A1.5 1.5 0 0 1 3 20v-9.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    chores: '<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 18l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z" fill="currentColor"/>',
    tasks: '<path d="M9 11l3 3L22 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    shopping: '<path d="M6 7h12l-1 13H7L6 7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 3v4M8 3v4M3 10h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    more: '<circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/>',
    download: '<path d="M12 3v12m0 0l-4-4m4 4l4-4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
    upload: '<path d="M12 15V3m0 0l-4 4m4-4l4 4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
    shield: '<path d="M12 2l7 3v6c0 5-3 9-7 11-4-2-7-6-7-11V5l7-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="currentColor" stroke-width="2"/>',
    plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    check: '<path d="M5 13l4 4L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    sun: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    settings: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    pin: '<path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  function icon(name, size) {
    const s = size || 18;
    const body = ICONS[name] || ICONS.home;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  function esc(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function todayISO(offsetDays) {
    return window.HomeSchema.localDateISO(offsetDays || 0);
  }

  function toLocalISO(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function normalizeDateISO(raw) {
    if (raw === null || raw === undefined) return "";
    if (raw instanceof Date) {
      return isNaN(raw.getTime()) ? "" : toLocalISO(raw);
    }
    const str = String(raw).trim();
    if (!str) return "";

    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return str;
    }

    const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (dmyMatch) {
      const dd = dmyMatch[1].padStart(2, "0");
      const mm = dmyMatch[2].padStart(2, "0");
      return `${dmyMatch[3]}-${mm}-${dd}`;
    }

    const cleaned = str.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const parsed = new Date(cleaned);
    if (!isNaN(parsed.getTime())) {
      return toLocalISO(parsed);
    }

    const ymdPrefix = str.match(/^(\d{4}-\d{2}-\d{2})/);
    return ymdPrefix ? ymdPrefix[1] : "";
  }

  function parseLocalDate(raw) {
    const iso = normalizeDateISO(raw);
    if (!iso) return null;
    const parts = iso.split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function daysBetween(fromISO, toISO) {
    const a = parseLocalDate(fromISO);
    const b = parseLocalDate(toISO);
    if (!a || !b) return null;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const MONTHS_FULL_ES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const WEEKDAYS_SHORT_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  function formatDateEs(raw) {
    if (!raw) return "Sin fecha";
    const iso = normalizeDateISO(raw);
    if (!iso) return String(raw);
    const today = todayISO(0);
    const diff = daysBetween(today, iso);
    if (diff !== null) {
      if (diff === 0) return "Hoy";
      if (diff === 1) return "Mañana";
      if (diff === -1) return "Ayer";
    }
    const d = parseLocalDate(iso);
    if (!d) return iso;
    const curYear = new Date().getFullYear();
    const yearSuffix = d.getFullYear() !== curYear ? ` ${d.getFullYear()}` : "";
    return `${WEEKDAYS_SHORT_ES[d.getDay()]} ${d.getDate()} ${MONTHS_ES[d.getMonth()]}${yearSuffix}`;
  }

  function formatChartDateEs(raw) {
    const d = parseLocalDate(raw);
    if (!d) return String(raw || "").slice(0, 6);
    const curYear = new Date().getFullYear();
    const yr = d.getFullYear() !== curYear ? ` ${String(d.getFullYear()).slice(2)}` : "";
    return `${d.getDate()} ${MONTHS_ES[d.getMonth()]}${yr}`;
  }

  function formatRelativeTimeEs(isoTs) {
    if (!isoTs) return "Nunca";
    const d = new Date(isoTs);
    if (isNaN(d.getTime())) return isoTs;
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMin < 1) return "Hace un instante";
    if (diffMin < 60) return `Hace ${diffMin} min`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `Hace ${diffH} h`;
    return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  function formatMoney(amount, currency) {
    const cur = currency || "€";
    const n = Number(amount || 0);
    return `${n.toFixed(2).replace(".", ",")} ${cur}`;
  }

  function getGreetingEs() {
    const h = new Date().getHours();
    if (h >= 6 && h < 14) return "Buenos días";
    if (h >= 14 && h < 21) return "Buenas tardes";
    return "Buenas noches";
  }

  function nextChoreDueDate(chore) {
    const base = todayISO(0);
    const d = parseLocalDate(base) || new Date();
    const freq = chore.frequency || "weekly";
    if (freq === "daily") {
      d.setDate(d.getDate() + 1);
      return toLocalISO(d);
    }
    if (freq === "every_n_days") {
      d.setDate(d.getDate() + Math.max(1, Number(chore.intervalDays || 2)));
      return toLocalISO(d);
    }
    if (freq === "monthly") {
      d.setMonth(d.getMonth() + 1);
      return toLocalISO(d);
    }
    // weekly
    const weekdays = Array.isArray(chore.weekdays) && chore.weekdays.length > 0 ? chore.weekdays : null;
    if (weekdays) {
      for (let i = 1; i <= 7; i++) {
        const cand = new Date(d);
        cand.setDate(cand.getDate() + i);
        if (weekdays.includes(cand.getDay())) return toLocalISO(cand);
      }
    }
    d.setDate(d.getDate() + 7);
    return toLocalISO(d);
  }

  function memberBadgeHtml(member, size) {
    if (!member) return '<span class="member-pill member-pill--none">Cualquiera</span>';
    const s = size || 22;
    return `<span class="member-pill" style="--mcolor:${esc(member.color || "#f59e0b")}">
      <span class="member-dot" style="width:${s}px;height:${s}px;background:${esc(member.color || "#f59e0b")}">${esc(member.avatar || member.name.slice(0, 1).toUpperCase())}</span>
      <span>${esc(member.name)}</span>
    </span>`;
  }

  // --- BOTTOM SHEET Y DIÁLOGOS ---

  let activeSheetCleanup = null;

  function openSheet(opts) {
    const backdrop = document.getElementById("sheetBackdrop");
    const titleEl = document.getElementById("sheetTitle");
    const subEl = document.getElementById("sheetSubtitle");
    const bodyEl = document.getElementById("sheetBody");
    if (!backdrop || !bodyEl) return;

    if (activeSheetCleanup) {
      try { activeSheetCleanup(); } catch (e) {}
      activeSheetCleanup = null;
    }

    titleEl.textContent = opts.title || "";
    subEl.textContent = opts.subtitle || "";
    subEl.style.display = opts.subtitle ? "block" : "none";
    bodyEl.innerHTML = opts.content || "";
    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    if (typeof opts.onMount === "function") {
      const cleanup = opts.onMount(bodyEl);
      if (typeof cleanup === "function") activeSheetCleanup = cleanup;
    }
  }

  function closeSheet() {
    const backdrop = document.getElementById("sheetBackdrop");
    if (!backdrop) return;
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (activeSheetCleanup) {
      try { activeSheetCleanup(); } catch (e) {}
      activeSheetCleanup = null;
    }
  }

  function openDialog(opts) {
    const backdrop = document.getElementById("dialogBackdrop");
    const card = document.getElementById("dialogCard");
    if (!backdrop || !card) return;

    const tone = opts.tone || "info";
    const buttonsHtml = (opts.actions || []).map((act, idx) => {
      const cls = act.variant === "primary" ? "btn btn-primary" : (act.variant === "danger" ? "btn btn-danger" : "btn btn-ghost");
      return `<button type="button" class="${cls}" data-dialog-idx="${idx}">${esc(act.label)}</button>`;
    }).join("");

    card.innerHTML = `
      <div class="dialog-tone dialog-tone--${esc(tone)}">${tone === "danger" ? icon("lock", 22) : icon("shield", 22)}</div>
      <h3 class="dialog-title">${esc(opts.title || "")}</h3>
      <div class="dialog-body">${opts.bodyHtml || `<p>${esc(opts.body || "")}</p>`}</div>
      <div class="dialog-actions">${buttonsHtml}</div>
    `;

    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");

    card.querySelectorAll("[data-dialog-idx]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.getAttribute("data-dialog-idx"));
        const action = opts.actions[idx];
        closeDialog();
        if (action && typeof action.onClick === "function") {
          await action.onClick();
        }
      });
    });
  }

  function closeDialog() {
    const backdrop = document.getElementById("dialogBackdrop");
    if (!backdrop) return;
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
  }

  function showToast(message, type) {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const toast = document.createElement("div");
    toast.className = `toast toast--${type || "info"}`;
    toast.textContent = message;
    stack.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  }

  window.HomeUI = {
    icon,
    esc,
    todayISO,
    normalizeDateISO,
    parseLocalDate,
    toLocalISO,
    daysBetween,
    MONTHS_ES,
    MONTHS_FULL_ES,
    WEEKDAYS_SHORT_ES,
    formatDateEs,
    formatChartDateEs,
    formatRelativeTimeEs,
    formatMoney,
    getGreetingEs,
    nextChoreDueDate,
    memberBadgeHtml,
    openSheet,
    closeSheet,
    openDialog,
    closeDialog,
    showToast
  };
})();
