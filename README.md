# 🏠 Home — Organizador del Hogar (iPhone + GitHub Pages + Google Sheets)

Aplicación web progresiva (**PWA**) 100% estática en español para organizar la casa en familia o en pareja, optimizada para **iPhone (Safari + Añadir a pantalla de inicio)** y preparada para publicarse gratis en **GitHub Pages** usando **Google Sheets** como base de datos segura.

---

## ✨ Módulos Incluidos

- **🏠 Inicio (Hoy)**: Resumen diario, rutinas pendientes, agenda del día, notas fijadas y accesos rápidos.
- **✨ Rutinas del hogar**: Tira semanal, tareas recurrentes, rotación automática entre miembros, rachas (`🔥`) y ranking de **Puntos**.
- **✅ Tareas y proyectos**: Prioridades, fechas límite, proyectos y subtareas.
- **🛒 Listas de compra**: Múltiples listas organizadas por 12 pasillos de supermercado + botón **🫙 Guardar en Despensa**.
- **🫙 Despensa y nevera**: Control por zonas (*Nevera, Congelador, Despensa*), alertas de caducidad **Usar pronto**, contadores `- / +` y reenvío a la lista de compra.
- **🍲 Comidas y recetas**: Menú semanal (Lunes–Domingo), recetario y generador automático de lista de compra.
- **📅 Calendario familiar**: Cuadrícula mensual por colores de miembro y agenda diaria.
- **💶 Gastos del hogar**: Control mensual, categorías y **balance equitativo** por persona.
- **⚡ Servicios y contadores**: Lecturas de electricidad, agua y gas con gráfico SVG de consumo.
- **♻️ Basura**: Calendario de recogida por contenedor y próximo día de aviso.
- **⏳ Momentos**: Contadores de *Tiempo desde* (mantenimiento) y *Cuentas atrás*.
- **📝 Notas**: Tablón de notas de colores fijables en Inicio.

---

## 🛡️ Sincronización Segura con Google Sheets (Anti-Borrado)

La barra superior incluye dos botones explícitos: **⬇️ Descargar** y **⬆️ Subir**.

Para evitar que un dispositivo nuevo sin caché borre los datos guardados al pulsar *Subir*:

1. **Bloqueo en dispositivo vacío sin descarga previa**: Si `localStorage` está vacío y nunca has descargado, el botón **Subir** se bloquea (`FRESH_EMPTY_DEVICE`) y te pide pulsar **Descargar** primero.
2. **Bloqueo en servidor ante subidas vacías**: `google_apps_script.js` rechaza cualquier petición sin registros activos si la hoja ya contiene datos (`EMPTY_UPLOAD_BLOCKED`).
3. **Verificación de revisión (`_Meta`)**: Si otro móvil subió cambios mientras trabajabas (`REMOTE_AHEAD`), la app te avisa para descargar y fusionar primero.
4. **Fusión registro a registro (LWW) sin borrado destructivo**: Cada elemento tiene `id`, `updatedAt` y `deleted`. Subir datos nunca borra filas que solo existen en Google Sheets.
5. **Papelera recuperable y bloqueo de borrado masivo**: Los elementos eliminados pasan a la **Papelera** en *Ajustes* (puedes restaurarlos) y el servidor bloquea borrados simultáneos superiores al 50%.

---

## ☁️ Configurar Google Sheets (2 minutos)

1. Crea una hoja nueva en [Google Drive](https://drive.google.com) llamada `Home_DB`.
2. Ve a **Extensiones → Apps Script**, borra el código inicial y pega el contenido completo de [`google_apps_script.js`](./google_apps_script.js).
3. *(Opcional)* Si quieres proteger tu hogar con un PIN, rellena `HOUSEHOLD_PIN = "1234"`.
4. Pulsa **Implementar → Nueva implementación → Aplicación web**:
   - **Ejecutar como**: `Yo`
   - **Quién tiene acceso**: `Cualquier persona`
5. Copia la URL terminada en `/exec`.
6. Abre Home (`https://cristiancj963-dev.github.io/Home/`) → **Ajustes y Sheet**, pega la URL, guarda y pulsa **Descargar hoja**.

---

## 📱 Publicar en GitHub Pages e Instalar en iPhone

1. En GitHub, entra en **Settings → Pages**, elige rama `main` y carpeta `/ (root)` y pulsa **Save**.
2. Abre `https://cristiancj963-dev.github.io/Home/` en **Safari en tu iPhone**.
3. Pulsa el icono **Compartir** (`⬆️`) y elige **Añadir a pantalla de inicio**.
4. Si ya configuraste la app en otro móvil, usa **Ajustes → 🔗 Enlace para otro iPhone** para copiar el enlace de emparejamiento rápido.
