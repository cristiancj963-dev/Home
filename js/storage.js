(function (root) {
  "use strict";

  const Schema = (typeof window !== "undefined" && window.HomeSchema) || (typeof require === "function" ? require("./schema.js") : {});

  const PREFIX = "home_v1_";

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isDeletedRow(row) {
    return Boolean(row && (row.deleted === true || String(row.deleted).toLowerCase() === "true"));
  }

  function parseTs(val) {
    if (!val) return 0;
    const ms = Date.parse(String(val));
    return isNaN(ms) ? 0 : ms;
  }

  const DATE_ONLY_FIELDS = ["date", "nextDueDate", "lastDoneDate", "doneDate", "dueDate", "expiryDate", "targetDate"];

  function normalizeDateISO(raw) {
    if (raw === null || raw === undefined) return "";
    if (raw instanceof Date) {
      if (isNaN(raw.getTime())) return "";
      const y = raw.getFullYear();
      const m = String(raw.getMonth() + 1).padStart(2, "0");
      const d = String(raw.getDate()).padStart(2, "0");
      return y + "-" + m + "-" + d;
    }
    const str = String(raw).trim();
    if (!str) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (dmy) {
      return dmy[3] + "-" + dmy[2].padStart(2, "0") + "-" + dmy[1].padStart(2, "0");
    }
    const cleaned = str.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const parsed = new Date(cleaned);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, "0");
      const d = String(parsed.getDate()).padStart(2, "0");
      return y + "-" + m + "-" + d;
    }
    const ymdPrefix = str.match(/^(\d{4}-\d{2}-\d{2})/);
    return ymdPrefix ? ymdPrefix[1] : str;
  }

  function sanitizeRowDates(row) {
    if (!row || typeof row !== "object") return row;
    const copy = clone(row);
    for (let i = 0; i < DATE_ONLY_FIELDS.length; i++) {
      const f = DATE_ONLY_FIELDS[i];
      if (copy[f]) {
        copy[f] = normalizeDateISO(copy[f]);
      }
    }
    return copy;
  }

  function mergeCollections(localArr, remoteArr) {
    const map = new Map();
    (remoteArr || []).forEach(function (r) {
      if (r && r.id) map.set(String(r.id), sanitizeRowDates(r));
    });
    (localArr || []).forEach(function (l) {
      if (!l || !l.id) return;
      const cleanLocal = sanitizeRowDates(l);
      const id = String(cleanLocal.id);
      const existing = map.get(id);
      if (!existing) {
        map.set(id, cleanLocal);
        return;
      }
      const lTs = parseTs(cleanLocal.updatedAt || cleanLocal.createdAt);
      const rTs = parseTs(existing.updatedAt || existing.createdAt);
      if (lTs > rTs) {
        map.set(id, Object.assign({}, existing, cleanLocal));
      } else if (lTs === rTs && isDeletedRow(existing) && !isDeletedRow(cleanLocal)) {
        map.set(id, Object.assign({}, existing, cleanLocal));
      }
    });
    return Array.from(map.values());
  }

  class HomeStore {
    constructor(storageAdapter, fetchAdapter) {
      this.ls = storageAdapter || (typeof localStorage !== "undefined" ? localStorage : null);
      this.fetchFn = fetchAdapter || (typeof fetch === "function" ? fetch.bind(globalThis) : null);
      this.listeners = [];
      this.syncing = false;
      this.queuedAutoSync = false;
      this.lastAutoError = "";
      this.init();
    }

    init() {
      if (!this.ls) return;
      if (!this.ls.getItem(PREFIX + "settings")) {
        this.ls.setItem(PREFIX + "settings", JSON.stringify(clone(Schema.DEFAULT_SETTINGS)));
      }
      if (!this.ls.getItem(PREFIX + "sync_meta")) {
        this.ls.setItem(PREFIX + "sync_meta", JSON.stringify({
          clientId: Schema.createId("dev"),
          hasSyncedFromCloud: false,
          lastKnownRemoteRevision: 0,
          lastDownloadAt: "",
          lastUploadAt: "",
          localChangesCount: 0
        }));
      }
      Schema.COLLECTION_KEYS.forEach((col) => {
        if (!this.ls.getItem(PREFIX + "col_" + col)) {
          this.ls.setItem(PREFIX + "col_" + col, JSON.stringify([]));
        }
      });
    }

    subscribe(fn) {
      if (typeof fn === "function") this.listeners.push(fn);
    }

    emit(reason) {
      this.listeners.forEach((fn) => {
        try { fn(reason); } catch (err) { console.error(err); }
      });
    }

    // --- CONFIGURACIÓN Y METADATOS DE SINCRONIZACIÓN ---

    getSettings() {
      try {
        const raw = JSON.parse(this.ls.getItem(PREFIX + "settings") || "{}");
        return Object.assign({}, clone(Schema.DEFAULT_SETTINGS), raw, {
          modules: Object.assign({}, Schema.DEFAULT_SETTINGS.modules, raw.modules || {})
        });
      } catch (e) {
        return clone(Schema.DEFAULT_SETTINGS);
      }
    }

    saveSettings(patch, opts) {
      const current = this.getSettings();
      const next = Object.assign({}, current, patch || {});
      if (patch && patch.modules) {
        next.modules = Object.assign({}, current.modules, patch.modules);
      }
      this.ls.setItem(PREFIX + "settings", JSON.stringify(next));
      if (!opts || !opts.silent) {
        this.bumpLocalChanges();
        this.emit("settings");
      }
      return next;
    }

    getSyncMeta() {
      try {
        const raw = JSON.parse(this.ls.getItem(PREFIX + "sync_meta") || "{}");
        return Object.assign({
          clientId: Schema.createId("dev"),
          hasSyncedFromCloud: false,
          lastKnownRemoteRevision: 0,
          lastDownloadAt: "",
          lastUploadAt: "",
          localChangesCount: 0
        }, raw);
      } catch (e) {
        return {
          clientId: Schema.createId("dev"),
          hasSyncedFromCloud: false,
          lastKnownRemoteRevision: 0,
          lastDownloadAt: "",
          lastUploadAt: "",
          localChangesCount: 0
        };
      }
    }

    saveSyncMeta(patch) {
      const next = Object.assign({}, this.getSyncMeta(), patch || {});
      this.ls.setItem(PREFIX + "sync_meta", JSON.stringify(next));
      return next;
    }

    bumpLocalChanges() {
      const meta = this.getSyncMeta();
      this.saveSyncMeta({ localChangesCount: Number(meta.localChangesCount || 0) + 1 });
    }

    // --- COLECCIONES Y CRUD CON BORRADO LÓGICO ---

    getRaw(col) {
      try {
        const arr = JSON.parse(this.ls.getItem(PREFIX + "col_" + col) || "[]");
        return Array.isArray(arr) ? arr.map(sanitizeRowDates) : [];
      } catch (e) {
        return [];
      }
    }

    setRaw(col, arr) {
      this.ls.setItem(PREFIX + "col_" + col, JSON.stringify(arr || []));
    }

    getActive(col) {
      return this.getRaw(col).filter((row) => !isDeletedRow(row));
    }

    getById(col, id) {
      return this.getRaw(col).find((r) => String(r.id) === String(id)) || null;
    }

    upsert(col, item) {
      const rows = this.getRaw(col);
      const ts = Schema.nowISO();
      const id = item.id ? String(item.id) : Schema.createId(col.slice(0, 3));
      const idx = rows.findIndex((r) => String(r.id) === id);
      let saved;

      if (idx !== -1) {
        saved = sanitizeRowDates(Object.assign({}, rows[idx], item, {
          id: id,
          updatedAt: ts,
          deleted: item.deleted !== undefined ? Boolean(item.deleted) : false
        }));
        rows[idx] = saved;
      } else {
        saved = sanitizeRowDates(Object.assign({}, item, {
          id: id,
          createdAt: item.createdAt || ts,
          updatedAt: ts,
          deleted: false,
          deletedAt: ""
        }));
        rows.push(saved);
      }

      this.setRaw(col, rows);
      this.bumpLocalChanges();
      this.emit("collection:" + col);
      return saved;
    }

    softDelete(col, id) {
      const rows = this.getRaw(col);
      const idx = rows.findIndex((r) => String(r.id) === String(id));
      if (idx === -1) return false;
      const ts = Schema.nowISO();
      rows[idx] = Object.assign({}, rows[idx], {
        deleted: true,
        deletedAt: ts,
        updatedAt: ts
      });
      this.setRaw(col, rows);
      this.bumpLocalChanges();
      this.emit("collection:" + col);
      return true;
    }

    restore(col, id) {
      const rows = this.getRaw(col);
      const idx = rows.findIndex((r) => String(r.id) === String(id));
      if (idx === -1) return false;
      const ts = Schema.nowISO();
      rows[idx] = Object.assign({}, rows[idx], {
        deleted: false,
        deletedAt: "",
        updatedAt: ts
      });
      this.setRaw(col, rows);
      this.bumpLocalChanges();
      this.emit("collection:" + col);
      return true;
    }

    getDeletedAll() {
      const out = [];
      Schema.COLLECTION_KEYS.forEach((col) => {
        this.getRaw(col).forEach((row) => {
          if (isDeletedRow(row)) {
            out.push({ collection: col, item: row });
          }
        });
      });
      out.sort((a, b) => parseTs(b.item.deletedAt || b.item.updatedAt) - parseTs(a.item.deletedAt || a.item.updatedAt));
      return out;
    }

    countActiveRecords() {
      let total = 0;
      Schema.COLLECTION_KEYS.forEach((col) => {
        total += this.getActive(col).length;
      });
      return total;
    }

    getAllRawData() {
      const data = {};
      Schema.COLLECTION_KEYS.forEach((col) => {
        data[col] = this.getRaw(col);
      });
      return data;
    }

    loadStarterData() {
      const demo = Schema.buildStarterData();
      Schema.COLLECTION_KEYS.forEach((col) => {
        const merged = mergeCollections(this.getRaw(col), demo[col] || []);
        this.setRaw(col, merged);
      });
      if (demo.members && demo.members[0]) {
        const s = this.getSettings();
        if (!s.activeMemberId) {
          this.saveSettings({ activeMemberId: demo.members[0].id }, { silent: true });
        }
      }
      this.bumpLocalChanges();
      this.emit("starter");
      return true;
    }

    // --- BACKUP JSON ---

    exportBackup() {
      return {
        app: "Home",
        version: 1,
        exportedAt: Schema.nowISO(),
        settings: this.getSettings(),
        data: this.getAllRawData()
      };
    }

    importBackup(backupObj) {
      if (!backupObj || typeof backupObj !== "object" || !backupObj.data) {
        throw new Error("Archivo de copia de seguridad no válido.");
      }
      Schema.COLLECTION_KEYS.forEach((col) => {
        if (Array.isArray(backupObj.data[col])) {
          const merged = mergeCollections(this.getRaw(col), backupObj.data[col]);
          this.setRaw(col, merged);
        }
      });
      if (backupObj.settings && typeof backupObj.settings === "object") {
        const cur = this.getSettings();
        this.saveSettings(Object.assign({}, backupObj.settings, {
          googleScriptUrl: cur.googleScriptUrl || backupObj.settings.googleScriptUrl || "",
          householdPin: cur.householdPin || backupObj.settings.householdPin || ""
        }), { silent: true });
      }
      this.bumpLocalChanges();
      this.emit("import");
      return true;
    }

    // --- SINCRONIZACIÓN SEGURA CON GOOGLE SHEETS ---

    buildScriptQueryUrl(baseUrl, params) {
      const sep = baseUrl.indexOf("?") === -1 ? "?" : "&";
      const qs = Object.keys(params || {})
        .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== "")
        .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(String(params[k])))
        .join("&");
      return baseUrl + (qs ? sep + qs : "");
    }

    parseScriptTextResponse(text) {
      try {
        return { ok: true, json: JSON.parse(text) };
      } catch (e) {
        const lower = String(text || "").toLowerCase();
        if (lower.includes("accounts.google.com") || lower.includes("necesitas acceso") || lower.includes("<!doctype") || lower.includes("<html")) {
          return {
            ok: false,
            message: "Google bloqueó el acceso. En Apps Script ve a Implementar -> Administrar implementaciones y asegúrate de marcar 'Quién tiene acceso: Cualquier persona'."
          };
        }
        return {
          ok: false,
          message: "Respuesta inesperada de Google Sheets: " + String(text || "").slice(0, 100)
        };
      }
    }

    async checkRemoteStatus() {
      const settings = this.getSettings();
      const url = String(settings.googleScriptUrl || "").trim();
      if (!url || !url.startsWith("http")) {
        return { success: false, code: "NO_URL", message: "Configura primero la URL de Google Apps Script." };
      }
      if (!this.fetchFn) {
        return { success: false, code: "NO_FETCH", message: "Fetch no disponible." };
      }

      try {
        const reqUrl = this.buildScriptQueryUrl(url, { action: "STATUS", pin: settings.householdPin });
        const resp = await this.fetchFn(reqUrl, { redirect: "follow" });
        const text = await resp.text();
        const parsed = this.parseScriptTextResponse(text);
        if (!parsed.ok) return { success: false, message: parsed.message };
        return parsed.json;
      } catch (err) {
        return { success: false, code: "NETWORK_ERROR", message: "Error de red al consultar Google Sheets: " + err.message };
      }
    }

    async downloadFromSheets(options) {
      const opts = options || {};
      const settings = this.getSettings();
      const url = String(settings.googleScriptUrl || "").trim();
      if (!url || !url.startsWith("http")) {
        return { success: false, code: "NO_URL", message: "Configura primero la URL de Google Apps Script en Ajustes." };
      }

      const changesBefore = Number(this.getSyncMeta().localChangesCount || 0);
      this.syncing = true;
      this.emit("sync:start");
      try {
        const reqUrl = this.buildScriptQueryUrl(url, { action: "GET_FULL_DATA", pin: settings.householdPin });
        const resp = await this.fetchFn(reqUrl, { redirect: "follow" });
        const text = await resp.text();
        const parsed = this.parseScriptTextResponse(text);
        if (!parsed.ok) {
          return { success: false, message: parsed.message };
        }
        const result = parsed.json;
        if (!result || !result.success) {
          return {
            success: false,
            code: (result && result.code) || "DOWNLOAD_FAILED",
            message: (result && result.message) || "No se pudo descargar desde Google Sheets."
          };
        }

        const remoteData = result.data || {};
        let mergedTotal = 0;
        Schema.COLLECTION_KEYS.forEach((col) => {
          const merged = mergeCollections(this.getRaw(col), remoteData[col] || []);
          this.setRaw(col, merged);
          mergedTotal += merged.filter((r) => !isDeletedRow(r)).length;
        });

        if (result.settings && typeof result.settings === "object") {
          const cur = this.getSettings();
          this.saveSettings({
            householdName: result.settings.householdName || cur.householdName,
            currency: result.settings.currency || cur.currency,
            modules: Object.assign({}, cur.modules, result.settings.modules || {})
          }, { silent: true });
        }

        const rev = Number(result.revision || 0);
        const currentChanges = Number(this.getSyncMeta().localChangesCount || 0);
        const nextPending = (opts.preservePending && changesBefore > 0)
          ? Math.max(changesBefore, currentChanges)
          : Math.max(0, currentChanges - changesBefore);

        this.saveSyncMeta({
          hasSyncedFromCloud: true,
          lastKnownRemoteRevision: rev,
          lastDownloadAt: Schema.nowISO(),
          localChangesCount: nextPending
        });

        this.emit("sync:download");
        return {
          success: true,
          revision: rev,
          totalRecords: mergedTotal,
          remoteRecords: Number(result.totalRecords || 0),
          message: "Datos descargados y fusionados (Rev. " + rev + ", " + mergedTotal + " registros activos)."
        };
      } catch (err) {
        return { success: false, code: "NETWORK_ERROR", message: "Error al descargar de Google Sheets: " + err.message };
      } finally {
        this.syncing = false;
        this.emit("sync:end");
      }
    }

    async uploadToSheets(options) {
      const opts = options || {};
      const settings = this.getSettings();
      const url = String(settings.googleScriptUrl || "").trim();
      if (!url || !url.startsWith("http")) {
        return { success: false, code: "NO_URL", message: "Configura primero la URL de Google Apps Script en Ajustes." };
      }

      const meta = this.getSyncMeta();
      const localActive = this.countActiveRecords();

      // GUARDIA FRONTEND 1: Dispositivo completamente vacío sin haber descargado nunca
      if (!meta.hasSyncedFromCloud && localActive === 0) {
        return {
          success: false,
          blocked: "FRESH_EMPTY_DEVICE",
          message: "Subida bloqueada: este dispositivo no tiene caché local y nunca ha descargado la hoja de cálculo. Pulsa 'Descargar' primero para no perder datos."
        };
      }

      // GUARDIA FRONTEND 2: Subida con datos locales pero sin descarga previa en un dispositivo nuevo
      if (!meta.hasSyncedFromCloud && !opts.confirmedMerge) {
        const status = await this.checkRemoteStatus();
        if (status && status.success && (Number(status.revision || 0) > 0 || Number(status.totalRecords || 0) > 0)) {
          return {
            success: false,
            blocked: "NEEDS_DOWNLOAD_FIRST",
            remoteRevision: Number(status.revision || 0),
            remoteTotalRecords: Number(status.totalRecords || 0),
            localActiveCount: localActive,
            message: "La hoja de Google Sheets ya tiene datos (Rev. " + status.revision + ", " + status.totalRecords + " registros) y este dispositivo aún no los ha descargado."
          };
        }
      }

      // GUARDIA FRONTEND 3: Comprobar si la nube avanzó desde nuestra última descarga/subida
      if (meta.hasSyncedFromCloud && !opts.confirmedMerge) {
        const status = await this.checkRemoteStatus();
        if (status && status.success && Number(status.revision || 0) > Number(meta.lastKnownRemoteRevision || 0)) {
          return {
            success: false,
            blocked: "REMOTE_AHEAD",
            localRevision: Number(meta.lastKnownRemoteRevision || 0),
            remoteRevision: Number(status.revision || 0),
            remoteTotalRecords: Number(status.totalRecords || 0),
            lastUpdatedBy: status.lastUpdatedBy || "otro dispositivo",
            message: "Otro dispositivo subió cambios más recientes (Rev. nube " + status.revision + " frente a tu Rev. " + meta.lastKnownRemoteRevision + ")."
          };
        }
      }

      const changesBefore = Number(this.getSyncMeta().localChangesCount || 0);
      this.syncing = true;
      this.emit("sync:start");
      try {
        const payload = {
          action: "SYNC_MERGE",
          pin: settings.householdPin || "",
          clientId: meta.clientId,
          deviceName: settings.deviceName || "Web / iPhone",
          baseRevision: Number(meta.lastKnownRemoteRevision || 0),
          confirmedMerge: Boolean(opts.confirmedMerge),
          allowMassDelete: Boolean(opts.allowMassDelete),
          settings: {
            householdName: settings.householdName,
            currency: settings.currency,
            modules: settings.modules
          },
          data: this.getAllRawData()
        };

        const resp = await this.fetchFn(url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
          redirect: "follow"
        });

        const text = await resp.text();
        const parsed = this.parseScriptTextResponse(text);
        if (!parsed.ok) {
          return { success: false, message: parsed.message };
        }
        const result = parsed.json;
        if (!result || !result.success) {
          return {
            success: false,
            blocked: (result && result.code) || undefined,
            remoteRevision: result && result.remoteRevision,
            remoteTotalRecords: result && result.remoteTotalRecords,
            message: (result && result.message) || "No se pudo subir a Google Sheets."
          };
        }

        // Aplicar los datos ya fusionados por el servidor para quedar 100% alineados
        if (result.data) {
          Schema.COLLECTION_KEYS.forEach((col) => {
            const merged = mergeCollections(this.getRaw(col), result.data[col] || []);
            this.setRaw(col, merged);
          });
        }

        const newRev = Number(result.revision || 1);
        const currentChanges = Number(this.getSyncMeta().localChangesCount || 0);
        const remainingChanges = Math.max(0, currentChanges - changesBefore);

        this.saveSyncMeta({
          hasSyncedFromCloud: true,
          lastKnownRemoteRevision: newRev,
          lastUploadAt: Schema.nowISO(),
          localChangesCount: remainingChanges
        });

        this.emit("sync:upload");
        return {
          success: true,
          revision: newRev,
          totalRecords: Number(result.totalRecords || this.countActiveRecords()),
          message: "Subido y fusionado con éxito en Google Sheets (Rev. " + newRev + ")."
        };
      } catch (err) {
        return { success: false, code: "NETWORK_ERROR", message: "Error al subir a Google Sheets: " + err.message };
      } finally {
        this.syncing = false;
        this.emit("sync:end");
      }
    }

    /**
     * Sincronización automática segura (sin borrar datos nunca):
     * - Si el dispositivo nunca ha descargado: descarga y fusiona primero.
     * - Si hay cambios locales: sube fusionando (y si REMOTE_AHEAD, descarga+fusiona+sube).
     * - Si no hay cambios locales: consulta STATUS ligero y solo descarga si la nube avanzó.
     */
    async autoSync() {
      const settings = this.getSettings();
      const url = String(settings.googleScriptUrl || "").trim();
      if (!url || !url.startsWith("http")) {
        return { success: false, skipped: "NO_URL" };
      }
      if (settings.autoSync === false) {
        return { success: false, skipped: "DISABLED" };
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return { success: false, skipped: "OFFLINE" };
      }
      if (this.syncing) {
        this.queuedAutoSync = true;
        return { success: false, skipped: "BUSY" };
      }

      this.lastAutoError = "";
      let result = { success: true, upToDate: true };
      let safetyBlocked = false;

      try {
        const meta = this.getSyncMeta();
        const pending = Number(meta.localChangesCount || 0);

        if (!meta.hasSyncedFromCloud) {
          // Caso A: dispositivo nuevo -> siempre descargar primero
          const dl = await this.downloadFromSheets({ preservePending: pending > 0 });
          if (!dl.success) {
            this.lastAutoError = dl.message || "Error al descargar";
            if (dl.code === "UNAUTHORIZED") safetyBlocked = true;
            return dl;
          }
          const postMeta = this.getSyncMeta();
          if (Number(postMeta.localChangesCount || 0) > 0 && this.countActiveRecords() > 0) {
            result = await this.uploadToSheets({ confirmedMerge: true });
          } else {
            result = dl;
          }
        } else if (pending > 0) {
          // Caso B: cambios locales pendientes -> subir fusionando
          let up = await this.uploadToSheets({ confirmedMerge: false });
          if (!up.success && up.blocked === "REMOTE_AHEAD") {
            const dl = await this.downloadFromSheets({ preservePending: true });
            if (!dl.success) {
              this.lastAutoError = dl.message || "Error al descargar";
              return dl;
            }
            up = await this.uploadToSheets({ confirmedMerge: true });
          }
          result = up;
        } else {
          // Caso C: sin cambios locales -> consulta STATUS ligera
          const status = await this.checkRemoteStatus();
          if (!status || !status.success) {
            this.lastAutoError = (status && status.message) || "Error de red";
            if (status && status.code === "UNAUTHORIZED") safetyBlocked = true;
            return status || { success: false, message: "Sin respuesta" };
          }
          if (Number(status.revision || 0) > Number(meta.lastKnownRemoteRevision || 0)) {
            result = await this.downloadFromSheets();
          } else {
            result = { success: true, upToDate: true, revision: Number(meta.lastKnownRemoteRevision || 0) };
          }
        }

        if (result && !result.success) {
          this.lastAutoError = result.message || "";
          if (result.blocked === "EMPTY_UPLOAD_BLOCKED" || result.blocked === "MASS_DELETE_BLOCKED" || result.code === "UNAUTHORIZED") {
            safetyBlocked = true;
          }
        }
        return result;
      } finally {
        const afterMeta = this.getSyncMeta();
        if (!safetyBlocked && (this.queuedAutoSync || Number(afterMeta.localChangesCount || 0) > 0)) {
          this.queuedAutoSync = false;
          this.emit("sync:queued");
        } else {
          this.queuedAutoSync = false;
        }
      }
    }
  }

  const exported = {
    HomeStore,
    mergeCollections,
    isDeletedRow,
    normalizeDateISO
  };

  if (typeof window !== "undefined") {
    window.HomeStore = HomeStore;
    window.HomeMerge = exported;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
})(typeof window !== "undefined" ? window : globalThis);
