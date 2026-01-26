# BePresent-Sudo v2.0

Sistema de gestión de frases y reportería de marcaciones para Google Apps Script con interfaz moderna tipo app nativa.

## 📋 Tabla de Contenidos
- [Descripción](#descripción)
- [Novedades v2.0](#novedades-v20)
- [Arquitectura](#arquitectura)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Configuración](#configuración)
- [Funcionalidades](#funcionalidades)
- [Google Spreadsheet](#google-spreadsheet)
- [Despliegue](#despliegue)
- [Mantenimiento](#mantenimiento)

---

## Descripción

**BePresent-Sudo** es una aplicación web SPA (Single Page Application) diseñada para funcionar en Google Apps Script. Permite:
- Autenticación de usuarios contra una hoja de Google Sheets
- Gestión de frases categorizadas (Inicio, Break, Fin)
- Descarga de reportería CSV de marcaciones por rango de fechas

## Novedades v2.0

### 🎨 Mejoras de UI/UX

#### 1. **Navegación Segmentada (Segmented Control)**
- Navegación tipo iOS/Android con pills unificados
- Indicador visual claro de la pestaña activa
- Transiciones suaves entre vistas con `animate-fade-in`
- Estados hover y active con feedback inmediato

#### 2. **Cabecera Limpia y Profesional**
- Botón de logout minimalista (solo icono) en esquina superior derecha
- Display de email del usuario en el header
- Branding adaptativo que se reduce al entrar a la app
- Separación visual clara entre header y contenido

#### 3. **Sistema de Animaciones Mejorado**
- **fadeInUp**: Transiciones suaves al cambiar de vista (400ms cubic-bezier)
- **shimmer**: Skeleton screens con efecto de brillo para estados de carga
- **loader-spin**: Spinner circular en botones durante procesos asíncronos
- Animaciones escalonadas en listas (delay incremental por item)

#### 4. **Skeleton Loading**
- Pantallas de carga tipo "esqueleto" mientras se obtienen datos
- Evita pantallas vacías que generan incertidumbre
- 3 tarjetas skeleton con animación escalonada (100ms de delay)
- Mejora la percepción de velocidad de la aplicación

#### 5. **Feedback Visual en Todas las Acciones**
- Botón de login muestra spinner durante autenticación
- Botón de agregar frase muestra loader mini durante guardado
- Estados de hover en todas las interacciones
- Mensajes de confirmación con iconos (✓ Guardado, × Error)
- Progreso animado en descarga de CSV

#### 6. **Cards de Frases Rediseñadas**
- Iconos circulares por condición (sol/café/luna)
- Colores semánticos mejorados (emerald/blue/rose)
- Botón de borrar aparece solo en hover
- Espaciado y tipografía optimizados para legibilidad

#### 7. **Vista de Reportes Centrada**
- Layout vertical centrado con icono grande
- Formulario compacto para selección de fechas
- Validación visual de fechas incorrectas
- Indicador de progreso con barra animada

#### 8. **Responsividad Mejorada**
- Contenedor se expande de `max-w-md` a `max-w-3xl` al hacer login
- Grid adaptativo para formularios (1 col móvil, 12 cols desktop)
- Padding y márgenes ajustados para móviles (p-4 md:p-6)
- Transición suave de 500ms en cambios de tamaño

### 🏗️ Arquitectura del Código

#### Organización Modular
El código JavaScript está dividido en 4 secciones claramente documentadas:

```javascript
// 1. UI MANAGEMENT - Gestión de vistas y transiciones
function switchTab(tab) {...}
function toggleAppMode(isLoggedIn) {...}

// 2. AUTHENTICATION - Login/Logout con persistencia
window.addEventListener('DOMContentLoaded', ...) 
document.getElementById('loginForm').addEventListener(...)

// 3. FRASES LOGIC - CRUD de frases con skeleton loading
function renderSkeleton() {...}
function renderFrases(list) {...}
function loadFrases() {...}
function deleteFrase(rowNumber) {...}

// 4. CSV LOGIC - Generación y descarga de reportes
document.getElementById('descargarCsvBtn').addEventListener(...)
```

Cada sección tiene:
- **Comentario de bloque** con descripción y propósito
- **JSDoc completo** en cada función (param, return, descripción)
- **Separadores visuales** con líneas de `=====`

## Arquitectura

### Frontend (index.html)
- **Framework CSS**: Tailwind CSS v3 (CDN) + Material Symbols Icons
- **Patrón**: SPA con vistas condicionales y estado gestionado por clases CSS
- **Diseño**: Glassmorphism con backgrounds blur y overlays degradados
- **Responsive**: Mobile-first con breakpoints `md:` para desktop
- **Animaciones**: CSS custom animations + Tailwind transitions
- **Componentes**:
  - Navegación segmentada (Segmented Control)
  - Skeleton screens para estados de carga
  - Cards con hover effects y micro-interacciones
  - Formularios con iconos y validación visual

### Backend (Codigo.gs)
- **Plataforma**: Google Apps Script
- **Patrón**: Funciones serverless expuestas vía `google.script.run`
- **Integración**: SpreadsheetApp API para acceso a Google Sheets

---

## Estructura del Proyecto

```
Sudo-BePresent/
├── index.html          # Frontend SPA completo (v2.0)
├── Codigo.gs           # Backend de Apps Script
└── README.md           # Documentación (este archivo)
```

### index.html - Componentes

#### 1. **Login View** (`#loginView`)
- Formulario de autenticación (email/password)
- Mensaje de contacto para soporte
- Estado: visible por defecto, oculta al login exitoso
- Animación de entrada con `animate-fade-in`

#### 2. **App View** (`#appView`)
- **Header**: Email de usuario + botón de logout (icono solo)
- **Navegación**: Segmented control con 2 pestañas (Frases/Reportes)
- **Contenido**: Vistas alternativas según pestaña activa
- Estado: oculto por defecto, visible post-login
- Expansión dinámica de contenedor con transición suave

#### 3. **Frases View** (`#frasesView`)
- Formulario de agregar frases:
  - Select de condición con icono dropdown
  - Input de texto con botón de agregar (+)
  - Área de status para feedback
- Biblioteca de frases:
  - Header con botón de actualizar
  - Cards agrupadas por condición con iconos circulares:
    * ☀️ Inicio (verde/emerald)
    * ☕ Break (azul/blue)
    * 🌙 Fin (rojo/rose)
  - Botón de borrar aparece en hover
  - Skeleton loading durante carga

#### 4. **Reportes View** (`#reporteView`)
- Layout centrado verticalmente
- Icono grande de descarga
- Formulario compacto:
  - 2 inputs de fecha (desde/hasta)
  - Botón de generar reporte
  - Indicador de progreso animado
  - Área de status para mensajes
- Validación de fechas con feedback visual

### Codigo.gs - Funciones

#### Configuración
```javascript
var SPREADSHEET_ID = '1c3MXpr7z-1MeyABTIWO8UixL7APZrFdz_zRz14NfXnQ';
var SHEET_SUDO = 'Sudo';
var SHEET_FRASE = 'Frase';
var SHEET_MARCACION = 'Marcacion';
var ALLOWED_CONDICIONES = ['Inicio', 'Break', 'Fin'];
```

#### Funciones Públicas (expuestas al frontend)

| Función | Descripción | Parámetros | Retorno |
|---------|-------------|------------|---------|
| `doGet(e)` | Sirve la app HTML | evento Apps Script | HtmlOutput |
| `login(email, password)` | Autentica usuario contra hoja Sudo | email, password | `{success, user/message}` |
| `listFrases()` | Lista todas las frases con rowNumber | - | Array de `{rowNumber, condicion, frase}` |
| `addFrase(condicion, frase)` | Agrega nueva frase | condicion, frase | `{rowNumber, condicion, frase}` |
| `deleteFraseByRow(rowNumber)` | Borra frase por número de fila | rowNumber | `{success}` |
| `getMarcacionCSV(startDateStr, endDateStr)` | Genera CSV filtrado por fechas | fechas dd/MM/yyyy | String CSV con BOM UTF-8 |
| `testSpreadsheetConnection()` | Valida conexión y estructura | - | `{ok, spreadsheetName, details}` |

#### Funciones Privadas (utilitarias)

| Función | Descripción |
|---------|-------------|
| `getSheetByName_(name)` | Obtiene hoja por nombre, lanza error si no existe |
| `parseDateFlexible_(s)` | Parsea fechas dd/MM/yyyy [HH:mm[:ss]] |
| `toCsv_(rows)` | Convierte array 2D a CSV con escape de comillas |

---

## Configuración

### Google Spreadsheet

**ID**: `1c3MXpr7z-1MeyABTIWO8UixL7APZrFdz_zRz14NfXnQ`

#### Hoja: **Sudo** (Autenticación)
| Columna | Tipo | Descripción |
|---------|------|-------------|
| A | User | Email del usuario |
| B | Password | Contraseña en texto plano |

**Formato esperado:**
```
| User                     | Password |
|--------------------------|----------|
| usuario1@empresa.com     | pass123  |
| usuario2@empresa.com     | pass456  |
```

#### Hoja: **Frase** (Gestión de Frases)
| Columna | Tipo | Descripción |
|---------|------|-------------|
| A | Condicion | Inicio, Break, o Fin |
| B | Frase | Texto de la frase |

**Formato esperado:**
```
| Condicion | Frase                  |
|-----------|------------------------|
| Inicio    | Bienvenido al sistema |
| Break     | Hora de almuerzo       |
| Fin       | Hasta mañana           |
```

#### Hoja: **Marcacion** (Datos de Marcaciones)
| Columna | Nombre | Tipo | Descripción |
|---------|--------|------|-------------|
| A | Codigo | Texto | ID del empleado |
| B | Nombre | Texto | Nombre completo |
| C | Lugar de Marcaje | Texto | Ubicación |
| D | Hora de Entrada | Fecha/Hora | dd/MM/yyyy HH:mm:ss |
| E | Hora Inicio de Almuerzo | Fecha/Hora | dd/MM/yyyy HH:mm:ss |
| F | Hora Retorno de Almuerzo | Fecha/Hora | dd/MM/yyyy HH:mm:ss |
| G | Hora de Salida | Fecha/Hora | dd/MM/yyyy HH:mm:ss |
| H | Correo | Texto | Email del empleado |

**Nota importante**: La columna D se usa para filtrar por rango de fechas.

---

## Funcionalidades

### 1. Autenticación
- **Ubicación**: Vista de login
- **Validación**: Case-insensitive en email, case-sensitive en password
- **Post-login**: Oculta login, muestra panel, expande contenedor, carga frases

### 2. Gestión de Frases

#### Agregar Frase
1. Seleccionar condición (Inicio/Break/Fin)
2. Escribir frase
3. Click en "Agregar"
4. Feedback visual (loading → success/error)
5. Auto-refresh del listado

#### Borrar Frase
1. Click en botón "Borrar" de cualquier frase
2. Eliminación inmediata vía `deleteRow()`
3. Refresh del listado

**⚠️ IMPORTANTE**: Las frases se renderizan con `item.rowNumber` para permitir borrado seguro. No confundir con índices de array.

### 3. Reportería CSV

#### Filtrado por Fechas
- **Validación**: 
  - Ambas fechas requeridas
  - Fecha "Desde" debe ser ≤ "Hasta"
- **Rango**: Se normaliza a 00:00:00 (desde) y 23:59:59 (hasta)
- **Filtro**: Columna D (Hora de Entrada)

#### Generación CSV
- **Encoding**: UTF-8 con BOM (`\uFEFF`) para preservar ñ, á, é, í, ó, ú
- **Formato**: Estándar CSV con escape de comillas
- **Columnas**: A-H (todas las columnas de Marcacion)
- **Nombre archivo**: `Asistencias_yyyy-MM-dd_yyyy-MM-dd.csv`

#### Reglas de Procesamiento (Enero 2026)

**1. Formateo de Códigos de Empleado:**
- Los códigos se formatean automáticamente a **4 dígitos** con ceros a la izquierda
- Ejemplos:
  - `44` → `0044`
  - `123` → `0123`
  - `5` → `0005`
  - `1234` → `1234` (sin cambios)
- **Implementación**: Usa `String.padStart(4, '0')` en columna A
- **Objetivo**: Estandarizar formato de códigos para importación/exportación

**2. Regla Especial "Oficina Central":**
- Si **"Lugar de Marcaje" (columna C)** = `"Oficina Central"`
- Entonces las siguientes columnas se dejan **vacías** en el CSV:
  - **Columna D**: Hora de Entrada
  - **Columna G**: Hora de Salida
- Las columnas E (Hora Inicio Almuerzo) y F (Hora Retorno Almuerzo) **NO se modifican**
- **Motivo**: Personal de Oficina Central tiene horario flexible sin control de entrada/salida
- **Caso de uso**: Permite diferenciar personal de campo vs oficina en reportes

### 4. Prueba de Conexión
- **Ubicación**: Vista de login
- **Valida**:
  - Acceso al Spreadsheet
  - Existencia de hojas (Sudo, Frase, Marcacion)
  - Headers correctos en cada hoja
  - Conteo de filas
- **Feedback**: Muestra nombre del Spreadsheet y rows por hoja

---

## Despliegue

### 1. Crear Proyecto en Apps Script
1. Ir a https://script.google.com/
2. Nuevo proyecto
3. Nombrar: "BePresent-Sudo"

### 2. Agregar Archivos
1. **Codigo.gs**: Copiar contenido del archivo local
2. **index.html**: Crear archivo HTML, copiar contenido completo
   - Mantener nombre exacto "index" (sin extensión)

### 3. Configurar Despliegue
1. **Deploy** → **New deployment**
2. Tipo: **Web app**
3. Configuración:
   - **Execute as**: Me (tu usuario)
   - **Who has access**: Anyone with the link (o según necesidad)
4. **Deploy**
5. **Authorize access**: Conceder permisos al Spreadsheet

### 4. Probar
1. Abrir URL del deployment
2. Click en "Probar conexión con hoja"
3. Verificar: `OK: Marcación HO (Sudo:X, Frase:Y, Marcacion:Z)`
4. Login con credencial de hoja Sudo
5. Probar agregar/borrar frases
6. Probar descarga CSV

---

## Mantenimiento y Buenas Prácticas

### 🎯 Principios de Código Limpio

**EVITAR CÓDIGO SPAGHETTI:**
- Mantener funciones pequeñas y con un solo propósito
- Nombrar variables y funciones de manera descriptiva
- Separar lógica de negocio de presentación
- Usar constantes para valores mágicos
- Comentar el "por qué", no el "qué"

**DOCUMENTACIÓN OBLIGATORIA:**
- ✅ JSDoc completo en TODAS las funciones públicas
- ✅ Comentarios de bloque explicando secciones del código
- ✅ Actualizar README.md con cada cambio significativo
- ✅ Registrar cambios en sección "Historial de Cambios"
- ✅ Documentar reglas de negocio y decisiones de diseño

### Agregar Nueva Funcionalidad

#### Frontend (index.html)

**PROCESO:**
1. **Planificar**: Definir claramente qué hace la funcionalidad
2. **Ubicar**: Determinar en qué sección del código va (UI/Auth/Frases/CSV)
3. **Implementar**:
   - Nueva vista: `<div id="nuevaView" class="hidden">` dentro de `#appView`
   - Nuevo tab: Botón en segmented control + handler en `switchTab()`
   - Nueva función: Con JSDoc completo y comentarios explicativos
4. **Documentar**:
   - Actualizar comentario de encabezado HTML con cambio
   - Agregar a README sección "Funcionalidades"
   - Registrar en "Historial de Cambios"

**EJEMPLO DE DOCUMENTACIÓN:**
```javascript
/**
 * Busca frases por texto parcial
 * Implementa búsqueda case-insensitive en la columna "Frase"
 * 
 * REQUISITOS:
 * - Mínimo 3 caracteres para iniciar búsqueda
 * - Búsqueda en tiempo real con debounce de 300ms
 * 
 * @param {string} searchTerm - Texto a buscar
 * @return {Array<Object>} Frases filtradas
 */
function searchFrases(searchTerm) {
    // Validar longitud mínima
    if (searchTerm.length < 3) {
        return allFrases; // Devolver todas si muy corto
    }
    
    // Filtrar case-insensitive
    const term = searchTerm.toLowerCase();
    return allFrases.filter(f => 
        f.frase.toLowerCase().includes(term)
    );
}
```

#### Backend (Codigo.gs)

**CONVENCIONES DE NOMBRES:**
- Funciones públicas (expuestas al frontend): `nombreFuncion()` sin guión bajo
- Funciones privadas (utilitarias internas): `nombreFuncion_()` con guión bajo al final
- Constantes globales: `MAYUSCULAS_CON_GUION_BAJO`

**PROCESO:**
1. **Nueva función pública**:
   ```javascript
   /**
    * Descripción clara de la función
    * 
    * REGLAS DE NEGOCIO:
    * - Explicar cualquier lógica especial
    * - Documentar validaciones
    * 
    * @param {tipo} nombre - Descripción
    * @return {tipo} Descripción del retorno
    * @throws {Error} Condiciones de error
    */
   function miFuncion(param1, param2) {
       // Validación de entrada
       if (!param1) {
           throw new Error('param1 es requerido');
       }
       
       // Lógica principal con comentarios
       var resultado = procesarDatos_(param1, param2);
       
       return resultado;
   }
   ```

2. **Nueva función privada**:
   ```javascript
   /**
    * Función utilitaria interna
    * @private
    * @param {tipo} param - Descripción
    * @return {tipo} Descripción
    */
   function procesarDatos_(param) {
       // Implementación
       return resultado;
   }
   ```

3. **Documentar**:
   - Actualizar encabezado de Codigo.gs con cambio
   - Agregar a README tabla de funciones públicas/privadas
   - Registrar en "Historial de Cambios"

### Modificar Funcionalidad Existente

**CHECKLIST ANTES DE MODIFICAR:**
1. ✅ Leer documentación actual (JSDoc + comentarios)
2. ✅ Entender reglas de negocio implementadas
3. ✅ Verificar dónde más se usa la función (buscar referencias)
4. ✅ Considerar impacto en frontend/backend

**PROCESO:**
1. Hacer cambio en el código
2. **Actualizar JSDoc** si cambia firma o comportamiento
3. **Actualizar comentarios** si cambia lógica interna
4. **Actualizar README** si cambia funcionalidad visible
5. **Registrar en Historial de Cambios**
6. Probar exhaustivamente

**EJEMPLO:**
```javascript
// ANTES (sin documentar cambio)
function getMarcacionCSV(start, end) {
    rows.push(row.slice(0, 8));
}

// DESPUÉS (correctamente documentado)
/**
 * ... (JSDoc existente)
 * 
 * REGLAS DE PROCESAMIENTO (Enero 2026):  ← NUEVO
 * 1. Formateo de códigos a 4 dígitos
 * 2. Regla "Oficina Central" para columnas D y G
 * ...
 */
function getMarcacionCSV(start, end) {
    // 1. Formatear código de empleado  ← COMENTARIO EXPLICATIVO
    var codigo = String(processedRow[0]).trim();
    if (codigo && !isNaN(codigo)) {
        processedRow[0] = String(parseInt(codigo, 10)).padStart(4, '0');
    }
    
    // 2. Aplicar regla "Oficina Central"  ← COMENTARIO EXPLICATIVO
    if (lugarMarcaje === 'Oficina Central') {
        processedRow[3] = ''; // D: Hora de Entrada
        processedRow[6] = ''; // G: Hora de Salida
    }
}
```

### Modificar Spreadsheet
1. Actualizar constantes en `Codigo.gs` si cambia ID
2. Actualizar funciones si cambia estructura de hojas
3. Actualizar README sección "Google Spreadsheet"

### Estilos y UI
- **Componentes base**: Definidos en `@layer components` (input-field, glass-card, btn-primary-glow)
- **Colores**: Primario: `#137fec`, Background: `#0f172a`
- **Iconos**: Material Symbols Outlined (variable font)
- **Para cambiar tema**: Modificar `tailwind.config.colors`

### Debugging

#### Frontend
- **Console**: F12 → Console para ver errores JS
- **Network**: Ver llamadas a `google.script.run`
- **Elementos**: Inspeccionar DOM y clases aplicadas

#### Backend
- **Logger**: Apps Script → Executions para ver logs de `Logger.log()`
- **Debugger**: Botón "Debug" en editor con breakpoints
- **Test**: Ejecutar funciones individuales desde editor

---

## Patrones y Buenas Prácticas

### Estado de la UI
- **Principio**: Single source of truth con clases `hidden`
- **NO usar**: `display: none` inline
- **Transiciones**: Controlar vía `classList.add/remove('hidden')`

### Comunicación Frontend-Backend
```javascript
// BUENA PRÁCTICA
google.script.run
  .withSuccessHandler(callback)
  .withFailureHandler(errorCallback)
  .funcionBackend(param1, param2);

// MALA PRÁCTICA: No manejar errores
google.script.run.funcionBackend(param1);
```

### Validación
- **Frontend**: Validación básica (campos vacíos, formato)
- **Backend**: Validación completa + sanitización

### Seguridad
- **⚠️ Passwords**: Actualmente en texto plano. CONSIDERAR:
  - Usar Google Auth en vez de password
  - O implementar hashing server-side
- **CORS**: Apps Script maneja automáticamente
- **XSS**: Usar `textContent` en vez de `innerHTML` cuando sea posible

---

## Historial de Cambios

### 2026-01-26 - Correcciones y Mejoras de Reportería
- 🐛 **Fix crítico**: Corregido error `getMarcacionExcel is not a function`
  - Cambiado de `getMarcacionExcel` a `getMarcacionCSV` (función real del backend)
  - Eliminada lógica innecesaria de decodificación base64 de Excel
  - Simplificado flujo de descarga CSV
- ✨ **Formateo de códigos**: Códigos de empleado se formatean a 4 dígitos automáticamente
  - Implementado `padStart(4, '0')` en columna A
  - Ejemplos: 44 → 0044, 123 → 0123
- ✨ **Regla "Oficina Central"**: Columnas D y G vacías para personal de oficina
  - Si "Lugar de Marcaje" = "Oficina Central" → D (Entrada) y G (Salida) = vacío
  - Permite diferenciar horarios flexibles de oficina
- ✅ **UTF-8 BOM mejorado**: Caracteres especiales (ñ, tildes) ahora se visualizan correctamente
  - Agregado BOM (`\uFEFF`) al inicio del archivo CSV en frontend
  - Soluciona problema de visualización en Excel
- 📝 **Documentación actualizada**: README y JSDoc completos con reglas de negocio

### 2026-01-15 - Versión Inicial
- ✅ Sistema de login contra hoja Sudo
- ✅ CRUD de frases (Inicio/Break/Fin)
- ✅ Exportación CSV con filtro de fechas
- ✅ UI responsive con Tailwind CSS
- ✅ Test de conexión al Spreadsheet
- ✅ Scroll vertical habilitado para contenido extenso
- ✅ Contenedor expandible post-login (max-w-md → max-w-3xl)

---

## Próximas Mejoras Sugeridas

### Funcionalidad
- [ ] Cerrar sesión (botón logout)
- [ ] Editar frases existentes
- [ ] Búsqueda/filtro de frases
- [ ] Paginación en listado de frases
- [ ] Exportar frases a CSV
- [ ] Vista previa de CSV antes de descargar
- [ ] Rol de administrador vs usuario

### UI/UX
- [ ] Confirmación antes de borrar
- [ ] Toast notifications en vez de alerts
- [ ] Loading skeleton en lugar de spinners
- [ ] Dark/light mode toggle
- [ ] Atajos de teclado (Enter para agregar frase)

### Seguridad
- [ ] Implementar Google OAuth
- [ ] Rate limiting en backend
- [ ] Logging de acciones de usuario
- [ ] Encriptación de passwords (si se mantienen)

### Performance
- [ ] Caché de frases en sessionStorage
- [ ] Lazy loading de marcaciones
- [ ] Compilar Tailwind CSS (remover CDN)

---

## 📝 Changelog

### v2.0 (2026-01-15)
**Mejoras de UI/UX - Diseño tipo App Nativa**

#### ✨ Nuevas Características
- **Navegación Segmentada**: Implementado Segmented Control tipo iOS/Android
  - Pills unificados en lugar de botones separados
  - Estado activo visual con fondo y sombra
  - Transiciones suaves entre pestañas
- **Skeleton Loading**: Pantallas de carga tipo esqueleto
  - 3 cards animadas con delay escalonado
  - Efecto shimmer durante la carga
  - Mejora la percepción de velocidad
- **Animaciones Mejoradas**:
  - `fadeInUp` para transiciones de vistas (400ms)
  - Animaciones escalonadas en listas (50ms delay por item)
  - Loader circular en todos los botones async
- **Header Rediseñado**:
  - Botón de logout como icono minimalista
  - Display de email del usuario
  - Branding adaptativo (se reduce al entrar)
- **Cards de Frases Rediseñadas**:
  - Iconos circulares semánticos (☀️/☕/🌙)
  - Colores mejorados (emerald/blue/rose)
  - Botón borrar aparece solo en hover
  - Mejor jerarquía tipográfica

#### 🎨 Cambios de Diseño
- Contenedor se expande a `max-w-3xl` (antes `max-w-7xl`)
- Transición suave de 500ms en cambios de tamaño
- Layout de reportes centrado verticalmente
- Formularios más compactos con mejor espaciado
- Padding responsive (4 en móvil, 6-8 en desktop)

#### 🔧 Mejoras Técnicas
- Código JavaScript modularizado en 4 secciones:
  1. UI Management
  2. Authentication
  3. Frases Logic
  4. CSV Logic
- JSDoc completo en todas las funciones
- Separadores visuales con líneas de `=====`
- Mejor organización de comentarios
- Variables de configuración por condición centralizadas

#### 🐛 Fixes
- Validación de fechas en reportes (desde < hasta)
- Estado disabled visual en botones durante carga
- Limpieza de duplicados en código JavaScript
- Consistencia en animaciones de entrada

### v1.0 (2026-01-14)
**Versión Inicial**

#### ✨ Características Implementadas
- Sistema de login contra Google Sheets
- CRUD completo de frases (Inicio/Break/Fin)
- Descarga de CSV con filtro por fechas
- Persistencia de sesión con localStorage
- UTF-8 BOM para caracteres especiales
- Skeleton screens básicos
- Animaciones de transición
- Diseño glassmorphism con Tailwind CSS
- Responsive mobile-first

---

## Soporte

Para dudas o problemas:
1. Revisar este README
2. Verificar consola del navegador (F12)
3. Revisar "Executions" en Apps Script
4. Validar estructura del Spreadsheet

## Licencia

Proyecto interno - Todos los derechos reservados © 2026 BePresent-Sudo
