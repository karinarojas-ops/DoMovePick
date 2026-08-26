import * as XLSX from 'xlsx';
import { 
  TransportVT11, 
  DeliveryItemVL06, 
  MasterProduct, 
  ConsolidatedPickingSKU, 
  TransportPickingSummary 
} from '../types/picking';

// Helper to normalize strings for header matching (lowercased, trimmed, accents removed)
export function normalizeHeader(h: string): string {
  if (!h) return '';
  return String(h)
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

// Clean codes (strip .0 suffix from Excel integer floats, trim spaces)
export function cleanCode(val: any): string {
  if (val === undefined || val === null) return '';
  let str = String(val).trim();
  str = str.replace(/\.0+$/, '');
  return str;
}

// Format numeric values cleanly to avoid floating point issues (e.g. 4.000999999999994 -> 4)
export function formatQuantity(num: number | string | undefined | null): string {
  if (num === undefined || num === null || num === '') return '0';
  const n = Number(num);
  if (isNaN(n)) return String(num);
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(2).replace(/\.?0+$/, '');
}

// Format numbers for display
export function formatNumber(val: number | string | undefined | null): string {
  return formatQuantity(val);
}

// Non-plate blacklisted words and labels (these are dispatch terms, remarks, or driver notes, NOT license plates)
export const INVALID_PLATE_KEYWORDS = [
  'REGULA', 'REGULAR', 'LOCAL', 'PROVINCIA', 'DIRECTO', 'URGENTE', 'NORMAL', 'EXPRESS',
  'PAL', 'PALLET', 'PALLETS', 'CAMION', 'TRACTO', 'FURGON', 'CHOFER', 'CONDUCTOR',
  'PENDIENTE', 'OK', 'LIMA', 'CALLAO', 'CENTRO', 'NORTE', 'SUR', 'GENERAL', 'STANDBY',
  'REPARTO', 'URBANO', 'INTERURBANO', 'NACIONAL', 'FLOTA'
];

// Helper to determine if a string is a non-plate keyword
export function isInvalidPlateValue(val: string | undefined | null): boolean {
  if (!val) return true;
  const clean = String(val).trim().toUpperCase();
  if (clean.length < 3) return true;
  
  // If it's pure numbers or matches capacity notes like '14 PAL', '28 PALLETS', '50 CJS'
  if (/^\d+\s*(PAL|PALLET|PALLETS|CJS|CAJAS|KG|TN|TM)?$/i.test(clean)) return true;
  
  // If exact match or keyword phrase
  for (const kw of INVALID_PLATE_KEYWORDS) {
    if (clean === kw || clean.startsWith(kw + ' ') || clean.endsWith(' ' + kw) || clean.includes(' ' + kw + ' ')) {
      return true;
    }
  }
  
  return false;
}

// Helper to extract the genuine vehicle license plate from a transport object
export function getTransportPlate(transport: Partial<TransportVT11> | null | undefined): string {
  if (!transport) return 'S/P';
  
  const sig = String(transport.signatura || '').trim();
  const id1 = String(transport.identifExterna1 || '').trim();
  const id2 = String(transport.identifExterna2 || '').trim();

  // 1. Signatura is SAP's primary vehicle registration / license plate field (e.g. C3X830/T7N989, T0Y922/TML992)
  if (sig && !isInvalidPlateValue(sig)) {
    return sig;
  }

  // 2. Check Identif.externa 1 if it's not a keyword and not a driver's name
  if (id1 && !isInvalidPlateValue(id1)) {
    // If it contains a dot with space like "M. CENTENO", it's a person's name
    const isPersonName = /^[A-Z]\.\s+[A-Z]/i.test(id1) || id1.includes('.');
    if (!isPersonName) {
      return id1;
    }
  }

  // 3. Check Identif.externa 2 (Carreta / Tracto)
  if (id2 && !isInvalidPlateValue(id2)) {
    return id2;
  }

  // 4. Fallbacks
  if (sig) return sig;
  if (id1 && !isInvalidPlateValue(id1)) return id1;

  return transport.numeroTransporte ? `TR-${transport.numeroTransporte}` : 'S/P';
}

// Format SAP / Excel decimal times (e.g. 0.47943287037037 -> 11:30:23)
export function formatSapTime(val: any): string {
  if (val === undefined || val === null || val === '') return '08:00:00';
  const str = String(val).trim();
  const num = Number(str);
  if (!isNaN(num) && num > 0 && num < 1) {
    const totalSeconds = Math.round(num * 86400);
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return str;
}

// Format SAP / Excel dates (e.g. serial number 46258 -> 24.08.2026)
export function formatSapDate(val: any): string {
  if (val === undefined || val === null || val === '') return '24.08.2026';
  const str = String(val).trim();
  const num = Number(str);
  if (!isNaN(num) && num > 30000 && num < 65000) {
    const date = new Date((num - (25567 + 2)) * 86400 * 1000);
    const day = date.getUTCDate().toString().padStart(2, '0');
    const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
    const year = date.getUTCFullYear();
    return `${day}.${month}.${year}`;
  }
  return str;
}

// Robust Column Value Finder across varied SAP headers
export function getValueFromRow(row: Record<string, any>, candidateKeys: string[]): any {
  if (!row || typeof row !== 'object') return '';
  const rowKeys = Object.keys(row);
  if (rowKeys.length === 0) return '';

  const normalizedRowKeys = rowKeys.map((k) => ({
    original: k,
    norm: normalizeHeader(k),
  }));

  // Pass 1: Exact normalized match
  for (const candidate of candidateKeys) {
    const normCandidate = normalizeHeader(candidate);
    if (!normCandidate) continue;

    for (const rk of normalizedRowKeys) {
      if (rk.norm === normCandidate) {
        const val = row[rk.original];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return val;
        }
      }
    }
  }

  // Pass 2: Prefix / Contains match (ONLY for meaningful candidates with length >= 4)
  for (const candidate of candidateKeys) {
    const normCandidate = normalizeHeader(candidate);
    if (!normCandidate || normCandidate.length < 4) continue;

    for (const rk of normalizedRowKeys) {
      // Don't match short row keys (like 'no', 'n', 'c', 'sm', 'um', 'id', 'ce', 'un') against longer candidates
      if (rk.norm.length < 3) continue;

      if (rk.norm.includes(normCandidate)) {
        const val = row[rk.original];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return val;
        }
      }
    }
  }

  // Pass 3: If candidate contains row key (ONLY if row key has >= 5 characters, to avoid short collisions)
  for (const candidate of candidateKeys) {
    const normCandidate = normalizeHeader(candidate);
    if (!normCandidate) continue;

    for (const rk of normalizedRowKeys) {
      if (rk.norm.length >= 5 && normCandidate.includes(rk.norm)) {
        const val = row[rk.original];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return val;
        }
      }
    }
  }

  return '';
}

// Parse uploaded Excel / CSV File to array of objects with automatic SAP header row detection
export async function parseExcelFile<T = Record<string, any>>(file: File): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        // 1. First parse as raw 2D array (rows of cells) to detect real header row
        const rawGrid: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
        
        if (!rawGrid || rawGrid.length === 0) {
          resolve([]);
          return;
        }

        // Keywords that typically indicate a valid table header row in SAP / logistics
        const knownHeaderKeywords = [
          'transporte', 'entrega', 'material', 'sku', 'articulo', 'producto',
          'identif', 'placa', 'signatura', 'matricula', 'vehiculo', 'carreta',
          'cantidad', 'ctd', 'umb', 'peso', 'destinatario', 'cliente', 'distrito',
          'lote', 'clase', 'puesto', 'agente', 'status', 'linea', 'grupo',
          'caja', 'cama', 'pallet', 'tknum', 'vbeln', 'matnr', 'lfimg', 'kunnr'
        ];

        // Look for the best header row within the first 10 rows
        let bestHeaderRowIndex = 0;
        let maxScore = -1;

        const maxRowsToInspect = Math.min(rawGrid.length, 10);
        for (let r = 0; r < maxRowsToInspect; r++) {
          const rowCells = rawGrid[r];
          if (!Array.isArray(rowCells) || rowCells.length === 0) continue;

          let stringCellsCount = 0;
          let keywordScore = 0;

          for (const cell of rowCells) {
            if (cell !== undefined && cell !== null && String(cell).trim() !== '') {
              const cellStr = String(cell).trim().toLowerCase();
              stringCellsCount++;
              for (const kw of knownHeaderKeywords) {
                if (cellStr.includes(kw)) {
                  keywordScore += 3;
                }
              }
            }
          }

          const totalScore = keywordScore + stringCellsCount;
          if (totalScore > maxScore && stringCellsCount >= 2) {
            maxScore = totalScore;
            bestHeaderRowIndex = r;
          }
        }

        // Extract header names from best header row
        const headerRow = rawGrid[bestHeaderRowIndex] || [];
        const colHeaders: string[] = [];
        for (let c = 0; c < headerRow.length; c++) {
          const rawHeader = headerRow[c];
          const hStr = rawHeader !== undefined && rawHeader !== null ? String(rawHeader).trim() : '';
          colHeaders.push(hStr || `COL_${c + 1}`);
        }

        // Build object array from rows after the header row
        const result: T[] = [];
        for (let r = bestHeaderRowIndex + 1; r < rawGrid.length; r++) {
          const rowCells = rawGrid[r];
          if (!Array.isArray(rowCells)) continue;

          // Skip completely empty rows
          const hasAnyValue = rowCells.some((val) => val !== undefined && val !== null && String(val).trim() !== '');
          if (!hasAnyValue) continue;

          const rowObj: Record<string, any> = {};
          let filledProps = 0;

          for (let c = 0; c < colHeaders.length; c++) {
            const h = colHeaders[c];
            const val = rowCells[c] !== undefined ? rowCells[c] : '';
            rowObj[h] = val;
            if (val !== undefined && val !== null && String(val).trim() !== '') {
              filledProps++;
            }
          }

          if (filledProps > 0) {
            result.push(rowObj as unknown as T);
          }
        }

        resolve(result);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

// Helper to test if a delivery item belongs to a VT11 Transport
// Primary link: 'numeroTransporte' (SAP Transport Number) linking VL06 'Transporte' with VT11 'N° de transporte'
export function matchesTransport(deliveryTransportStr: string, transport: TransportVT11): boolean {
  if (!deliveryTransportStr || !transport) return false;
  
  const dRaw = cleanCode(deliveryTransportStr);
  if (!dRaw) return false;
  const dNorm = dRaw.toLowerCase();
  
  const trNumRaw = cleanCode(transport.numeroTransporte);
  const trNumNorm = trNumRaw.toLowerCase();
  
  const trPlacaNorm = String(transport.identifExterna1 || '').trim().toLowerCase();
  const trSigNorm = String(transport.signatura || '').trim().toLowerCase();

  // 1. PRIMARY MATCH: Direct Exact Match by Transport Number
  if (dNorm === trNumNorm && trNumNorm.length > 0) {
    return true;
  }

  // 2. PRIMARY MATCH: Strip leading zeroes for SAP transport numbers (e.g. "00014143509" vs "14143509")
  const dNoZero = dNorm.replace(/^0+/, '');
  const trNoZero = trNumNorm.replace(/^0+/, '');
  if (dNoZero && trNoZero && dNoZero === trNoZero) {
    return true;
  }

  // 3. PRIMARY MATCH: Digits-only match for SAP numerical IDs (e.g. "14143509" vs "TR-14143509" or "14.143.509")
  const dDigits = dNorm.replace(/\D/g, '').replace(/^0+/, '');
  const trDigits = trNumNorm.replace(/\D/g, '').replace(/^0+/, '');
  if (dDigits.length >= 4 && trDigits.length >= 4 && dDigits === trDigits) {
    return true;
  }

  // 4. PRIMARY MATCH: Clean Alphanumeric Transport Code (e.g. "TR-14143509", "TTE-14143509" vs "14143509")
  const dNumClean = dNorm.replace(/[^a-z0-9]/g, '').replace(/^0+/, '');
  const trNumClean = trNumNorm.replace(/[^a-z0-9]/g, '').replace(/^0+/, '');
  if (dNumClean.length >= 4 && trNumClean.length >= 4 && dNumClean === trNumClean) {
    return true;
  }

  // 5. SECONDARY FALLBACK: Placa or Signatura exact matching
  if (trPlacaNorm && (dNorm === trPlacaNorm || trPlacaNorm.includes(dNorm) || dNorm.includes(trPlacaNorm))) {
    if (dNorm.replace(/[^a-z0-9]/g, '').length >= 4) {
      return true;
    }
  }
  if (trSigNorm && (dNorm === trSigNorm || trSigNorm.includes(dNorm) || dNorm.includes(trSigNorm))) {
    if (dNorm.replace(/[^a-z0-9]/g, '').length >= 4) {
      return true;
    }
  }

  // 6. Sub-plate matching (e.g. "TFL833/T0Y996" has "TFL833" and "T0Y996")
  const placaParts = [
    ...String(transport.identifExterna1 || '').split(/[/,\s-]+/),
    ...String(transport.signatura || '').split(/[/,\s-]+/)
  ].map((p) => p.trim().toLowerCase().replace(/[^a-z0-9]/g, '')).filter((p) => p.length >= 4);

  const dCleanAlphanum = dNorm.replace(/[^a-z0-9]/g, '');
  if (dCleanAlphanum.length >= 4) {
    for (const part of placaParts) {
      if (dCleanAlphanum === part || dCleanAlphanum.includes(part) || part.includes(dCleanAlphanum)) {
        return true;
      }
    }
  }

  return false;
}

// Map raw row to VT11 (Image 1)
export function mapRawToVT11(rows: Record<string, any>[]): TransportVT11[] {
  return rows.map((row, index) => {
    const numTranspRaw = getValueFromRow(row, [
      'N° de transporte', 'Nº de transporte', 'N° transporte', 'Nº transporte', 'Nro transporte',
      'Nro. transporte', 'Numero transporte', 'Nro. de transporte', 'Nro de transporte',
      'Transporte', 'Documento de transporte', 'Doc.transporte', 'Doc transporte', 'TKNUM',
      'Shipment', 'transp', 'transport', 'nrotransporte', 'nrotte'
    ]);

    const numTransp = cleanCode(numTranspRaw) || `0001048${201 + index}`;

    // Extract Signatura and Identif.externa 1
    const signaturaRaw = cleanCode(getValueFromRow(row, [
      'Signatura', 'Signat.', 'Signat', 'Signatura / Placa', 'Signatura/Placa', 'SignaturaVehiculo'
    ]));

    const identif1Raw = cleanCode(getValueFromRow(row, [
      'Identif.externa 1', 'Identif. externa 1', 'Identif.ext.1', 'Identif.ext 1', 'identifexterna1',
      'Placa', 'Placa Vehiculo', 'Placa/Tracto', 'Placa Tracto', 'Matrícula', 'Matricula', 'Vehículo', 'Vehiculo', 'identif1'
    ]));

    // Determine the REAL vehicle license plate vs driver name / dispatch status
    let realPlaca = '';
    let conductorName = '';

    if (signaturaRaw && !isInvalidPlateValue(signaturaRaw)) {
      realPlaca = signaturaRaw;
      if (identif1Raw && identif1Raw !== signaturaRaw && !isInvalidPlateValue(identif1Raw)) {
        conductorName = identif1Raw;
      }
    } else if (identif1Raw && !isInvalidPlateValue(identif1Raw)) {
      realPlaca = identif1Raw;
    } else if (signaturaRaw) {
      realPlaca = signaturaRaw;
    } else if (identif1Raw) {
      realPlaca = identif1Raw;
    } else {
      realPlaca = numTransp ? `TR-${numTransp}` : `PLACA-${index + 1}`;
    }

    // 1. Extract Vendor / Agent Code (Numeric SAP Code e.g. 1001023129)
    const codAgente = cleanCode(getValueFromRow(row, [
      'Agente servicios', 'Agente de servicios', 'Cod agente servicios', 'Cod. agente', 'Cod agente',
      'Código agente', 'Codigo agente', 'ID Agente', 'Vendor', 'codagente', 'agenteservicios'
    ]));

    // 2. Extract Business Company Name (Razón Social)
    // Note: Exclude pure code labels so it doesn't grab numeric agent ID as company name
    let agenteNombre = String(getValueFromRow(row, [
      'Nombre agente servicios transp.', 'Nombre agente servicios', 'Nombre agente', 'Nombre de agente',
      'Nombre transportista', 'Nombre de transportista', 'Razón Social', 'Razon Social', 'Razón social transportista',
      'Razon social transportista', 'Denominación agente', 'Denominacion agente', 'Empresa de Transporte',
      'Empresa transporte', 'Empresa', 'Transportista', 'nombreagente', 'razonsocial'
    ]) || '').trim();

    if (!agenteNombre || /^\d+$/.test(agenteNombre)) {
      agenteNombre = 'GLORIA S.A.';
    }

    // 3. Extract Carrier Tracking ID / Número de Viaje (e.g. 1001023136)
    const trackingViaje = cleanCode(getValueFromRow(row, [
      'ID tracking del transportista', 'ID tracking transportista', 'ID tracking', 'ID de tracking',
      'Id. tracking', 'Tracking transportista', 'Tracking', 'N° de viaje', 'Nº de viaje', 'N° viaje',
      'Nº viaje', 'Numero de viaje', 'Nro viaje', 'Nro. viaje', 'Viaje', 'idtracking', 'nroviaje',
      'viaje', 'tracking'
    ]));

    const horaRaw = getValueFromRow(row, ['Hora', 'Hora carga', 'Hora creación', 'Hora despacho', 'time', 'horacarga']);
    const hora = formatSapTime(horaRaw);

    const fechaRaw = getValueFromRow(row, ['Creado el', 'Fecha', 'Fecha creación', 'creado', 'fechacreacion']) || new Date().toISOString().split('T')[0];
    const fecha = formatSapDate(fechaRaw);
    const texto3 = String(getValueFromRow(row, ['Texto adicional 3', 'Texto adicional', 'Ruta', 'Observación', 'Zona', 'textoadicional', 'ruta', 'observacion', 'zona']) || '').trim();

    return {
      id: `vt11-${index}-${Date.now()}`,
      numeroTransporte: numTransp,
      claseTransporte: String(getValueFromRow(row, ['Clase de transporte', 'Clase', 'clase']) || 'DESP').trim(),
      puestoPlan: String(getValueFromRow(row, ['Puesto plan.transp.', 'Puesto plan', 'puestoplan']) || '172V').trim(),
      indGestionEspecial: String(getValueFromRow(row, ['Ind.gestión especial', 'Ind gestion', 'indgestion']) || 'PPSS').trim(),
      signatura: realPlaca,
      identifExterna1: realPlaca,
      identifExterna2: String(getValueFromRow(row, ['Identif.externa 2', 'Identif. externa 2', 'Carreta', 'identif2', 'carreta']) || '').trim(),
      conductor: conductorName || (identif1Raw && identif1Raw !== realPlaca ? identif1Raw : undefined),
      agenteServicios: codAgente || '',
      nombreAgente: agenteNombre,
      denomStatus: String(getValueFromRow(row, ['Denom.status de cálculo de porte', 'Status', 'status']) || 'OK').trim(),
      creadoEl: fecha,
      finActualCarga: String(getValueFromRow(row, ['Fin actual carga']) || fecha).trim(),
      hora: hora,
      textoAdicional3: texto3,
      feActDespExped: String(getValueFromRow(row, ['Fe.act.desp.exped.', 'Fe act desp']) || fecha).trim(),
      statGlobalExpedicion: String(getValueFromRow(row, ['Stat.global expedición', 'Stat expedicion']) || 'A').trim(),
      idTracking: trackingViaje || '',
      status: 'PENDIENTE',
    };
  });
}

// Map raw row to VL06 (Image 2)
export function mapRawToVL06(rows: Record<string, any>[]): DeliveryItemVL06[] {
  return rows.map((row, index) => {
    const entrega = cleanCode(getValueFromRow(row, [
      'Entrega', 'Entrega de salida', 'N° Entrega', 'Nº Entrega', 'Nro Entrega', 'Nro. Entrega', 'Delivery', 'Pedido'
    ])) || `800${index + 1000}`;

    const transporte = cleanCode(getValueFromRow(row, [
      'Transporte', 'N° de transporte', 'Nº de transporte', 'N° transporte', 'Nº transporte',
      'Nro transporte', 'Nro. transporte', 'Numero transporte', 'Nro. de transporte', 'Nro de transporte',
      'Documento de transporte', 'Doc.transporte', 'Doc. Transporte', 'Doc transporte', 'TKNUM',
      'Shipment', 'transp', 'transport', 'nrotte', 'nrotransporte', 'num_transporte'
    ]));

    const material = cleanCode(getValueFromRow(row, [
      'Material', 'N° de material', 'Nº de material', 'N° material', 'Nº material', 'SKU', 'Código Material', 'Código Producto', 'codigomaterial', 'articulo'
    ])) || `SKU-${index + 1}`;

    const denominacion = String(getValueFromRow(row, [
      'Denominación', 'Texto breve de material', 'Descripción SKU', 'Descripción', 'Descripcion', 'Producto', 'denominacion', 'descripcion'
    ]) || 'PRODUCTO SIN NOMBRE').trim();

    const ctdRaw = getValueFromRow(row, ['Ctd.entr.', 'Cantidad de entrega', 'Cantidad entrega', 'Cantidad en UMB', 'Cantidad', 'ctdentr', 'cantidad', 'qty']);
    const ctd = Number(ctdRaw || 0);

    const pesoRaw = getValueFromRow(row, ['Peso total', 'Peso bruto', 'Peso neto', 'Peso (KG)', 'Peso', 'pesototal', 'peso', 'kg']);
    const peso = Number(pesoRaw || 0);

    const destinatario = String(getValueFromRow(row, [
      'Nombre destinatario', 'Nombre del destinatario de mercancías', 'Nombre 1', 'Destinatario', 'Cliente', 'nombredestinatario', 'destinatario', 'cliente'
    ]) || 'CLIENTE DESTINO').trim();

    const distrito = String(getValueFromRow(row, ['Distrito', 'Población', 'Poblacion', 'Ciudad', 'Ubicación', 'ciudad', 'ubicacion']) || 'LIMA').trim();
    const lote = cleanCode(getValueFromRow(row, ['Lote', 'Batch', 'Lot', 'lot', 'batch'])) || 'L-LOTE';
    const umb = String(getValueFromRow(row, ['UMB', 'Unidad de medida base', 'UM', 'unidad']) || 'UN').trim();

    return {
      id: `vl06-${index}-${Date.now()}`,
      entrega,
      docCompr: cleanCode(getValueFromRow(row, ['Doc.compr.', 'Documento compras', 'Orden de Compra', 'OC', 'doccompr', 'oc'])),
      transporte,
      ce: String(getValueFromRow(row, ['Ce.', 'Centro', 'centro']) || 'C001').trim(),
      alm: String(getValueFromRow(row, ['Alm.', 'Almacén', 'Almacen', 'almacen']) || 'AL01').trim(),
      psEx: String(getValueFromRow(row, ['PsEx', 'Puesto de expedición', 'Puesto expedicion', 'puestoexp']) || 'PS01').trim(),
      destinat: cleanCode(getValueFromRow(row, ['Destinat.', 'Destinatario mercancías', 'Código Cliente', 'codcliente'])),
      nombreDestinatario: destinatario,
      material,
      denominacion,
      ctdEntr: isNaN(ctd) ? 0 : ctd,
      um: String(getValueFromRow(row, ['UM', 'Unidad']) || umb || 'UN').trim(),
      pesoTotal: isNaN(peso) ? 0 : peso,
      un: String(getValueFromRow(row, ['Un', 'Un.peso', 'unpeso']) || 'KG').trim(),
      ruta: String(getValueFromRow(row, ['Ruta', 'Route', 'route']) || '').trim(),
      distrito,
      cantidadEnUMB: isNaN(ctd) ? 0 : ctd,
      umb,
      sm: String(getValueFromRow(row, ['SM', 'Sector']) || '01').trim(),
      cDis: String(getValueFromRow(row, ['CDis', 'Canal distribución', 'Canal', 'canal']) || '10').trim(),
      lote,
      pickedQuantity: 0,
      isPicked: false,
    };
  });
}

// Map raw row to Master Products (Image 3)
export function mapRawToMasterProducts(rows: Record<string, any>[]): MasterProduct[] {
  return rows.map((row, index) => {
    const material = cleanCode(getValueFromRow(row, [
      'Material', 'N° de material', 'Nº de material', 'Código SKU', 'Código Producto', 'Código Material', 'SKU', 'codigoproducto', 'codigo'
    ])) || `SKU-${index + 1}`;

    const descripcion = String(getValueFromRow(row, [
      'Descripción SKU', 'Descripcion SKU', 'Descripción', 'Descripcion', 'Texto breve', 'Denominación', 'denominacion'
    ]) || 'PRODUCTO MASTER').trim();

    const umb = String(getValueFromRow(row, ['UMB', 'Unidad de medida base', 'Unidad', 'unidad']) || 'UN').trim();
    
    const unXCaja = Number(getValueFromRow(row, ['Unidades x Caja', 'Unidades por Caja', 'Unidades/Caja', 'unidadesxca', 'unidadescaja', 'unidadesxcaja']) || 1);
    const envXUmb = Number(getValueFromRow(row, ['Env x UMB', 'Envases x UMB', 'Envases/UMB', 'envxumb', 'envases']) || 1);
    const cama = Number(getValueFromRow(row, ['Tbl cama Actual', 'Cajas x Cama', 'Cama', 'tblcamaactu', 'cama', 'cajasxcama']) || 10);
    const nivel = Number(getValueFromRow(row, ['Tbl nivel Actual', 'Niveles', 'Camadas', 'tblnivelactua', 'nivel', 'camadas']) || 5);
    const cajasPallet = Number(getValueFromRow(row, ['Cajas x Pallet', 'Cajas por Pallet', 'Cajas/Pallet', 'cajasxpallet', 'cajasporpallet']) || (cama * nivel));
    const umbPallet = Number(getValueFromRow(row, ['UMB x Pallet', 'Unidades x Pallet', 'Unidades por Pallet', 'umbxpallet', 'unidadespallet']) || (cajasPallet * (unXCaja || 1)));
    const linea = String(getValueFromRow(row, ['Linea', 'Línea', 'Categoría', 'Categoria', 'linea', 'categoria']) || 'General').trim();
    const grupo = String(getValueFromRow(row, ['Grupo', 'Familia', 'Subfamilia', 'grupo', 'familia']) || 'General').trim();

    return {
      material,
      descripcion,
      umb,
      envXUmb: isNaN(envXUmb) ? 1 : envXUmb,
      unidadesXCaja: isNaN(unXCaja) || unXCaja <= 0 ? 1 : unXCaja,
      tblCamaActual: isNaN(cama) ? 10 : cama,
      tblNivelActual: isNaN(nivel) ? 5 : nivel,
      cajasXPallet: isNaN(cajasPallet) ? 50 : cajasPallet,
      umbXPallet: isNaN(umbPallet) ? 500 : umbPallet,
      linea,
      grupo,
    };
  });
}

// Consolidate Picking for a given Transport according to Master paletizing rules
export function consolidateTransportPicking(
  transport: TransportVT11,
  allDeliveries: DeliveryItemVL06[],
  masterProductsMap: Map<string, MasterProduct>
): TransportPickingSummary {
  // Filter deliveries belonging to this transport using fuzzy/exact matcher
  const deliveries = allDeliveries.filter((d) => matchesTransport(d.transporte, transport));

  const distinctDeliveries = Array.from(new Set(deliveries.map((d) => d.entrega)));

  // Aggregate by SKU / Material
  interface SkuAccumulator {
    material: string;
    descripcion: string;
    envaseCode: number;
    tipoEnvase: string;
    totalBoxesRequested: number;
    totalBaseUnitsRequested: number;
    totalPesoKg: number;
    umb: string;
    uVentaUM: string;
    linea: string;
    grupo: string;
    unidadesXCaja: number;
    cajasXPallet: number;
    umbXPallet: number;
    tblCamaActual: number;
    entregasInvolucradas: string[];
    lotes: string[];
    pickedQuantity: number;
  }

  const skuMap = new Map<string, SkuAccumulator>();

  for (const item of deliveries) {
    const skuCode = cleanCode(item.material);
    const master = masterProductsMap.get(skuCode);
    const unXCaja = master?.unidadesXCaja && master.unidadesXCaja > 0 ? master.unidadesXCaja : 1;
    const cajasXPallet = master?.cajasXPallet && master.cajasXPallet > 0 ? master.cajasXPallet : 40;
    const umbXPallet = master?.umbXPallet && master.umbXPallet > 0 ? master.umbXPallet : (cajasXPallet * unXCaja);
    const tblCamaActual = master?.tblCamaActual && master.tblCamaActual > 0 ? master.tblCamaActual : 8;
    const desc = master?.descripcion || item.denominacion || skuCode;
    const linea = master?.linea || 'General';
    const grupo = master?.grupo || 'General';

    // Infer packaging container type and code (1: Lata, 2: Botellas, 3: Tetra, 6: Bolsa, etc.)
    let envaseCode = 1;
    let tipoEnvase = 'Lata';
    const descUpper = desc.toUpperCase();
    const grpUpper = grupo.toUpperCase();

    if (descUpper.includes('LECHE REC') || descUpper.includes('LECHE EVAP') || descUpper.includes('LATA') || descUpper.includes('ATUN') || descUpper.includes('CONSERV') || descUpper.includes('170GR') || descUpper.includes('400GR') || descUpper.includes('410GR') || descUpper.includes('GRX48')) {
      envaseCode = 1;
      tipoEnvase = 'Lata';
    } else if (descUpper.includes('AGUA') || descUpper.includes('SAN MATEO') || descUpper.includes('VIDA') || descUpper.includes('BOT') || descUpper.includes('BOTELLA') || descUpper.includes('ACEITE') || descUpper.includes('SPORADE') || descUpper.includes('REHIDRATANTE')) {
      envaseCode = 2;
      tipoEnvase = 'Botellas';
    } else if (descUpper.includes('TETRA') || descUpper.includes('TTP') || descUpper.includes('UHT') || descUpper.includes('BONLE') || descUpper.includes('SHAKE') || descUpper.includes('PRO DAY') || descUpper.includes('PRO POWER') || descUpper.includes('MEZC LACT')) {
      envaseCode = 3;
      tipoEnvase = 'Tetra';
    } else if (descUpper.includes('POUCH') || descUpper.includes('DOYPACK') || descUpper.includes('SACHET')) {
      envaseCode = 4;
      tipoEnvase = 'Pouch';
    } else if (descUpper.includes('POTE') || descUpper.includes('BALDE') || descUpper.includes('MANTEQUILLA') || descUpper.includes('MARGARINA')) {
      envaseCode = 5;
      tipoEnvase = 'Pote';
    } else if (descUpper.includes('AZUCAR') || descUpper.includes('CARTAVIO') || descUpper.includes('PARAMONGA') || descUpper.includes('ARROZ') || descUpper.includes('BOLSA') || descUpper.includes('BLS') || descUpper.includes('HARINA') || descUpper.includes('AVENA') || grpUpper.includes('ENDULZANTE')) {
      envaseCode = 6;
      tipoEnvase = 'Bolsa';
    } else {
      envaseCode = 7;
      tipoEnvase = 'Caja';
    }

    // Determine unit type from VL06 line
    const umClean = (item.um || item.umb || 'CJA').toUpperCase().trim();
    const isBoxOrPack = /^(CJA|CJ|CAJA|CAJAS|PQT|PQTE|PAQ|PACK|PACKS|CJAS|BLS|BOLSA)$/i.test(umClean);
    const isPallet = /^(PAL|PLT|PALLET|PALLETS|PH)$/i.test(umClean);
    const isBaseUnit = /^(UN|UND|UNI|UNID|UNIDAD|UNIDADES|NIU|PZA|L|KG)$/i.test(umClean);

    let lineBoxes = 0;
    let lineUnits = 0;
    const rawQty = item.ctdEntr || 0;
    const rawUmbQty = item.cantidadEnUMB || 0;

    if (isBoxOrPack) {
      lineBoxes = rawQty;
      lineUnits = rawUmbQty > 0 ? rawUmbQty : (rawQty * unXCaja);
    } else if (isPallet) {
      lineBoxes = rawQty * cajasXPallet;
      lineUnits = rawUmbQty > 0 ? rawUmbQty : (rawQty * umbXPallet);
    } else if (isBaseUnit) {
      lineUnits = rawUmbQty > 0 ? rawUmbQty : rawQty;
      lineBoxes = lineUnits / unXCaja;
    } else {
      // Fallback
      if (rawUmbQty > 0 && rawQty > 0 && rawUmbQty !== rawQty) {
        lineBoxes = rawQty;
        lineUnits = rawUmbQty;
      } else {
        lineBoxes = rawQty;
        lineUnits = rawQty * unXCaja;
      }
    }

    const linePeso = item.pesoTotal || 0;
    const linePicked = item.pickedQuantity || (item.isPicked ? lineUnits : 0);

    // Sales Unit of Measure for this product
    let uVentaUM = 'CJA';
    if (envaseCode === 2 || descUpper.includes('AGUA') || descUpper.includes('PQT') || umClean === 'PQT') {
      uVentaUM = 'PQT';
    } else if (envaseCode === 6 || descUpper.includes('AZUCAR') || descUpper.includes('ARROZ') || umClean === 'BLS') {
      uVentaUM = 'PQT';
    } else if (isBoxOrPack) {
      uVentaUM = umClean;
    }

    if (!skuMap.has(skuCode)) {
      skuMap.set(skuCode, {
        material: skuCode,
        descripcion: desc,
        envaseCode,
        tipoEnvase,
        totalBoxesRequested: 0,
        totalBaseUnitsRequested: 0,
        totalPesoKg: 0,
        umb: item.umb || master?.umb || 'UND',
        uVentaUM,
        linea,
        grupo,
        unidadesXCaja: unXCaja,
        cajasXPallet,
        umbXPallet,
        tblCamaActual,
        entregasInvolucradas: [],
        lotes: [],
        pickedQuantity: 0,
      });
    }

    const acc = skuMap.get(skuCode)!;
    acc.totalBoxesRequested += lineBoxes;
    acc.totalBaseUnitsRequested += lineUnits;
    acc.totalPesoKg += linePeso;
    acc.pickedQuantity += linePicked;

    if (item.entrega && !acc.entregasInvolucradas.includes(item.entrega)) {
      acc.entregasInvolucradas.push(item.entrega);
    }
    if (item.lote && !acc.lotes.includes(item.lote)) {
      acc.lotes.push(item.lote);
    }
  }

  // Calculate pallets, loose boxes, and loose units according to Master
  const consolidatedSKUs: ConsolidatedPickingSKU[] = Array.from(skuMap.values())
    .map((acc) => {
      const unXCaja = acc.unidadesXCaja > 0 ? acc.unidadesXCaja : 1;
      const cajasXPallet = acc.cajasXPallet > 0 ? acc.cajasXPallet : 40;

      let totalCajas = Math.round(acc.totalBoxesRequested * 100) / 100;
      let totalUBase = Math.round(acc.totalBaseUnitsRequested * 100) / 100;

      if (totalUBase === 0 && totalCajas > 0) {
        totalUBase = Math.round(totalCajas * unXCaja * 100) / 100;
      }
      if (totalCajas === 0 && totalUBase > 0) {
        totalCajas = Math.round((totalUBase / unXCaja) * 100) / 100;
      }

      // 1. Unid. PAL (Total Pallets completos enteros)
      const unidPAL = Math.floor(totalCajas / cajasXPallet);

      // 2. Cajas restantes / Picos que no completan pallet
      const remainderBoxes = Math.round((totalCajas - (unidPAL * cajasXPallet)) * 100) / 100;

      // 3. Unid. JAB (Jabas)
      const unidJAB = 0;

      // 4. U.Venta Pico (Cajas o Paquetes sueltos que no hacen pallet)
      const picoUVenta = remainderBoxes;
      const uVenta = remainderBoxes;

      // 5. U.base Pico (Unidades sueltas si no completan una caja)
      const totalCajasFloor = Math.floor(totalCajas);
      const picoUBase = Math.round(Math.max(0, totalUBase - (totalCajasFloor * unXCaja)) * 100) / 100;
      const uBase = picoUBase;

      // 6. Totales de la Línea (Total U.Venta en Cajas/Packs y Total U.Base)
      const totalUVenta = totalCajas;

      const isComplete = acc.pickedQuantity >= totalUBase && totalUBase > 0;

      return {
        material: acc.material,
        descripcion: acc.descripcion,
        envaseCode: acc.envaseCode,
        tipoEnvase: acc.tipoEnvase,
        totalCantidadUMB: totalUBase,
        umb: acc.umb,
        totalPesoKg: Math.round(acc.totalPesoKg * 1000) / 1000,
        linea: acc.linea,
        grupo: acc.grupo,
        unidadesXCaja: unXCaja,
        cajasXPallet,
        umbXPallet: acc.umbXPallet,
        tblCamaActual: acc.tblCamaActual,

        // Official SAP Gloria fields (Image 2)
        unidPAL,
        unidJAB,
        uVenta,
        picoUVenta,
        uVentaUM: acc.uVentaUM || 'CJA',
        uBase,
        picoUBase,
        uBaseUM: acc.umb || 'UND',
        totalUVenta,
        totalCajas,
        totalUBase: picoUBase, // In SAP Image 2, the 2nd U.base column shows 0.000 UND unless there are loose fractional units

        // Compatibility fields
        calculatedPallets: unidPAL,
        calculatedBoxes: remainderBoxes,
        calculatedLooseUnits: picoUBase,

        entregasInvolucradas: acc.entregasInvolucradas,
        lotes: acc.lotes,
        pickedQuantity: acc.pickedQuantity,
        isComplete,
      };
    })
    .sort((a, b) => {
      // Sort first by Envase Code (1: Lata, 2: Botellas, 3: Tetra, 6: Bolsa...) like SAP
      if ((a.envaseCode || 1) !== (b.envaseCode || 1)) {
        return (a.envaseCode || 1) - (b.envaseCode || 1);
      }
      return a.material.localeCompare(b.material);
    });

  const totalSKUsCount = consolidatedSKUs.length;
  const totalUnitsCount = Math.round(consolidatedSKUs.reduce((acc, curr) => acc + curr.totalCantidadUMB, 0) * 100) / 100;
  const totalWeightKg = Math.round(consolidatedSKUs.reduce((acc, curr) => acc + curr.totalPesoKg, 0) * 1000) / 1000;
  const totalBoxesCalculated = Math.round(consolidatedSKUs.reduce((acc, curr) => acc + curr.totalUVenta, 0) * 100) / 100;
  const totalPalletsCalculated = consolidatedSKUs.reduce((acc, curr) => acc + curr.unidPAL, 0);
  
  // Footer Totals (Image 2)
  const totalUnidPAL = totalPalletsCalculated;
  const totalUnidJAB = 0;
  const totalUVenta = Math.round(consolidatedSKUs.reduce((acc, curr) => acc + curr.picoUVenta, 0) * 100) / 100;
  const totalUBase = Math.round(consolidatedSKUs.reduce((acc, curr) => acc + curr.picoUBase, 0) * 100) / 100;
  const totalCargaKilos = totalWeightKg;

  // Realistic Truck Capacity from transport weight or standard 34,100 KG / 57,000 KG
  let capacidadCamion = 34100.000;
  if (totalCargaKilos > 34100) {
    capacidadCamion = 57000.000;
  } else if (totalCargaKilos <= 5000) {
    capacidadCamion = 6000.000;
  } else if (totalCargaKilos <= 12000) {
    capacidadCamion = 15000.000;
  }
  const diferenciaCarga = Math.round(Math.max(0, capacidadCamion - totalCargaKilos) * 1000) / 1000;

  const totalPickedSKUsCount = consolidatedSKUs.filter((s) => s.isComplete).length;
  const progressPercentage = totalSKUsCount > 0 ? Math.round((totalPickedSKUsCount / totalSKUsCount) * 100) : 0;

  return {
    transport,
    deliveries,
    distinctDeliveriesCount: distinctDeliveries.length,
    consolidatedSKUs,
    totalSKUsCount,
    totalUnitsCount,
    totalWeightKg,
    totalBoxesCalculated,
    totalPalletsCalculated,
    totalUnidPAL,
    totalUnidJAB,
    totalUVenta,
    totalUBase,
    totalCargaKilos,
    capacidadCamion,
    diferenciaCarga,
    totalPickedSKUsCount,
    progressPercentage,
  };
}

// Export consolidated picking sheet to Excel (with SAP Gloria format)
export function exportPickingSheetToExcel(summary: TransportPickingSummary) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Reporte Oficial SAP Gloria (Image 2 format)
  const sapGloriaData = summary.consolidatedSKUs.map((sku, index) => ({
    '#': index + 1,
    'Envase': `${sku.envaseCode || 1} ${sku.tipoEnvase || 'Lata'}`,
    'Material': sku.material,
    'Descripción': sku.descripcion,
    'Unid. PAL': Number(sku.unidPAL.toFixed(3)),
    'Unid. JAB': Number(sku.unidJAB.toFixed(3)),
    'U.Venta (Picos)': `${sku.picoUVenta.toFixed(3)} ${sku.uVentaUM}`,
    'U.base (Picos)': `${sku.picoUBase.toFixed(3)} ${sku.uBaseUM}`,
    'U.Venta (Total)': `${sku.totalUVenta.toFixed(3)} ${sku.uVentaUM}`,
    'U.base (Total)': `${sku.totalUBase.toFixed(3)} ${sku.uBaseUM}`,
    'Total Carga Kilos': Number(sku.totalPesoKg.toFixed(3)),
    'Cajas x Pallet (Maestro)': sku.cajasXPallet,
    'Unidades x Caja (Maestro)': sku.unidadesXCaja,
    'Lotes': sku.lotes.join(', '),
    'Entregas Destino': sku.entregasInvolucradas.join(', '),
  }));

  // Add Summary row
  sapGloriaData.push({
    '#': 'TOTAL',
    'Envase': '',
    'Material': 'RESUMEN CARGA',
    'Descripción': `Total SKUs: ${summary.totalSKUsCount}`,
    'Unid. PAL': Number(summary.totalUnidPAL.toFixed(3)),
    'Unid. JAB': Number(summary.totalUnidJAB.toFixed(3)),
    'U.Venta (Picos)': `${summary.totalUVenta.toFixed(3)} CJA/PQT`,
    'U.base (Picos)': `${summary.totalUBase.toFixed(3)} UND`,
    'U.Venta (Total)': `${summary.totalBoxesCalculated.toFixed(3)} CJA/PQT`,
    'U.base (Total)': `0.000 UND`,
    'Total Carga Kilos': Number(summary.totalCargaKilos.toFixed(3)),
    'Cajas x Pallet (Maestro)': 0,
    'Unidades x Caja (Maestro)': 0,
    'Lotes': `Capacidad: ${summary.capacidadCamion.toLocaleString()} KG`,
    'Entregas Destino': `Diferencia: ${summary.diferenciaCarga.toLocaleString()} KG`,
  } as any);

  const wsGloria = XLSX.utils.json_to_sheet(sapGloriaData);
  XLSX.utils.book_append_sheet(wb, wsGloria, 'REPORTE_PICKING_SAP');

  // Sheet 2: Detalle de Entregas (VL06)
  const deliveriesData = summary.deliveries.map((del) => ({
    'Entrega': del.entrega,
    'Doc. Compra': del.docCompr || '',
    'Transporte': del.transporte,
    'Código Cliente': del.destinat || '',
    'Destinatario (Cliente)': del.nombreDestinatario || '',
    'Distrito': del.distrito || '',
    'Ruta': del.ruta || '',
    'Material (SKU)': del.material,
    'Descripción': del.denominacion,
    'Ctd. Entrega': del.ctdEntr,
    'UM': del.um,
    'Cantidad en UMB': del.cantidadEnUMB,
    'UMB': del.umb,
    'Peso Total (KG)': del.pesoTotal,
    'Lote': del.lote,
    'Pickeado': del.isPicked ? 'SI' : 'NO',
  }));

  const wsDeliveries = XLSX.utils.json_to_sheet(deliveriesData);
  XLSX.utils.book_append_sheet(wb, wsDeliveries, 'DETALLE_ENTREGAS_VL06');

  // Generate and download
  const cleanPlate = getTransportPlate(summary.transport).replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Reporte_Picking_Gloria_Placa_${cleanPlate}_Tr_${summary.transport.numeroTransporte}.xlsx`;
  XLSX.writeFile(wb, filename);
}

// Download Sample Templates for VT11, VL06 and Master Products
export function downloadExcelTemplate(type: 'VT11' | 'VL06' | 'MAESTRO') {
  const wb = XLSX.utils.book_new();

  if (type === 'VT11') {
    const vt11Sample = [
      {
        'N° de transporte': '0001048201',
        'Clase de transporte': 'Z001',
        'Puesto plan.transp.': 'PE01',
        'Ind.gestión especial': 'EXP-NORTE',
        'Signatura': 'SIG-901',
        'Identif.externa 1': 'BCZ-782',
        'Identif.externa 2': 'SEM-104',
        'Agente servicios': '100432',
        'Nombre agente servicios transp.': 'TRANSPORTES LOGIX NORTE SAC',
        'Denom.status de cálculo de porte': 'OK',
        'Creado el': '24.08.2026',
        'Fin actual carga': '24.08.2026',
        'Hora': '07:30:00',
        'Texto adicional 3': 'Ruta 10 - Lima Norte',
        'Fe.act.desp.exped.': '24.08.2026',
        'Stat.global expedición': 'A',
        'ID tracking del transportista': 'TRK-98311'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(vt11Sample);
    XLSX.utils.book_append_sheet(wb, ws, 'VT11_Transportes');
    XLSX.writeFile(wb, 'Plantilla_VT11_Transportes_Placas.xlsx');
  } else if (type === 'VL06') {
    const vl06Sample = [
      {
        'Entrega': '80034101',
        'Doc.compr.': '4500918231',
        'Transporte': '0001048201',
        'Ce.': 'C001',
        'Alm.': 'AL01',
        'PsEx': 'PS01',
        'Destinat.': 'CLI-20194',
        'Nombre destinatario': 'SUPERMERCADOS METRO - LOS OLIVOS',
        'Material': '1004201',
        'Denominación': 'ACEITE VEGETAL COCINERO 1L X 12',
        'Ctd.entr.': 120,
        'UM': 'UN',
        'Peso total': 108.5,
        'Un': 'KG',
        'Ruta': 'R-010 LIMA NORTE',
        'Distrito': 'Los Olivos',
        'Cantidad en UMB': 120,
        'UMB': 'UN',
        'SM': '01',
        'CDis': '10',
        'Lote': 'L-202608A'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(vl06Sample);
    XLSX.utils.book_append_sheet(wb, ws, 'VL06_Detalle_SKU');
    XLSX.writeFile(wb, 'Plantilla_VL06_Pedidos_Detallados.xlsx');
  } else if (type === 'MAESTRO') {
    const maestroSample = [
      {
        'Material': '1004201',
        'Descripción SKU': 'ACEITE VEGETAL COCINERO 1L X 12',
        'UMB': 'UN',
        'Env x UMB': 1,
        'Unidades x Caja': 12,
        'Tbl cama Actual': 10,
        'Tbl nivel Actual': 5,
        'Cajas x Pallet': 50,
        'UMB x Pallet': 600,
        'Linea': 'Abarrotes',
        'Grupo': 'Aceites y Grasas'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(maestroSample);
    XLSX.utils.book_append_sheet(wb, ws, 'Maestro_Articulos');
    XLSX.writeFile(wb, 'Plantilla_Maestro_Articulos.xlsx');
  }
}
