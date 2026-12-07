/**
 * ============================================================================
 * BACKEND GOOGLE APPS SCRIPT PARA HOME (CON PROTECCIÓN ANTI-BORRADO)
 * ============================================================================
 *
 * INSTRUCCIONES DE INSTALACIÓN (2 MINUTOS):
 * 1. Entra en Google Drive (drive.google.com) y crea una nueva Hoja de cálculo.
 *    Nómbrala por ejemplo "Home_DB".
 * 2. En el menú superior ve a: Extensiones -> Apps Script.
 * 3. Borra todo el código que aparece por defecto y pega ESTE archivo completo.
 * 4. (Opcional) Si quieres proteger tu hogar con un PIN compartido, escríbelo
 *    en la constante HOUSEHOLD_PIN justo debajo (ej. "4829").
 * 5. Haz clic arriba a la derecha en "Implementar" -> "Nueva implementación".
 * 6. En tipo de implementación (engranaje) elige "Aplicación web":
 *    - Descripción: "API Home"
 *    - Ejecutar como: "Yo (tu cuenta de Google)"
 *    - Quién tiene acceso: "Cualquier persona"
 * 7. Pulsa "Implementar", autoriza los permisos de tu cuenta y copia la URL
 *    de la aplicación web (termina en /exec).
 * 8. Pega esa URL en Home -> Ajustes -> Sincronización Google Sheets.
 *
 * PROTECCIONES INTEGRADAS EN ESTE SCRIPT:
 * - Bloqueo de concurrencia (LockService) para que dos móviles no se pisen.
 * - Bloqueo automático si un dispositivo vacío intenta subir sobre datos reales.
 * - Bloqueo si un dispositivo nuevo (baseRevision = 0) intenta subir sin haber
 *   descargado primero la hoja existente.
 * - Fusión registro a registro (Last-Write-Wins por id + updatedAt): nunca
 *   borra filas que existan en la hoja aunque no estén en el dispositivo.
 * - Bloqueo de borrados masivos (>50% de registros) salvo confirmación explícita.
 */

// (Opcional) PIN compartido del hogar. Déjalo vacío "" si no quieres PIN.
const HOUSEHOLD_PIN = "";

const SCHEMA_VERSION = 1;

const COLLECTION_SPECS = {
  members: {
    sheetName: "Miembros",
    headers: ["id", "name", "color", "role", "avatar", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  chores: {
    sheetName: "Rutinas",
    headers: ["id", "title", "emoji", "frequency", "intervalDays", "weekdays", "nextDueDate", "assignedTo", "rotate", "points", "streak", "lastDoneDate", "steps", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: ["weekdays", "steps"]
  },
  choreLogs: {
    sheetName: "HistorialRutinas",
    headers: ["id", "choreId", "choreTitle", "memberId", "points", "doneDate", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  projects: {
    sheetName: "Proyectos",
    headers: ["id", "title", "color", "icon", "archived", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  tasks: {
    sheetName: "Tareas",
    headers: ["id", "title", "description", "projectId", "priority", "status", "dueDate", "assignedTo", "subtasks", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: ["subtasks"]
  },
  shoppingLists: {
    sheetName: "ListasCompra",
    headers: ["id", "name", "color", "icon", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  shoppingItems: {
    sheetName: "ArticulosCompra",
    headers: ["id", "listId", "name", "quantity", "unit", "aisle", "note", "checked", "favorite", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  pantryItems: {
    sheetName: "Despensa",
    headers: ["id", "name", "zone", "quantity", "unit", "expiryDate", "lowThreshold", "note", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  recipes: {
    sheetName: "Recetas",
    headers: ["id", "title", "description", "servings", "prepMinutes", "tags", "favorite", "ingredients", "steps", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: ["tags", "ingredients", "steps"]
  },
  mealPlans: {
    sheetName: "MenuSemanal",
    headers: ["id", "date", "mealType", "recipeId", "title", "note", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  calendarEvents: {
    sheetName: "Calendario",
    headers: ["id", "title", "date", "startTime", "endTime", "allDay", "memberId", "color", "recurrence", "description", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  expenses: {
    sheetName: "Gastos",
    headers: ["id", "title", "amount", "category", "date", "paidBy", "splitMembers", "recurring", "note", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: ["splitMembers"]
  },
  utilities: {
    sheetName: "Servicios",
    headers: ["id", "utilityType", "date", "reading", "unit", "note", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  trashBins: {
    sheetName: "Basura",
    headers: ["id", "name", "trashType", "color", "weekdays", "frequency", "active", "reminderNote", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: ["weekdays"]
  },
  moments: {
    sheetName: "Momentos",
    headers: ["id", "title", "kind", "targetDate", "recurrence", "icon", "color", "note", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  },
  notes: {
    sheetName: "Notas",
    headers: ["id", "title", "body", "color", "pinned", "authorId", "createdAt", "updatedAt", "deleted", "deletedAt"],
    jsonFields: []
  }
};

const BOOLEAN_FIELDS = {
  deleted: true,
  rotate: true,
  archived: true,
  checked: true,
  favorite: true,
  allDay: true,
  recurring: true,
  active: true,
  pinned: true
};

const NUMBER_FIELDS = {
  intervalDays: true,
  points: true,
  streak: true,
  quantity: true,
  lowThreshold: true,
  servings: true,
  prepMinutes: true,
  amount: true,
  reading: true
};

const DATE_ONLY_FIELDS = {
  date: true,
  nextDueDate: true,
  lastDoneDate: true,
  doneDate: true,
  dueDate: true,
  expiryDate: true,
  targetDate: true
};

function normalizeDateOnly(val, tz) {
  if (val === null || val === undefined || val === "") return "";
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return "";
    if (typeof Utilities !== "undefined" && Utilities.formatDate) {
      return Utilities.formatDate(val, tz || Session.getScriptTimeZone() || "UTC", "yyyy-MM-dd");
    }
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  const str = String(val).trim();
  if (!str) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return dmy[3] + "-" + dmy[2].padStart(2, "0") + "-" + dmy[1].padStart(2, "0");
  }
  const cleaned = str.replace(/\s*\([^)]*\)\s*$/, "").trim();
  const parsed = new Date(cleaned);
  if (!isNaN(parsed.getTime())) {
    if (typeof Utilities !== "undefined" && Utilities.formatDate) {
      return Utilities.formatDate(parsed, tz || Session.getScriptTimeZone() || "UTC", "yyyy-MM-dd");
    }
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  const ymdPrefix = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return ymdPrefix ? ymdPrefix[1] : str;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function checkPin(providedPin) {
  if (!HOUSEHOLD_PIN) return true;
  return String(providedPin || "").trim() === String(HOUSEHOLD_PIN).trim();
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!checkPin(params.pin)) {
      return jsonResponse({
        success: false,
        code: "UNAUTHORIZED",
        message: "PIN del hogar incorrecto."
      });
    }

    const action = params.action || "GET_FULL_DATA";
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      setupSheetsIfMissing(ss);

      if (action === "STATUS") {
        return jsonResponse(buildStatusPayload(ss));
      }

      if (action === "GET_FULL_DATA") {
        return jsonResponse(buildFullDataPayload(ss));
      }

      return jsonResponse({
        success: true,
        message: "API Home activa",
        schemaVersion: SCHEMA_VERSION
      });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonResponse({
      success: false,
      code: "SERVER_ERROR",
      message: err && err.message ? err.message : String(err)
    });
  }
}

function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const postData = JSON.parse(rawBody);

    if (!checkPin(postData.pin)) {
      return jsonResponse({
        success: false,
        code: "UNAUTHORIZED",
        message: "PIN del hogar incorrecto."
      });
    }

    if (postData.action !== "SYNC_MERGE" || !postData.data) {
      return jsonResponse({
        success: false,
        code: "INVALID_ACTION",
        message: "Acción no reconocida o datos incompletos."
      });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      setupSheetsIfMissing(ss);

      const meta = readMetaSheet(ss.getSheetByName("_Meta"));
      const remoteData = readAllCollections(ss);
      const remoteSettings = readSettingsSheet(ss.getSheetByName("Configuracion"));

      const result = processSafeSyncMerge({
        remoteRevision: Number(meta.revision || 0),
        remoteData: remoteData,
        remoteSettings: remoteSettings,
        incomingData: postData.data || {},
        incomingSettings: postData.settings || {},
        baseRevision: Number(postData.baseRevision || 0),
        confirmedMerge: Boolean(postData.confirmedMerge),
        allowMassDelete: Boolean(postData.allowMassDelete),
        deviceName: String(postData.deviceName || postData.clientId || "Dispositivo")
      });

      if (!result.success) {
        return jsonResponse(result);
      }

      // Persistir colecciones fusionadas y actualizar _Meta
      Object.keys(COLLECTION_SPECS).forEach(function (colKey) {
        const spec = COLLECTION_SPECS[colKey];
        writeSheetObjects(ss.getSheetByName(spec.sheetName), spec.headers, result.data[colKey] || []);
      });
      writeSettingsSheet(ss.getSheetByName("Configuracion"), result.settings);
      writeMetaSheet(ss.getSheetByName("_Meta"), result.meta);

      return jsonResponse({
        success: true,
        message: "Sincronización segura completada (Rev. " + result.revision + ").",
        revision: result.revision,
        totalRecords: result.totalRecords,
        lastUpdatedAt: result.meta.lastUpdatedAt,
        lastUpdatedBy: result.meta.lastUpdatedBy,
        data: result.data,
        settings: result.settings
      });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonResponse({
      success: false,
      code: "SERVER_ERROR",
      message: err && err.message ? err.message : String(err)
    });
  }
}

/**
 * Núcleo puro de fusión segura (reutilizable y verificable en tests locales)
 */
function processSafeSyncMerge(ctx) {
  const remoteRevision = Number(ctx.remoteRevision || 0);
  const remoteData = ctx.remoteData || {};
  const incomingData = ctx.incomingData || {};
  const baseRevision = Number(ctx.baseRevision || 0);

  const remoteActiveCount = countActiveInData(remoteData);
  const incomingActiveCount = countActiveInData(incomingData);

  // GUARDIA 1: Bloqueo absoluto de subida vacía sobre hoja con datos
  if (incomingActiveCount === 0 && remoteActiveCount > 0) {
    return {
      success: false,
      code: "EMPTY_UPLOAD_BLOCKED",
      remoteRevision: remoteRevision,
      remoteTotalRecords: remoteActiveCount,
      message: "Protección anti-borrado: este dispositivo no tiene datos activos y la hoja ya guarda " + remoteActiveCount + " registros. Pulsa primero 'Descargar'."
    };
  }

  // GUARDIA 2: Dispositivo sin historial de descarga previa frente a hoja con datos
  if (baseRevision === 0 && (remoteRevision > 0 || remoteActiveCount > 0) && !ctx.confirmedMerge) {
    return {
      success: false,
      code: "NEEDS_DOWNLOAD_FIRST",
      remoteRevision: remoteRevision,
      remoteTotalRecords: remoteActiveCount,
      message: "Este dispositivo aún no ha descargado la hoja (Rev. nube " + remoteRevision + ", " + remoteActiveCount + " registros). Descarga o fusiona primero."
    };
  }

  // Fusión LWW registro a registro
  const mergedData = {};
  let newlyDeletedCount = 0;

  Object.keys(COLLECTION_SPECS).forEach(function (colKey) {
    const mergeRes = mergeCollectionRows(remoteData[colKey] || [], incomingData[colKey] || []);
    mergedData[colKey] = mergeRes.rows;
    newlyDeletedCount += mergeRes.newlyDeletedCount;
  });

  // GUARDIA 3: Bloqueo de borrado masivo accidental (>50% de los datos activos)
  if (remoteActiveCount >= 5 && newlyDeletedCount > remoteActiveCount * 0.5 && !ctx.allowMassDelete) {
    return {
      success: false,
      code: "MASS_DELETE_BLOCKED",
      remoteRevision: remoteRevision,
      remoteTotalRecords: remoteActiveCount,
      newlyDeletedCount: newlyDeletedCount,
      message: "Protección anti-borrado masivo: la subida intentaba marcar como borrados " + newlyDeletedCount + " de " + remoteActiveCount + " registros activos."
    };
  }

  const mergedSettings = mergeSettingsObjects(ctx.remoteSettings || {}, ctx.incomingSettings || {});
  const nextRevision = remoteRevision + 1;
  const totalMergedActive = countActiveInData(mergedData);
  const nowStr = new Date().toISOString();

  return {
    success: true,
    revision: nextRevision,
    totalRecords: totalMergedActive,
    data: mergedData,
    settings: mergedSettings,
    meta: {
      revision: nextRevision,
      totalRecords: totalMergedActive,
      lastUpdatedAt: nowStr,
      lastUpdatedBy: ctx.deviceName || "Dispositivo",
      schemaVersion: SCHEMA_VERSION
    }
  };
}

function mergeCollectionRows(remoteRows, incomingRows) {
  const map = {};
  const remoteActiveMap = {};
  let newlyDeletedCount = 0;

  (remoteRows || []).forEach(function (row) {
    if (!row || !row.id) return;
    const id = String(row.id);
    map[id] = Object.assign({}, row);
    if (!isRowDeleted(row)) {
      remoteActiveMap[id] = true;
    }
  });

  (incomingRows || []).forEach(function (inc) {
    if (!inc || !inc.id) return;
    const id = String(inc.id);
    const existing = map[id];
    if (!existing) {
      map[id] = Object.assign({}, inc);
      return;
    }

    const incTs = parseTimestampMs(inc.updatedAt || inc.createdAt);
    const remTs = parseTimestampMs(existing.updatedAt || existing.createdAt);

    if (incTs > remTs) {
      map[id] = Object.assign({}, existing, inc);
    } else if (incTs === remTs) {
      // Empate de marca temporal: priorizar el registro NO borrado para nunca perder datos
      if (isRowDeleted(existing) && !isRowDeleted(inc)) {
        map[id] = Object.assign({}, existing, inc);
      }
    }
  });

  const mergedRows = Object.keys(map).map(function (id) {
    const finalRow = map[id];
    if (remoteActiveMap[id] && isRowDeleted(finalRow)) {
      newlyDeletedCount += 1;
    }
    return finalRow;
  });

  return { rows: mergedRows, newlyDeletedCount: newlyDeletedCount };
}

function mergeSettingsObjects(remoteSettings, incomingSettings) {
  const merged = Object.assign({}, remoteSettings || {});
  const inc = incomingSettings || {};

  // Nunca permitir que una URL/PIN o configuración vacía sobrescriba valores remotos válidos
  Object.keys(inc).forEach(function (k) {
    if (k === "googleScriptUrl" || k === "householdPin" || k === "deviceName" || k === "activeMemberId") {
      return; // Configuraciones locales de cada dispositivo, no se sobreescriben en la nube
    }
    const val = inc[k];
    if (val === undefined || val === null || val === "") return;

    if (k === "modules" && typeof val === "object" && typeof merged.modules === "object") {
      merged.modules = Object.assign({}, merged.modules, val);
    } else if (k === "householdName" && val === "Mi Hogar" && merged.householdName && merged.householdName !== "Mi Hogar") {
      // Conservar el nombre personalizado del hogar si el cliente venía por defecto
    } else {
      merged[k] = val;
    }
  });

  return merged;
}

function isRowDeleted(row) {
  return row && (row.deleted === true || String(row.deleted).toLowerCase() === "true");
}

function parseTimestampMs(val) {
  if (!val) return 0;
  const ms = Date.parse(String(val));
  return isNaN(ms) ? 0 : ms;
}

function countActiveInData(dataObj) {
  let count = 0;
  Object.keys(COLLECTION_SPECS).forEach(function (colKey) {
    const arr = (dataObj && dataObj[colKey]) || [];
    for (let i = 0; i < arr.length; i++) {
      if (!isRowDeleted(arr[i])) count += 1;
    }
  });
  return count;
}

// --- LECTURA / ESCRITURA GOOGLE SHEETS ---

function setupSheetsIfMissing(ss) {
  let metaSheet = ss.getSheetByName("_Meta");
  if (!metaSheet) {
    metaSheet = ss.insertSheet("_Meta");
    writeMetaSheet(metaSheet, {
      revision: 0,
      totalRecords: 0,
      lastUpdatedAt: "",
      lastUpdatedBy: "",
      schemaVersion: SCHEMA_VERSION
    });
  }

  let cfgSheet = ss.getSheetByName("Configuracion");
  if (!cfgSheet) {
    cfgSheet = ss.insertSheet("Configuracion");
    cfgSheet.appendRow(["Clave", "Valor"]);
  }

  Object.keys(COLLECTION_SPECS).forEach(function (colKey) {
    const spec = COLLECTION_SPECS[colKey];
    let sheet = ss.getSheetByName(spec.sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(spec.sheetName);
      sheet.appendRow(spec.headers);
      sheet.setFrozenRows(1);
    }
  });
}

function buildStatusPayload(ss) {
  const meta = readMetaSheet(ss.getSheetByName("_Meta"));
  const data = readAllCollections(ss);
  const counts = {};
  let activeTotal = 0;

  Object.keys(COLLECTION_SPECS).forEach(function (colKey) {
    const active = (data[colKey] || []).filter(function (r) { return !isRowDeleted(r); }).length;
    counts[colKey] = active;
    activeTotal += active;
  });

  return {
    success: true,
    revision: Number(meta.revision || 0),
    totalRecords: activeTotal,
    lastUpdatedAt: meta.lastUpdatedAt || "",
    lastUpdatedBy: meta.lastUpdatedBy || "",
    counts: counts
  };
}

function buildFullDataPayload(ss) {
  const meta = readMetaSheet(ss.getSheetByName("_Meta"));
  const data = readAllCollections(ss);
  const settings = readSettingsSheet(ss.getSheetByName("Configuracion"));
  const activeTotal = countActiveInData(data);

  return {
    success: true,
    revision: Number(meta.revision || 0),
    totalRecords: activeTotal,
    lastUpdatedAt: meta.lastUpdatedAt || "",
    lastUpdatedBy: meta.lastUpdatedBy || "",
    data: data,
    settings: settings
  };
}

function readAllCollections(ss) {
  const data = {};
  Object.keys(COLLECTION_SPECS).forEach(function (colKey) {
    const spec = COLLECTION_SPECS[colKey];
    data[colKey] = readSheetObjects(ss.getSheetByName(spec.sheetName), spec);
  });
  return data;
}

function readSheetObjects(sheet, spec) {
  if (!sheet) return [];
  const range = sheet.getDataRange();
  const values = range.getValues();
  const displayValues = range.getDisplayValues();
  if (values.length <= 1) return [];

  const headers = values[0].map(function (h) { return String(h).trim(); });
  const jsonSet = {};
  (spec.jsonFields || []).forEach(function (f) { jsonSet[f] = true; });

  const tz = typeof Session !== "undefined" ? Session.getScriptTimeZone() : "UTC";
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const disp = displayValues[i];
    const obj = {};
    let hasId = false;

    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      let val = row[c];
      const dispVal = disp[c];

      if (DATE_ONLY_FIELDS[key]) {
        if (val instanceof Date) {
          val = /^\d{4}-\d{2}-\d{2}$/.test(String(dispVal).trim())
            ? String(dispVal).trim()
            : normalizeDateOnly(val, tz);
        } else {
          val = normalizeDateOnly(val || dispVal, tz);
        }
      } else if (val instanceof Date) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(dispVal).trim())) {
          val = String(dispVal).trim();
        } else {
          val = val.toISOString();
        }
      } else if (jsonSet[key]) {
        if (typeof val === "string" && (val.startsWith("[") || val.startsWith("{"))) {
          try { val = JSON.parse(val); } catch (err) { val = []; }
        } else if (!Array.isArray(val)) {
          val = [];
        }
      } else if (BOOLEAN_FIELDS[key]) {
        val = val === true || String(val).toLowerCase() === "true";
      } else if (NUMBER_FIELDS[key]) {
        val = val === "" || val === null ? 0 : Number(val);
        if (isNaN(val)) val = 0;
      } else {
        val = val === null || val === undefined ? "" : String(val);
      }

      if (key === "id" && val) hasId = true;
      obj[key] = val;
    }

    if (hasId) rows.push(obj);
  }
  return rows;
}

function writeSheetObjects(sheet, headers, objects) {
  if (!sheet) return;
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  if (!objects || objects.length === 0) return;

  const tz = typeof Session !== "undefined" ? Session.getScriptTimeZone() : "UTC";
  const rows = objects.map(function (obj) {
    return headers.map(function (key) {
      const val = obj[key];
      if (val === undefined || val === null) return "";
      if (DATE_ONLY_FIELDS[key]) {
        return normalizeDateOnly(val, tz);
      }
      if (val instanceof Date) {
        return isNaN(val.getTime()) ? "" : val.toISOString();
      }
      if (Array.isArray(val) || typeof val === "object") {
        return JSON.stringify(val);
      }
      if (typeof val === "boolean") return val;
      if (typeof val === "number") return val;
      return String(val);
    });
  });

  // Escribir como texto plano en columnas de fecha/id para evitar que Sheets altere el formato
  const targetRange = sheet.getRange(2, 1, rows.length, headers.length);
  targetRange.setNumberFormat("@");
  targetRange.setValues(rows);
}

function readMetaSheet(sheet) {
  const meta = { revision: 0, totalRecords: 0, lastUpdatedAt: "", lastUpdatedBy: "", schemaVersion: SCHEMA_VERSION };
  if (!sheet) return meta;
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    const k = String(values[i][0] || "").trim();
    const v = values[i][1];
    if (!k) continue;
    if (k === "revision" || k === "totalRecords" || k === "schemaVersion") {
      meta[k] = Number(v || 0);
    } else {
      meta[k] = v instanceof Date ? v.toISOString() : String(v || "");
    }
  }
  return meta;
}

function writeMetaSheet(sheet, meta) {
  if (!sheet) return;
  sheet.clearContents();
  const rows = [
    ["Clave", "Valor"],
    ["revision", Number(meta.revision || 0)],
    ["totalRecords", Number(meta.totalRecords || 0)],
    ["lastUpdatedAt", String(meta.lastUpdatedAt || "")],
    ["lastUpdatedBy", String(meta.lastUpdatedBy || "")],
    ["schemaVersion", Number(meta.schemaVersion || SCHEMA_VERSION)]
  ];
  sheet.getRange(1, 1, rows.length, 2).setValues(rows);
}

function readSettingsSheet(sheet) {
  const settings = {};
  if (!sheet) return settings;
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    const k = String(values[i][0] || "").trim();
    let v = values[i][1];
    if (!k) continue;
    if (typeof v === "string" && (v.startsWith("{") || v.startsWith("["))) {
      try { v = JSON.parse(v); } catch (err) {}
    }
    settings[k] = v;
  }
  return settings;
}

function writeSettingsSheet(sheet, settings) {
  if (!sheet) return;
  sheet.clearContents();
  const rows = [["Clave", "Valor"]];
  Object.keys(settings || {}).forEach(function (k) {
    if (k === "googleScriptUrl" || k === "householdPin" || k === "deviceName" || k === "activeMemberId") return;
    const v = settings[k];
    rows.push([k, typeof v === "object" && v !== null ? JSON.stringify(v) : (v === undefined ? "" : v)]);
  });
  sheet.getRange(1, 1, rows.length, 2).setValues(rows);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    COLLECTION_SPECS,
    processSafeSyncMerge,
    mergeCollectionRows,
    mergeSettingsObjects,
    countActiveInData,
    normalizeDateOnly
  };
}
