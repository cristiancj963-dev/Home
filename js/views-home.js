(function () {
  "use strict";

  const Schema = window.HomeSchema;
  const UI = window.HomeUI;

  // =========================================================================
  // 9. SERVICIOS Y LECTURAS (LUZ, AGUA, GAS)
  // =========================================================================

  function formatCompactVal(n) {
    const num = Number(n || 0);
    if (!isFinite(num)) return "0";
    return Number(num.toFixed(2)).toString();
  }

  function isCumulativeReadings(sortedEntries) {
    if (!sortedEntries || sortedEntries.length < 2) return false;
    const first = Number(sortedEntries[0].reading || 0);
    const last = Number(sortedEntries[sortedEntries.length - 1].reading || 0);
    if (first < 100 || last <= first * 1.02) return false;
    for (let i = 1; i < sortedEntries.length; i++) {
      if (Number(sortedEntries[i].reading || 0) < Number(sortedEntries[i - 1].reading || 0)) {
        return false;
      }
    }
    return true;
  }

  function renderUtilityChartSvg(entries, color) {
    if (!entries || entries.length < 2) {
      return '<div style="font-size:12px;color:var(--ink-2);padding:8px 0">Añade al menos 2 lecturas para ver la tendencia.</div>';
    }
    const sorted = [...entries].sort((a, b) =>
      UI.normalizeDateISO(a.date).localeCompare(UI.normalizeDateISO(b.date))
    );

    const cumulative = isCumulativeReadings(sorted);
    const points = [];
    if (cumulative) {
      for (let i = 1; i < sorted.length; i++) {
        points.push({
          date: sorted[i].date,
          val: Math.max(0, Number(sorted[i].reading) - Number(sorted[i - 1].reading))
        });
      }
    } else {
      for (let i = 0; i < sorted.length; i++) {
        points.push({
          date: sorted[i].date,
          val: Math.max(0, Number(sorted[i].reading || 0))
        });
      }
    }

    const maxV = Math.max(1, ...points.map((d) => d.val));
    const colW = 54;
    const barW = 28;
    const w = Math.max(280, points.length * colW + 16);
    const h = 110;
    const baselineY = 82;

    const bars = points.map((d, idx) => {
      const bh = d.val > 0 ? Math.max(6, Math.round((d.val / maxV) * 56)) : 3;
      const x = 12 + idx * colW + (colW - barW) / 2;
      const y = baselineY - bh;
      const valTxt = formatCompactVal(d.val);
      const dateTxt = UI.formatChartDateEs(d.date);
      return `<text x="${x + barW / 2}" y="${Math.max(12, y - 5)}" text-anchor="middle" font-size="10" font-weight="600" fill="currentColor" opacity="0.82">${UI.esc(valTxt)}</text>
        <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="6" fill="${color}" opacity="0.88"></rect>
        <text x="${x + barW / 2}" y="100" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.7">${UI.esc(dateTxt)}</text>`;
    }).join("");

    const modeHint = cumulative ? "Consumo entre lecturas" : "Valores registrados";
    return `<div style="font-size:11px;color:var(--ink-3);margin-bottom:4px">${modeHint}</div>
      <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px">
        <svg viewBox="0 0 ${w} ${h}" style="width:${w}px;min-width:100%;height:110px;display:block">${bars}</svg>
      </div>`;
  }

  function renderUtilitiesView(container, store) {
    const entries = store.getActive("utilities");

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Servicios y contadores</h1>
          <p class="page-sub">Seguimiento de luz, agua y gas para detectar subidas</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="addUtilBtn">${UI.icon("plus", 16)} Lectura</button>
      </div>

      <div class="grid-2">
        ${Schema.UTILITY_TYPES.map((ut) => {
          const list = entries
            .filter((e) => e.utilityType === ut.id)
            .sort((a, b) => UI.normalizeDateISO(b.date).localeCompare(UI.normalizeDateISO(a.date)));
          const latest = list[0];
          const prev = list[1];
          const deltaNum = latest && prev ? (Number(latest.reading) - Number(prev.reading)) : null;
          const deltaStr = deltaNum !== null
            ? `${deltaNum > 0 ? "+" : ""}${formatCompactVal(deltaNum)} ${ut.unit} último tramo`
            : "";
          const deltaCls = deltaNum !== null && deltaNum <= 0 ? "badge-done" : "badge-info";
          return `<div class="card">
            <div class="card-title-row">
              <h3 class="card-title">${ut.emoji} ${ut.label}</h3>
              <span class="badge">${ut.unit}</span>
            </div>
            <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px;flex-wrap:wrap">
              <span class="mono" style="font-size:24px;font-weight:700">${latest ? formatCompactVal(latest.reading) : "—"}</span>
              ${deltaNum !== null ? `<span class="badge ${deltaCls}">${UI.esc(deltaStr)}</span>` : ""}
            </div>
            ${renderUtilityChartSvg(list, ut.color)}
            ${list.length ? `<div class="row-list" style="margin-top:8px">${list.slice(0, 5).map((r) => `
              <div class="item-row" style="padding:7px 10px">
                <div class="item-body"><strong>${formatCompactVal(r.reading)} ${ut.unit}</strong> <span style="font-size:12px;color:var(--ink-2)">· ${UI.esc(UI.formatDateEs(r.date))}</span></div>
                <button type="button" class="icon-btn" data-del-util="${UI.esc(r.id)}">${UI.icon("trash", 14)}</button>
              </div>`).join("")}</div>` : ""}
          </div>`;
        }).join("")}
      </div>
    `;

    container.querySelector("#addUtilBtn").addEventListener("click", () => {
      UI.openSheet({
        title: "Nueva lectura de contador",
        content: `
          <form id="utilForm">
            <div class="field">
              <label>Servicio</label>
              <select class="select" name="utilityType">
                ${Schema.UTILITY_TYPES.map((u) => `<option value="${u.id}">${u.emoji} ${u.label} (${u.unit})</option>`).join("")}
              </select>
            </div>
            <div class="form-row-2">
              <div class="field"><label>Lectura del contador</label><input class="input" type="number" step="any" name="reading" required></div>
              <div class="field"><label>Fecha</label><input class="input" type="date" name="date" value="${UI.todayISO(0)}"></div>
            </div>
            <div class="field"><label>Nota</label><input class="input" name="note" placeholder="Opcional"></div>
            <button type="submit" class="btn btn-primary" style="width:100%">Guardar lectura</button>
          </form>
        `,
        onMount(body) {
          body.querySelector("#utilForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const tId = String(fd.get("utilityType"));
            const ut = Schema.UTILITY_TYPES.find((u) => u.id === tId) || Schema.UTILITY_TYPES[0];
            store.upsert("utilities", {
              utilityType: tId,
              reading: Number(fd.get("reading") || 0),
              unit: ut.unit,
              date: String(fd.get("date") || UI.todayISO(0)),
              note: String(fd.get("note") || "").trim()
            });
            UI.closeSheet();
            UI.showToast("Lectura guardada", "success");
          });
        }
      });
    });

    container.querySelectorAll("[data-del-util]").forEach((b) => {
      b.addEventListener("click", () => store.softDelete("utilities", b.getAttribute("data-del-util")));
    });
  }

  // =========================================================================
  // 10. BASURA Y RECICLAJE
  // =========================================================================

  function nextBinPickupDays(bin) {
    const weekdays = Array.isArray(bin.weekdays) ? bin.weekdays : [];
    if (!weekdays.length || !bin.active) return null;
    const now = new Date();
    const todayDow = now.getDay();
    for (let offset = 0; offset < 7; offset++) {
      if (weekdays.includes((todayDow + offset) % 7)) return offset;
    }
    return null;
  }

  function renderTrashView(container, store) {
    const bins = store.getActive("trashBins");
    const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Recogida de basura</h1>
          <p class="page-sub">Próximos días de cada contenedor</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="addBinBtn">${UI.icon("plus", 16)} Contenedor</button>
      </div>

      ${bins.length === 0
        ? '<div class="card empty-box"><span class="emoji">♻️</span>Configura tus días de recogida de residuos.</div>'
        : `<div class="grid-2">${bins.map((b) => {
            const meta = Schema.TRASH_TYPES.find((t) => t.id === b.trashType) || Schema.TRASH_TYPES[0];
            const nextOffset = nextBinPickupDays(b);
            const nextTxt = nextOffset === null ? "Pausado" : (nextOffset === 0 ? "Hoy" : (nextOffset === 1 ? "Mañana" : `En ${nextOffset} días`));
            return `<div class="card">
              <div class="card-title-row">
                <h3 class="card-title"><span style="width:12px;height:12px;border-radius:50%;background:${UI.esc(b.color || meta.color)}"></span> ${meta.emoji} ${UI.esc(b.name)}</h3>
                <span class="badge ${nextOffset === 0 ? "badge-soon" : (nextOffset === 1 ? "badge-info" : "")}">${nextTxt}</span>
              </div>
              <div style="font-size:13px;color:var(--ink-2);margin-bottom:10px">
                Días: ${(b.weekdays || []).map((d) => dayNames[d]).join(", ") || "Ninguno"}
                ${b.reminderNote ? ` · ${UI.esc(b.reminderNote)}` : ""}
              </div>
              <div style="display:flex;gap:8px">
                <button type="button" class="btn btn-secondary btn-sm" data-toggle-bin="${UI.esc(b.id)}">${b.active ? "Pausar" : "Activar"}</button>
                <button type="button" class="btn btn-ghost btn-sm" data-del-bin="${UI.esc(b.id)}">${UI.icon("trash", 15)}</button>
              </div>
            </div>`;
          }).join("")}</div>`}
    `;

    container.querySelector("#addBinBtn").addEventListener("click", () => {
      UI.openSheet({
        title: "Nuevo calendario de basura",
        content: `
          <form id="binForm">
            <div class="field">
              <label>Tipo de residuo</label>
              <select class="select" name="trashType">
                ${Schema.TRASH_TYPES.map((t) => `<option value="${t.id}">${t.emoji} ${t.label}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label>Nombre personalizado</label><input class="input" name="name" placeholder="Ej. Orgánico / Marrón" required></div>
            <div class="field">
              <label>Días de recogida</label>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label class="chip" style="cursor:pointer"><input type="checkbox" name="wd" value="${d}"> ${dayNames[d]}</label>`).join("")}
              </div>
            </div>
            <div class="field"><label>Nota / Hora</label><input class="input" name="reminderNote" placeholder="Ej. Sacar a las 21:00"></div>
            <button type="submit" class="btn btn-primary" style="width:100%">Guardar contenedor</button>
          </form>
        `,
        onMount(body) {
          body.querySelector("#binForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const tId = String(fd.get("trashType"));
            const meta = Schema.TRASH_TYPES.find((t) => t.id === tId) || Schema.TRASH_TYPES[0];
            const wds = fd.getAll("wd").map((x) => Number(x));
            store.upsert("trashBins", {
              name: String(fd.get("name") || meta.label).trim(),
              trashType: tId,
              color: meta.color,
              weekdays: wds,
              frequency: "weekly",
              active: true,
              reminderNote: String(fd.get("reminderNote") || "").trim()
            });
            UI.closeSheet();
            UI.showToast("Contenedor añadido", "success");
          });
        }
      });
    });

    container.querySelectorAll("[data-toggle-bin]").forEach((b) => {
      b.addEventListener("click", () => {
        const bin = store.getById("trashBins", b.getAttribute("data-toggle-bin"));
        if (bin) store.upsert("trashBins", { id: bin.id, active: !bin.active });
      });
    });
    container.querySelectorAll("[data-del-bin]").forEach((b) => {
      b.addEventListener("click", () => store.softDelete("trashBins", b.getAttribute("data-del-bin")));
    });
  }

  // =========================================================================
  // 11. MOMENTOS (TIEMPO DESDE Y CUENTAS ATRÁS)
  // =========================================================================

  function openMomentSheet(store, existing) {
    const isEdit = Boolean(existing);
    const m = existing || {
      title: "",
      icon: "⏳",
      kind: "countdown",
      targetDate: UI.todayISO(0),
      color: Schema.MEMBER_COLORS[5],
      note: ""
    };
    const normDate = UI.normalizeDateISO(m.targetDate) || UI.todayISO(0);

    UI.openSheet({
      title: isEdit ? "Editar momento" : "Nuevo momento",
      subtitle: "Se sincroniza automáticamente con el calendario familiar",
      content: `
        <form id="momentForm">
          <div class="form-row-2">
            <div class="field"><label>Nombre</label><input class="input" name="title" required placeholder="Ej. Escapada, Cambio filtro..." value="${UI.esc(m.title)}"></div>
            <div class="field"><label>Icono</label><input class="input" name="icon" value="${UI.esc(m.icon || "⏳")}" maxlength="4"></div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label>Tipo</label>
              <select class="select" name="kind">
                <option value="since" ${m.kind === "since" ? "selected" : ""}>Tiempo desde (mantenimiento)</option>
                <option value="countdown" ${m.kind === "countdown" ? "selected" : ""}>Cuenta atrás (evento)</option>
              </select>
            </div>
            <div class="field"><label>Fecha</label><input class="input" type="date" name="targetDate" value="${UI.esc(normDate)}"></div>
          </div>
          <div class="field">
            <label>Color en el calendario</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${Schema.MEMBER_COLORS.map((c) => `<label style="cursor:pointer;display:inline-flex;align-items:center;gap:4px">
                <input type="radio" name="color" value="${c}" ${(m.color || Schema.MEMBER_COLORS[5]) === c ? "checked" : ""}>
                <span style="width:22px;height:22px;border-radius:50%;background:${c};display:inline-block"></span>
              </label>`).join("")}
            </div>
          </div>
          <div class="field"><label>Nota (opcional)</label><input class="input" name="note" value="${UI.esc(m.note || "")}" placeholder="Detalles..."></div>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button type="submit" class="btn btn-primary" style="flex:1">${isEdit ? "Guardar cambios" : "Guardar momento"}</button>
            ${isEdit ? `<button type="button" class="btn btn-danger" id="delMomentBtn">${UI.icon("trash", 17)}</button>` : ""}
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("#momentForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.upsert("moments", {
            id: m.id,
            title: String(fd.get("title") || "").trim(),
            icon: String(fd.get("icon") || "⏳").trim(),
            kind: String(fd.get("kind") || "countdown"),
            targetDate: String(fd.get("targetDate") || UI.todayISO(0)),
            recurrence: m.recurrence || "none",
            color: String(fd.get("color") || m.color || Schema.MEMBER_COLORS[5]),
            note: String(fd.get("note") || "").trim()
          });
          UI.closeSheet();
          UI.showToast(isEdit ? "Momento actualizado en el calendario" : "Momento guardado y añadido al calendario", "success");
        });
        const del = body.querySelector("#delMomentBtn");
        if (del) {
          del.addEventListener("click", () => {
            store.softDelete("moments", m.id);
            UI.closeSheet();
            UI.showToast("Momento eliminado", "info");
          });
        }
      }
    });
  }

  function renderMomentsView(container, store) {
    const today = UI.todayISO(0);
    const moments = store.getActive("moments");

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Momentos y mantenimiento</h1>
          <p class="page-sub">Se sincronizan automáticamente con tu calendario familiar</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="addMomentBtn">${UI.icon("plus", 16)} Momento</button>
      </div>

      ${moments.length === 0
        ? '<div class="card empty-box"><span class="emoji">⏳</span>Añade revisiones periódicas (filtro caldera, vacunas) o cuentas atrás.</div>'
        : `<div class="grid-2">${moments.map((m) => {
            const diffRaw = UI.daysBetween(m.targetDate, today);
            const diff = diffRaw !== null ? diffRaw : 0;
            const isSince = m.kind !== "countdown";
            const bigNum = isSince ? Math.max(0, diff) : Math.max(0, -diff);
            const label = isSince ? (bigNum === 1 ? "día desde" : "días desde") : (diff > 0 ? "ya pasó" : (bigNum === 1 ? "día restante" : "días restantes"));
            return `<div class="card">
              <div class="card-title-row">
                <h3 class="card-title">${UI.esc(m.icon || "⏳")} ${UI.esc(m.title)}</h3>
                <span class="badge">${isSince ? "Tiempo desde" : "Cuenta atrás"}</span>
              </div>
              <div style="display:flex;align-items:baseline;gap:10px;margin:8px 0 12px;flex-wrap:wrap">
                <span class="mono" style="font-size:32px;font-weight:700;color:${UI.esc(m.color || "var(--lamp)")}">${bigNum}</span>
                <span style="color:var(--ink-2);font-size:13px">${label} · ${UI.esc(UI.formatDateEs(m.targetDate))}</span>
              </div>
              ${m.note ? `<div style="font-size:12.5px;color:var(--ink-2);margin-bottom:10px">${UI.esc(m.note)}</div>` : ""}
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${isSince ? `<button type="button" class="btn btn-secondary btn-sm" data-log-moment="${UI.esc(m.id)}">✓ Registrar hoy</button>` : ""}
                <button type="button" class="btn btn-ghost btn-sm" data-edit-moment="${UI.esc(m.id)}">${UI.icon("edit", 14)} Editar</button>
                <button type="button" class="btn btn-ghost btn-sm" data-del-moment="${UI.esc(m.id)}">${UI.icon("trash", 15)}</button>
              </div>
            </div>`;
          }).join("")}</div>`}
    `;

    container.querySelector("#addMomentBtn").addEventListener("click", () => openMomentSheet(store, null));

    container.querySelectorAll("[data-edit-moment]").forEach((b) => {
      b.addEventListener("click", () => {
        const mom = store.getById("moments", b.getAttribute("data-edit-moment"));
        if (mom) openMomentSheet(store, mom);
      });
    });
    container.querySelectorAll("[data-log-moment]").forEach((b) => {
      b.addEventListener("click", () => {
        store.upsert("moments", { id: b.getAttribute("data-log-moment"), targetDate: UI.todayISO(0) });
        UI.showToast("Contador reiniciado a hoy", "success");
      });
    });
    container.querySelectorAll("[data-del-moment]").forEach((b) => {
      b.addEventListener("click", () => store.softDelete("moments", b.getAttribute("data-del-moment")));
    });
  }

  // =========================================================================
  // 12. NOTAS COMPARTIDAS
  // =========================================================================

  function openNoteSheet(store, existing) {
    const isEdit = Boolean(existing);
    const n = existing || { title: "", body: "", color: "yellow", pinned: false };

    UI.openSheet({
      title: isEdit ? "Editar nota" : "Nueva nota del hogar",
      content: `
        <form id="noteForm">
          <div class="field"><label>Título</label><input class="input" name="title" required placeholder="Ej. Clave Wi-Fi o instrucciones" value="${UI.esc(n.title)}"></div>
          <div class="field"><label>Contenido</label><textarea class="textarea" name="body" required>${UI.esc(n.body)}</textarea></div>
          <div class="field">
            <label>Color del papel</label>
            <select class="select" name="color">
              ${Schema.NOTE_COLORS.map((c) => `<option value="${c.id}" ${n.color === c.id ? "selected" : ""}>${c.label}</option>`).join("")}
            </select>
          </div>
          <div class="switch-row">
            <strong>Fijar en la pantalla de Inicio</strong>
            <button type="button" class="toggle ${n.pinned ? "is-on" : ""}" id="notePinToggle"></button>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button type="submit" class="btn btn-primary" style="flex:1">Guardar nota</button>
            ${isEdit ? `<button type="button" class="btn btn-danger" id="delNoteBtn">${UI.icon("trash", 17)}</button>` : ""}
          </div>
        </form>
      `,
      onMount(body) {
        let pinned = Boolean(n.pinned);
        const tog = body.querySelector("#notePinToggle");
        tog.addEventListener("click", () => { pinned = !pinned; tog.classList.toggle("is-on", pinned); });
        body.querySelector("#noteForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.upsert("notes", {
            id: n.id,
            title: String(fd.get("title") || "").trim(),
            body: String(fd.get("body") || "").trim(),
            color: String(fd.get("color") || "yellow"),
            pinned: pinned,
            authorId: store.getSettings().activeMemberId || ""
          });
          UI.closeSheet();
          UI.showToast("Nota guardada", "success");
        });
        const del = body.querySelector("#delNoteBtn");
        if (del) {
          del.addEventListener("click", () => {
            store.softDelete("notes", n.id);
            UI.closeSheet();
            UI.showToast("Nota movida a papelera", "info");
          });
        }
      }
    });
  }

  function renderNotesView(container, store) {
    const notes = store.getActive("notes");
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Notas y tablón</h1>
          <p class="page-sub">Información rápida compartida para toda la casa</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="addNoteBtn">${UI.icon("plus", 16)} Nota</button>
      </div>

      ${notes.length === 0
        ? '<div class="card empty-box"><span class="emoji">📝</span>Guarda aquí el Wi-Fi, teléfonos útiles o recados.</div>'
        : `<div class="notes-grid">${notes.map((n) => {
            const nc = Schema.NOTE_COLORS.find((c) => c.id === n.color) || Schema.NOTE_COLORS[0];
            return `<div class="note-card" style="background:${isDark ? nc.softDark : nc.softLight};border-color:${nc.hex}55;cursor:pointer" data-edit-note="${UI.esc(n.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong>${UI.esc(n.title)}</strong>
                ${n.pinned ? '<span class="badge badge-soon">📌 Fijada</span>' : ""}
              </div>
              <div class="note-body">${UI.esc(n.body)}</div>
            </div>`;
          }).join("")}</div>`}
    `;

    container.querySelector("#addNoteBtn").addEventListener("click", () => openNoteSheet(store, null));
    container.querySelectorAll("[data-edit-note]").forEach((el) => {
      el.addEventListener("click", () => {
        const n = store.getById("notes", el.getAttribute("data-edit-note"));
        if (n) openNoteSheet(store, n);
      });
    });
  }

  // =========================================================================
  // 13. MIEMBROS DEL HOGAR
  // =========================================================================

  function renderMembersView(container, store) {
    const members = store.getActive("members");
    const settings = store.getSettings();

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Miembros del hogar</h1>
          <p class="page-sub">Elige quién usa este iPhone/navegador para personalizar tus tareas</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="addMemberBtn">${UI.icon("plus", 16)} Añadir miembro</button>
      </div>

      <div class="card">
        ${members.length === 0
          ? '<div class="empty-box"><span class="emoji">👨‍👩‍👧‍👦</span>Añade a las personas que comparten la casa.</div>'
          : `<div class="row-list">${members.map((m) => {
              const isMe = settings.activeMemberId === m.id;
              return `<div class="item-row">
                <span class="member-dot" style="width:36px;height:36px;font-size:16px;background:${UI.esc(m.color)}">${UI.esc(m.avatar || m.name.slice(0, 1).toUpperCase())}</span>
                <div class="item-body">
                  <div class="item-title">${UI.esc(m.name)} ${isMe ? '<span class="badge badge-done">Este dispositivo</span>' : ""}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-set-me="${UI.esc(m.id)}">${isMe ? "Activo" : "Soy yo"}</button>
                <button type="button" class="icon-btn" data-del-member="${UI.esc(m.id)}">${UI.icon("trash", 15)}</button>
              </div>`;
            }).join("")}</div>`}
      </div>
    `;

    container.querySelector("#addMemberBtn").addEventListener("click", () => {
      UI.openSheet({
        title: "Añadir miembro",
        content: `
          <form id="memberForm">
            <div class="form-row-2">
              <div class="field"><label>Nombre</label><input class="input" name="name" required placeholder="Ej. Laura"></div>
              <div class="field"><label>Emoji</label><input class="input" name="avatar" value="🙂" maxlength="4"></div>
            </div>
            <div class="field">
              <label>Color identificativo</label>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${Schema.MEMBER_COLORS.map((c, idx) => `<label style="cursor:pointer;display:inline-flex;align-items:center;gap:4px">
                  <input type="radio" name="color" value="${c}" ${idx === members.length % Schema.MEMBER_COLORS.length ? "checked" : ""}>
                  <span style="width:24px;height:24px;border-radius:50%;background:${c};display:inline-block"></span>
                </label>`).join("")}
              </div>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%">Guardar miembro</button>
          </form>
        `,
        onMount(body) {
          body.querySelector("#memberForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const created = store.upsert("members", {
              name: String(fd.get("name") || "").trim(),
              avatar: String(fd.get("avatar") || "🙂").trim(),
              color: String(fd.get("color") || Schema.MEMBER_COLORS[0]),
              role: "member"
            });
            if (!settings.activeMemberId) {
              store.saveSettings({ activeMemberId: created.id }, { silent: true });
            }
            UI.closeSheet();
            UI.showToast("Miembro añadido", "success");
          });
        }
      });
    });

    container.querySelectorAll("[data-set-me]").forEach((b) => {
      b.addEventListener("click", () => {
        store.saveSettings({ activeMemberId: b.getAttribute("data-set-me") });
        UI.showToast("Perfil activo actualizado", "success");
      });
    });
    container.querySelectorAll("[data-del-member]").forEach((b) => {
      b.addEventListener("click", () => store.softDelete("members", b.getAttribute("data-del-member")));
    });
  }

  // =========================================================================
  // 14. AJUSTES + CENTRO GOOGLE SHEETS + PAPELERA DE SEGURIDAD
  // =========================================================================

  function renderSettingsView(container, store, app) {
    const settings = store.getSettings();
    const syncMeta = store.getSyncMeta();
    const deleted = store.getDeletedAll();
    const activeCount = store.countActiveRecords();

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Ajustes y Google Sheets</h1>
          <p class="page-sub">Almacenamiento en tu hoja de cálculo y protección anti-borrado</p>
        </div>
      </div>

      <!-- CENTRO DE SINCRONIZACIÓN GOOGLE SHEETS -->
      <div class="card" style="border-color:var(--lamp)">
        <div class="card-title-row">
          <h3 class="card-title">☁️ Sincronización con Google Sheets</h3>
          <span class="badge ${syncMeta.hasSyncedFromCloud ? "badge-done" : "badge-soon"}">
            ${syncMeta.hasSyncedFromCloud ? `Rev. ${syncMeta.lastKnownRemoteRevision}` : "Sin descarga inicial"}
          </span>
        </div>

        <p style="font-size:13px;color:var(--ink-2);margin:0 0 12px">
          🛡️ <strong>Protección anti-borrado activa:</strong> si un dispositivo nuevo sin caché pulsa <em>Subir</em>, se bloquea automáticamente para que no borre los datos de la hoja. Además, cada subida fusiona registro a registro y nunca destruye filas remotas.
        </p>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:14px">
          <button type="button" class="btn btn-info" id="setDownloadBtn">${UI.icon("download", 17)} Descargar hoja</button>
          <button type="button" class="btn btn-primary" id="setUploadBtn">${UI.icon("upload", 17)} Subir cambios</button>
          <button type="button" class="btn btn-secondary" id="setStatusBtn">🔍 Ver estado nube</button>
        </div>

        <div style="font-size:12px;color:var(--ink-2);padding:10px 12px;border-radius:14px;background:var(--surface-0);margin-bottom:14px">
          <div>Registros locales activos: <strong class="mono">${activeCount}</strong> · Cambios pendientes: <strong class="mono">${syncMeta.localChangesCount || 0}</strong></div>
          <div>Última descarga: <strong>${UI.formatRelativeTimeEs(syncMeta.lastDownloadAt)}</strong> · Última subida: <strong>${UI.formatRelativeTimeEs(syncMeta.lastUploadAt)}</strong></div>
        </div>

        <div class="switch-row" style="margin-bottom:12px;padding:4px 0 10px;border-bottom:1px solid var(--hair)">
          <div>
            <strong>⚡ Sincronización automática</strong>
            <div style="font-size:12px;color:var(--ink-2)">Descarga al abrir la app y sube tus cambios a los ~2 segundos</div>
          </div>
          <button type="button" class="toggle ${settings.autoSync !== false ? "is-on" : ""}" id="autoSyncToggle"></button>
        </div>

        <form id="syncConfigForm">
          <div class="field">
            <label>URL de la Aplicación Web (Google Apps Script, termina en /exec)</label>
            <input class="input" type="url" name="googleScriptUrl" placeholder="https://script.google.com/macros/s/.../exec" value="${UI.esc(settings.googleScriptUrl || "")}">
          </div>
          <div class="form-row-2">
            <div class="field"><label>PIN del hogar (opcional)</label><input class="input" name="householdPin" placeholder="Vacío si no usas PIN" value="${UI.esc(settings.householdPin || "")}"></div>
            <div class="field"><label>Nombre de este dispositivo</label><input class="input" name="deviceName" placeholder="Ej. iPhone de Cris" value="${UI.esc(settings.deviceName || "")}"></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="submit" class="btn btn-primary btn-sm">Guardar conexión</button>
            <button type="button" class="btn btn-secondary btn-sm" id="copyScriptBtn">📋 Copiar código Apps Script</button>
            <button type="button" class="btn btn-ghost btn-sm" id="shareLinkBtn">🔗 Enlace para otro iPhone</button>
          </div>
        </form>

        <details style="margin-top:14px;font-size:13px;color:var(--ink-2)">
          <summary style="cursor:pointer;font-weight:700;color:var(--ink)">📖 Cómo crear tu Google Sheet en 2 minutos</summary>
          <ol style="padding-left:18px;line-height:1.65;margin-top:8px">
            <li>Crea una hoja nueva en Google Drive (ej. <em>Home_DB</em>).</li>
            <li>Abre <strong>Extensiones → Apps Script</strong> y pega el código del botón <em>Copiar código Apps Script</em>.</li>
            <li>Pulsa <strong>Implementar → Nueva implementación → Aplicación web</strong>.</li>
            <li>En <em>Ejecutar como</em> selecciona <strong>Yo</strong> y en <em>Quién tiene acceso</em> selecciona <strong>Cualquier persona</strong>.</li>
            <li>Copia la URL <code>/exec</code>, pégala arriba, guarda y pulsa <strong>Descargar hoja</strong>.</li>
          </ol>
        </details>
      </div>

      <!-- CONFIGURACIÓN DEL HOGAR Y TEMA -->
      <div class="card">
        <h3 class="card-title" style="margin-bottom:12px">🏠 Hogar y apariencia</h3>
        <form id="houseForm">
          <div class="form-row-2">
            <div class="field"><label>Nombre del hogar</label><input class="input" name="householdName" value="${UI.esc(settings.householdName || "Mi Hogar")}"></div>
            <div class="field"><label>Moneda</label><input class="input" name="currency" maxlength="4" value="${UI.esc(settings.currency || "€")}"></div>
          </div>
          <div class="field">
            <label>Tema visual</label>
            <select class="select" name="theme">
              <option value="system" ${settings.theme === "system" ? "selected" : ""}>Automático (según iPhone/sistema)</option>
              <option value="light" ${settings.theme === "light" ? "selected" : ""}>Claro</option>
              <option value="dark" ${settings.theme === "dark" ? "selected" : ""}>Oscuro</option>
            </select>
          </div>
          <button type="submit" class="btn btn-secondary btn-sm">Guardar ajustes</button>
        </form>

        <hr style="border:none;border-top:1px solid var(--hair);margin:16px 0">
        <h4 style="margin:0 0 8px;font-size:14px">Módulos visibles</h4>
        ${Schema.MODULE_DEFINITIONS.map((m) => `
          <div class="switch-row">
            <div><strong>${m.emoji} ${m.label}</strong><div style="font-size:12px;color:var(--ink-2)">${m.desc}</div></div>
            <button type="button" class="toggle ${settings.modules[m.key] !== false ? "is-on" : ""}" data-mod-toggle="${m.key}"></button>
          </div>
        `).join("")}
      </div>

      <!-- PAPELERA DE SEGURIDAD -->
      <div class="card">
        <div class="card-title-row">
          <h3 class="card-title">🗑️ Papelera de seguridad (${deleted.length})</h3>
        </div>
        <p style="font-size:12.5px;color:var(--ink-2);margin:0 0 10px">Los elementos eliminados se conservan aquí para poder recuperarlos.</p>
        ${deleted.length === 0
          ? '<div style="font-size:13px;color:var(--ink-2)">La papelera está vacía.</div>'
          : `<div class="row-list">${deleted.slice(0, 20).map((d) => `
              <div class="item-row">
                <div class="item-body">
                  <div class="item-title">${UI.esc(d.item.title || d.item.name || d.item.choreTitle || d.item.id)}</div>
                  <div class="item-meta">${UI.esc(d.collection)} · Borrado ${UI.formatRelativeTimeEs(d.item.deletedAt)}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-restore="${UI.esc(d.collection)}|${UI.esc(d.item.id)}">${UI.icon("restore", 14)} Restaurar</button>
              </div>
            `).join("")}</div>`}
      </div>

      <!-- COPIA JSON -->
      <div class="card">
        <h3 class="card-title" style="margin-bottom:10px">💾 Copia de seguridad JSON</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-secondary btn-sm" id="exportJsonBtn">⬇️ Exportar JSON</button>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer">
            ⬆️ Importar JSON
            <input type="file" id="importJsonInput" accept="application/json" style="display:none">
          </label>
          <button type="button" class="btn btn-ghost btn-sm" id="loadDemoSettingsBtn">✨ Cargar ejemplo</button>
        </div>
      </div>
    `;

    container.querySelector("#setDownloadBtn").addEventListener("click", () => app.handleDownload());
    container.querySelector("#setUploadBtn").addEventListener("click", () => app.handleUpload());
    container.querySelector("#setStatusBtn").addEventListener("click", async () => {
      const st = await store.checkRemoteStatus();
      if (!st.success) {
        UI.showToast(st.message, "error");
      } else {
        UI.showToast(`Nube: Rev. ${st.revision} · ${st.totalRecords} registros · Por ${st.lastUpdatedBy || "—"}`, "success");
      }
    });

    const autoToggle = container.querySelector("#autoSyncToggle");
    if (autoToggle) {
      autoToggle.addEventListener("click", () => {
        const nextVal = !(store.getSettings().autoSync !== false);
        store.saveSettings({ autoSync: nextVal }, { silent: true });
        store.emit("settings");
        UI.showToast(nextVal ? "Sincronización automática activada" : "Sincronización manual activada", "info");
        if (nextVal && app.runAutoSync) app.runAutoSync("toggle");
      });
    }

    container.querySelector("#syncConfigForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const savedUrl = String(fd.get("googleScriptUrl") || "").trim();
      store.saveSettings({
        googleScriptUrl: savedUrl,
        householdPin: String(fd.get("householdPin") || "").trim(),
        deviceName: String(fd.get("deviceName") || "").trim()
      }, { silent: true });
      store.emit("settings");
      UI.showToast("Conexión guardada en este dispositivo", "success");
      if (savedUrl && store.getSettings().autoSync !== false && app.runAutoSync) {
        app.runAutoSync("config_saved");
      }
    });

    container.querySelector("#copyScriptBtn").addEventListener("click", async () => {
      try {
        const res = await fetch("./google_apps_script.js");
        const code = await res.text();
        await navigator.clipboard.writeText(code);
        UI.showToast("Código de google_apps_script.js copiado al portapapeles", "success");
      } catch (err) {
        UI.showToast("Abre el archivo google_apps_script.js del repositorio para copiarlo.", "warn");
      }
    });

    container.querySelector("#shareLinkBtn").addEventListener("click", async () => {
      const cur = store.getSettings();
      if (!cur.googleScriptUrl) {
        UI.showToast("Guarda primero la URL de Apps Script.", "warn");
        return;
      }
      const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ u: cur.googleScriptUrl, p: cur.householdPin || "" }))));
      const link = location.origin + location.pathname + "#connect=" + payload;
      try {
        await navigator.clipboard.writeText(link);
        UI.showToast("Enlace de configuración copiado (ábrelo en el otro iPhone)", "success");
      } catch (e) {
        prompt("Copia este enlace para el otro iPhone:", link);
      }
    });

    container.querySelector("#houseForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const theme = String(fd.get("theme") || "system");
      store.saveSettings({
        householdName: String(fd.get("householdName") || "Mi Hogar").trim(),
        currency: String(fd.get("currency") || "€").trim(),
        theme: theme
      });
      app.applyTheme(theme);
      UI.showToast("Ajustes del hogar guardados", "success");
    });

    container.querySelectorAll("[data-mod-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-mod-toggle");
        const cur = store.getSettings().modules;
        store.saveSettings({ modules: { [key]: !(cur[key] !== false) } });
      });
    });

    container.querySelectorAll("[data-restore]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [col, id] = btn.getAttribute("data-restore").split("|");
        store.restore(col, id);
        UI.showToast("Elemento restaurado", "success");
      });
    });

    container.querySelector("#exportJsonBtn").addEventListener("click", () => {
      const data = JSON.stringify(store.exportBackup(), null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `home-backup-${UI.todayISO(0)}.json`;
      a.click();
    });

    container.querySelector("#importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          store.importBackup(JSON.parse(String(reader.result || "{}")));
          UI.showToast("Copia importada y fusionada", "success");
        } catch (err) {
          UI.showToast("Archivo JSON no válido", "error");
        }
      };
      reader.readAsText(file);
    });

    container.querySelector("#loadDemoSettingsBtn").addEventListener("click", () => {
      store.loadStarterData();
      UI.showToast("Datos de ejemplo cargados", "success");
    });
  }

  window.HomeViewsHome = {
    renderUtilitiesView,
    renderTrashView,
    renderMomentsView,
    renderNotesView,
    renderMembersView,
    renderSettingsView,
    openNoteSheet,
    openMomentSheet
  };
})();
