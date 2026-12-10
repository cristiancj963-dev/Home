(function (root) {
  "use strict";

  const MEMBER_COLORS = [
    "#8fbf1a", // Verde lima
    "#3fb4e2", // Azul cielo
    "#1c938b", // Turquesa
    "#ff8552", // Naranja cálido
    "#db5461", // Coral / Rojo
    "#a45aea", // Morado
    "#ed9e00", // Ámbar dorado
    "#ea638c"  // Rosa
  ];

  const AISLES = [
    { id: "frutas", label: "Frutas y verduras", emoji: "🥬" },
    { id: "lacteos", label: "Lácteos y huevos", emoji: "🥛" },
    { id: "carnes", label: "Carnes y pescados", emoji: "🥩" },
    { id: "panaderia", label: "Panadería", emoji: "🥖" },
    { id: "congelados", label: "Congelados", emoji: "🧊" },
    { id: "despensa", label: "Despensa seca", emoji: "🍝" },
    { id: "bebidas", label: "Bebidas", emoji: "🧃" },
    { id: "limpieza", label: "Limpieza y hogar", emoji: "🧹" },
    { id: "higiene", label: "Higiene personal", emoji: "🧴" },
    { id: "bebe", label: "Bebé", emoji: "🍼" },
    { id: "mascotas", label: "Mascotas", emoji: "🐾" },
    { id: "otros", label: "Otros", emoji: "📦" }
  ];

  const PANTRY_ZONES = [
    { id: "nevera", label: "Nevera", emoji: "❄️", defaultDays: 7 },
    { id: "congelador", label: "Congelador", emoji: "🧊", defaultDays: 90 },
    { id: "despensa", label: "Despensa", emoji: "🧺", defaultDays: 180 }
  ];

  const TRASH_TYPES = [
    { id: "resto", label: "Resto / Gris", color: "#6b7280", emoji: "🗑️" },
    { id: "envases", label: "Envases / Amarillo", color: "#eab308", emoji: "♻️" },
    { id: "papel", label: "Papel y cartón", color: "#3b82f6", emoji: "📦" },
    { id: "vidrio", label: "Vidrio", color: "#22c55e", emoji: "🍾" },
    { id: "organico", label: "Orgánico", color: "#a16207", emoji: "🍎" }
  ];

  const UTILITY_TYPES = [
    { id: "electricity", label: "Electricidad", unit: "kWh", color: "#f59e0b", emoji: "⚡" },
    { id: "water", label: "Agua", unit: "m³", color: "#3b82f6", emoji: "💧" },
    { id: "gas", label: "Gas", unit: "m³", color: "#ef4444", emoji: "🔥" }
  ];

  const EXPENSE_CATEGORIES = [
    { id: "supermercado", label: "Supermercado", emoji: "🛒", color: "#22c55e" },
    { id: "suministros", label: "Luz, agua y gas", emoji: "⚡", color: "#f59e0b" },
    { id: "hogar", label: "Hogar y mantenimiento", emoji: "🏠", color: "#3fb4e2" },
    { id: "alquiler", label: "Alquiler / Hipoteca", emoji: "🔑", color: "#a45aea" },
    { id: "ocio", label: "Ocio y salidas", emoji: "🍽️", color: "#ff8552" },
    { id: "salud", label: "Farmacia y salud", emoji: "💊", color: "#db5461" },
    { id: "transporte", label: "Transporte", emoji: "🚗", color: "#1c938b" },
    { id: "otros", label: "Otros gastos", emoji: "🧾", color: "#6b7280" }
  ];

  const NOTE_COLORS = [
    { id: "yellow", label: "Ámbar", hex: "#ed9e00", softLight: "#fff8e1", softDark: "rgba(237,158,0,0.16)" },
    { id: "orange", label: "Naranja", hex: "#ff8552", softLight: "#fff0e8", softDark: "rgba(255,133,82,0.16)" },
    { id: "pink", label: "Rosa", hex: "#ea638c", softLight: "#fdeef3", softDark: "rgba(234,99,140,0.16)" },
    { id: "purple", label: "Morado", hex: "#a45aea", softLight: "#f4ecfd", softDark: "rgba(164,90,234,0.16)" },
    { id: "blue", label: "Azul", hex: "#3fb4e2", softLight: "#eaf7fc", softDark: "rgba(63,180,226,0.16)" },
    { id: "teal", label: "Turquesa", hex: "#1c938b", softLight: "#e7f6f5", softDark: "rgba(28,147,139,0.16)" },
    { id: "green", label: "Verde", hex: "#8fbf1a", softLight: "#f1f8e4", softDark: "rgba(143,191,26,0.16)" },
    { id: "red", label: "Coral", hex: "#db5461", softLight: "#fcecee", softDark: "rgba(219,84,97,0.16)" }
  ];

  const PRIORITIES = [
    { id: "urgent", label: "Urgente", color: "#ef4444" },
    { id: "high", label: "Alta", color: "#f59e0b" },
    { id: "normal", label: "Normal", color: "#3b82f6" },
    { id: "low", label: "Baja", color: "#6b7280" }
  ];

  const MEAL_TYPES = [
    { id: "desayuno", label: "Desayuno", emoji: "☕" },
    { id: "comida", label: "Comida", emoji: "🍽️" },
    { id: "cena", label: "Cena", emoji: "🌙" },
    { id: "snack", label: "Merienda / Snack", emoji: "🍌" }
  ];

  const MODULE_DEFINITIONS = [
    { key: "chores", route: "chores", label: "Rutinas", emoji: "✨", color: "#f59e0b", primary: true, desc: "Tareas periódicas y rotación justa" },
    { key: "tasks", route: "tasks", label: "Tareas", emoji: "✅", color: "#3fb4e2", primary: false, desc: "Pendientes y proyectos del hogar" },
    { key: "shopping", route: "shopping", label: "Compra", emoji: "🛒", color: "#22c55e", primary: true, desc: "Listas compartidas por pasillo" },
    { key: "calendar", route: "calendar", label: "Calendario", emoji: "📅", color: "#a45aea", primary: true, desc: "Agenda familiar compartida" },
    { key: "pantry", route: "pantry", label: "Despensa", emoji: "🫙", color: "#d97706", primary: false, desc: "Nevera, congelador y caducidades" },
    { key: "meals", route: "meals", label: "Comidas", emoji: "🍲", color: "#ff8552", primary: false, desc: "Menú semanal y recetas" },
    { key: "expenses", route: "expenses", label: "Gastos", emoji: "💶", color: "#1c938b", primary: false, desc: "Gastos compartidos y reparto" },
    { key: "utilities", route: "utilities", label: "Servicios", emoji: "⚡", color: "#ed9e00", primary: false, desc: "Lecturas de luz, agua y gas" },
    { key: "trash", route: "trash", label: "Basura", emoji: "♻️", color: "#8fbf1a", primary: false, desc: "Días de recogida por contenedor" },
    { key: "moments", route: "moments", label: "Momentos", emoji: "⏳", color: "#ea638c", primary: false, desc: "Días desde y cuentas atrás" },
    { key: "notes", route: "notes", label: "Notas", emoji: "📝", color: "#db5461", primary: false, desc: "Tablón de notas fijables" }
  ];

  const COLLECTION_KEYS = [
    "members",
    "chores",
    "choreLogs",
    "projects",
    "tasks",
    "shoppingLists",
    "shoppingItems",
    "pantryItems",
    "recipes",
    "mealPlans",
    "calendarEvents",
    "expenses",
    "utilities",
    "trashBins",
    "moments",
    "notes"
  ];

  const DEFAULT_SETTINGS = {
    householdName: "Mi Hogar",
    currency: "€",
    theme: "system",
    activeMemberId: null,
    googleScriptUrl: "",
    householdPin: "",
    deviceName: "",
    autoSync: true,
    modules: {
      chores: true,
      tasks: true,
      shopping: true,
      pantry: true,
      meals: true,
      calendar: true,
      expenses: true,
      utilities: true,
      trash: true,
      moments: true,
      notes: true
    }
  };

  function nowISO() {
    return new Date().toISOString();
  }

  function localDateISO(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function createId(prefix) {
    const p = prefix ? prefix + "_" : "";
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return p + crypto.randomUUID().slice(0, 12);
    }
    return p + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function buildStarterData() {
    const ts = nowISO();
    const today = localDateISO(0);
    const tomorrow = localDateISO(1);
    const in3 = localDateISO(3);
    const in5 = localDateISO(5);
    const ago12 = localDateISO(-12);

    const m1 = createId("mem");
    const m2 = createId("mem");
    const list1 = createId("list");
    const proj1 = createId("proj");
    const rec1 = createId("rec");

    return {
      members: [
        { id: m1, name: "Cris", color: MEMBER_COLORS[6], role: "admin", avatar: "🏠", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: m2, name: "Alex", color: MEMBER_COLORS[1], role: "member", avatar: "🌿", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      chores: [
        { id: createId("chr"), title: "Regar las plantas", emoji: "🪴", frequency: "every_n_days", intervalDays: 3, weekdays: [], nextDueDate: today, assignedTo: m1, rotate: true, points: 10, streak: 3, lastDoneDate: localDateISO(-3), steps: [{ text: "Salón y terraza", done: false }, { text: "Comprobar humedad", done: false }], createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("chr"), title: "Poner lavavajillas", emoji: "🍽️", frequency: "daily", intervalDays: 1, weekdays: [], nextDueDate: today, assignedTo: m2, rotate: true, points: 5, streak: 5, lastDoneDate: localDateISO(-1), steps: [], createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("chr"), title: "Cambiar sábanas", emoji: "🛏️", frequency: "weekly", intervalDays: 7, weekdays: [0], nextDueDate: in3, assignedTo: m1, rotate: true, points: 15, streak: 2, lastDoneDate: localDateISO(-7), steps: [], createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      choreLogs: [],
      projects: [
        { id: proj1, title: "Puesta a punto terraza", color: "#1c938b", icon: "🪴", archived: false, createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      tasks: [
        { id: createId("tsk"), title: "Revisar filtro del aire acondicionado", description: "Limpiar rejillas antes del cambio de temporada", projectId: "", priority: "high", status: "open", dueDate: tomorrow, assignedTo: m1, subtasks: [{ text: "Aspirar filtro", done: false }, { text: "Secar al sol", done: false }], createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("tsk"), title: "Comprar macetas nuevas", description: "", projectId: proj1, priority: "normal", status: "open", dueDate: in5, assignedTo: m2, subtasks: [], createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      shoppingLists: [
        { id: list1, name: "Compra semanal", color: "#22c55e", icon: "🛒", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      shoppingItems: [
        { id: createId("shp"), listId: list1, name: "Leche entera", quantity: 2, unit: "L", aisle: "lacteos", note: "", checked: false, favorite: true, createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("shp"), listId: list1, name: "Tomates de pera", quantity: 1, unit: "kg", aisle: "frutas", note: "Maduros", checked: false, favorite: true, createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("shp"), listId: list1, name: "Aceite de oliva virgen", quantity: 1, unit: "botella", aisle: "despensa", note: "", checked: true, favorite: false, createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      pantryItems: [
        { id: createId("pnt"), name: "Yogures naturales", zone: "nevera", quantity: 4, unit: "uds", expiryDate: localDateISO(2), lowThreshold: 2, note: "Estante superior", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("pnt"), name: "Guisantes congelados", zone: "congelador", quantity: 1, unit: "bolsa", expiryDate: localDateISO(60), lowThreshold: 1, note: "", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("pnt"), name: "Arroz redondo", zone: "despensa", quantity: 2, unit: "kg", expiryDate: localDateISO(180), lowThreshold: 1, note: "", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      recipes: [
        { id: rec1, title: "Pasta con pesto y cherry", description: "Cena rápida en 15 minutos", servings: 2, prepMinutes: 15, tags: ["Rápida", "Vegetariana"], favorite: true, ingredients: [{ name: "Pasta corta", quantity: 250, unit: "g", aisle: "despensa" }, { name: "Tomates cherry", quantity: 200, unit: "g", aisle: "frutas" }, { name: "Queso parmesano", quantity: 50, unit: "g", aisle: "lacteos" }], steps: ["Cocer la pasta al dente.", "Saltear los cherry 4 min.", "Mezclar con pesto y parmesano."], createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      mealPlans: [
        { id: createId("meal"), date: today, mealType: "cena", recipeId: rec1, title: "Pasta con pesto y cherry", note: "", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      calendarEvents: [
        { id: createId("evt"), title: "Cena en casa con amigos", date: in3, startTime: "21:00", endTime: "23:30", allDay: false, memberId: m1, color: MEMBER_COLORS[6], recurrence: "none", description: "Preparar entrantes", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      expenses: [
        { id: createId("exp"), title: "Supermercado semanal", amount: 64.80, category: "supermercado", date: localDateISO(-2), paidBy: m1, splitMembers: [m1, m2], recurring: false, note: "", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("exp"), title: "Factura de luz", amount: 52.40, category: "suministros", date: localDateISO(-5), paidBy: m2, splitMembers: [m1, m2], recurring: true, note: "", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      utilities: [
        { id: createId("utl"), utilityType: "electricity", date: localDateISO(-30), reading: 4210, unit: "kWh", note: "Lectura mes pasado", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("utl"), utilityType: "electricity", date: today, reading: 4395, unit: "kWh", note: "Lectura actual", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      trashBins: [
        { id: createId("bin"), name: "Orgánico", trashType: "organico", color: "#a16207", weekdays: [1, 3, 5], frequency: "weekly", active: true, reminderNote: "Sacar antes de las 22:00", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("bin"), name: "Envases", trashType: "envases", color: "#eab308", weekdays: [2, 5], frequency: "weekly", active: true, reminderNote: "Contenedor amarillo", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      moments: [
        { id: createId("mom"), title: "Limpieza filtro caldera", kind: "since", targetDate: ago12, recurrence: "monthly", icon: "🔧", color: "#3fb4e2", note: "", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" },
        { id: createId("mom"), title: "Escapada fin de semana", kind: "countdown", targetDate: localDateISO(18), recurrence: "none", icon: "🧳", color: "#a45aea", note: "", createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ],
      notes: [
        { id: createId("note"), title: "Wi-Fi de casa", body: "Red: Hogar_5G\nClave: Ejemplo-Casa-2026", color: "yellow", pinned: true, authorId: m1, createdAt: ts, updatedAt: ts, deleted: false, deletedAt: "" }
      ]
    };
  }

  const exported = {
    MEMBER_COLORS,
    AISLES,
    PANTRY_ZONES,
    TRASH_TYPES,
    UTILITY_TYPES,
    EXPENSE_CATEGORIES,
    NOTE_COLORS,
    PRIORITIES,
    MEAL_TYPES,
    MODULE_DEFINITIONS,
    COLLECTION_KEYS,
    DEFAULT_SETTINGS,
    nowISO,
    localDateISO,
    createId,
    buildStarterData
  };

  if (typeof window !== "undefined") {
    window.HomeSchema = exported;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
})(typeof window !== "undefined" ? window : globalThis);
