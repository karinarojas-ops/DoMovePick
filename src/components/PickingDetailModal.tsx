import React, { useState } from 'react';
import { 
  X, 
  Truck, 
  Package, 
  Boxes, 
  Layers, 
  FileSpreadsheet, 
  Printer, 
  CheckCircle2, 
  Clock, 
  UserPlus, 
  MapPin, 
  Search,
  Filter,
  ArrowRight,
  ClipboardList,
  Calendar,
  Sparkles,
  FileText,
  Building2,
  Scale
} from 'lucide-react';
import { 
  TransportPickingSummary, 
  User, 
  ConsolidatedPickingSKU, 
  DeliveryItemVL06 
} from '../types/picking';
import { exportPickingSheetToExcel, getTransportPlate, formatQuantity, formatSapDate } from '../utils/excelParser';

interface PickingDetailModalProps {
  summary: TransportPickingSummary;
  onClose: () => void;
  users: User[];
  onAssignPicker: (transportId: string, pickerId: string, pickerName: string) => void;
  currentUser: User;
  onStartPicking?: (transportId: string) => void;
  onFinishPicking?: (transportId: string) => void;
}

export const PickingDetailModal: React.FC<PickingDetailModalProps> = ({
  summary,
  onClose,
  users,
  onAssignPicker,
  currentUser,
  onStartPicking,
  onFinishPicking,
}) => {
  const [activeTab, setActiveTab] = useState<'sap-official' | 'consolidated' | 'deliveries' | 'pallets'>('sap-official');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');

  const { transport, consolidatedSKUs, deliveries } = summary;

  // Filter consolidated SKUs
  const filteredSKUs = consolidatedSKUs.filter((sku) => {
    const matchesSearch =
      sku.material.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sku.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sku.grupo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sku.linea.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesGroup = selectedGroup === 'ALL' || sku.grupo === selectedGroup;
    return matchesSearch && matchesGroup;
  });

  // Unique groups for filter
  const distinctGroups = Array.from(new Set(consolidatedSKUs.map((s) => s.grupo))).filter(Boolean);

  // Print function
  const handlePrint = () => {
    window.print();
  };

  const plateClean = getTransportPlate(transport);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden print:max-h-none print:border-none print:shadow-none print:rounded-none">
        
        {/* Header (Geometric Balance) - Hidden in Print */}
        <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 bg-blue-500 rounded-xl font-bold flex items-center justify-center text-white shadow-md shadow-blue-500/30 shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xl font-bold text-white font-mono tracking-tight">
                  PLACA {plateClean}
                </span>
                <span className="bg-slate-800 text-slate-300 text-xs px-2.5 py-0.5 rounded-md font-mono border border-slate-700">
                  N° Transporte {transport.numeroTransporte}
                </span>
                {transport.status === 'FINALIZADO' ? (
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs px-2.5 py-0.5 rounded-md font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Finalizado
                  </span>
                ) : transport.status === 'EN_PROCESO' ? (
                  <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs px-2.5 py-0.5 rounded-md font-semibold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-400 animate-spin" /> En Proceso
                  </span>
                ) : (
                  <span className="bg-slate-800 text-slate-400 text-xs px-2.5 py-0.5 rounded-md font-semibold">
                    Pendiente
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                <span>{transport.nombreAgente || 'TRANSPORTISTA'}</span>
                <span>•</span>
                <span>Hora: {transport.hora || '08:00'}</span>
                <span>•</span>
                <span>Ruta: {transport.textoAdicional3 || 'General'}</span>
                {transport.conductor && (
                  <>
                    <span>•</span>
                    <span className="text-blue-300">Chofer: {transport.conductor}</span>
                  </>
                )}
                {transport.identifExterna2 && (
                  <>
                    <span>•</span>
                    <span className="text-slate-400 font-mono">Carreta: {transport.identifExterna2}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Quick Actions & Close */}
          <div className="flex items-center gap-2">
            <button
              id="btn-modal-export-excel"
              onClick={() => exportPickingSheetToExcel(summary)}
              className="flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-2 rounded-lg transition-colors border border-blue-200"
              title="Descargar Hoja de Picking en Excel formato SAP"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden sm:inline">Exportar Excel (SAP)</span>
            </button>

            <button
              id="btn-modal-print"
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-lg transition-colors border border-slate-700"
              title="Imprimir formato oficial de picking"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Imprimir Ficha</span>
            </button>

            <button
              id="btn-modal-close"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Overview Bar & Picker Assignment - Hidden in Print */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-4 sm:gap-6 text-xs text-slate-700 font-medium flex-wrap">
            <div>
              <span className="text-slate-400">Entregas/Pedidos:</span>{' '}
              <strong className="text-slate-900 font-bold">{summary.distinctDeliveriesCount} pedidos</strong>
            </div>
            <div className="h-4 w-px bg-slate-300" />
            <div>
              <span className="text-slate-400">Total Pallets (PH):</span>{' '}
              <strong className="text-blue-700 font-bold font-mono">
                {summary.totalUnidPAL.toFixed(3)} PAL
              </strong>
            </div>
            <div className="h-4 w-px bg-slate-300" />
            <div>
              <span className="text-slate-400">Total Cajas/Packs:</span>{' '}
              <strong className="text-slate-900 font-bold font-mono">
                {summary.totalBoxesCalculated.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} CJA/PQT
              </strong>
            </div>
            <div className="h-4 w-px bg-slate-300" />
            <div>
              <span className="text-slate-400">Picos (Sueltos):</span>{' '}
              <strong className="text-amber-700 font-bold font-mono">
                {summary.totalUVenta.toFixed(3)} PQT/CJA
              </strong>
            </div>
            <div className="h-4 w-px bg-slate-300" />
            <div>
              <span className="text-slate-400">Peso Total:</span>{' '}
              <strong className="text-slate-900 font-bold font-mono">{summary.totalWeightKg.toFixed(3)} KG</strong>
            </div>
          </div>

          {/* Picker Assignment Dropdown */}
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-semibold text-slate-700">Picker Asignado:</span>
            <select
              id="select-modal-picker"
              value={transport.assignedPickerId || ''}
              onChange={(e) => {
                const selected = users.find((u) => u.id === e.target.value);
                if (selected) {
                  onAssignPicker(transport.id, selected.id, selected.name);
                }
              }}
              className="bg-white border border-slate-300 text-xs font-medium rounded-lg px-2.5 py-1 text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
            >
              <option value="">-- Sin Asignar --</option>
              {users
                .filter((u) => u.role === 'PICKER')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    📦 {p.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Navigation Subtabs inside Modal - Hidden in Print */}
        <div className="flex items-center justify-between px-6 pt-3 border-b border-slate-200 bg-white print:hidden">
          <div className="flex gap-2 flex-wrap">
            <button
              id="subtab-sap-official"
              onClick={() => setActiveTab('sap-official')}
              className={`flex items-center gap-2 pb-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                activeTab === 'sap-official'
                  ? 'border-blue-600 text-blue-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Reporte de Picking SAP (Imagen 2)</span>
              <span className="bg-amber-100 text-amber-900 text-[10px] px-2 py-0.5 rounded-full font-bold">
                Oficial Gloria
              </span>
            </button>

            <button
              id="subtab-consolidated"
              onClick={() => setActiveTab('consolidated')}
              className={`flex items-center gap-2 pb-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                activeTab === 'consolidated'
                  ? 'border-blue-600 text-blue-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Boxes className="w-4 h-4" />
              <span>Consolidado Interactivo</span>
              <span className="bg-blue-100 text-blue-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                {consolidatedSKUs.length} SKUs
              </span>
            </button>

            <button
              id="subtab-deliveries"
              onClick={() => setActiveTab('deliveries')}
              className={`flex items-center gap-2 pb-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                activeTab === 'deliveries'
                  ? 'border-blue-600 text-blue-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>Detalle de Entregas (VL06)</span>
              <span className="bg-slate-100 text-slate-700 text-[10px] px-2 py-0.5 rounded-full font-bold">
                {deliveries.length} Líneas
              </span>
            </button>

            <button
              id="subtab-pallets"
              onClick={() => setActiveTab('pallets')}
              className={`flex items-center gap-2 pb-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                activeTab === 'pallets'
                  ? 'border-blue-600 text-blue-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Cálculo de Paletizado</span>
            </button>
          </div>

          {/* Progress badge */}
          <div className="hidden sm:flex items-center gap-2 pb-2">
            <div className="w-24 sm:w-28 bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${summary.progressPercentage}%` }}
              />
            </div>
            <span className="text-xs font-bold text-slate-700 font-mono">
              {summary.progressPercentage}%
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 print:bg-white print:p-0 print:overflow-visible">
          
          {/* TAB 1: AUTHENTIC SAP GLORIA REPORT (EXACT LAYOUT AS IMAGE 2) */}
          {(activeTab === 'sap-official' || false) && (
            <div className="bg-white rounded-xl border border-slate-300 p-6 shadow-sm print:border-none print:shadow-none print:p-0 font-sans text-slate-900">
              
              {/* Header Box Format Gloria S.A. */}
              <div className="border-b-2 border-slate-900 pb-4 mb-4">
                <div className="flex items-start justify-between text-xs font-mono text-slate-600 mb-2">
                  <div>
                    <div className="font-bold text-slate-900 text-sm tracking-tight">GLORIA S.A.</div>
                    <div className="text-[11px]">ZSDF0002 - ZSDF011 / EGONZALESC</div>
                    <div className="text-[11px]">PRD / 010</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px]">Fecha: {transport.creadoEl || '24.08.2026'}</div>
                    <div className="text-[11px]">Hora : {transport.hora || '23:07:20'}</div>
                    <div className="text-[11px]">Pág : 1</div>
                  </div>
                </div>

                <div className="text-center my-3">
                  <h2 className="text-lg sm:text-xl font-bold uppercase tracking-wider text-slate-900 underline decoration-slate-400">
                    Reporte de picking por transporte - NO VÁLIDO
                  </h2>
                  <div className="text-xs font-bold text-blue-700 uppercase mt-0.5 tracking-wider">
                    PALETIZADO CONVERTIDO SEGÚN MAESTRO DE MATERIALES
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-xs font-mono bg-slate-50 p-3 rounded-lg border border-slate-200 mt-3">
                  <div className="space-y-1">
                    <div className="flex">
                      <span className="w-36 text-slate-500 font-sans">Puesto Expedición:</span>
                      <strong className="text-slate-900">{transport.puestoPlan || '172V'}</strong>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-500 font-sans">Placa tracto:</span>
                      <strong className="text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">{plateClean}</strong>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-500 font-sans">Placas Carretas:</span>
                      <span className="text-slate-800">{transport.identifExterna2 || 'C91829'}</span>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-500 font-sans">Muelle P.Almacén:</span>
                      <span className="text-slate-800">AL01</span>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-500 font-sans">Gestión Esp.:</span>
                      <span className="text-slate-800">{transport.indGestionEspecial || 'PPSS'}</span>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-500 font-sans">Nombre Chofer:</span>
                      <strong className="text-slate-900">{transport.conductor || 'E. GONZALES C.'}</strong>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex">
                      <span className="w-40 text-slate-500 font-sans">Número de Transporte:</span>
                      <strong className="text-slate-900 font-bold">{transport.numeroTransporte}</strong>
                    </div>
                    <div className="flex">
                      <span className="w-40 text-slate-500 font-sans">Fecha de Despacho:</span>
                      <span className="text-slate-800">{formatSapDate(transport.creadoEl)}</span>
                    </div>
                    <div className="flex">
                      <span className="w-40 text-slate-500 font-sans">Identificador:</span>
                      <span className="text-slate-800">{transport.indGestionEspecial ? `${transport.indGestionEspecial} PAL` : 'PPSS PAL'}</span>
                    </div>
                    <div className="flex">
                      <span className="w-40 text-slate-500 font-sans">Clase de transp.:</span>
                      <span className="text-slate-800">{transport.claseTransporte || 'DESP'}</span>
                    </div>
                    <div className="flex">
                      <span className="w-40 text-slate-500 font-sans">Razón Social:</span>
                      <span className="text-slate-800 truncate max-w-[200px]" title={transport.nombreAgente && !/^\d+$/.test(transport.nombreAgente) ? transport.nombreAgente : 'GLORIA S.A.'}>
                        {transport.nombreAgente && !/^\d+$/.test(transport.nombreAgente) ? transport.nombreAgente : 'GLORIA S.A.'}
                      </span>
                    </div>
                    <div className="flex">
                      <span className="w-40 text-slate-500 font-sans">Viaje:</span>
                      <span className="text-slate-800 font-mono font-bold">
                        {transport.idTracking || transport.agenteServicios || '1001023136'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Table conforming strictly to Image 2 format */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-900 text-slate-800 text-[11px] font-bold uppercase">
                      <th className="py-2.5 px-2 w-8 text-center">#</th>
                      <th className="py-2.5 px-3">Material</th>
                      <th className="py-2.5 px-3">Descripción</th>
                      <th className="py-2.5 px-3 text-right bg-blue-50/60 text-blue-900 font-black">Unid. PAL</th>
                      <th className="py-2.5 px-3 text-right">Unid. JAB</th>
                      <th className="py-2.5 px-3 text-right bg-amber-50/60 text-amber-900 font-bold">U.Venta (Pico)</th>
                      <th className="py-2.5 px-3 text-right">U.base (Pico)</th>
                      <th className="py-2.5 px-3 text-right bg-slate-100 font-bold text-slate-900">U.Venta (Total)</th>
                      <th className="py-2.5 px-3 text-right">U.base (Total)</th>
                      <th className="py-2.5 px-3 text-right font-black">Total Carga Kilos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {deliveries.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-10 text-center text-slate-500 font-sans">
                          No hay entregas registradas para este transporte en el archivo VL06.
                        </td>
                      </tr>
                    ) : (
                      // Group by packaging category exactly like SAP Gloria (Image 2)
                      (() => {
                        const groups: { envaseCode: number; envaseName: string; skus: typeof consolidatedSKUs }[] = [];
                        const groupMap = new Map<number, { envaseCode: number; envaseName: string; skus: typeof consolidatedSKUs }>();

                        for (const sku of consolidatedSKUs) {
                          const code = sku.envaseCode || 1;
                          const name = sku.tipoEnvase || 'Lata';
                          if (!groupMap.has(code)) {
                            const g = { envaseCode: code, envaseName: name, skus: [] };
                            groupMap.set(code, g);
                            groups.push(g);
                          }
                          groupMap.get(code)!.skus.push(sku);
                        }

                        let runningIndex = 0;

                        return groups.sort((a, b) => a.envaseCode - b.envaseCode).map((group) => (
                          <React.Fragment key={`group-${group.envaseCode}`}>
                            {/* Group Banner Row: 1 Lata, 2 Botellas, 3 Tetra, 6 Bolsa */}
                            <tr className="bg-slate-100 border-t border-b border-slate-300 font-bold">
                              <td colSpan={10} className="py-2 px-3 text-slate-900 font-mono text-xs uppercase tracking-wide">
                                {group.envaseCode} &nbsp; {group.envaseName}
                              </td>
                            </tr>

                            {/* SKUs in this group */}
                            {group.skus.map((sku) => {
                              runningIndex += 1;
                              const idx = runningIndex;
                              return (
                                <tr key={sku.material} className="hover:bg-slate-50 transition-colors">
                                  <td className="py-2 px-2 text-center text-slate-400 text-[11px]">{idx}</td>
                                  <td className="py-2 px-3 font-bold text-slate-900">{sku.material}</td>
                                  <td className="py-2 px-3">
                                    <div className="font-semibold text-slate-800 font-sans text-xs">{sku.descripcion}</div>
                                    <div className="text-[10px] text-slate-500 font-sans">
                                      Maestro: {sku.cajasXPallet} cja/pal ({sku.unidadesXCaja} un/cja)
                                    </div>
                                  </td>
                                  <td className="py-2 px-3 text-right font-black text-blue-800 bg-blue-50/50 text-xs sm:text-sm">
                                    {sku.unidPAL.toFixed(3)}
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-500">
                                    {sku.unidJAB.toFixed(3)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-bold text-amber-900 bg-amber-50/40">
                                    {sku.picoUVenta.toFixed(3)} <span className="text-[10px] text-slate-500 font-normal">{sku.uVentaUM}</span>
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-500">
                                    {sku.picoUBase.toFixed(3)} <span className="text-[10px]">{sku.uBaseUM}</span>
                                  </td>
                                  <td className="py-2 px-3 text-right font-bold text-slate-900 bg-slate-50 font-mono">
                                    {sku.totalUVenta.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} <span className="text-[10px] text-slate-500 font-normal">{sku.uVentaUM}</span>
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-500">
                                    {sku.totalUBase.toFixed(3)} <span className="text-[10px]">{sku.uBaseUM}</span>
                                  </td>
                                  <td className="py-2 px-3 text-right font-bold text-slate-900 font-mono">
                                    {sku.totalPesoKg.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                                  </td>
                                </tr>
                              );
                            })}
                          </React.Fragment>
                        ));
                      })()
                    )}
                  </tbody>
                  
                  {/* Table Footer Totals - Exactly matching Image 2 Footer */}
                  <tfoot>
                    <tr className="border-t-2 border-slate-900 font-bold bg-slate-100 text-xs">
                      <td colSpan={3} className="py-3 px-3 uppercase tracking-wider text-slate-900 text-right">
                        Total :
                      </td>
                      <td className="py-3 px-3 text-right font-black text-blue-900 bg-blue-100/70 text-sm">
                        {summary.totalUnidPAL.toFixed(3)}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        {summary.totalUnidJAB.toFixed(3)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-amber-900 bg-amber-100/50">
                        {summary.totalUVenta.toFixed(3)} PQT
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        {summary.totalUBase.toFixed(3)} UND
                      </td>
                      <td className="py-3 px-3 text-right font-black text-slate-900 bg-slate-200 font-mono text-xs sm:text-sm">
                        {summary.totalBoxesCalculated.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} CJA/PQT
                      </td>
                      <td className="py-3 px-3 text-right text-slate-600">
                        0.000 UND
                      </td>
                      <td className="py-3 px-3 text-right font-black text-slate-900 font-mono text-sm">
                        {summary.totalCargaKilos.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Truck Capacity and Differential Summary Box (Image 2 Bottom Right) */}
              <div className="flex justify-end mt-6 pt-4 border-t border-slate-200">
                <div className="w-full sm:w-80 bg-slate-50 border border-slate-300 rounded-xl p-4 font-mono text-xs space-y-2">
                  <div className="flex justify-between text-slate-600 font-sans">
                    <span>Total Carga Kilos:</span>
                    <strong className="text-slate-900 font-mono">{summary.totalCargaKilos.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600 font-sans">
                    <span>Capacidad Camión :</span>
                    <strong className="text-slate-900 font-mono">{summary.capacidadCamion.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600 font-sans border-t border-slate-200 pt-1.5">
                    <span>Diferencia :</span>
                    <strong className="text-blue-700 font-mono font-bold">{summary.diferenciaCarga.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</strong>
                  </div>
                </div>
              </div>

              {/* 4 Official SAP Signature Boxes (Bottom of picking sheet) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-10 pt-6 border-t border-slate-300 text-center text-xs">
                <div>
                  <div className="border-b border-slate-800 mb-2 h-14 flex items-end justify-center pb-1 text-slate-400 italic text-[11px]">
                    Firma y Sello
                  </div>
                  <strong className="text-slate-800 font-bold uppercase block text-xs">Transportista</strong>
                  <span className="text-[11px] text-slate-500 font-mono">{transport.conductor || 'Chofer'}</span>
                </div>
                <div>
                  <div className="border-b border-slate-800 mb-2 h-14 flex items-end justify-center pb-1 text-slate-400 italic text-[11px]">
                    Firma y Sello
                  </div>
                  <strong className="text-slate-800 font-bold uppercase block text-xs">Almacenero</strong>
                  <span className="text-[11px] text-slate-500 font-mono">{transport.assignedPickerName || 'Operario Picking'}</span>
                </div>
                <div>
                  <div className="border-b border-slate-800 mb-2 h-14 flex items-end justify-center pb-1 text-slate-400 italic text-[11px]">
                    Firma y Sello
                  </div>
                  <strong className="text-slate-800 font-bold uppercase block text-xs">Patrimonio</strong>
                  <span className="text-[11px] text-slate-500 font-mono">Control de Salida</span>
                </div>
                <div>
                  <div className="border-b border-slate-800 mb-2 h-14 flex items-end justify-center pb-1 text-slate-400 italic text-[11px]">
                    Firma y Sello
                  </div>
                  <strong className="text-slate-800 font-bold uppercase block text-xs">Controlador</strong>
                  <span className="text-[11px] text-slate-500 font-mono">Despacho 172V</span>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: INTERACTIVE CONSOLIDATED PICKING */}
          {activeTab === 'consolidated' && (
            <div className="space-y-4">
              
              {/* Search & Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por código SKU, descripción, línea o grupo..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-slate-400" />
                  <span className="text-xs text-slate-500 font-medium">Grupo:</span>
                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-2 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">Todos los Grupos ({distinctGroups.length})</option>
                    {distinctGroups.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Table of Consolidated SKUs */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
                        <th className="py-3 px-4 w-10 text-center">#</th>
                        <th className="py-3 px-4">Material (SKU)</th>
                        <th className="py-3 px-4">Descripción Producto</th>
                        <th className="py-3 px-4 text-center bg-blue-50/50">Pallets PH</th>
                        <th className="py-3 px-4 text-center bg-slate-100/50">Cajas Sueltas</th>
                        <th className="py-3 px-4 text-right">Total U.Base</th>
                        <th className="py-3 px-4 text-right">Peso (KG)</th>
                        <th className="py-3 px-4 text-center">Pasillo</th>
                        <th className="py-3 px-4 text-center">Estado Picking</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {deliveries.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-12 px-6 text-center">
                            <div className="max-w-md mx-auto flex flex-col items-center justify-center text-slate-500">
                              <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mb-3 border border-amber-200">
                                <Package className="w-6 h-6" />
                              </div>
                              <h4 className="text-sm font-bold text-slate-800 mb-1">
                                Sin pedidos vinculados a este transporte
                              </h4>
                              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                                El transporte <strong className="font-mono text-slate-800">N° {transport.numeroTransporte}</strong> (Placa: <strong className="font-mono text-slate-800">{plateClean}</strong>) no tiene líneas de pedido en el reporte VL06 cargado actualmente.
                              </p>
                              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-[11px] text-left text-slate-600 w-full space-y-1.5 font-sans">
                                <div className="font-bold text-slate-700 flex items-center gap-1.5">
                                  <Sparkles className="w-3.5 h-3.5 text-blue-600" /> ¿Cómo cargar los artículos?
                                </div>
                                <p>
                                  1. Diríjase a la pestaña <strong className="text-blue-700">"Cargar SAP"</strong> en el menú lateral.
                                </p>
                                <p>
                                  2. Suba el archivo <strong className="text-slate-800">VL06</strong> que contenga las entregas asociadas al N° de transporte <strong className="font-mono text-blue-700">{transport.numeroTransporte}</strong> o a la placa <strong className="font-mono text-blue-700">{plateClean}</strong>.
                                </p>
                                <p>
                                  3. Presione <strong className="text-slate-800">"Procesar y Consolidar Datos"</strong> para que el sistema vincule automáticamente los productos y calcule el paletizado.
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : filteredSKUs.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="text-center py-8 text-slate-500">
                            No se encontraron artículos con los filtros seleccionados.
                          </td>
                        </tr>
                      ) : (
                        filteredSKUs.map((sku, index) => {
                          const aisleLetter = String.fromCharCode(65 + (sku.material.charCodeAt(sku.material.length - 1) % 5));
                          const aisleNumber = ((sku.material.charCodeAt(0) * 3) % 20 + 1).toString().padStart(2, '0');
                          const aisleCode = `PASILLO ${aisleLetter}-${aisleNumber}`;

                          return (
                            <tr 
                              key={sku.material} 
                              className={`hover:bg-slate-50/80 transition-colors ${
                                sku.isComplete ? 'bg-emerald-50/30' : ''
                              }`}
                            >
                              <td className="py-3 px-4 text-center font-mono font-medium text-slate-400">
                                {index + 1}
                              </td>
                              <td className="py-3 px-4">
                                <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                  {sku.material}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-slate-800">{sku.descripcion}</div>
                                <div className="text-[10px] text-slate-500">
                                  {sku.tipoEnvase} • {sku.cajasXPallet} cja/pal ({sku.unidadesXCaja} un/cja)
                                </div>
                              </td>
                              <td className="py-3 px-4 text-center bg-blue-50/30 font-mono">
                                <span className="font-bold text-blue-700 bg-blue-100/60 px-2 py-0.5 rounded text-xs">
                                  {sku.unidPAL} PAL
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center bg-slate-100/30 font-mono">
                                <span className="font-bold text-slate-800">
                                  {sku.uVenta} {sku.uVentaUM}
                                </span>
                                {sku.uBase > 0 && (
                                  <span className="text-[10px] text-slate-500 block">
                                    + {sku.uBase} {sku.uBaseUM}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right font-mono">
                                <span className="font-bold text-slate-900">
                                  {sku.totalUBase.toLocaleString()}
                                </span>{' '}
                                <span className="text-slate-400 font-normal">{sku.umb}</span>
                              </td>
                              <td className="py-3 px-4 text-right font-medium text-slate-700 font-mono">
                                {sku.totalPesoKg.toFixed(1)} kg
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded">
                                  {aisleCode}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center">
                                {sku.isComplete ? (
                                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    Listo
                                  </span>
                                ) : sku.pickedQuantity > 0 ? (
                                  <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                                    <Clock className="w-3 h-3 text-blue-600" />
                                    Parcial
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 text-[11px] font-medium px-2.5 py-0.5 rounded-full">
                                    Pendiente
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DETALLE DE ENTREGAS (VL06) */}
          {activeTab === 'deliveries' && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
                      <th className="py-3 px-4">Entrega (Pedido)</th>
                      <th className="py-3 px-4">Cliente / Destinatario</th>
                      <th className="py-3 px-4">Distrito / Ruta</th>
                      <th className="py-3 px-4">Material (SKU)</th>
                      <th className="py-3 px-4">Descripción</th>
                      <th className="py-3 px-4 text-right">Ctd. Entrega</th>
                      <th className="py-3 px-4 text-right">Cantidad en UMB</th>
                      <th className="py-3 px-4 text-right">Peso (KG)</th>
                      <th className="py-3 px-4">Lote</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {deliveries.map((del, idx) => (
                      <tr key={`${del.entrega}-${del.material}-${idx}`} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono font-bold text-blue-700">
                          {del.entrega}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{del.nombreDestinatario}</div>
                          <div className="text-[10px] text-slate-400 font-mono">Cod: {del.destinat}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{del.distrito}</div>
                          <div className="text-[10px] text-slate-400">{del.ruta}</div>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-700">
                          {del.material}
                        </td>
                        <td className="py-3 px-4 text-slate-800 font-medium">
                          {del.denominacion}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                          {del.ctdEntr} {del.um}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700 font-mono">
                          {del.cantidadEnUMB} {del.umb}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-slate-700 font-mono">
                          {del.pesoTotal} {del.un}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500">
                          {del.lote || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: PALLETIZING SUMMARY */}
          {activeTab === 'pallets' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                  <div className="text-xs font-bold uppercase text-slate-400">Total Pallets (PH)</div>
                  <div className="text-3xl font-black text-blue-700 mt-1 font-mono">
                    {summary.totalUnidPAL.toFixed(3)} <span className="text-sm font-normal text-slate-500">PAL</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Pallets completos según Cajas x Pallet del Maestro.</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                  <div className="text-xs font-bold uppercase text-slate-400">Total Cajas Sueltas</div>
                  <div className="text-3xl font-black text-slate-900 mt-1 font-mono">
                    {summary.totalUVenta.toFixed(3)} <span className="text-sm font-normal text-slate-500">CJA/PQT</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Picos que no completan un pallet entero.</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                  <div className="text-xs font-bold uppercase text-slate-400">Total Unidades Base</div>
                  <div className="text-3xl font-black text-emerald-700 mt-1 font-mono">
                    {summary.totalUBase.toLocaleString()} <span className="text-sm font-normal text-slate-500">UND</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Total unidades UMB multiplicadas por el maestro.</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                  <div className="text-xs font-bold uppercase text-slate-400">Peso Total Transporte</div>
                  <div className="text-3xl font-black text-slate-900 mt-1 font-mono">
                    {summary.totalWeightKg.toFixed(1)} <span className="text-sm font-normal text-slate-500">KG</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Capacidad cargada de la placa {plateClean}.</p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
                <h4 className="font-bold text-slate-900 text-sm mb-3">
                  Distribución de Carga por Familia / Línea de Producto
                </h4>
                <div className="space-y-2.5">
                  {distinctGroups.map((group) => {
                    const groupSKUs = consolidatedSKUs.filter((s) => s.grupo === group);
                    const groupUnits = groupSKUs.reduce((acc, curr) => acc + curr.totalUBase, 0);
                    const groupKg = groupSKUs.reduce((acc, curr) => acc + curr.totalPesoKg, 0);
                    const groupPallets = groupSKUs.reduce((acc, curr) => acc + curr.unidPAL, 0);
                    const groupUVenta = groupSKUs.reduce((acc, curr) => acc + curr.uVenta, 0);

                    return (
                      <div key={group} className="flex flex-wrap items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                        <div>
                          <div className="font-bold text-slate-800 text-xs sm:text-sm">{group}</div>
                          <div className="text-[11px] text-slate-500">
                            {groupSKUs.length} SKUs • {groupUnits.toLocaleString()} unidades UMB
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-xs font-medium font-mono">
                          {groupPallets > 0 && (
                            <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold border border-blue-200">
                              {groupPallets} PAL (PH)
                            </span>
                          )}
                          <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-bold">
                            {groupUVenta} CJA
                          </span>
                          <span className="text-slate-700 font-bold">
                            {groupKg.toFixed(1)} KG
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer - Hidden in Print */}
        <div className="bg-white border-t border-slate-200 px-6 py-3.5 flex items-center justify-between print:hidden">
          <div className="text-xs text-slate-500">
            Transporte SAP: <span className="font-mono font-bold text-slate-700">{transport.numeroTransporte}</span> • Placa: <span className="font-mono font-bold text-slate-900">{plateClean}</span>
          </div>

          <div className="flex items-center gap-2">
            {transport.status === 'PENDIENTE' && onStartPicking && (
              <button
                id="btn-modal-start-picking"
                onClick={() => {
                  onStartPicking(transport.id);
                  onClose();
                }}
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors shadow-2xs flex items-center gap-1.5"
              >
                <Clock className="w-4 h-4" />
                Iniciar Picking de esta Placa
              </button>
            )}

            {transport.status === 'EN_PROCESO' && onFinishPicking && (
              <button
                id="btn-modal-finish-picking"
                onClick={() => {
                  onFinishPicking(transport.id);
                  onClose();
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors shadow-2xs flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Finalizar Picking de esta Placa
              </button>
            )}

            <button
              onClick={onClose}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg transition-colors border border-slate-200"
            >
              Cerrar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
