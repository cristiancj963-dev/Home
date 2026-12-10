(function () {
  "use strict";

  const Schema = window.HomeSchema;
  const UI = window.HomeUI;
  const Core = window.HomeViewsCore;
  const Life = window.HomeViewsLife;
  const HomeV = window.HomeViewsHome;

  const store = new window.HomeStore();
  let currentRoute = "home";

  function applyTheme(themePref) {
    const t = themePref || store.getSettings().theme || "system";
    const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    const meta = document.getElementById("metaThemeColor");
    if (meta) meta.setAttribute("content", dark ? "#04080a" : "#f8f9fa");
    const themeBtn = document.getElementById("btnThemeToggle");
    if (themeBtn) themeBtn.innerHTML = UI.icon(dark ? "sun" : "moon", 18);
  }

  function updateHeaderStatus() {
    const settings = store.getSettings();
    const syncMeta = store.getSyncMeta();
    const activeCount = store.countActiveRecords();

    const titleEl = document.getElementById("topHouseholdName");
    if (titleEl) titleEl.textContent = settings.householdName || "Mi Hogar";

    const pill = document.getElementById("syncStatusPill");
    const textEl = document.getElementById("syncStatusText");
    const uploadBtn = document.getElementById("btnUpload");
    const dlIcon = document.getElementById("btnDownloadIcon");
    const ulIcon = document.getElementById("btnUploadIcon");

    if (dlIcon) dlIcon.innerHTML = UI.icon("download", 16);

    if (!settings.googleScriptUrl) {
      pill.className = "sync-pill";
      textEl.textContent = "Solo local (sin Google Sheet)";
      uploadBtn.classList.remove("is-locked", "has-pending");
      if (ulIcon) ulIcon.innerHTML = UI.icon("upload", 16);
      return;
    }

    if (store.syncing) {
      pill.className = "sync-pill sync-pill--syncing";
      textEl.textContent = "Sincronizando...";
      uploadBtn.classList.remove("is-locked", "has-pending");
      if (ulIcon) ulIcon.innerHTML = UI.icon("upload", 16);
      return;
    }

    if (!syncMeta.hasSyncedFromCloud && activeCount === 0) {
      pill.className = "sync-pill sync-pill--locked";
      textEl.textContent = settings.autoSync !== false ? "Auto · Conectando..." : "Pulsa Descargar primero";
      uploadBtn.classList.add("is-locked");
      uploadBtn.classList.remove("has-pending");
      if (ulIcon) ulIcon.innerHTML = UI.icon("lock", 15);
      return;
    }

    uploadBtn.classList.remove("is-locked");
    if (ulIcon) ulIcon.innerHTML = UI.icon("upload", 16);

    const autoTag = settings.autoSync !== false ? "Auto · " : "";
    if (Number(syncMeta.localChangesCount || 0) > 0) {
      pill.className = "sync-pill sync-pill--pending";
      textEl.textContent = settings.autoSync !== false
        ? `Subiendo ${syncMeta.localChangesCount}...`
        : `${syncMeta.localChangesCount} cambios sin subir`;
      uploadBtn.classList.add("has-pending");
    } else {
      pill.className = "sync-pill sync-pill--ok";
      textEl.textContent = syncMeta.hasSyncedFromCloud
        ? `${autoTag}Rev. ${syncMeta.lastKnownRemoteRevision}`
        : `${autoTag}Listo`;
      uploadBtn.classList.remove("has-pending");
    }
  }

  function getEnabledModules() {
    const mods = store.getSettings().modules || {};
    return Schema.MODULE_DEFINITIONS.filter((m) => mods[m.key] !== false);
  }

  function renderNav() {
    const enabled = getEnabledModules();
    const sideNav = document.getElementById("sideNav");
    const bottomBar = document.getElementById("bottomBar");

    const sideItems = [
      { route: "home", label: "Inicio", iconSvg: UI.icon("home", 18) },
      ...enabled.map((m) => ({ route: m.route, label: m.label, emoji: m.emoji }))
    ];
    const bottomSide = [
      { route: "members", label: "Miembros", iconSvg: UI.icon("users", 18) },
      { route: "settings", label: "Ajustes y Sheet", iconSvg: UI.icon("settings", 18) }
    ];

    if (sideNav) {
      sideNav.innerHTML = `
        ${sideItems.map((it) => `
          <button type="button" class="side-link ${currentRoute === it.route ? "is-active" : ""}" data-route="${it.route}">
            ${it.iconSvg || `<span>${it.emoji}</span>`}
            <span>${UI.esc(it.label)}</span>
          </button>
        `).join("")}
        <div class="side-section-label">Hogar y nube</div>
        ${bottomSide.map((it) => `
          <button type="button" class="side-link ${currentRoute === it.route ? "is-active" : ""}" data-route="${it.route}">
            ${it.iconSvg}
            <span>${UI.esc(it.label)}</span>
          </button>
        `).join("")}
      `;
      sideNav.querySelectorAll("[data-route]").forEach((btn) => {
        btn.addEventListener("click", () => navigate(btn.getAttribute("data-route")));
      });
    }

    if (bottomBar) {
      const mobilePrimary = [
        { route: "home", label: "Inicio", icon: "home" },
        { route: "chores", label: "Rutinas", icon: "chores" },
        { route: "shopping", label: "Compra", icon: "shopping" },
        { route: "calendar", label: "Agenda", icon: "calendar" }
      ];
      bottomBar.innerHTML = `
        ${mobilePrimary.map((t) => `
          <button type="button" class="bottom-tab ${currentRoute === t.route ? "is-active" : ""}" data-route="${t.route}">
            ${UI.icon(t.icon, 20)}
            <span>${t.label}</span>
          </button>
        `).join("")}
        <button type="button" class="bottom-tab ${!mobilePrimary.some((p) => p.route === currentRoute) ? "is-active" : ""}" id="openMoreSheetBtn">
          ${UI.icon("more", 20)}
          <span>Más</span>
        </button>
      `;
      bottomBar.querySelectorAll("[data-route]").forEach((btn) => {
        btn.addEventListener("click", () => navigate(btn.getAttribute("data-route")));
      });
      const moreBtn = bottomBar.querySelector("#openMoreSheetBtn");
      if (moreBtn) moreBtn.addEventListener("click", openMoreSheet);
    }
  }

  function openMoreSheet() {
    const enabled = getEnabledModules();
    const counts = {
      tasks: `${store.getActive("tasks").filter((t) => t.status !== "done").length} abiertas`,
      pantry: `${store.getActive("pantryItems").length} productos`,
      meals: `${store.getActive("recipes").length} recetas`,
      expenses: `${store.getActive("expenses").length} apuntes`,
      utilities: `${store.getActive("utilities").length} lecturas`,
      trash: `${store.getActive("trashBins").length} cubos`,
      moments: `${store.getActive("moments").length} contadores`,
      notes: `${store.getActive("notes").length} notas`
    };

    const secondary = enabled.filter((m) => !["chores", "shopping", "calendar"].includes(m.route));
    UI.openSheet({
      title: "Todas las secciones",
      subtitle: store.getSettings().householdName,
      content: `
        <div class="more-grid">
          ${secondary.map((m) => `
            <button type="button" class="more-tile" data-more-go="${m.route}">
              <span class="more-icon" style="background:${m.color}22">${m.emoji}</span>
              <div>
                <strong style="display:block;font-size:14px">${m.label}</strong>
                <span style="font-size:12px;color:var(--ink-2)">${counts[m.route] || m.desc}</span>
              </div>
            </button>
          `).join("")}
          <button type="button" class="more-tile" data-more-go="members">
            <span class="more-icon" style="background:var(--info-soft)">👥</span>
            <div>
              <strong style="display:block;font-size:14px">Miembros</strong>
              <span style="font-size:12px;color:var(--ink-2)">${store.getActive("members").length} personas</span>
            </div>
          </button>
          <button type="button" class="more-tile" data-more-go="settings">
            <span class="more-icon" style="background:var(--soon-soft)">☁️</span>
            <div>
              <strong style="display:block;font-size:14px">Ajustes y Sheet</strong>
              <span style="font-size:12px;color:var(--ink-2)">Google Sheets y copia</span>
            </div>
          </button>
        </div>
      `,
      onMount(body) {
        body.querySelectorAll("[data-more-go]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const dest = btn.getAttribute("data-more-go");
            UI.closeSheet();
            navigate(dest);
          });
        });
      }
    });
  }

  function renderCurrentView() {
    const container = document.getElementById("appView");
    if (!container) return;

    const routes = {
      home: () => Core.renderHomeView(container, store, appApi),
      chores: () => Core.renderChoresView(container, store),
      tasks: () => Core.renderTasksView(container, store),
      shopping: () => Core.renderShoppingView(container, store),
      pantry: () => Life.renderPantryView(container, store),
      meals: () => Life.renderMealsView(container, store),
      calendar: () => Life.renderCalendarView(container, store),
      expenses: () => Life.renderExpensesView(container, store),
      utilities: () => HomeV.renderUtilitiesView(container, store),
      trash: () => HomeV.renderTrashView(container, store),
      moments: () => HomeV.renderMomentsView(container, store),
      notes: () => HomeV.renderNotesView(container, store),
      members: () => HomeV.renderMembersView(container, store),
      settings: () => HomeV.renderSettingsView(container, store, appApi)
    };

    const fn = routes[currentRoute] || routes.home;
    fn();
    renderNav();
    updateHeaderStatus();
  }

  function navigate(route) {
    currentRoute = route || "home";
    if (location.hash !== "#" + currentRoute && !location.hash.startsWith("#connect=")) {
      history.replaceState(null, "", "#" + currentRoute);
    }
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // --- SINCRONIZACIÓN CON GUARDIAS INTERACTIVAS ---

  async function handleDownload() {
    const settings = store.getSettings();
    if (!settings.googleScriptUrl) {
      UI.showToast("Configura primero la URL de Google Apps Script.", "warn");
      navigate("settings");
      return;
    }
    UI.showToast("Descargando desde Google Sheets...", "info");
    const res = await store.downloadFromSheets();
    if (res.success) {
      UI.showToast(res.message, "success");
    } else {
      UI.openDialog({
        tone: "danger",
        title: "No se pudo descargar",
        body: res.message,
        actions: [{ label: "Entendido", variant: "primary" }]
      });
    }
  }

  async function handleUpload() {
    const settings = store.getSettings();
    if (!settings.googleScriptUrl) {
      UI.showToast("Configura primero la URL de Google Apps Script.", "warn");
      navigate("settings");
      return;
    }

    UI.showToast("Comprobando seguridad de la hoja...", "info");
    const res = await store.uploadToSheets({ confirmedMerge: false });

    if (res.success) {
      UI.showToast(res.message, "success");
      return;
    }

    if (res.blocked === "FRESH_EMPTY_DEVICE" || res.blocked === "EMPTY_UPLOAD_BLOCKED") {
      UI.openDialog({
        tone: "danger",
        title: "Subida bloqueada por seguridad",
        body: res.message,
        actions: [
          { label: "⬇️ Descargar datos de Google Sheets ahora", variant: "primary", onClick: () => handleDownload() },
          { label: "Cancelar", variant: "ghost" }
        ]
      });
      return;
    }

    if (res.blocked === "NEEDS_DOWNLOAD_FIRST") {
      UI.openDialog({
        tone: "warn",
        title: "Este dispositivo aún no ha descargado la hoja",
        body: `En Google Sheets ya hay ${res.remoteTotalRecords || "?"} registros (Rev. ${res.remoteRevision || "?"}) y aquí tienes ${res.localActiveCount || store.countActiveRecords()} registros locales. Si primero descargas, se fusionarán sin perder nada.`,
        actions: [
          { label: "⬇️ Descargar y fusionar primero (Recomendado)", variant: "primary", onClick: () => handleDownload() },
          {
            label: "🔄 Fusionar mis datos locales sin borrar los de la nube",
            variant: "secondary",
            onClick: async () => {
              const r2 = await store.uploadToSheets({ confirmedMerge: true });
              UI.showToast(r2.message, r2.success ? "success" : "error");
            }
          },
          { label: "Cancelar", variant: "ghost" }
        ]
      });
      return;
    }

    if (res.blocked === "REMOTE_AHEAD") {
      UI.openDialog({
        tone: "warn",
        title: "Hay cambios más recientes en la nube",
        body: `${res.lastUpdatedBy || "Otro dispositivo"} subió la Rev. ${res.remoteRevision} (tú estás en la Rev. ${res.localRevision}). ¿Qué prefieres hacer?`,
        actions: [
          { label: "⬇️ Descargar y fusionar primero (Recomendado)", variant: "primary", onClick: () => handleDownload() },
          {
            label: "🔄 Subir fusionando sin borrar nada",
            variant: "secondary",
            onClick: async () => {
              const r2 = await store.uploadToSheets({ confirmedMerge: true });
              UI.showToast(r2.message, r2.success ? "success" : "error");
            }
          },
          { label: "Cancelar", variant: "ghost" }
        ]
      });
      return;
    }

    UI.openDialog({
      tone: "danger",
      title: "Error al subir a Google Sheets",
      body: res.message,
      actions: [{ label: "Cerrar", variant: "primary" }]
    });
  }

  function handleFabQuickAdd() {
    if (currentRoute === "chores") return Core.openChoreSheet(store, null);
    if (currentRoute === "tasks") return Core.openTaskSheet(store, null);
    if (currentRoute === "pantry") return Life.openPantrySheet(store, null);
    if (currentRoute === "calendar") return Life.openEventSheet(store, null, null);
    if (currentRoute === "expenses") return Life.openExpenseSheet(store, null);
    if (currentRoute === "notes") return HomeV.openNoteSheet(store, null);

    UI.openSheet({
      title: "Añadir rápido",
      content: `
        <div class="more-grid">
          <button type="button" class="more-tile" id="qaChore"><span class="more-icon" style="background:var(--soon-soft)">✨</span><strong>Nueva rutina</strong></button>
          <button type="button" class="more-tile" id="qaTask"><span class="more-icon" style="background:var(--info-soft)">✅</span><strong>Nueva tarea</strong></button>
          <button type="button" class="more-tile" id="qaShop"><span class="more-icon" style="background:var(--done-soft)">🛒</span><strong>Ir a la compra</strong></button>
          <button type="button" class="more-tile" id="qaEvent"><span class="more-icon" style="background:#f4ecfd">📅</span><strong>Nuevo evento</strong></button>
          <button type="button" class="more-tile" id="qaExpense"><span class="more-icon" style="background:#e7f6f5">💶</span><strong>Nuevo gasto</strong></button>
          <button type="button" class="more-tile" id="qaNote"><span class="more-icon" style="background:#fff8e1">📝</span><strong>Nueva nota</strong></button>
        </div>
      `,
      onMount(body) {
        body.querySelector("#qaChore").addEventListener("click", () => { UI.closeSheet(); Core.openChoreSheet(store, null); });
        body.querySelector("#qaTask").addEventListener("click", () => { UI.closeSheet(); Core.openTaskSheet(store, null); });
        body.querySelector("#qaShop").addEventListener("click", () => { UI.closeSheet(); navigate("shopping"); });
        body.querySelector("#qaEvent").addEventListener("click", () => { UI.closeSheet(); Life.openEventSheet(store, null, null); });
        body.querySelector("#qaExpense").addEventListener("click", () => { UI.closeSheet(); Life.openExpenseSheet(store, null); });
        body.querySelector("#qaNote").addEventListener("click", () => { UI.closeSheet(); HomeV.openNoteSheet(store, null); });
      }
    });
  }

  function handleConnectHash() {
    if (!location.hash.startsWith("#connect=")) return;
    try {
      const encoded = location.hash.slice("#connect=".length);
      const decoded = JSON.parse(decodeURIComponent(escape(atob(encoded))));
      history.replaceState(null, "", "#home");
      if (!decoded || !decoded.u) return;
      UI.openDialog({
        tone: "info",
        title: "Conectar con Google Sheets del hogar",
        body: "Se ha recibido un enlace de configuración de hogar. ¿Quieres guardar esta hoja y descargar los datos ahora?",
        actions: [
          {
            label: "Conectar y descargar ahora",
            variant: "primary",
            onClick: () => {
              store.saveSettings({
                googleScriptUrl: decoded.u,
                householdPin: decoded.p || ""
              }, { silent: true });
              renderCurrentView();
              handleDownload();
            }
          },
          { label: "Cancelar", variant: "ghost" }
        ]
      });
    } catch (e) {
      history.replaceState(null, "", "#home");
    }
  }

  let autoSyncTimer = null;
  let lastResumeCheckMs = 0;

  async function runAutoSync(trigger) {
    const settings = store.getSettings();
    if (!settings.googleScriptUrl || settings.autoSync === false) return;
    const res = await store.autoSync({ trigger: trigger });
    if (res && !res.success && !res.skipped) {
      if (res.blocked === "EMPTY_UPLOAD_BLOCKED" || res.blocked === "MASS_DELETE_BLOCKED" || res.code === "UNAUTHORIZED") {
        UI.showToast(res.message || "Auto-sync pausada por seguridad", "warn");
      }
    }
  }

  function scheduleAutoSync(delayMs) {
    const settings = store.getSettings();
    if (!settings.googleScriptUrl || settings.autoSync === false) return;
    if (autoSyncTimer) clearTimeout(autoSyncTimer);
    autoSyncTimer = setTimeout(() => {
      autoSyncTimer = null;
      runAutoSync("debounced");
    }, delayMs || 2500);
  }

  const appApi = { navigate, handleDownload, handleUpload, runAutoSync, applyTheme };

  function init() {
    applyTheme();
    document.getElementById("sheetCloseBtn").innerHTML = UI.icon("close", 18);
    document.getElementById("fabQuickAdd").innerHTML = UI.icon("plus", 24);

    document.getElementById("sheetCloseBtn").addEventListener("click", UI.closeSheet);
    document.getElementById("sheetBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "sheetBackdrop") UI.closeSheet();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { UI.closeSheet(); UI.closeDialog(); }
    });

    document.getElementById("btnDownload").addEventListener("click", handleDownload);
    document.getElementById("btnUpload").addEventListener("click", handleUpload);
    document.getElementById("fabQuickAdd").addEventListener("click", handleFabQuickAdd);
    document.getElementById("btnThemeToggle").addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const next = isDark ? "light" : "dark";
      store.saveSettings({ theme: next }, { silent: true });
      applyTheme(next);
    });

    store.subscribe((reason) => {
      if (reason === "sync:start" || reason === "sync:end" || reason === "sync:upload") {
        updateHeaderStatus();
        return;
      }
      if (reason === "sync:queued") {
        scheduleAutoSync(1200);
        return;
      }
      if (reason === "sync:download") {
        renderCurrentView();
        return;
      }
      renderCurrentView();
      if (reason && (reason.startsWith("collection:") || reason === "settings" || reason === "starter" || reason === "import")) {
        scheduleAutoSync(2500);
      }
    });

    if (location.hash && !location.hash.startsWith("#connect=")) {
      currentRoute = location.hash.slice(1) || "home";
    }
    window.addEventListener("hashchange", () => {
      if (location.hash.startsWith("#connect=")) {
        handleConnectHash();
      } else {
        const r = location.hash.slice(1) || "home";
        if (r !== currentRoute) {
          currentRoute = r;
          renderCurrentView();
        }
      }
    });

    renderCurrentView();
    const isConnect = location.hash.startsWith("#connect=");
    handleConnectHash();

    if (!isConnect) {
      setTimeout(() => runAutoSync("startup"), 400);
    }

    const triggerResumeSync = () => {
      const now = Date.now();
      if (now - lastResumeCheckMs < 10000) return;
      lastResumeCheckMs = now;
      runAutoSync("resume");
    };

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") triggerResumeSync();
    });
    window.addEventListener("focus", triggerResumeSync);
    window.addEventListener("online", () => runAutoSync("online"));
    setInterval(() => {
      if (document.visibilityState === "visible") runAutoSync("poll");
    }, 45000);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
