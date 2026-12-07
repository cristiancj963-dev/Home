(function () {
  "use strict";

  const Schema = window.HomeSchema;
  const UI = window.HomeUI;

  // =========================================================================
  // 5. DESPENSA
  // =========================================================================

  let pantryZone = "all";

  function openPantrySheet(store, existing) {
    const isEdit = Boolean(existing);
    const p = existing || {
      name: "",
      zone: pantryZone === "all" ? "nevera" : pantryZone,
      quantity: 1,
      unit: "ud",
      expiryDate: UI.todayISO(7),
      lowThreshold: 1,
      note: ""
    };

    UI.openSheet({
      title: isEdit ? "Editar producto" : "Añadir a la despensa",
      content: `
        <form id="pantryForm">
          <div class="field"><label>Producto</label><input class="input" name="name" required placeholder="Ej. Yogures naturales" value="${UI.esc(p.name)}"></div>
          <div class="form-row-2">
            <div class="field">
              <label>Zona</label>
              <select class="select" name="zone">
                ${Schema.PANTRY_ZONES.map((z) => `<option value="${z.id}" ${p.zone === z.id ? "selected" : ""}>${z.emoji} ${z.label}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label>Caducidad</label><input class="input" type="date" name="expiryDate" value="${UI.esc(p.expiryDate || "")}"></div>
          </div>
          <div class="form-row-2">
            <div class="field"><label>Cantidad</label><input class="input" type="number" step="any" min="0" name="quantity" value="${Number(p.quantity || 1)}"></div>
            <div class="field"><label>Unidad</label><input class="input" name="unit" value="${UI.esc(p.unit || "ud")}" placeholder="ud, kg, L..."></div>
          </div>
          <div class="field"><label>Nota</label><input class="input" name="note" value="${UI.esc(p.note || "")}" placeholder="Estante, marca..."></div>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button type="submit" class="btn btn-primary" style="flex:1">${isEdit ? "Guardar" : "Guardar en despensa"}</button>
            ${isEdit ? `<button type="button" class="btn btn-danger" id="delPantryBtn">${UI.icon("trash", 17)}</button>` : ""}
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("#pantryForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.upsert("pantryItems", {
            id: p.id,
            name: String(fd.get("name") || "").trim(),
            zone: String(fd.get("zone") || "nevera"),
            expiryDate: String(fd.get("expiryDate") || ""),
            quantity: Number(fd.get("quantity") || 0),
            unit: String(fd.get("unit") || "ud").trim(),
            lowThreshold: Number(p.lowThreshold || 1),
            note: String(fd.get("note") || "").trim()
          });
          UI.closeSheet();
          UI.showToast(isEdit ? "Producto actualizado" : "Añadido a despensa", "success");
        });
        const del = body.querySelector("#delPantryBtn");
        if (del) {
          del.addEventListener("click", () => {
            store.softDelete("pantryItems", p.id);
            UI.closeSheet();
            UI.showToast("Producto movido a la papelera", "info");
          });
        }
      }
    });
  }

  function renderPantryView(container, store) {
    const today = UI.todayISO(0);
    const items = store.getActive("pantryItems");
    const useSoon = items.filter((i) => i.expiryDate && UI.daysBetween(today, i.expiryDate) <= 3);
    const filtered = pantryZone === "all" ? items : items.filter((i) => i.zone === pantryZone);
    filtered.sort((a, b) => (a.expiryDate || "9999").localeCompare(b.expiryDate || "9999"));

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Despensa y nevera</h1>
          <p class="page-sub">Control de existencias y alertas antes de caducar</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="addPantryBtn">${UI.icon("plus", 16)} Añadir</button>
      </div>

      ${useSoon.length ? `
        <div class="pantry-banner">
          <strong>⚠️ Usar pronto (${useSoon.length})</strong>
          <div style="font-size:13px;margin-top:4px">${useSoon.map((i) => `${UI.esc(i.name)} (${UI.formatDateEs(i.expiryDate)})`).join(" · ")}</div>
        </div>
      ` : ""}

      <div class="segmented" style="margin-bottom:14px">
        <button type="button" class="seg-btn ${pantryZone === "all" ? "is-active" : ""}" data-pz="all">Todo (${items.length})</button>
        ${Schema.PANTRY_ZONES.map((z) => `<button type="button" class="seg-btn ${pantryZone === z.id ? "is-active" : ""}" data-pz="${z.id}">${z.emoji} ${z.label}</button>`).join("")}
      </div>

      ${filtered.length === 0
        ? '<div class="card empty-box"><span class="emoji">🫙</span>Tu despensa está vacía en esta zona.</div>'
        : `<div class="row-list">${filtered.map((p) => {
            const z = Schema.PANTRY_ZONES.find((x) => x.id === p.zone) || Schema.PANTRY_ZONES[0];
            const diff = p.expiryDate ? UI.daysBetween(today, p.expiryDate) : 999;
            const expClass = diff < 0 ? "badge-late" : (diff <= 3 ? "badge-soon" : "badge-done");
            const expText = !p.expiryDate ? "Sin fecha" : (diff < 0 ? "Caducado" : (diff === 0 ? "Caduca hoy" : `En ${diff} d`));
            return `<div class="pantry-shelf-card">
              <div style="min-width:0;flex:1;cursor:pointer" data-edit-pantry="${UI.esc(p.id)}">
                <div style="font-weight:700;font-size:15px">${z.emoji} ${UI.esc(p.name)}</div>
                <div style="display:flex;gap:8px;align-items:center;margin-top:4px;flex-wrap:wrap">
                  <span class="badge ${expClass}">${expText}</span>
                  ${p.note ? `<span style="font-size:12px;opacity:.75">${UI.esc(p.note)}</span>` : ""}
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <div class="qty-stepper">
                  <button type="button" data-pstep="-1" data-pid="${UI.esc(p.id)}">-</button>
                  <span class="mono" style="font-size:13px;font-weight:700">${p.quantity} ${UI.esc(p.unit || "")}</span>
                  <button type="button" data-pstep="1" data-pid="${UI.esc(p.id)}">+</button>
                </div>
                <button type="button" class="icon-btn" title="Añadir a compra" data-to-shop="${UI.esc(p.id)}">🛒</button>
              </div>
            </div>`;
          }).join("")}</div>`}
    `;

    container.querySelector("#addPantryBtn").addEventListener("click", () => openPantrySheet(store, null));
    container.querySelectorAll("[data-pz]").forEach((b) => {
      b.addEventListener("click", () => {
        pantryZone = b.getAttribute("data-pz");
        renderPantryView(container, store);
      });
    });
    container.querySelectorAll("[data-edit-pantry]").forEach((el) => {
      el.addEventListener("click", () => {
        const item = store.getById("pantryItems", el.getAttribute("data-edit-pantry"));
        if (item) openPantrySheet(store, item);
      });
    });
    container.querySelectorAll("[data-pstep]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-pid");
        const delta = Number(btn.getAttribute("data-pstep"));
        const it = store.getById("pantryItems", id);
        if (!it) return;
        const nextQty = Math.max(0, Number(it.quantity || 0) + delta);
        store.upsert("pantryItems", { id: it.id, quantity: nextQty });
      });
    });
    container.querySelectorAll("[data-to-shop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = store.getById("pantryItems", btn.getAttribute("data-to-shop"));
        if (!p) return;
        let lists = store.getActive("shoppingLists");
        let listId = lists[0] ? lists[0].id : null;
        if (!listId) {
          const created = store.upsert("shoppingLists", { name: "Compra semanal", icon: "🛒", color: "#22c55e" });
          listId = created.id;
        }
        store.upsert("shoppingItems", {
          listId: listId,
          name: p.name,
          quantity: 1,
          unit: p.unit || "ud",
          aisle: "otros",
          checked: false,
          favorite: false
        });
        UI.showToast(`"${p.name}" añadido a la lista de compra`, "success");
      });
    });
  }

  // =========================================================================
  // 6. PLAN DE COMIDAS Y RECETAS
  // =========================================================================

  let mealsSubTab = "plan";
  let weekOffset = 0;

  function getMondayISO(offsetWeeks) {
    const now = new Date();
    const day = now.getDay();
    const diffToMon = (day === 0 ? -6 : 1 - day) + (offsetWeeks || 0) * 7;
    now.setDate(now.getDate() + diffToMon);
    return UI.toLocalISO(now);
  }

  function openRecipeSheet(store, existing) {
    const isEdit = Boolean(existing);
    const r = existing || { title: "", description: "", servings: 2, prepMinutes: 20, tags: [], favorite: false, ingredients: [], steps: [] };
    const ingText = (r.ingredients || []).map((i) => `${i.name}${i.quantity ? " | " + i.quantity + " " + (i.unit || "") : ""}`).join("\n");

    UI.openSheet({
      title: isEdit ? "Editar receta" : "Nueva receta",
      content: `
        <form id="recipeForm">
          <div class="field"><label>Nombre de la receta</label><input class="input" name="title" required placeholder="Ej. Lentejas caseras" value="${UI.esc(r.title)}"></div>
          <div class="field"><label>Descripción corta</label><input class="input" name="description" value="${UI.esc(r.description || "")}"></div>
          <div class="form-row-2">
            <div class="field"><label>Raciones</label><input class="input" type="number" min="1" name="servings" value="${Number(r.servings || 2)}"></div>
            <div class="field"><label>Tiempo (min)</label><input class="input" type="number" min="1" name="prepMinutes" value="${Number(r.prepMinutes || 20)}"></div>
          </div>
          <div class="field">
            <label>Ingredientes (uno por línea, opcional "Nombre | 200 g")</label>
            <textarea class="textarea" name="ingredientsText" placeholder="Tomates | 3 uds&#10;Arroz | 250 g">${UI.esc(ingText)}</textarea>
          </div>
          <div class="field">
            <label>Pasos (uno por línea)</label>
            <textarea class="textarea" name="stepsText">${UI.esc((r.steps || []).join("\n"))}</textarea>
          </div>
          <div style="display:flex;gap:8px">
            <button type="submit" class="btn btn-primary" style="flex:1">${isEdit ? "Guardar" : "Guardar receta"}</button>
            ${isEdit ? `<button type="button" class="btn btn-danger" id="delRecBtn">${UI.icon("trash", 17)}</button>` : ""}
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("#recipeForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const ingredients = String(fd.get("ingredientsText") || "").split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => {
            const parts = line.split("|");
            const name = parts[0].trim();
            const qParts = (parts[1] || "").trim().split(/\s+/);
            return {
              name: name,
              quantity: qParts[0] ? Number(qParts[0]) || 1 : 1,
              unit: qParts[1] || "ud",
              aisle: "otros"
            };
          });
          const steps = String(fd.get("stepsText") || "").split(/\n+/).map((s) => s.trim()).filter(Boolean);
          store.upsert("recipes", {
            id: r.id,
            title: String(fd.get("title") || "").trim(),
            description: String(fd.get("description") || "").trim(),
            servings: Number(fd.get("servings") || 2),
            prepMinutes: Number(fd.get("prepMinutes") || 20),
            tags: r.tags || [],
            favorite: Boolean(r.favorite),
            ingredients: ingredients,
            steps: steps
          });
          UI.closeSheet();
          UI.showToast("Receta guardada", "success");
        });
        const del = body.querySelector("#delRecBtn");
        if (del) {
          del.addEventListener("click", () => {
            store.softDelete("recipes", r.id);
            UI.closeSheet();
            UI.showToast("Receta movida a papelera", "info");
          });
        }
      }
    });
  }

  function openMealSlotSheet(store, dateISO, mealType) {
    const recipes = store.getActive("recipes");
    const mt = Schema.MEAL_TYPES.find((m) => m.id === mealType) || Schema.MEAL_TYPES[1];

    UI.openSheet({
      title: `${mt.emoji} ${mt.label} · ${UI.formatDateEs(dateISO)}`,
      content: `
        <form id="mealSlotForm">
          ${recipes.length ? `
            <div class="field">
              <label>Elegir receta guardada</label>
              <select class="select" name="recipeId" id="mealRecipeSelect">
                <option value="">-- O escribir plato libre --</option>
                ${recipes.map((r) => `<option value="${UI.esc(r.id)}">${UI.esc(r.title)}</option>`).join("")}
              </select>
            </div>
          ` : ""}
          <div class="field">
            <label>Plato</label>
            <input class="input" name="title" id="mealTitleInput" required placeholder="Ej. Tortilla de patatas">
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%">Guardar en menú</button>
        </form>
      `,
      onMount(body) {
        const sel = body.querySelector("#mealRecipeSelect");
        const titleIn = body.querySelector("#mealTitleInput");
        if (sel) {
          sel.addEventListener("change", () => {
            const rec = recipes.find((r) => r.id === sel.value);
            if (rec) titleIn.value = rec.title;
          });
        }
        body.querySelector("#mealSlotForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.upsert("mealPlans", {
            date: dateISO,
            mealType: mealType,
            recipeId: String(fd.get("recipeId") || ""),
            title: String(fd.get("title") || "").trim(),
            note: ""
          });
          UI.closeSheet();
          UI.showToast("Menú actualizado", "success");
        });
      }
    });
  }

  function renderMealsView(container, store) {
    const monISO = getMondayISO(weekOffset);
    const monDate = UI.parseLocalDate(monISO);
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monDate);
      d.setDate(d.getDate() + i);
      return UI.toLocalISO(d);
    });
    const plans = store.getActive("mealPlans");
    const recipes = store.getActive("recipes");

    let contentHtml = "";
    if (mealsSubTab === "plan") {
      contentHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;flex-wrap:wrap">
          <div style="display:flex;gap:6px;align-items:center">
            <button type="button" class="btn btn-secondary btn-sm" id="prevWeekBtn">◀</button>
            <strong style="font-size:14px">${UI.formatDateEs(weekDays[0])} — ${UI.formatDateEs(weekDays[6])}</strong>
            <button type="button" class="btn btn-secondary btn-sm" id="nextWeekBtn">▶</button>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="genShopMealsBtn">🛒 Generar lista de compra</button>
        </div>
        <div class="row-list">
          ${weekDays.map((dayISO) => {
            const dayPlans = plans.filter((p) => p.date === dayISO);
            return `<div class="card" style="padding:13px">
              <div style="font-weight:700;margin-bottom:8px;color:${dayISO === UI.todayISO(0) ? "var(--lamp-deep)" : "inherit"}">${UI.formatDateEs(dayISO)}</div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">
                ${Schema.MEAL_TYPES.slice(0, 3).map((mt) => {
                  const found = dayPlans.find((p) => p.mealType === mt.id);
                  return `<div style="padding:9px;border-radius:14px;background:var(--surface-0);border:1px solid var(--hair)">
                    <div style="font-size:11px;color:var(--ink-2);display:flex;justify-content:space-between">
                      <span>${mt.emoji} ${mt.label}</span>
                      ${found ? `<button type="button" data-del-meal="${UI.esc(found.id)}" style="color:var(--late);font-weight:700">×</button>` : ""}
                    </div>
                    ${found
                      ? `<div style="font-weight:600;font-size:13.5px;margin-top:4px">${UI.esc(found.title)}</div>`
                      : `<button type="button" data-add-meal="${dayISO}|${mt.id}" style="margin-top:4px;font-size:12.5px;color:var(--lamp-deep);font-weight:600">+ Elegir</button>`}
                  </div>`;
                }).join("")}
              </div>
            </div>`;
          }).join("")}
        </div>
      `;
    } else {
      contentHtml = recipes.length === 0
        ? '<div class="card empty-box"><span class="emoji">🍲</span>Aún no tienes recetas guardadas.</div>'
        : `<div class="grid-2">${recipes.map((r) => `
            <div class="card" data-edit-recipe="${UI.esc(r.id)}" style="cursor:pointer">
              <div class="card-title-row">
                <h3 class="card-title">🍲 ${UI.esc(r.title)}</h3>
                <span class="badge">${r.prepMinutes || 20} min</span>
              </div>
              <p style="margin:0 0 8px;font-size:13px;color:var(--ink-2)">${UI.esc(r.description || "Sin descripción")}</p>
              <div style="font-size:12px;color:var(--ink-2)">${(r.ingredients || []).length} ingredientes · ${r.servings || 2} raciones</div>
            </div>
          `).join("")}</div>`;
    }

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Comidas y recetas</h1>
          <p class="page-sub">Planifica la semana y pasa ingredientes a la compra</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="addRecipeBtn">${UI.icon("plus", 16)} Receta</button>
      </div>
      <div class="segmented" style="margin-bottom:14px">
        <button type="button" class="seg-btn ${mealsSubTab === "plan" ? "is-active" : ""}" data-mtab="plan">Menú semanal</button>
        <button type="button" class="seg-btn ${mealsSubTab === "recipes" ? "is-active" : ""}" data-mtab="recipes">Recetas (${recipes.length})</button>
      </div>
      ${contentHtml}
    `;

    container.querySelector("#addRecipeBtn").addEventListener("click", () => openRecipeSheet(store, null));
    container.querySelectorAll("[data-mtab]").forEach((b) => {
      b.addEventListener("click", () => {
        mealsSubTab = b.getAttribute("data-mtab");
        renderMealsView(container, store);
      });
    });
    const pw = container.querySelector("#prevWeekBtn");
    if (pw) pw.addEventListener("click", () => { weekOffset--; renderMealsView(container, store); });
    const nw = container.querySelector("#nextWeekBtn");
    if (nw) nw.addEventListener("click", () => { weekOffset++; renderMealsView(container, store); });

    container.querySelectorAll("[data-add-meal]").forEach((b) => {
      b.addEventListener("click", () => {
        const [d, mt] = b.getAttribute("data-add-meal").split("|");
        openMealSlotSheet(store, d, mt);
      });
    });
    container.querySelectorAll("[data-del-meal]").forEach((b) => {
      b.addEventListener("click", () => store.softDelete("mealPlans", b.getAttribute("data-del-meal")));
    });
    container.querySelectorAll("[data-edit-recipe]").forEach((el) => {
      el.addEventListener("click", () => {
        const r = store.getById("recipes", el.getAttribute("data-edit-recipe"));
        if (r) openRecipeSheet(store, r);
      });
    });

    const genBtn = container.querySelector("#genShopMealsBtn");
    if (genBtn) {
      genBtn.addEventListener("click", () => {
        const weekMeals = plans.filter((p) => weekDays.includes(p.date) && p.recipeId);
        let lists = store.getActive("shoppingLists");
        let listId = lists[0] ? lists[0].id : null;
        if (!listId) {
          listId = store.upsert("shoppingLists", { name: "Compra semanal", icon: "🛒", color: "#22c55e" }).id;
        }
        let added = 0;
        weekMeals.forEach((m) => {
          const rec = recipes.find((r) => r.id === m.recipeId);
          if (!rec) return;
          (rec.ingredients || []).forEach((ing) => {
            store.upsert("shoppingItems", {
              listId: listId,
              name: ing.name,
              quantity: ing.quantity || 1,
              unit: ing.unit || "ud",
              aisle: ing.aisle || "otros",
              note: "Menú: " + rec.title,
              checked: false,
              favorite: false
            });
            added++;
          });
        });
        if (added === 0) {
          UI.showToast("Asigna recetas al menú de esta semana para generar ingredientes.", "warn");
        } else {
          UI.showToast(`${added} ingredientes añadidos a tu lista de compra`, "success");
        }
      });
    }
  }

  // =========================================================================
  // 7. CALENDARIO FAMILIAR
  // =========================================================================

  let calDate = new Date();
  let selectedDayISO = UI.todayISO(0);

  function openEventSheet(store, existing, defaultDate) {
    const members = store.getActive("members");
    const isEdit = Boolean(existing);
    const ev = existing || {
      title: "",
      date: defaultDate || selectedDayISO || UI.todayISO(0),
      startTime: "18:00",
      endTime: "19:00",
      allDay: false,
      memberId: "",
      color: Schema.MEMBER_COLORS[5],
      recurrence: "none",
      description: ""
    };

    UI.openSheet({
      title: isEdit ? "Editar evento" : "Nuevo evento familiar",
      content: `
        <form id="eventForm">
          <div class="field"><label>Título</label><input class="input" name="title" required placeholder="Ej. Pediatra, Cena..." value="${UI.esc(ev.title)}"></div>
          <div class="form-row-2">
            <div class="field"><label>Fecha</label><input class="input" type="date" name="date" value="${UI.esc(ev.date)}"></div>
            <div class="field">
              <label>Quién</label>
              <select class="select" name="memberId">
                <option value="">Toda la casa</option>
                ${members.map((m) => `<option value="${UI.esc(m.id)}" ${ev.memberId === m.id ? "selected" : ""}>${UI.esc(m.name)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="switch-row">
            <strong>Todo el día</strong>
            <button type="button" class="toggle ${ev.allDay ? "is-on" : ""}" id="evAllDayToggle"></button>
          </div>
          <div class="form-row-2" id="evTimeRow" style="${ev.allDay ? "display:none" : ""}">
            <div class="field"><label>Inicio</label><input class="input" type="time" name="startTime" value="${UI.esc(ev.startTime || "18:00")}"></div>
            <div class="field"><label>Fin</label><input class="input" type="time" name="endTime" value="${UI.esc(ev.endTime || "19:00")}"></div>
          </div>
          <div class="field"><label>Notas</label><textarea class="textarea" name="description">${UI.esc(ev.description || "")}</textarea></div>
          <div style="display:flex;gap:8px">
            <button type="submit" class="btn btn-primary" style="flex:1">${isEdit ? "Guardar" : "Añadir evento"}</button>
            ${isEdit ? `<button type="button" class="btn btn-danger" id="delEvBtn">${UI.icon("trash", 17)}</button>` : ""}
          </div>
        </form>
      `,
      onMount(body) {
        let allDay = Boolean(ev.allDay);
        const tog = body.querySelector("#evAllDayToggle");
        const timeRow = body.querySelector("#evTimeRow");
        tog.addEventListener("click", () => {
          allDay = !allDay;
          tog.classList.toggle("is-on", allDay);
          timeRow.style.display = allDay ? "none" : "grid";
        });
        body.querySelector("#eventForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const mId = String(fd.get("memberId") || "");
          const mem = members.find((m) => m.id === mId);
          store.upsert("calendarEvents", {
            id: ev.id,
            title: String(fd.get("title") || "").trim(),
            date: String(fd.get("date") || UI.todayISO(0)),
            startTime: String(fd.get("startTime") || ""),
            endTime: String(fd.get("endTime") || ""),
            allDay: allDay,
            memberId: mId,
            color: mem ? mem.color : (ev.color || "#a45aea"),
            recurrence: ev.recurrence || "none",
            description: String(fd.get("description") || "").trim()
          });
          UI.closeSheet();
          UI.showToast("Evento guardado", "success");
        });
        const del = body.querySelector("#delEvBtn");
        if (del) {
          del.addEventListener("click", () => {
            store.softDelete("calendarEvents", ev.id);
            UI.closeSheet();
            UI.showToast("Evento eliminado", "info");
          });
        }
      }
    });
  }

  function renderCalendarView(container, store) {
    const y = calDate.getFullYear();
    const m = calDate.getMonth();
    const first = new Date(y, m, 1);
    const startOffset = (first.getDay() + 6) % 7; // Lunes = 0
    const gridStart = new Date(y, m, 1 - startOffset);

    const rawEvents = store.getActive("calendarEvents").map((e) => ({
      ...e,
      date: UI.normalizeDateISO(e.date),
      _isMoment: false
    })).filter((e) => Boolean(e.date));

    const momentItems = store.getActive("moments").map((mom) => ({
      id: mom.id,
      _isMoment: true,
      _moment: mom,
      title: `${mom.icon || "⏳"} ${mom.title}`,
      date: UI.normalizeDateISO(mom.targetDate),
      allDay: true,
      color: mom.color || (mom.kind === "countdown" ? "#a45aea" : "#3fb4e2"),
      kind: mom.kind,
      description: mom.note || ""
    })).filter((x) => Boolean(x.date));

    const allItems = [...rawEvents, ...momentItems];
    const today = UI.todayISO(0);

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(d.getDate() + i);
      const iso = UI.toLocalISO(d);
      const dayEvents = allItems.filter((e) => e.date === iso);
      cells.push({
        iso,
        num: d.getDate(),
        other: d.getMonth() !== m,
        isToday: iso === today,
        isSel: iso === selectedDayISO,
        events: dayEvents
      });
    }

    const dayAgenda = allItems.filter((e) => e.date === selectedDayISO);

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Calendario familiar</h1>
          <p class="page-sub">${UI.MONTHS_FULL_ES[m]} ${y}</p>
        </div>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn btn-secondary btn-sm" id="calPrev">◀</button>
          <button type="button" class="btn btn-secondary btn-sm" id="calToday">Hoy</button>
          <button type="button" class="btn btn-secondary btn-sm" id="calNext">▶</button>
          <button type="button" class="btn btn-primary btn-sm" id="addEventBtn">${UI.icon("plus", 16)}</button>
        </div>
      </div>

      <div class="card">
        <div class="cal-grid">
          ${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => `<div class="cal-head">${d}</div>`).join("")}
          ${cells.map((c) => `
            <button type="button" class="cal-day ${c.other ? "is-other" : ""} ${c.isToday ? "is-today" : ""} ${c.isSel ? "is-selected" : ""}" data-cal-day="${c.iso}">
              <span style="font-size:13px;font-weight:${c.isToday ? "700" : "600"}">${c.num}</span>
              <div class="cal-dots">
                ${c.events.slice(0, 4).map((e) => `<span class="cal-dot" style="background:${UI.esc(e.color || "#a45aea")}"></span>`).join("")}
              </div>
            </button>
          `).join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-title-row">
          <h3 class="card-title">📌 Agenda · ${UI.formatDateEs(selectedDayISO)}</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="addEvDayBtn">+ Añadir ese día</button>
        </div>
        ${dayAgenda.length === 0
          ? '<div class="empty-box" style="padding:14px">Sin eventos este día.</div>'
          : `<div class="row-list">${dayAgenda.map((ev) => {
              if (ev._isMoment) {
                const badgeTxt = ev.kind === "countdown" ? "⏳ Cuenta atrás" : "🔧 Momento";
                return `<div class="item-row" data-edit-moment="${UI.esc(ev.id)}" style="cursor:pointer">
                  <span class="cal-dot" style="width:10px;height:10px;background:${UI.esc(ev.color)}"></span>
                  <div class="item-body">
                    <div class="item-title">${UI.esc(ev.title)} <span class="badge badge-soon">${badgeTxt}</span></div>
                    <div class="item-meta">Sincronizado desde Momentos${ev.description ? " · " + UI.esc(ev.description) : ""}</div>
                  </div>
                </div>`;
              }
              return `<div class="item-row" data-edit-ev="${UI.esc(ev.id)}" style="cursor:pointer">
                <span class="cal-dot" style="width:10px;height:10px;background:${UI.esc(ev.color || "#a45aea")}"></span>
                <div class="item-body">
                  <div class="item-title">${UI.esc(ev.title)}</div>
                  <div class="item-meta">${ev.allDay ? "Todo el día" : `${UI.esc(ev.startTime || "")} - ${UI.esc(ev.endTime || "")}`}${ev.description ? " · " + UI.esc(ev.description) : ""}</div>
                </div>
              </div>`;
            }).join("")}</div>`}
      </div>
    `;

    container.querySelector("#calPrev").addEventListener("click", () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendarView(container, store); });
    container.querySelector("#calNext").addEventListener("click", () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendarView(container, store); });
    container.querySelector("#calToday").addEventListener("click", () => { calDate = new Date(); selectedDayISO = UI.todayISO(0); renderCalendarView(container, store); });
    container.querySelector("#addEventBtn").addEventListener("click", () => openEventSheet(store, null, selectedDayISO));
    container.querySelector("#addEvDayBtn").addEventListener("click", () => openEventSheet(store, null, selectedDayISO));
    container.querySelectorAll("[data-cal-day]").forEach((b) => {
      b.addEventListener("click", () => {
        selectedDayISO = b.getAttribute("data-cal-day");
        renderCalendarView(container, store);
      });
    });
    container.querySelectorAll("[data-edit-ev]").forEach((b) => {
      b.addEventListener("click", () => {
        const ev = store.getById("calendarEvents", b.getAttribute("data-edit-ev"));
        if (ev) openEventSheet(store, ev);
      });
    });
    container.querySelectorAll("[data-edit-moment]").forEach((b) => {
      b.addEventListener("click", () => {
        const mom = store.getById("moments", b.getAttribute("data-edit-moment"));
        if (mom && window.HomeViewsHome && window.HomeViewsHome.openMomentSheet) {
          window.HomeViewsHome.openMomentSheet(store, mom);
        }
      });
    });
  }

  // =========================================================================
  // 8. GASTOS DEL HOGAR Y REPARTO
  // =========================================================================

  let expMonthOffset = 0;

  function openExpenseSheet(store, existing) {
    const members = store.getActive("members");
    const isEdit = Boolean(existing);
    const ex = existing || {
      title: "",
      amount: "",
      category: "supermercado",
      date: UI.todayISO(0),
      paidBy: members[0] ? members[0].id : "",
      splitMembers: members.map((m) => m.id),
      note: ""
    };

    UI.openSheet({
      title: isEdit ? "Editar gasto" : "Registrar gasto",
      content: `
        <form id="expenseForm">
          <div class="field"><label>Concepto</label><input class="input" name="title" required placeholder="Ej. Compra Mercadona" value="${UI.esc(ex.title)}"></div>
          <div class="form-row-2">
            <div class="field"><label>Importe</label><input class="input" type="number" step="0.01" min="0.01" name="amount" required value="${ex.amount !== "" ? Number(ex.amount) : ""}"></div>
            <div class="field"><label>Fecha</label><input class="input" type="date" name="date" value="${UI.esc(ex.date)}"></div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label>Categoría</label>
              <select class="select" name="category">
                ${Schema.EXPENSE_CATEGORIES.map((c) => `<option value="${c.id}" ${ex.category === c.id ? "selected" : ""}>${c.emoji} ${c.label}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label>Pagado por</label>
              <select class="select" name="paidBy">
                <option value="">Hogar común</option>
                ${members.map((m) => `<option value="${UI.esc(m.id)}" ${ex.paidBy === m.id ? "selected" : ""}>${UI.esc(m.name)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="field"><label>Nota</label><input class="input" name="note" value="${UI.esc(ex.note || "")}"></div>
          <div style="display:flex;gap:8px">
            <button type="submit" class="btn btn-primary" style="flex:1">${isEdit ? "Guardar" : "Añadir gasto"}</button>
            ${isEdit ? `<button type="button" class="btn btn-danger" id="delExpBtn">${UI.icon("trash", 17)}</button>` : ""}
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector("#expenseForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          store.upsert("expenses", {
            id: ex.id,
            title: String(fd.get("title") || "").trim(),
            amount: Number(fd.get("amount") || 0),
            category: String(fd.get("category") || "otros"),
            date: String(fd.get("date") || UI.todayISO(0)),
            paidBy: String(fd.get("paidBy") || ""),
            splitMembers: members.map((m) => m.id),
            recurring: false,
            note: String(fd.get("note") || "").trim()
          });
          UI.closeSheet();
          UI.showToast("Gasto guardado", "success");
        });
        const del = body.querySelector("#delExpBtn");
        if (del) {
          del.addEventListener("click", () => {
            store.softDelete("expenses", ex.id);
            UI.closeSheet();
            UI.showToast("Gasto eliminado", "info");
          });
        }
      }
    });
  }

  function renderExpensesView(container, store) {
    const settings = store.getSettings();
    const cur = settings.currency || "€";
    const members = store.getActive("members");
    const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));

    const ref = new Date();
    ref.setMonth(ref.getMonth() + expMonthOffset);
    const ym = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}`;

    const monthExpenses = store.getActive("expenses").filter((e) => String(e.date || "").startsWith(ym));
    monthExpenses.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const total = monthExpenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);

    const paidMap = {};
    members.forEach((m) => { paidMap[m.id] = 0; });
    monthExpenses.forEach((e) => {
      if (e.paidBy && paidMap[e.paidBy] !== undefined) {
        paidMap[e.paidBy] += Number(e.amount || 0);
      }
    });
    const share = members.length ? total / members.length : 0;

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Gastos del hogar</h1>
          <p class="page-sub">${UI.MONTHS_FULL_ES[ref.getMonth()]} ${ref.getFullYear()}</p>
        </div>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn btn-secondary btn-sm" id="expPrev">◀</button>
          <button type="button" class="btn btn-secondary btn-sm" id="expNext">▶</button>
          <button type="button" class="btn btn-primary btn-sm" id="addExpBtn">${UI.icon("plus", 16)} Gasto</button>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:14px">
        <div class="card">
          <div style="font-size:12.5px;color:var(--ink-2)">Total del mes</div>
          <div class="mono" style="font-size:30px;font-weight:700;margin-top:4px">${UI.formatMoney(total, cur)}</div>
          <div style="font-size:12.5px;color:var(--ink-2);margin-top:4px">${monthExpenses.length} movimientos</div>
        </div>
        <div class="card">
          <div style="font-size:12.5px;color:var(--ink-2);margin-bottom:8px">Balance equitativo (${UI.formatMoney(share, cur)} / persona)</div>
          ${members.length === 0 ? '<span style="font-size:13px;color:var(--ink-2)">Añade miembros para calcular reparto.</span>' : members.map((m) => {
            const paid = paidMap[m.id] || 0;
            const diff = paid - share;
            return `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">
              ${UI.memberBadgeHtml(m, 18)}
              <span class="mono" style="font-size:13px;font-weight:700;color:${diff >= 0 ? "var(--done)" : "var(--late)"}">${diff >= 0 ? "+" : ""}${UI.formatMoney(diff, cur)}</span>
            </div>`;
          }).join("")}
        </div>
      </div>

      <div class="card">
        ${monthExpenses.length === 0
          ? '<div class="empty-box"><span class="emoji">💶</span>Sin gastos este mes.</div>'
          : `<div class="row-list">${monthExpenses.map((e) => {
              const cat = Schema.EXPENSE_CATEGORIES.find((c) => c.id === e.category) || Schema.EXPENSE_CATEGORIES[7];
              const payer = memberMap[e.paidBy];
              return `<div class="item-row" data-edit-exp="${UI.esc(e.id)}" style="cursor:pointer">
                <span style="font-size:20px">${cat.emoji}</span>
                <div class="item-body">
                  <div class="item-title">${UI.esc(e.title)}</div>
                  <div class="item-meta">
                    <span>${UI.formatDateEs(e.date)}</span>
                    <span>· ${UI.esc(cat.label)}</span>
                    ${payer ? `<span>· Pagó ${UI.esc(payer.name)}</span>` : ""}
                  </div>
                </div>
                <strong class="mono">${UI.formatMoney(e.amount, cur)}</strong>
              </div>`;
            }).join("")}</div>`}
      </div>
    `;

    container.querySelector("#addExpBtn").addEventListener("click", () => openExpenseSheet(store, null));
    container.querySelector("#expPrev").addEventListener("click", () => { expMonthOffset--; renderExpensesView(container, store); });
    container.querySelector("#expNext").addEventListener("click", () => { expMonthOffset++; renderExpensesView(container, store); });
    container.querySelectorAll("[data-edit-exp]").forEach((el) => {
      el.addEventListener("click", () => {
        const ex = store.getById("expenses", el.getAttribute("data-edit-exp"));
        if (ex) openExpenseSheet(store, ex);
      });
    });
  }

  window.HomeViewsLife = {
    renderPantryView,
    renderMealsView,
    renderCalendarView,
    renderExpensesView,
    openPantrySheet,
    openEventSheet,
    openExpenseSheet
  };
})();
