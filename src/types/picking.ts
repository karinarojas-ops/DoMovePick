export type UserRole = 'ADMIN' | 'PICKER';

export interface User {
  id: string;
  username: string;
  name: string;
  cargoTitle?: string; // e.g. "Coordinador Logístico", "Coordinador", "Operario Picker"
  role: UserRole;
  email?: string;
  password?: string; // User login password or PIN
  phone?: string;
  active: boolean;
  avatar?: string;
  createdAt: string;
}

export type PickingStatus = 'PENDIENTE' | 'EN_PROCESO' | 'FINALIZADO';

// Image 1: VT11 Header format
export interface TransportVT11 {
  id: string; // Unique id
  numeroTransporte: string; // N° de transporte (e.g., "0001048201")
  claseTransporte?: string; // Clase de transporte (e.g., "Z001")
  puestoPlan?: string; // Puesto plan.transp.
  indGestionEspecial?: string; // Ind.gestión especial
  signatura?: string; // Signatura
  identifExterna1: string; // Identif.externa 1 (PLACA e.g., "BCZ-782")
  identifExterna2?: string; // Identif.externa 2 (e.g., Carreta)
  conductor?: string; // Nombre conductor / chofer
  agenteServicios?: string; // Agente servicios (e.g., "100234")
  nombreAgente?: string; // Nombre agente servicios transp. (e.g., "LOGISTICA TRANS DEL SUR SAC")
  denomStatus?: string; // Denom.status de cálculo de porte
  creadoEl?: string; // Creado el (e.g., "24.08.2026")
  finActualCarga?: string; // Fin actual carga
  hora?: string; // Hora (e.g., "08:30:00")
  textoAdicional3?: string; // Texto adicional 3 (Ruta/Detalle)
  feActDespExped?: string; // Fe.act.desp.exped.
  statGlobalExpedicion?: string; // Stat.global expedición
  idTracking?: string; // ID tracking del transportista
  
  // App-level state
  assignedPickerId?: string;
  assignedPickerName?: string;
  status: PickingStatus;
  startedAt?: string;
  completedAt?: string;
  pickingDurationMinutes?: number;
  notes?: string;
}

// Image 2: VL06 Header format
export interface DeliveryItemVL06 {
  id: string;
  entrega: string; // Entrega (N° de Pedido/Despacho)
  docCompr?: string; // Doc.compr.
  transporte: string; // Transporte (Links to N° de transporte in VT11)
  ce?: string; // Ce. (Centro)
  alm?: string; // Alm. (Almacén)
  psEx?: string; // PsEx (Puesto expedición)
  destinat?: string; // Destinat. (Código cliente)
  nombreDestinatario?: string; // Nombre destinatario
  material: string; // Material (SKU)
  denominacion: string; // Denominación
  ctdEntr: number; // Ctd.entr.
  um: string; // UM (Unidad de Medida)
  pesoTotal: number; // Peso total
  un: string; // Un (KG)
  ruta?: string; // Ruta
  distrito?: string; // Distrito
  cantidadEnUMB: number; // Cantidad en UMB
  umb: string; // UMB
  sm?: string; // SM
  cDis?: string; // CDis
  lote?: string; // Lote
  
  // App level picking check
  pickedQuantity?: number;
  isPicked?: boolean;
}

// Image 3: Maestro de Artículos format
export interface MasterProduct {
  material: string; // Material (SKU)
  descripcion: string; // Descripción SKU
  umb: string; // UMB (Unidad Medida Base)
  envXUmb: number; // Env x UMB
  unidadesXCaja: number; // Unidades x Caja
  tblCamaActual: number; // Tbl cama Actual (Cajas x piso/cama)
  tblNivelActual: number; // Tbl nivel Actual (Niveles pallet)
  cajasXPallet: number; // Cajas x Pallet
  umbXPallet: number; // UMB x Pallet
  linea: string; // Linea (e.g., "Abarrotes", "Bebidas", "Limpieza")
  grupo: string; // Grupo (e.g., "Aceites", "Galletas", "Detergentes")
}

// Consolidated SKU item for a Transport/Placa
export interface ConsolidatedPickingSKU {
  material: string;
  descripcion: string;
  envaseCode?: number; // 1: Lata, 2: Botellas, 3: Tetra, 4: Pouch, 5: Balde, 6: Bolsa, 7: Caja
  tipoEnvase?: string; // e.g. "Lata", "Botellas", "Tetra", "Bolsa", "Caja"
  totalCantidadUMB: number;
  umb: string;
  totalPesoKg: number;
  linea: string;
  grupo: string;
  unidadesXCaja: number;
  cajasXPallet: number;
  umbXPallet: number;
  tblCamaActual?: number;
  
  // Official SAP Gloria Picking Breakdown (as in Image 2)
  unidPAL: number; // Unid. PAL (Pallets completos e.g. 27.000)
  unidJAB: number; // Unid. JAB (Jabas e.g. 0.000)
  
  // Picos (Fracciones sueltas que no completan un pallet o caja)
  uVenta: number; // U.Venta Pico (Cajas o Packs sueltos e.g. 21.000 PQT)
  picoUVenta: number; // Alias for clarity
  uVentaUM: string; // e.g. "CJA", "PQT"
  uBase: number; // U.base Pico (Unidades sueltas e.g. 0.000)
  picoUBase: number; // Alias for clarity
  uBaseUM: string; // e.g. "UND", "UN"
  
  // Totales de la Línea
  totalUVenta: number; // Total Cajas / Paquetes totales (e.g. 2,160.000 CJA)
  totalCajas: number; // Alias
  totalUBase: number; // Total Unidades Base (e.g. 0.000 UND sueltas o total base)
  
  // Conversions calculated (compatibility fields)
  calculatedPallets: number;
  calculatedBoxes: number;
  calculatedLooseUnits: number;
  
  // Deliveries involved
  entregasInvolucradas: string[];
  lotes: string[];
  
  // Picking progress
  pickedQuantity: number;
  isComplete: boolean;
  pickingNotes?: string;
}

// Consolidated Summary for a Placa / Transport
export interface TransportPickingSummary {
  transport: TransportVT11;
  deliveries: DeliveryItemVL06[];
  distinctDeliveriesCount: number;
  consolidatedSKUs: ConsolidatedPickingSKU[];
  totalSKUsCount: number;
  totalUnitsCount: number;
  totalWeightKg: number;
  totalBoxesCalculated: number;
  totalPalletsCalculated: number;
  
  // Official SAP Gloria Totals (as in Image 2 footer)
  totalUnidPAL: number; // Total PH / Pallets (e.g. 5.000)
  totalUnidJAB: number; // Total JAB (e.g. 0.000)
  totalUVenta: number; // Total CJA / PQT (e.g. 33.000 CJA)
  totalUBase: number; // Total U.Base (e.g. 11,184.000 UND)
  totalCargaKilos: number; // Total Carga Kilos (e.g. 5,167.008)
  capacidadCamion: number; // Capacidad camión (KG)
  diferenciaCarga: number; // Diferencia (KG)
  
  totalPickedSKUsCount: number;
  progressPercentage: number;
}
