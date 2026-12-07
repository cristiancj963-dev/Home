(function () {
  "use strict";

  const Schema = window.HomeSchema;
  const UI = window.HomeUI;

  // =========================================================================
  // 1. INICIO (HOY)
  // =========================================================================

  function renderHomeView(container, store, app) {
    const settings = store.getSettings();
    const syncMeta = store.getSyncMeta();
    const members = store.getActive("members");
    const today = UI.todayISO(0);
    const activeCount = store.countActiveRecords();

    const chores = store.getActive("chores");
    const dueChores = chores.filter((c) => !c.nextDueDate || c.nextDueDate <= today);
    const tasks = store.getActive("tasks").filter((t) => t.status !== "done");
    const shoppingItems = store.getActive("shoppingItems").filter((i) => !i.checked);
    const pantrySoon = store.getActive("pantryItems").filter((p) => p.expiryDate && UI.daysBetween(today, p.expiryDate) <= 3);
    const calEventsToday = store.getActive("calendarEvents").filter((e) => UI.normalizeDateISO(e.date) === today);
    const momentsToday = store.getActive("moments")
      .filter((m) => UI.normalizeDateISO(m.targetDate) === today)
      .map((m) => ({
        id: m.id,
        _isMoment: true,
        kind: m.kind,
        title: `${m.icon || "⏳"} ${m.title}`,
        allDay: true,
        color: m.color || (m.kind === "countdown" ? "#a45aea" : "#3fb4e2")
      }));
    const eventsToday = [...calEventsToday, ...momentsToday];
    const pinnedNotes = store.getActive("notes").filter((n) => n.pinned);

    const activeMember = members.find((m) => m.id === settings.activeMemberId) || null;
    const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));

    let onboardingHtml = "";
    if (activeCount === 0) {
      onboardingHtml = `
        <div class="card" style="border-color:var(--lamp);background:var(--lamp-soft);margin-bottom:16px">
          <div class="card-title-row">
            <h3 class="card-title">👋 Bienvenido a ${UI.esc(settings.householdName || "Home")}</h3>
          </div>
          <p style="margin:0 0 12px;font-size:14px;color:var(--ink)">
            ${settings.googleScriptUrl
              ? "Tu hoja de cálculo ya está configurada, pero este dispositivo aún está vacío. Pulsa <strong>Descargar</strong> para traer los datos del hogar sin riesgo."
              : "Tu hogar está vacío y listo para empezar. Si ya tienes un Google Sheet familiar, configúralo y pulsa <strong>Descargar</strong>; si empiezas de cero, puedes cargar datos de ejemplo o añadir tu primer miembro."}
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${settings.googleScriptUrl
              ? `<button type="button" class="btn btn-primary btn-sm" id="homeQuickDownload">${UI.icon("download", 16)} Descargar de Google Sheets</button>`
              : `<button type="button" class="btn btn-primary btn-sm" id="homeGoSettings">${UI.icon("settings", 16)} Conectar Google Sheets</button>`}
            <button type="button" class="btn btn-secondary btn-sm" id="homeLoadDemo">✨ Cargar datos de ejemplo</button>
          </div>
        </div>
      `;
    } else if (settings.googleScriptUrl && !syncMeta.hasSyncedFromCloud) {
      onboardingHtml = `
        <div class="card" style="border-color:var(--info);margin-bottom:16px">
          <div class="card-title-row">
            <h3 class="card-title">☁️ Sincronización pendiente de descarga inicial</h3>
            <button type="button" class="btn btn-info btn-sm" id="homeQuickDownload">${UI.icon("download", 15)} Descargar</button>
          </div>
          <p style="margin:0;font-size:13px;color:var(--ink-2)">Para proteger los datos existentes en tu Google Sheet, descarga primero antes de subir cambios.</p>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">${UI.getGreetingEs()}${activeMember ? ", " + UI.esc(activeMember.name) : ""}</h1>
          <p class="page-sub">${UI.esc(settings.householdName)} · ${new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-nav="members">${UI.icon("users", 16)} ${members.length} ${members.length === 1 ? "miembro" : "miembros"}</button>
      </div>

      ${onboardingHtml}

      <div class="stats-strip">
        <button type="button" class="stat-tile" data-nav="chores">
          <span class="stat-val" style="color:${dueChores.length ? "var(--lamp-deep)" : "var(--done)"}">${dueChores.length}</span>
          <span class="stat-lbl">✨ Rutinas para hoy</span>
        </button>
        <button type="button" class="stat-tile" data-nav="shopping">
          <span class="stat-val">${shoppingItems.length}</span>
          <span class="stat-lbl">🛒 Pendientes compra</span>
        </button>
        <button type="button" class="stat-tile" data-nav="pantry">
          <span class="stat-val" style="color:${pantrySoon.length ? "var(--late)" : "inherit"}">${pantrySoon.length}</span>
          <span class="stat-lbl">🫙 Usar pronto</span>
        </button>
        <button type="button" class="stat-tile" data-nav="tasks">
          <span class="stat-val">${tasks.length}</span>
          <span class="stat-lbl">✅ Tareas abiertas</span>
        </button>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">✨ Rutinas de hoy</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="chores">Ver todas</button>
          </div>
          ${dueChores.length === 0
            ? '<div class="empty-box" style="padding:16px"><span class="emoji">🎉</span>Todo al día por hoy</div>'
            : `<div class="row-list">${dueChores.slice(0, 6).map((c) => {
                const mem = memberMap[c.assignedTo];
                const isLate = c.nextDueDate && c.nextDueDate < today;
                return `<div class="item-row">
                  <button type="button" class="check-circle" data-complete-chore="${UI.esc(c.id)}" title="Marcar hecha">${UI.icon("check", 15)}</button>
                  <div class="item-body">
                    <div class="item-title">${UI.esc(c.emoji || "✨")} ${UI.esc(c.title)}</div>
                    <div class="item-meta">
                      ${UI.memberBadgeHtml(mem, 18)}
                      ${isLate ? '<span class="badge badge-late">Atrasada</span>' : '<span class="badge badge-soon">Hoy</span>'}
                      ${c.streak ? `<span>🔥 ${c.streak}</span>` : ""}
                    </div>
                  </div>
                </div>`;
              }).join("")}</div>`}
        </div>

        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">📅 Agenda de hoy y tareas</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="calendar">Calendario</button>
          </div>
          ${eventsToday.length === 0 && tasks.length === 0
            ? '<div class="empty-box" style="padding:16px"><span class="emoji">☀️</span>Día despejado</div>'
            : `<div class="row-list">
                ${eventsToday.map((ev) => `<div class="item-row">
                  <span class="cal-dot" style="width:10px;height:10px;background:${UI.esc(ev.color || "#a45aea")}"></span>
                  <div class="item-body">
                    <div class="item-title">${UI.esc(ev.title)} ${ev._isMoment ? `<span class="badge badge-soon">${ev.kind === "countdown" ? "Cuenta atrás" : "Momento"}</span>` : ""}</div>
                    <div class="item-meta">${ev._isMoment ? "Sincronizado desde Momentos" : (ev.allDay ? "Todo el día" : `${UI.esc(ev.startTime || "")}${ev.endTime ? " - " + UI.esc(ev.endTime) : ""}`)}</div>
                  </div>
                </div>`).join("")}
                ${tasks.slice(0, 4).map((t) => {
                  const pr = Schema.PRIORITIES.find((p) => p.id === t.priority) || Schema.PRIORITIES[2];
                  return `<div class="item-row">
                    <button type="button" class="check-circle" data-toggle-task="${UI.esc(t.id)}">${UI.icon("check", 15)}</button>
                    <div class="item-body">
                      <div class="item-title">${UI.esc(t.title)}</div>
                      <div class="item-meta">
                        <span class="badge" style="color:${pr.color}">${UI.esc(pr.label)}</span>
                        ${t.dueDate ? `<span>${UI.formatDateEs(t.dueDate)}</span>` : ""}
                      </div>
                    </div>
                  </div>`;
                }).join("")}
              </div>`}
        </div>
      </div>

      ${pinnedNotes.length ? `
        <div class="card" style="margin-top:14px">
          <div class="card-title-row">
            <h3 class="card-title">📌 Notas fijadas</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="notes">Todas las notas</button>
          </div>
          <div class="notes-grid">
            ${pinnedNotes.map((n) => {
              const nc = Schema.NOTE_COLORS.find((c) => c.id === n.color) || Schema.NOTE_COLORS[0];
              const isDark = document.documentElement.getAttribute("data-theme") === "dark";
              return `<div class="note-card" style="background:${isDark ? nc.softDark : nc.softLight};border-color:${nc.hex}55">
                <strong>${UI.esc(n.title)}</strong>
                <div class="note-body">${UI.esc(n.body)}</div>
              </div>`;
            }).join("")}
          </div>
        </div>
      ` : ""}
    `;

    container.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", () => app.navigate(el.getAttribute("data-nav")));
    });
    const dlBtn = container.querySelector("#homeQuickDownload");
    if (dlBtn) dlBtn.addEventListener("click", () => app.handleDownload());
    const goSet = container.querySelector("#homeGoSettings");
    if (goSet) goSet.addEventListener("click", () => app.navigate("settings"));
    const demoBtn = container.querySelector("#homeLoadDemo");
    if (demoBtn) {
      demoBtn.addEventListener("click", () => {
        store.loadStarterData();
        UI.showToast("Datos de ejemplo cargados", "success");
      });
    }
    container.querySelectorAll("[data-complete-chore]").forEach((btn) => {
      btn.addEventListener("click", () => completeChore(store, btn.getAttribute("data-complete-chore")));
    });
    container.querySelectorAll("[data-toggle-task]").forEach((btn) => {
      btn.addEventListener("click", () => toggleTaskDone(store, btn.getAttribute("data-toggle-task")));
    });
  }

  // =========================================================================
  // 2. RUTINAS DEL HOGAR + PUNTOS
  // =========================================================================

  let choresTab = "today"; // today | late | all | points

  function completeChore(store, choreId) {
    const chore = store.getById("chores", choreId);
    if (!chore) return;
    const settings = store.getSettings();
    const members = store.getActive("members");
    const today = UI.todayISO(0);

    const whoId = settings.activeMemberId || chore.assignedTo || (members[0] && members[0].id) || "";
    let nextAssigned = chore.assignedTo || "";
    if (chore.rotate && members.length > 1) {
      const idx = members.findIndex((m) => m.id === (chore.assignedTo || whoId));
      nextAssigned = members[(idx + 1) % members.length].id;
    }

    const nextDue = UI.nextChoreDueDate(chore);
    store.upsert("chores", {
      id: chore.id,
      lastDoneDate: today,
      nextDueDate: nextDue,
      assignedTo: nextAssigned,
      streak: Number(chore.streak || 0) + 1
    });

    store.upsert("choreLogs", {
      choreId: chore.id,
      choreTitle: chore.title,
      memberId: whoId,
      points: Number(chore.points || 10),
      doneDate: today
    });

    UI.showToast(`¡${chore.title} hecha! +${chore.points || 10} pts`, "success");
  }

  function openChoreSheet(store, existing) {
    const members = store.getActive("members");
    const isEdit = Boolean(existing);
    const c = existing || {
      title: "",
      emoji: "✨",
      frequency: "weekly",
      intervalDays: 3,
      nextDueDate: UI.todayISO(0),
      assignedTo: members[0] ? members[0].id : "",
      rotate: true,
      points: 10
    };

    UI.openSheet({
      title: isEdit ? "Editar rutina" : "Nueva rutina del hogar",
      content: `
        <form id="choreForm">
          <div class="form-row-2">
            <div class="field">
              <label>Nombre</label>
              <input class="input" name="title" required placeholder="Ej. Regar las plantas" value="${UI.esc(c.title)}">
            </div>
            <div class="field">
              <label>Icono (emoji)</label>
              <input class="input" name="emoji" maxlength="4" value="${UI.esc(c.emoji || "✨")}">
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label>Frecuencia</label>
              <select class="select" name="frequency">
                <option value="daily" ${c.frequency === "daily" ? "selected" : ""}>Cada día</option>
                <option value="every_n_days" ${c.frequency === "every_n_days" ? "selected" : ""}>Cada X días</option>
                <option value="weekly" ${c.frequency === "weekly" ? "selected" : ""}>Semanal</option>
                <option value="monthly" ${c.frequency === "monthly" ? "selected" : ""}>Mensual</option>
              </select>
            </div>
            <div class="field">
              <label>Intervalo (días)</label>
              <input class="input" type="number" min="1" max="365" name="intervalDays" value="${Number(c.intervalDays || 3)}">
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label>Próxima fecha</label>
              <input class="input" type="date" name="nextDueDate" value="${UI.esc(c.nextDueDate || UI.todayISO(0))}">
            </div>
            <div class="field">
              <label>Puntos</label>
              <input class="input" type="number" min="1" max="200" name="points" value="${Number(c.points || 10)}">
            </div>
          </div>
          <div class="field">
            <label>Responsable actual</label>
            <select class="select" name="assignedTo">
              <option value="">Cualquiera</option>
              ${members.map((m) => `<option value="${UI.esc(m.id)}" ${c.assignedTo === m.id ? "selected" : ""}>${UI.esc(m.name)}</option>`).join("")}
            </select>
          </div>
          <div class="switch-row">
            <div>
              <strong>Rotación automática</strong>
              <div style="font-size:12px;color:var(--ink-2)">Pasa al siguiente miembro al completarla</div>
            </div>
            <button type="button" class="toggle ${c.rotate ? "is-on" : ""}" id="choreRotateToggle"></button>
          </div>
          <div style="display:flex;gap:8px;margin-top:14px">
            <button type="submit" class="btn btn-primary" style="flex:1">${isEdit ? "Guardar cambios" : "Añadir rutina"}</button>
            ${isEdit ? `<button type="button" class="btn btn-danger" id="deleteChoreBtn">${UI.icon("trash", 17)}</button>` : ""}
          </div>
        </form>
      `,
      onMount(body) {
        let rotate = Boolean(c.rotate);
        const tog = body.querySelector("#choreRotateToggle");
        tog.addEventListener("click", () => {
          rotate = !rotate;
          tog.classList.toggle("is-on", rotate);
        });
        body.querySelector("#choreForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.upsert("chores", {
            id: c.id,
            title: String(fd.get("title") || "").trim(),
            emoji: String(fd.get("emoji") || "✨").trim(),
            frequency: String(fd.get("frequency") || "weekly"),
            intervalDays: Number(fd.get("intervalDays") || 1),
            nextDueDate: String(fd.get("nextDueDate") || UI.todayISO(0)),
            assignedTo: String(fd.get("assignedTo") || ""),
            points: Number(fd.get("points") || 10),
            rotate: rotate,
            streak: Number(c.streak || 0),
            steps: c.steps || []
          });
          UI.closeSheet();
          UI.showToast(isEdit ? "Rutina actualizada" : "Rutina añadida", "success");
        });
        const delBtn = body.querySelector("#deleteChoreBtn");
        if (delBtn) {
          delBtn.addEventListener("click", () => {
            store.softDelete("chores", c.id);
            UI.closeSheet();
            UI.showToast("Rutina movida a la papelera", "info");
          });
        }
      }
    });
  }

  function renderChoresView(container, store) {
    const today = UI.todayISO(0);
    const chores = store.getActive("chores");
    const members = store.getActive("members");
    const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));
    const logs = store.getActive("choreLogs");

    const dayStripHtml = Array.from({ length: 7 }, (_, i) => {
      const iso = UI.todayISO(i);
      const d = UI.parseLocalDate(iso);
      const count = chores.filter((c) => c.nextDueDate === iso).length;
      return `<div class="day-cell ${i === 0 ? "is-selected" : ""}">
        <span>${UI.WEEKDAYS_SHORT_ES[d.getDay()]}</span>
        <strong>${d.getDate()}</strong>
        <span>${count ? count + "·" : "—"}</span>
      </div>`;
    }).join("");

    let list = chores;
    if (choresTab === "today") {
      list = chores.filter((c) => !c.nextDueDate || c.nextDueDate <= today);
    } else if (choresTab === "late") {
      list = chores.filter((c) => c.nextDueDate && c.nextDueDate < today);
    }

    let mainBody = "";
    if (choresTab === "points") {
      const totals = {};
      members.forEach((m) => { totals[m.id] = 0; });
      logs.forEach((l) => {
        if (l.memberId) totals[l.memberId] = (totals[l.memberId] || 0) + Number(l.points || 0);
      });
      const maxPts = Math.max(10, ...Object.values(totals));
      mainBody = `
        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">🏆 Puntos y reparto justo</h3>
            <span class="badge">${logs.length} completadas</span>
          </div>
          ${members.length === 0
            ? '<div class="empty-box">Añade miembros para ver el reparto de puntos.</div>'
            : `<div class="row-list">${members.map((m) => {
                const pts = totals[m.id] || 0;
                const pct = Math.min(100, Math.round((pts / maxPts) * 100));
                return `<div style="padding:8px 0">
                  <div style="display:flex;justify-content:space-between;margin-bottom:6px">
                    ${UI.memberBadgeHtml(m, 22)}
                    <strong class="mono">${pts} pts</strong>
                  </div>
                  <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${UI.esc(m.color)}"></div></div>
                </div>`;
              }).join("")}</div>`}
        </div>
      `;
    } else {
      mainBody = list.length === 0
        ? '<div class="card empty-box"><span class="emoji">✨</span>No hay rutinas en esta vista.</div>'
        : `<div class="card"><div class="row-list">${list.map((c) => {
            const mem = memberMap[c.assignedTo];
            const diff = c.nextDueDate ? UI.daysBetween(today, c.nextDueDate) : 0;
            return `<div class="item-row">
              <button type="button" class="check-circle" data-complete-chore="${UI.esc(c.id)}">${UI.icon("check", 15)}</button>
              <div class="item-body" data-edit-chore="${UI.esc(c.id)}" style="cursor:pointer">
                <div class="item-title">${UI.esc(c.emoji || "✨")} ${UI.esc(c.title)}</div>
                <div class="item-meta">
                  ${UI.memberBadgeHtml(mem, 18)}
                  <span class="badge ${diff < 0 ? "badge-late" : (diff === 0 ? "badge-soon" : "")}">${UI.formatDateEs(c.nextDueDate)}</span>
                  ${c.rotate ? '<span class="badge badge-info">Se turnan</span>' : ""}
                  ${c.streak ? `<span>🔥 ${c.streak}</span>` : ""}
                </div>
              </div>
              <button type="button" class="icon-btn" data-edit-chore="${UI.esc(c.id)}">${UI.icon("edit", 16)}</button>
            </div>`;
          }).join("")}</div></div>`;
    }

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Rutinas del hogar</h1>
          <p class="page-sub">Tareas repetitivas con rotación automática y rachas</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="addChoreBtn">${UI.icon("plus", 16)} Nueva rutina</button>
      </div>
      <div class="day-strip">${dayStripHtml}</div>
      <div class="segmented" style="margin-bottom:14px">
        <button type="button" class="seg-btn ${choresTab === "today" ? "is-active" : ""}" data-ctab="today">Para hoy</button>
        <button type="button" class="seg-btn ${choresTab === "late" ? "is-active" : ""}" data-ctab="late">Atrasadas</button>
        <button type="button" class="seg-btn ${choresTab === "all" ? "is-active" : ""}" data-ctab="all">Todas</button>
        <button type="button" class="seg-btn ${choresTab === "points" ? "is-active" : ""}" data-ctab="points">🏆 Puntos</button>
      </div>
      ${mainBody}
    `;

    container.querySelector("#addChoreBtn").addEventListener("click", () => openChoreSheet(store, null));
    container.querySelectorAll("[data-ctab]").forEach((b) => {
      b.addEventListener("click", () => {
        choresTab = b.getAttribute("data-ctab");
        renderChoresView(container, store);
      });
    });
    container.querySelectorAll("[data-complete-chore]").forEach((b) => {
      b.addEventListener("click", () => completeChore(store, b.getAttribute("data-complete-chore")));
    });
    container.querySelectorAll("[data-edit-chore]").forEach((b) => {
      b.addEventListener("click", () => {
        const ch = store.getById("chores", b.getAttribute("data-edit-chore"));
        if (ch) openChoreSheet(store, ch);
      });
    });
  }

  // =========================================================================
  // 3. TAREAS Y PROYECTOS
  // =========================================================================

  let tasksFilter = "open"; // open | mine | done

  function toggleTaskDone(store, id) {
    const t = store.getById("tasks", id);
    if (!t) return;
    const nextStatus = t.status === "done" ? "open" : "done";
    store.upsert("tasks", { id: t.id, status: nextStatus });
    UI.showToast(nextStatus === "done" ? "Tarea completada" : "Tarea reabierta", "success");
  }

  function openTaskSheet(store, existing) {
    const members = store.getActive("members");
    const projects = store.getActive("projects").filter((p) => !p.archived);
    const isEdit = Boolean(existing);
    const t = existing || {
      title: "",
      description: "",
      projectId: "",
      priority: "normal",
      status: "open",
      dueDate: "",
      assignedTo: "",
      subtasks: []
    };

    UI.openSheet({
      title: isEdit ? "Editar tarea" : "Nueva tarea",
      content: `
        <form id="taskForm">
          <div class="field">
            <label>Título</label>
            <input class="input" name="title" required placeholder="Ej. Llamar al fontanero" value="${UI.esc(t.title)}">
          </div>
          <div class="field">
            <label>Notas / Detalles</label>
            <textarea class="textarea" name="description" placeholder="Opcional">${UI.esc(t.description || "")}</textarea>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label>Prioridad</label>
              <select class="select" name="priority">
                ${Schema.PRIORITIES.map((p) => `<option value="${p.id}" ${t.priority === p.id ? "selected" : ""}>${p.label}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label>Fecha límite</label>
              <input class="input" type="date" name="dueDate" value="${UI.esc(t.dueDate || "")}">
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label>Responsable</label>
              <select class="select" name="assignedTo">
                <option value="">Cualquiera</option>
                ${members.map((m) => `<option value="${UI.esc(m.id)}" ${t.assignedTo === m.id ? "selected" : ""}>${UI.esc(m.name)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label>Proyecto</label>
              <select class="select" name="projectId">
                <option value="">Sin proyecto</option>
                ${projects.map((p) => `<option value="${UI.esc(p.id)}" ${t.projectId === p.id ? "selected" : ""}>${UI.esc(p.icon || "📁")} ${UI.esc(p.title)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="field">
            <label>Subtareas (una por línea)</label>
            <textarea class="textarea" name="subtasksText" placeholder="Paso 1&#10;Paso 2">${UI.esc((t.subtasks || []).map((s) => s.text).join("\n"))}</textarea>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button type="submit" class="btn btn-primary" style="flex:1">${isEdit ? "Guardar" : "Crear tarea"}</button>
            ${isEdit ? `<button type="button" class="btn btn-danger" id="delTaskBtn">${UI.icon("trash", 17)}</button>` : ""}
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("#taskForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const lines = String(fd.get("subtasksText") || "").split(/\n+/).map((s) => s.trim()).filter(Boolean);
          const prevSub = t.subtasks || [];
          const subtasks = lines.map((txt, idx) => ({
            text: txt,
            done: prevSub[idx] ? Boolean(prevSub[idx].done) : false
          }));
          store.upsert("tasks", {
            id: t.id,
            title: String(fd.get("title") || "").trim(),
            description: String(fd.get("description") || "").trim(),
            priority: String(fd.get("priority") || "normal"),
            dueDate: String(fd.get("dueDate") || ""),
            assignedTo: String(fd.get("assignedTo") || ""),
            projectId: String(fd.get("projectId") || ""),
            status: t.status || "open",
            subtasks: subtasks
          });
          UI.closeSheet();
          UI.showToast(isEdit ? "Tarea actualizada" : "Tarea creada", "success");
        });
        const del = body.querySelector("#delTaskBtn");
        if (del) {
          del.addEventListener("click", () => {
            store.softDelete("tasks", t.id);
            UI.closeSheet();
            UI.showToast("Tarea movida a la papelera", "info");
          });
        }
      }
    });
  }

  function openProjectSheet(store) {
    UI.openSheet({
      title: "Nuevo proyecto",
      content: `
        <form id="projForm">
          <div class="form-row-2">
            <div class="field"><label>Nombre</label><input class="input" name="title" required placeholder="Ej. Reforma baño"></div>
            <div class="field"><label>Icono</label><input class="input" name="icon" value="🛠️" maxlength="4"></div>
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%">Crear proyecto</button>
        </form>
      `,
      onMount(body) {
        body.querySelector("#projForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.upsert("projects", {
            title: String(fd.get("title") || "").trim(),
            icon: String(fd.get("icon") || "📁").trim(),
            color: Schema.MEMBER_COLORS[2],
            archived: false
          });
          UI.closeSheet();
          UI.showToast("Proyecto creado", "success");
        });
      }
    });
  }

  function renderTasksView(container, store) {
    const settings = store.getSettings();
    const tasks = store.getActive("tasks");
    const projects = store.getActive("projects").filter((p) => !p.archived);
    const members = store.getActive("members");
    const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));
    const projMap = Object.fromEntries(projects.map((p) => [p.id, p]));

    let filtered = tasks;
    if (tasksFilter === "open") filtered = tasks.filter((t) => t.status !== "done");
    if (tasksFilter === "mine") filtered = tasks.filter((t) => t.status !== "done" && (!t.assignedTo || t.assignedTo === settings.activeMemberId));
    if (tasksFilter === "done") filtered = tasks.filter((t) => t.status === "done");

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Tareas y proyectos</h1>
          <p class="page-sub">Organiza recados y proyectos domésticos</p>
        </div>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn btn-secondary btn-sm" id="addProjBtn">+ Proyecto</button>
          <button type="button" class="btn btn-primary btn-sm" id="addTaskBtn">${UI.icon("plus", 16)} Tarea</button>
        </div>
      </div>

      ${projects.length ? `
        <div class="chips-row" style="margin-bottom:12px">
          ${projects.map((p) => `<span class="chip">${UI.esc(p.icon || "📁")} ${UI.esc(p.title)}</span>`).join("")}
        </div>
      ` : ""}

      <div class="segmented" style="margin-bottom:14px">
        <button type="button" class="seg-btn ${tasksFilter === "open" ? "is-active" : ""}" data-tf="open">Abiertas</button>
        <button type="button" class="seg-btn ${tasksFilter === "mine" ? "is-active" : ""}" data-tf="mine">Mías</button>
        <button type="button" class="seg-btn ${tasksFilter === "done" ? "is-active" : ""}" data-tf="done">Completadas</button>
      </div>

      <div class="card">
        ${filtered.length === 0
          ? '<div class="empty-box"><span class="emoji">✅</span>No hay tareas en esta lista.</div>'
          : `<div class="row-list">${filtered.map((t) => {
              const pr = Schema.PRIORITIES.find((p) => p.id === t.priority) || Schema.PRIORITIES[2];
              const mem = memberMap[t.assignedTo];
              const proj = projMap[t.projectId];
              const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
              const doneSubs = subs.filter((s) => s.done).length;
              return `<div class="item-row ${t.status === "done" ? "is-done" : ""}">
                <button type="button" class="check-circle ${t.status === "done" ? "is-checked" : ""}" data-toggle-task="${UI.esc(t.id)}">${UI.icon("check", 15)}</button>
                <div class="item-body" data-edit-task="${UI.esc(t.id)}" style="cursor:pointer">
                  <div class="item-title">${UI.esc(t.title)}</div>
                  <div class="item-meta">
                    <span class="badge" style="color:${pr.color}">${UI.esc(pr.label)}</span>
                    ${proj ? `<span class="badge">${UI.esc(proj.icon)} ${UI.esc(proj.title)}</span>` : ""}
                    ${t.dueDate ? `<span>${UI.formatDateEs(t.dueDate)}</span>` : ""}
                    ${subs.length ? `<span>${doneSubs}/${subs.length} pasos</span>` : ""}
                    ${mem ? UI.memberBadgeHtml(mem, 16) : ""}
                  </div>
                </div>
                <button type="button" class="icon-btn" data-edit-task="${UI.esc(t.id)}">${UI.icon("edit", 16)}</button>
              </div>`;
            }).join("")}</div>`}
      </div>
    `;

    container.querySelector("#addTaskBtn").addEventListener("click", () => openTaskSheet(store, null));
    container.querySelector("#addProjBtn").addEventListener("click", () => openProjectSheet(store));
    container.querySelectorAll("[data-tf]").forEach((b) => {
      b.addEventListener("click", () => {
        tasksFilter = b.getAttribute("data-tf");
        renderTasksView(container, store);
      });
    });
    container.querySelectorAll("[data-toggle-task]").forEach((b) => {
      b.addEventListener("click", () => toggleTaskDone(store, b.getAttribute("data-toggle-task")));
    });
    container.querySelectorAll("[data-edit-task]").forEach((b) => {
      b.addEventListener("click", () => {
        const t = store.getById("tasks", b.getAttribute("data-edit-task"));
        if (t) openTaskSheet(store, t);
      });
    });
  }

  // =========================================================================
  // 4. LISTAS DE COMPRA + PUT AWAY A DESPENSA
  // =========================================================================

  let activeListId = null;

  function openPutAwaySheet(store, boughtItems) {
    UI.openSheet({
      title: "Guardar comprados en Despensa",
      subtitle: `${boughtItems.length} artículos comprados pasarán a tu inventario`,
      content: `
        <form id="putAwayForm">
          <div class="field">
            <label>Zona predeterminada</label>
            <select class="select" name="zone">
              ${Schema.PANTRY_ZONES.map((z) => `<option value="${z.id}">${z.emoji} ${z.label}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>Caducidad estimada (días desde hoy)</label>
            <input class="input" type="number" min="1" max="730" name="days" value="10">
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%">🫙 Pasar a Despensa y limpiar lista</button>
        </form>
      `,
      onMount(body) {
        body.querySelector("#putAwayForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const zone = String(fd.get("zone") || "nevera");
          const days = Number(fd.get("days") || 10);
          const exp = UI.todayISO(days);
          boughtItems.forEach((it) => {
            store.upsert("pantryItems", {
              name: it.name,
              zone: zone,
              quantity: Number(it.quantity || 1),
              unit: it.unit || "ud",
              expiryDate: exp,
              lowThreshold: 1,
              note: it.note || ""
            });
            store.softDelete("shoppingItems", it.id);
          });
          UI.closeSheet();
          UI.showToast(`${boughtItems.length} productos guardados en Despensa`, "success");
        });
      }
    });
  }

  function renderShoppingView(container, store) {
    const lists = store.getActive("shoppingLists");
    const itemsAll = store.getActive("shoppingItems");

    if (!activeListId || !lists.some((l) => l.id === activeListId)) {
      activeListId = lists[0] ? lists[0].id : null;
    }

    const currentList = lists.find((l) => l.id === activeListId) || null;
    const listItems = currentList ? itemsAll.filter((i) => i.listId === currentList.id) : [];
    const pending = listItems.filter((i) => !i.checked);
    const bought = listItems.filter((i) => i.checked);

    // Agrupar pendientes por pasillo
    const aisleMap = {};
    pending.forEach((it) => {
      const a = it.aisle || "otros";
      if (!aisleMap[a]) aisleMap[a] = [];
      aisleMap[a].push(it);
    });

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Listas de compra</h1>
          <p class="page-sub">Organizadas por pasillos del súper y conectadas con la despensa</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="newListBtn">+ Nueva lista</button>
      </div>

      <div class="chips-row" style="margin-bottom:14px">
        ${lists.map((l) => {
          const count = itemsAll.filter((i) => i.listId === l.id && !i.checked).length;
          return `<button type="button" class="chip ${l.id === activeListId ? "is-active" : ""}" data-pick-list="${UI.esc(l.id)}">
            ${UI.esc(l.icon || "🛒")} ${UI.esc(l.name)} <span class="badge">${count}</span>
          </button>`;
        }).join("")}
      </div>

      ${!currentList ? `
        <div class="card empty-box">
          <span class="emoji">🛒</span>
          Crea tu primera lista de compra para empezar.
        </div>
      ` : `
        <div class="card">
          <form id="quickShopForm" style="display:flex;gap:8px;flex-wrap:wrap">
            <input class="input" name="name" required placeholder="Añadir artículo (ej. Leche, Pan...)" style="flex:2;min-width:180px">
            <input class="input" name="quantity" type="number" step="any" min="0.1" value="1" style="width:76px">
            <select class="select" name="aisle" style="flex:1;min-width:140px">
              ${Schema.AISLES.map((a) => `<option value="${a.id}">${a.emoji} ${a.label}</option>`).join("")}
            </select>
            <button type="submit" class="btn btn-primary">${UI.icon("plus", 18)}</button>
          </form>
        </div>

        <div class="card">
          <div class="card-title-row">
            <h3 class="card-title">Por comprar (${pending.length})</h3>
            ${lists.length > 1 ? `<button type="button" class="btn btn-ghost btn-sm" id="delCurrentListBtn">${UI.icon("trash", 14)} Borrar lista</button>` : ""}
          </div>
          ${pending.length === 0
            ? '<div class="empty-box" style="padding:16px"><span class="emoji">🛍️</span>Lista vacía, ¡todo comprado!</div>'
            : Object.keys(aisleMap).map((aisleId) => {
                const aObj = Schema.AISLES.find((x) => x.id === aisleId) || Schema.AISLES[11];
                return `<div style="margin-bottom:12px">
                  <div style="font-size:12px;font-weight:700;color:var(--ink-2);margin:6px 0">${aObj.emoji} ${UI.esc(aObj.label)}</div>
                  <div class="row-list">
                    ${aisleMap[aisleId].map((it) => `<div class="item-row">
                      <button type="button" class="check-circle" data-check-item="${UI.esc(it.id)}">${UI.icon("check", 15)}</button>
                      <div class="item-body">
                        <div class="item-title">${UI.esc(it.name)}</div>
                        <div class="item-meta"><span>${it.quantity || 1} ${UI.esc(it.unit || "ud")}</span>${it.note ? `<span>· ${UI.esc(it.note)}</span>` : ""}</div>
                      </div>
                      <button type="button" class="icon-btn" data-del-item="${UI.esc(it.id)}">${UI.icon("trash", 15)}</button>
                    </div>`).join("")}
                  </div>
                </div>`;
              }).join("")}
        </div>

        ${bought.length ? `
          <div class="card">
            <div class="card-title-row" style="flex-wrap:wrap">
              <h3 class="card-title">Comprado (${bought.length})</h3>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-primary btn-sm" id="putAwayBtn">🫙 Guardar en Despensa</button>
                <button type="button" class="btn btn-ghost btn-sm" id="clearBoughtBtn">Limpiar</button>
              </div>
            </div>
            <div class="row-list">
              ${bought.map((it) => `<div class="item-row is-done">
                <button type="button" class="check-circle is-checked" data-check-item="${UI.esc(it.id)}">${UI.icon("check", 15)}</button>
                <div class="item-body"><div class="item-title">${UI.esc(it.name)}</div></div>
              </div>`).join("")}
            </div>
          </div>
        ` : ""}
      `}
    `;

    container.querySelectorAll("[data-pick-list]").forEach((b) => {
      b.addEventListener("click", () => {
        activeListId = b.getAttribute("data-pick-list");
        renderShoppingView(container, store);
      });
    });

    const newListBtn = container.querySelector("#newListBtn");
    if (newListBtn) {
      newListBtn.addEventListener("click", () => {
        UI.openSheet({
          title: "Nueva lista de compra",
          content: `
            <form id="newListForm">
              <div class="field"><label>Nombre</label><input class="input" name="name" required placeholder="Ej. Ferretería, Mercadona..."></div>
              <div class="field"><label>Icono</label><input class="input" name="icon" value="🛒" maxlength="4"></div>
              <button type="submit" class="btn btn-primary" style="width:100%">Crear lista</button>
            </form>
          `,
          onMount(body) {
            body.querySelector("#newListForm").addEventListener("submit", (e) => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const created = store.upsert("shoppingLists", {
                name: String(fd.get("name") || "").trim(),
                icon: String(fd.get("icon") || "🛒").trim(),
                color: "#22c55e"
              });
              activeListId = created.id;
              UI.closeSheet();
              UI.showToast("Lista creada", "success");
            });
          }
        });
      });
    }

    const qForm = container.querySelector("#quickShopForm");
    if (qForm) {
      qForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        store.upsert("shoppingItems", {
          listId: currentList.id,
          name: String(fd.get("name") || "").trim(),
          quantity: Number(fd.get("quantity") || 1),
          unit: "ud",
          aisle: String(fd.get("aisle") || "otros"),
          note: "",
          checked: false,
          favorite: false
        });
        e.target.reset();
      });
    }

    container.querySelectorAll("[data-check-item]").forEach((b) => {
      b.addEventListener("click", () => {
        const it = store.getById("shoppingItems", b.getAttribute("data-check-item"));
        if (it) store.upsert("shoppingItems", { id: it.id, checked: !it.checked });
      });
    });

    container.querySelectorAll("[data-del-item]").forEach((b) => {
      b.addEventListener("click", () => store.softDelete("shoppingItems", b.getAttribute("data-del-item")));
    });

    const putAwayBtn = container.querySelector("#putAwayBtn");
    if (putAwayBtn) putAwayBtn.addEventListener("click", () => openPutAwaySheet(store, bought));

    const clearBoughtBtn = container.querySelector("#clearBoughtBtn");
    if (clearBoughtBtn) {
      clearBoughtBtn.addEventListener("click", () => {
        bought.forEach((it) => store.softDelete("shoppingItems", it.id));
        UI.showToast("Artículos comprados limpiados", "info");
      });
    }

    const delListBtn = container.querySelector("#delCurrentListBtn");
    if (delListBtn) {
      delListBtn.addEventListener("click", () => {
        store.softDelete("shoppingLists", currentList.id);
        activeListId = null;
        UI.showToast("Lista movida a la papelera", "info");
      });
    }
  }

  window.HomeViewsCore = {
    renderHomeView,
    renderChoresView,
    renderTasksView,
    renderShoppingView,
    openChoreSheet,
    openTaskSheet
  };
})();
