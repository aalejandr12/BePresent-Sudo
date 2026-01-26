/**
 * BEPRESENT-SUDO - BACKEND v2.0.1
 * Sistema de gestión de frases y reportería de marcaciones para Google Apps Script
 * 
 * ARQUITECTURA:
 * - Funciones públicas: Expuestas al frontend vía google.script.run
 * - Funciones privadas: Terminan en _ (ej: getSheetByName_)
 * - Documentación JSDoc en todas las funciones
 * 
 * HOJAS DE GOOGLE SHEETS:
 * - Sudo: Autenticación (User, Password)
 * - Frase: Frases motivacionales (Condicion, Frase)
 * - Marcacion: Registros de asistencia (8 columnas A-H)
 * - Usuarios: Datos de empleados (Codigo, Nombre, Estado, Ubicacion, Correo)
 * 
 * HISTORIAL DE CAMBIOS:
 * 2026-01-26: Mejoras en getMarcacionCSV
 *   - Formateo automático de códigos a 4 dígitos (44 → 0044)
 *   - Regla "Oficina Central": Columnas D y G vacías para horario flexible
 *   - Documentación JSDoc expandida con reglas de negocio
 * 2026-01-15: Versión inicial
 *   - CRUD completo de frases
 *   - Sistema de autenticación
 *   - Exportación CSV con filtro de fechas
 *   - CRUD de usuarios
 * 
 * Documentación completa: README.md
 */

/**
 * Punto de entrada de la Web App
 * Sirve el archivo index.html al usuario
 * @param {Object} e - Evento de solicitud HTTP
 * @return {HtmlOutput} Página HTML de la aplicación
 */
function doGet(e) {
	return HtmlService.createHtmlOutputFromFile('index')
		.setTitle('BePresent-Sudo')
		.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Obtiene información básica de la aplicación y usuario activo
 * @return {Object} Información de app, timestamp y email del usuario
 */
function getAppInfo() {
	var email = '';
	try {
		email = Session.getActiveUser().getEmail() || '';
	} catch (err) {
		// En algunos dominios, el correo no está disponible
		email = '';
	}
	return {
		app: 'Sudo-BePresent',
		time: new Date().toISOString(),
		userEmail: email
	};
}

// =============================
// CONFIGURACIÓN GLOBAL
// =============================
// ID del Google Spreadsheet que contiene los datos
var SPREADSHEET_ID = '1c3MXpr7z-1MeyABTIWO8UixL7APZrFdz_zRz14NfXnQ';

// Nombres de las hojas en el Spreadsheet
var SHEET_SUDO = 'Sudo';           // Autenticación: User, Password
var SHEET_FRASE = 'Frase';         // Frases: Condicion, Frase
var SHEET_MARCACION = 'Marcacion'; // Marcaciones: Codigo, Nombre, etc.
var SHEET_USUARIOS = 'Usuarios';   // Usuarios: Codigo, Nombre, Estado, Ubicacion, Correo

// Condiciones permitidas para frases (validación)
var ALLOWED_CONDICIONES = ['Inicio', 'Break', 'Fin'];

/**
 * Obtiene una hoja del Spreadsheet por nombre
 * @private
 * @param {string} name - Nombre de la hoja
 * @return {Sheet} Objeto hoja de Google Sheets
 * @throws {Error} Si la hoja no existe
 */
function getSheetByName_(name) {
	var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
	var sh = ss.getSheetByName(name);
	if (!sh) {
		throw new Error('No existe la hoja: ' + name);
	}
	return sh;
}

// =============================
// AUTENTICACIÓN
// =============================
/**
 * Autentica usuario contra hoja "Sudo"
 * Valida email (case-insensitive) y password (case-sensitive)
 * 
 * Estructura hoja Sudo:
 *   A: User (email)
 *   B: Password (texto plano)
 * 
 * @param {string} email - Email del usuario
 * @param {string} password - Contraseña del usuario
 * @return {Object} {success: boolean, user: {email} | message: string}
 */
function login(email, password) {
	var sh = getSheetByName_(SHEET_SUDO);
	var values = sh.getDataRange().getValues();
	if (!values || values.length === 0) {
		return { success: false, message: 'Hoja Sudo vacía' };
	}

	// Localizar encabezados (User, Password)
	var headerRow = 0;
	for (var i = 0; i < values.length; i++) {
		var row = values[i];
		if (
			String(row[0]).toLowerCase() === 'user' &&
			String(row[1]).toLowerCase() === 'password'
		) {
			headerRow = i;
			break;
		}
	}

	// Recorrer datos debajo del encabezado
	for (var r = headerRow + 1; r < values.length; r++) {
		var user = String(values[r][0]).trim();
		var pass = String(values[r][1]).trim();
		if (user && pass && user.toLowerCase() === String(email).trim().toLowerCase() && pass === String(password).trim()) {
			return { success: true, user: { email: user } };
		}
	}
	return { success: false, message: 'Credenciales inválidas' };
}

// =============================
// GESTIÓN DE FRASES
// =============================
/**
 * Lista todas las frases de la hoja "Frase"
 * Estructura hoja Frase:
 *   A: Condicion (Inicio, Break, Fin)
 *   B: Frase (texto)
 * 
 * @return {Array<Object>} Array de {rowNumber, condicion, frase}
 *   rowNumber es crítico para deleteFraseByRow()
 */
function listFrases() {
	var sh = getSheetByName_(SHEET_FRASE);
	var values = sh.getDataRange().getValues();
	var result = [];
	if (!values || values.length === 0) return result;

	// Detectar encabezado
	var startIndex = 0;
	if (
		String(values[0][0]).toLowerCase() === 'condicion' &&
		String(values[0][1]).toLowerCase() === 'frase'
	) {
		startIndex = 1;
	}

	for (var r = startIndex; r < values.length; r++) {
		var condicion = String(values[r][0]).trim();
		var frase = String(values[r][1]).trim();
		if (!condicion && !frase) continue;
		result.push({ rowNumber: r + 1, condicion: condicion, frase: frase });
	}
	return result;
}

/**
 * Agrega una nueva frase a la hoja "Frase"
 * Valida que la condición esté en ALLOWED_CONDICIONES
 * 
 * @param {string} condicion - Inicio, Break o Fin
 * @param {string} frase - Texto de la frase
 * @return {Object} {rowNumber, condicion, frase} de la fila creada
 * @throws {Error} Si condición inválida o frase vacía
 */
function addFrase(condicion, frase) {
	condicion = String(condicion).trim();
	frase = String(frase).trim();
	if (ALLOWED_CONDICIONES.indexOf(condicion) === -1) {
		throw new Error('Condición inválida. Permitidas: ' + ALLOWED_CONDICIONES.join(', '));
	}
	if (!frase) {
		throw new Error('La frase no puede estar vacía');
	}
	var sh = getSheetByName_(SHEET_FRASE);
	var lastRow = sh.getLastRow();
	var headerDetected = false;
	if (lastRow >= 1) {
		var header = sh.getRange(1, 1, 1, 2).getValues()[0];
		headerDetected = String(header[0]).toLowerCase() === 'condicion' && String(header[1]).toLowerCase() === 'frase';
	}
	// Si no hay encabezado, opcionalmente se podría agregar. Aquí asumimos que ya existe.
	sh.appendRow([condicion, frase]);
	var newRowNumber = sh.getLastRow();
	return { rowNumber: newRowNumber, condicion: condicion, frase: frase };
}

/**
 * Elimina una frase por número de fila
 * IMPORTANTE: rowNumber es 1-indexed (primera fila = 1)
 * 
 * @param {number} rowNumber - Número de fila a eliminar (de listFrases)
 * @return {Object} {success: true}
 * @throws {Error} Si intenta borrar header o fila fuera de rango
 */
function deleteFraseByRow(rowNumber) {
	if (rowNumber <= 1) {
		throw new Error('No se puede borrar el encabezado');
	}
	var sh = getSheetByName_(SHEET_FRASE);
	var lastRow = sh.getLastRow();
	if (rowNumber > lastRow) {
		throw new Error('Fila fuera de rango');
	}
	sh.deleteRow(rowNumber);
	return { success: true };
}

// =============================
// REPORTERÍA CSV
// =============================
/**
 * Genera CSV de marcaciones filtrado por rango de fechas
 * 
 * REGLAS DE PROCESAMIENTO (Enero 2026):
 * 1. Formateo de Códigos: Todos los códigos de empleado (columna A) se formatean 
 *    a 4 dígitos con ceros a la izquierda usando padStart(4, '0')
 *    Ejemplos: 44 → 0044, 123 → 0123, 5 → 0005
 * 
 * 2. Regla "Oficina Central": Si el "Lugar de Marcaje" (columna C) es exactamente 
 *    "Oficina Central", entonces las columnas D (Hora de Entrada) y G (Hora de Salida) 
 *    se dejan VACÍAS en el CSV. Esto permite horario flexible para personal de oficina.
 *    Las columnas E y F (almuerzo) NO se modifican.
 * 
 * Estructura hoja Marcacion (A-H):
 *   A: Codigo, B: Nombre, C: Lugar de Marcaje, 
 *   D: Hora de Entrada (filtro), E: Hora Inicio Almuerzo,
 *   F: Hora Retorno Almuerzo, G: Hora de Salida, H: Correo
 * 
 * Filtro: Columna D debe estar entre startDate 00:00:00 y endDate 23:59:59
 * 
 * @param {string} startDateStr - Fecha inicio formato dd/MM/yyyy
 * @param {string} endDateStr - Fecha fin formato dd/MM/yyyy
 * @return {string} Contenido CSV con header y datos filtrados/procesados
 * @throws {Error} Si fechas inválidas
 */
function getMarcacionCSV(startDateStr, endDateStr) {
	var start = parseDateFlexible_(startDateStr);
	var end = parseDateFlexible_(endDateStr);
	if (!start || !end) {
		throw new Error('Fechas inválidas. Usa formato dd/MM/yyyy o dd/MM/yyyy HH:mm:ss');
	}
	// Normalizar para incluir todo el rango
	start = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 0, 0, 0);
	end = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59);

	var sh = getSheetByName_(SHEET_MARCACION);
	var values = sh.getDataRange().getValues();
	if (!values || values.length === 0) {
		return 'No hay datos';
	}

	var rows = [];
	var header = values[0];
	rows.push(header);
	for (var r = 1; r < values.length; r++) {
		var row = values[r];
		var cell = row[3]; // Columna D = índice 3
		var d = null;
		if (cell instanceof Date) {
			d = cell;
		} else {
			d = parseDateFlexible_(String(cell));
		}
		if (!d) continue;
		if (d.getTime() >= start.getTime() && d.getTime() <= end.getTime()) {
			var processedRow = row.slice(0, 8); // A..H
			
			// 1. Formatear código de empleado (columna A, índice 0) a 4 dígitos con ceros a la izquierda
			var codigo = String(processedRow[0]).trim();
			if (codigo && !isNaN(codigo)) {
				// Convertir a número y luego a string con padding
				var codigoNum = parseInt(codigo, 10);
				processedRow[0] = String(codigoNum).padStart(4, '0');
			}
			
			// 2. Si "Lugar de Marcaje" (columna C, índice 2) es "Oficina Central", 
			//    vaciar columnas D y G (índices 3 y 6)
			var lugarMarcaje = String(processedRow[2]).trim();
			if (lugarMarcaje === 'Oficina Central') {
				processedRow[3] = ''; // Columna D: Hora de Entrada
				processedRow[6] = ''; // Columna G: Hora de Salida
			}
			
			rows.push(processedRow);
		}
	}
	return toCsv_(rows);
}

// =============================
// FUNCIONES UTILITARIAS PRIVADAS
// =============================
/**
 * Parsea fechas flexibles en formato dd/MM/yyyy [HH:mm[:ss]]
 * @private
 * @param {string|Date} s - String de fecha o objeto Date
 * @return {Date|null} Objeto Date parseado o null si inválido
 */
function parseDateFlexible_(s) {
	if (!s) return null;
	if (s instanceof Date) return s;
	s = String(s).trim();
	// Esperado: dd/MM/yyyy [HH:mm[:ss]]
	var parts = s.split(' ');
	var datePart = parts[0];
	var timePart = parts.length > 1 ? parts[1] : null;
	var dmy = datePart.split('/');
	if (dmy.length !== 3) return null;
	var dd = parseInt(dmy[0], 10);
	var mm = parseInt(dmy[1], 10) - 1;
	var yyyy = parseInt(dmy[2], 10);
	var hh = 0, min = 0, ss = 0;
	if (timePart) {
		var t = timePart.split(':');
		hh = parseInt(t[0], 10) || 0;
		min = parseInt(t[1], 10) || 0;
		ss = parseInt(t[2], 10) || 0;
	}
	var d = new Date(yyyy, mm, dd, hh, min, ss);
	if (isNaN(d.getTime())) return null;
	return d;
}

/**
 * Convierte array 2D a formato CSV
 * Escapa comillas dobles y envuelve en quotes cuando necesario
 * Convierte objetos Date a dd/MM/yyyy HH:mm:ss
 * @private
 * @param {Array<Array>} rows - Array 2D de datos
 * @return {string} String CSV con filas separadas por \n
 */
function toCsv_(rows) {
	var out = [];
	for (var i = 0; i < rows.length; i++) {
		var r = rows[i];
		var cols = [];
		for (var c = 0; c < r.length; c++) {
			var val = r[c];
			if (val instanceof Date) {
				// Mantener formato dd/MM/yyyy HH:mm:ss
				var tz = Session.getScriptTimeZone() || 'GMT';
				val = Utilities.formatDate(val, tz, 'dd/MM/yyyy HH:mm:ss');
			}
			val = String(val);
			// Escapar comillas y envolver en comillas si contiene coma o salto de línea
			var needsQuotes = /[",\n]/.test(val);
			val = val.replace(/"/g, '""');
			cols.push(needsQuotes ? '"' + val + '"' : val);
		}
		out.push(cols.join(','));
	}
	return out.join('\n');
}

// =============================
// DIAGNÓSTICO Y TESTING
// =============================
/**
 * Prueba conexión al Spreadsheet y valida estructura
 * Verifica:
 *   - Acceso al Spreadsheet por ID
 *   - Existencia de hojas Sudo, Frase, Marcacion
 *   - Headers correctos en cada hoja
 *   - Conteo de filas de datos
 * 
 * @return {Object} Estado de conexión y detalles por hoja
 *   {ok, spreadsheetName, details: {sudo, frase, marcacion}}
 *   Cada detail contiene {exists, headerOk, rows}
 */
function testSpreadsheetConnection() {
	var result = {
		spreadsheetId: SPREADSHEET_ID,
		spreadsheetName: null,
		ok: true,
		details: {
			sudo: { exists: false, headerOk: false, rows: 0 },
			frase: { exists: false, headerOk: false, rows: 0 },
			marcacion: { exists: false, headerOk: false, rows: 0 }
		}
	};
	try {
		var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
		result.spreadsheetName = ss.getName();

		// Sudo
		var shSudo = ss.getSheetByName(SHEET_SUDO);
		if (shSudo) {
			result.details.sudo.exists = true;
			var vSudo = shSudo.getDataRange().getValues();
			result.details.sudo.rows = Math.max(0, vSudo.length - 1);
			for (var i = 0; i < vSudo.length; i++) {
				var row = vSudo[i];
				if (String(row[0]).toLowerCase() === 'user' && String(row[1]).toLowerCase() === 'password') {
					result.details.sudo.headerOk = true;
					break;
				}
			}
		}

		// Frase
		var shFrase = ss.getSheetByName(SHEET_FRASE);
		if (shFrase) {
			result.details.frase.exists = true;
			var vFrase = shFrase.getDataRange().getValues();
			result.details.frase.rows = Math.max(0, vFrase.length - 1);
			if (vFrase.length > 0) {
				var headerF = vFrase[0];
				result.details.frase.headerOk = (String(headerF[0]).toLowerCase() === 'condicion' && String(headerF[1]).toLowerCase() === 'frase');
			}
		}

		// Marcacion
		var shMarc = ss.getSheetByName(SHEET_MARCACION);
		if (shMarc) {
			result.details.marcacion.exists = true;
			var vMarc = shMarc.getDataRange().getValues();
			result.details.marcacion.rows = Math.max(0, vMarc.length - 1);
			if (vMarc.length > 0) {
				var headerM = vMarc[0].map(function(x){ return String(x).toLowerCase(); });
				var expected = ['codigo','nombre','lugar de marcaje','hora de entrada','hora inicio de almuerzo','hora retorno de almuerzo','hora de salida','correo'];
				var ok = true;
				for (var k = 0; k < expected.length; k++) {
					if ((headerM[k] || '') !== expected[k]) { ok = false; break; }
				}
				// Si no calza exactamente el header, al menos verifica que la columna D sea "Hora de Entrada"
				if (!ok) {
					ok = (headerM[3] || '') === 'hora de entrada';
				}
				result.details.marcacion.headerOk = ok;
			}
		}

		// Consolidar estado
		if (!result.details.sudo.exists || !result.details.frase.exists || !result.details.marcacion.exists) {
			result.ok = false;
			result.error = 'Faltan una o más hojas requeridas (Sudo, Frase, Marcacion)';
		}
	} catch (err) {
		result.ok = false;
		result.error = 'No se pudo abrir el Spreadsheet: ' + (err && err.message ? err.message : err);
	}
	return result;
}

// =============================
// GESTIÓN DE USUARIOS
// =============================
/**
 * Lista todos los usuarios de la hoja "Usuarios"
 * Estructura hoja Usuarios:
 *   A: Codigo
 *   B: Nombre
 *   C: Estado (Activo/Inactivo)
 *   D: Ubicacion
 *   E: Correo
 * 
 * @return {Array<Object>} Array de {rowNumber, codigo, nombre, estado, ubicacion, correo}
 *   rowNumber es crítico para updateUsuario()
 */
function listUsuarios() {
	var sh = getSheetByName_(SHEET_USUARIOS);
	var values = sh.getDataRange().getValues();
	var result = [];
	if (!values || values.length === 0) return result;

	// Detectar encabezado
	var startIndex = 0;
	if (values.length > 0) {
		var header = values[0];
		if (String(header[0]).toLowerCase() === 'codigo' || 
		    String(header[0]).toLowerCase() === 'código') {
			startIndex = 1;
		}
	}

	for (var r = startIndex; r < values.length; r++) {
		var codigo = String(values[r][0] || '').trim();
		var nombre = String(values[r][1] || '').trim();
		var estado = String(values[r][2] || '').trim();
		var ubicacion = String(values[r][3] || '').trim();
		var correo = String(values[r][4] || '').trim();
		
		// Omitir filas completamente vacías
		if (!codigo && !nombre && !estado && !ubicacion && !correo) continue;
		
		result.push({
			rowNumber: r + 1,
			codigo: codigo,
			nombre: nombre,
			estado: estado,
			ubicacion: ubicacion,
			correo: correo
		});
	}
	return result;
}

/**
 * Agrega un nuevo usuario a la hoja "Usuarios"
 * Establece Estado='Activo' y Ubicacion='' por defecto
 * 
 * @param {string} codigo - Código del usuario
 * @param {string} nombre - Nombre del usuario
 * @param {string} correo - Correo electrónico del usuario
 * @return {Object} {rowNumber, codigo, nombre, estado, ubicacion, correo} del usuario creado
 * @throws {Error} Si los datos requeridos están vacíos
 */
function addUsuario(codigo, nombre, correo) {
	codigo = String(codigo || '').trim();
	nombre = String(nombre || '').trim();
	correo = String(correo || '').trim();
	
	if (!codigo) {
		throw new Error('El código no puede estar vacío');
	}
	if (!nombre) {
		throw new Error('El nombre no puede estar vacío');
	}
	if (!correo) {
		throw new Error('El correo no puede estar vacío');
	}
	
	var sh = getSheetByName_(SHEET_USUARIOS);
	var estado = 'Activo';
	var ubicacion = '';
	
	sh.appendRow([codigo, nombre, estado, ubicacion, correo]);
	var newRowNumber = sh.getLastRow();
	
	return {
		rowNumber: newRowNumber,
		codigo: codigo,
		nombre: nombre,
		estado: estado,
		ubicacion: ubicacion,
		correo: correo
	};
}

/**
 * Actualiza un usuario existente en la hoja "Usuarios"
 * Solo actualiza las columnas editables: Codigo (A), Nombre (B), Correo (E)
 * Las columnas Estado (C) y Ubicacion (D) NO se modifican
 * 
 * @param {number} rowNumber - Número de fila a actualizar (de listUsuarios)
 * @param {string} codigo - Nuevo código del usuario
 * @param {string} nombre - Nuevo nombre del usuario
 * @param {string} correo - Nuevo correo del usuario
 * @return {Object} {success: true}
 * @throws {Error} Si intenta editar header o fila fuera de rango
 */
function updateUsuario(rowNumber, codigo, nombre, correo) {
	if (rowNumber <= 1) {
		throw new Error('No se puede editar el encabezado');
	}
	
	codigo = String(codigo || '').trim();
	nombre = String(nombre || '').trim();
	correo = String(correo || '').trim();
	
	if (!codigo) {
		throw new Error('El código no puede estar vacío');
	}
	if (!nombre) {
		throw new Error('El nombre no puede estar vacío');
	}
	if (!correo) {
		throw new Error('El correo no puede estar vacío');
	}
	
	var sh = getSheetByName_(SHEET_USUARIOS);
	var lastRow = sh.getLastRow();
	if (rowNumber > lastRow) {
		throw new Error('Fila fuera de rango');
	}
	
	// Actualizar solo las columnas editables: A, B, E
	sh.getRange(rowNumber, 1).setValue(codigo);  // Columna A: Codigo
	sh.getRange(rowNumber, 2).setValue(nombre);  // Columna B: Nombre
	sh.getRange(rowNumber, 5).setValue(correo);  // Columna E: Correo
	// Columna C (Estado) y D (Ubicacion) permanecen sin cambios
	
	return { success: true };
}
