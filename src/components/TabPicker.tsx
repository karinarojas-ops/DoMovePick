import React, { useState, useMemo } from 'react';
import { 
  PackageCheck, 
  Truck, 
  CheckCircle2, 
  Clock, 
  Play, 
  Search, 
  Check, 
  ArrowRight, 
  FileSpreadsheet, 
  Layers, 
  Boxes, 
  AlertCircle,
  Sparkles,
  MapPin,
  Barcode,
  Package,
  ChevronDown,
  ChevronUp,
  FileText,
  Building2,
  CheckCheck,
  ShoppingBag,
  ListOrdered,
  Eye,
  Filter
} from 'lucide-react';
import { 
  TransportVT11, 
  DeliveryItemVL06, 
  MasterProduct, 
  User 
} from '../types/picking';
import { consolidateTransportPicking, matchesTransport, exportPickingSheetToExcel, getTransportPlate, formatQuantity } from '../utils/excelParser';
import { PickingDetailModal } from './PickingDetailModal';

interface TabPickerProps {
  transports: TransportVT11[];
  deliveries: DeliveryItemVL06[];
  masterProductsMap: Map<string, MasterProduct>;
  currentUser: User;
  users?: User[];
  onAssignPicker?: (transportId: string, pickerId: string, pickerName: string) => void;
  onStartPicking: (transportId: string) => void;
  onFinishPicking: (transportId: string) => void;
  onUpdatePickedSKUQuantity: (
    transportId: string,
    material: string,
    newPickedQty: number,
    isComplete: boolean
  ) => void;
  onToggleDeliveryItem?: (deliveryId: string) => void;
  onToggleDeliveryOrder?: (entregaNumber: string, transportId: string, markComplete: boolean) => void;
}

export const TabPicker: React.FC<TabPickerProps> = ({
  transports,
  deliveries,
  masterProductsMap,
  currentUser,
  users = [],
  onAssignPicker,
  onStartPicking,
  onFinishPicking,
  onUpdatePickedSKUQuantity,
  onToggleDeliveryItem,
  onToggleDeliveryOrder,
}) => {
  const isPicker = currentUser.role === 'PICKER';
  const [showAllForAdmin, setShowAllForAdmin] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [celebrationModal, setCelebrationModal] = useState<string | null>(null);

  // View Mode: Consolidated per Placa vs Breakdown by Order/Entrega
  const [viewMode, setViewMode] = useState<'consolidated' | 'by_order'>('by_order');
  
  // Expanded orders accordion state (set of entrega IDs)
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});

  // Detail Modal popup state
  const [inspectModalTransportId, setInspectModalTransportId] = useState<string | null>(null);

  // Filter transports for this user
  const myTransports = useMemo(() => {
    if (isPicker) {
      return transports.filter((t) => t.assignedPickerId === currentUser.id);
    }
    if (showAllForAdmin) {
      return transports;
    }
    return transports.filter((t) => t.assignedPickerId === currentUser.id || !t.assignedPickerId);
  }, [transports, currentUser, isPicker, showAllForAdmin]);

  // Consolidate summaries for each transport
  const mySummaries = useMemo(() => {
    return myTransports.map((t) => {
      const summary = consolidateTransportPicking(t, deliveries, masterProductsMap);
      return {
        ...summary,
        deliveriesCount: summary.deliveries.length,
      };
    });
  }, [myTransports, deliveries, masterProductsMap]);

  // Currently active selected transport in the workbench
  const [activeTransportId, setActiveTransportId] = useState<string | null>(null);

  // Keep activeTransportId synced
  const activeSummary = useMemo(() => {
    if (activeTransportId) {
      const found = mySummaries.find((s) => s.transport.id === activeTransportId);
      if (found) return found;
    }
    return mySummaries[0] || null;
  }, [mySummaries, activeTransportId]);

  // Filtered list of summaries on left
  const filteredSummaries = useMemo(() => {
    if (filterStatus === 'ALL') return mySummaries;
    return mySummaries.filter((s) => s.transport.status === filterStatus);
  }, [mySummaries, filterStatus]);

  // Detailed deliveries grouped by Pedido / Entrega for the active transport
  const ordersForActiveTransport = useMemo(() => {
    if (!activeSummary) return [];
    const transportDeliveries = deliveries.filter((d) => matchesTransport(d.transporte, activeSummary.transport));
    
    // Group by entrega
    const orderMap = new Map<string, {
      entrega: string;
      nombreDestinatario: string;
      destinat: string;
      distrito: string;
      ruta: string;
      alm: string;
      ce: string;
      items: DeliveryItemVL06[];
      totalQuantity: number;
      pickedQuantity: number;
      totalWeight: number;
      isComplete: boolean;
      hasStarted: boolean;
    }>();

    for (const item of transportDeliveries) {
      const key = item.entrega || 'SIN_ENTREGA';
      if (!orderMap.has(key)) {
        orderMap.set(key, {
          entrega: key,
          nombreDestinatario: item.nombreDestinatario || 'CLIENTE SAP',
          destinat: item.destinat || '',
          distrito: item.distrito || '',
          ruta: item.ruta || '',
          alm: item.alm || '',
          ce: item.ce || '',
          items: [],
          totalQuantity: 0,
          pickedQuantity: 0,
          totalWeight: 0,
          isComplete: false,
          hasStarted: false,
        });
      }

      const rec = orderMap.get(key)!;
      rec.items.push(item);
      const req = item.cantidadEnUMB || item.ctdEntr || 0;
      const picked = item.pickedQuantity || (item.isPicked ? req : 0);
      rec.totalQuantity += req;
      rec.pickedQuantity += picked;
      rec.totalWeight += item.pesoTotal || 0;
    }

    return Array.from(orderMap.values()).map((order) => {
      const isComplete = order.items.length > 0 && order.items.every((it) => it.isPicked || (it.pickedQuantity && it.pickedQuantity >= (it.cantidadEnUMB || it.ctdEntr || 0)));
      const hasStarted = order.items.some((it) => it.isPicked || (it.pickedQuantity && it.pickedQuantity > 0));
      return {
        ...order,
        isComplete,
        hasStarted,
      };
    });
  }, [activeSummary, deliveries]);

  // Filtered consolidated SKUs for active transport
  const filteredConsolidatedSKUs = useMemo(() => {
    if (!activeSummary) return [];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return activeSummary.consolidatedSKUs;

    return activeSummary.consolidatedSKUs.filter(
      (sku) =>
        sku.material.toLowerCase().includes(query) ||
        sku.descripcion.toLowerCase().includes(query) ||
        sku.grupo.toLowerCase().includes(query) ||
        sku.linea.toLowerCase().includes(query)
    );
  }, [activeSummary, searchQuery]);

  // Filtered orders for active transport
  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return ordersForActiveTransport;

    return ordersForActiveTransport.filter((order) => {
      const matchesEntrega = order.entrega.toLowerCase().includes(query);
      const matchesClient = order.nombreDestinatario.toLowerCase().includes(query);
      const matchesDistrito = order.distrito.toLowerCase().includes(query);
      const matchesItem = order.items.some(
        (it) => it.material.toLowerCase().includes(query) || it.denominacion.toLowerCase().includes(query)
      );
      return matchesEntrega || matchesClient || matchesDistrito || matchesItem;
    });
  }, [ordersForActiveTransport, searchQuery]);

  // Toggle single order accordion
  const toggleOrderAccordion = (entrega: string) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [entrega]: prev[entrega] === undefined ? false : !prev[entrega],
    }));
  };

  const expandAllOrders = () => {
    const allExp: Record<string, boolean> = {};
    ordersForActiveTransport.forEach((o) => {
      allExp[o.entrega] = true;
    });
    setExpandedOrders(allExp);
  };

  const collapseAllOrders = () => {
    const allCol: Record<string, boolean> = {};
    ordersForActiveTransport.forEach((o) => {
      allCol[o.entrega] = false;
    });
    setExpandedOrders(allCol);
  };

  const handleFinishWithCelebration = (transportId: string) => {
    onFinishPicking(transportId);
    const tr = transports.find((t) => t.id === transportId);
    if (tr) {
      setCelebrationModal(tr.identifExterna1 || tr.signatura || tr.numeroTransporte);
    }
  };

  // Full summary object for modal inspection
  const inspectSummary = useMemo(() => {
    if (!inspectModalTransportId) return null;
    const targetTransport = transports.find((t) => t.id === inspectModalTransportId);
    if (!targetTransport) return null;
    return consolidateTransportPicking(targetTransport, deliveries, masterProductsMap);
  }, [inspectModalTransportId, transports, deliveries, masterProductsMap]);

  return (
    <div className="space-y-6">
      {/* Top Banner: Operator Overview */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-xl text-white shadow-md shadow-blue-500/30 shrink-0">
              {currentUser.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black text-white tracking-tight">
                  Hola, {currentUser.name}
                </h2>
                <span className="bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[10px] px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider">
                  {currentUser.cargoTitle || (currentUser.role === 'PICKER' ? 'Operario Picker' : 'Coordinador')}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {isPicker
                  ? 'Terminal de recolección física: puedes consultar y validar tus productos por Pedido individual o por Carga de Placa.'
                  : 'Modo Coordinación: Visualización en tiempo real del progreso de picking por Placa y por Pedido.'}
              </p>
            </div>
          </div>

          {/* Metrics Pill Grid */}
          <div className="flex items-center gap-2.5">
            <div className="bg-slate-800/90 border border-slate-700/60 px-3.5 py-2 rounded-xl text-center min-w-[80px]">
              <div className="text-lg font-bold text-blue-400 font-mono">
                {myTransports.filter((t) => t.status === 'EN_PROCESO').length}
              </div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">En Proceso</div>
            </div>

            <div className="bg-slate-800/90 border border-slate-700/60 px-3.5 py-2 rounded-xl text-center min-w-[80px]">
              <div className="text-lg font-bold text-slate-300 font-mono">
                {myTransports.filter((t) => t.status === 'PENDIENTE').length}
              </div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Pendientes</div>
            </div>

            <div className="bg-slate-800/90 border border-slate-700/60 px-3.5 py-2 rounded-xl text-center min-w-[80px]">
              <div className="text-lg font-bold text-emerald-400 font-mono">
                {myTransports.filter((t) => t.status === 'FINALIZADO').length}
              </div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Completados</div>
            </div>
          </div>
        </div>

        {/* Supervisor toggle */}
        {!isPicker && (
          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Usted está en sesión de Coordinación / Supervisión.</span>
            <label className="flex items-center gap-2 cursor-pointer font-medium text-blue-300">
              <input
                type="checkbox"
                checked={showAllForAdmin}
                onChange={(e) => setShowAllForAdmin(e.target.checked)}
                className="rounded text-blue-500 focus:ring-blue-400"
              />
              <span>Ver todas las placas de la flota ({transports.length})</span>
            </label>
          </div>
        )}
      </div>

      {/* Main Grid: Left Column (Placas List) | Right Column (Active Interactive Picking Workbench) */}
      {mySummaries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-md mx-auto shadow-2xs">
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-blue-100">
            <PackageCheck className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            No tienes pedidos ni placas asignadas en este momento
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            {isPicker
              ? 'El coordinador de operaciones aún no te ha asignado ningún transporte o pedido. Una vez asignado, aparecerá automáticamente aquí para tu validación física.'
              : 'No hay transportes asignados a este usuario. Puedes asignar placas desde la pestaña Control VT11 o activar la opción "Ver todas las placas".'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Assigned Placas List (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold text-slate-600 uppercase tracking-widest flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-blue-600" />
                <span>Placas Asignadas ({filteredSummaries.length})</span>
              </h3>

              {/* Status Filter Buttons */}
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold text-slate-600">
                <button
                  onClick={() => setFilterStatus('ALL')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    filterStatus === 'ALL' ? 'bg-white text-slate-900 shadow-2xs font-bold' : ''
                  }`}
                >
                  Todas
                </button>
                <button
                  onClick={() => setFilterStatus('PENDIENTE')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    filterStatus === 'PENDIENTE' ? 'bg-white text-slate-900 shadow-2xs font-bold' : ''
                  }`}
                >
                  Pend.
                </button>
                <button
                  onClick={() => setFilterStatus('EN_PROCESO')}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    filterStatus === 'EN_PROCESO' ? 'bg-white text-slate-900 shadow-2xs font-bold' : ''
                  }`}
                >
                  Proc.
                </button>
              </div>
            </div>

            {/* List of Placa Cards */}
            <div className="space-y-3 max-h-[780px] overflow-y-auto pr-1">
              {filteredSummaries.map((summary) => {
                const { transport } = summary;
                const isSelected = activeSummary?.transport.id === transport.id;
                const placaDisplay = getTransportPlate(transport);

                return (
                  <div
                    key={transport.id}
                    onClick={() => setActiveTransportId(transport.id)}
                    className={`p-4 rounded-xl transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-lg ring-4 ring-blue-100'
                        : 'bg-white border border-slate-200 text-slate-800 hover:border-blue-300 hover:shadow-2xs'
                    }`}
                  >
                    {/* Header with Placa and SAP TR */}
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`font-mono font-black text-lg tracking-wider px-2 py-0.5 rounded ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-900 border border-slate-200'
                          }`}>
                            {placaDisplay}
                          </span>
                        </div>
                        {transport.conductor && (
                          <div className={`text-[10px] mt-0.5 truncate max-w-[170px] ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                            Chofer: {transport.conductor}
                          </div>
                        )}
                        <div className={`font-mono text-[11px] font-semibold mt-1 ${isSelected ? 'text-blue-200' : 'text-blue-600'}`}>
                          SAP TR: {transport.numeroTransporte}
                        </div>
                      </div>

                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : transport.status === 'FINALIZADO'
                            ? 'bg-emerald-100 text-emerald-800'
                            : transport.status === 'EN_PROCESO'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {transport.status}
                      </span>
                    </div>

                    {/* Stats */}
                    <div className={`text-xs mb-3 flex items-center gap-2 flex-wrap ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                      <span className="font-bold">{summary.distinctDeliveriesCount} Pedidos</span>
                      <span>•</span>
                      <span>{summary.totalSKUsCount} SKUs</span>
                      <span>•</span>
                      <span>{summary.totalPalletsCalculated} Pallets</span>
                    </div>

                    {/* Progress Bar */}
                    <div className={`h-1.5 w-full rounded-full overflow-hidden mb-3 ${isSelected ? 'bg-blue-800' : 'bg-slate-100'}`}>
                      <div
                        className={`h-full transition-all duration-300 ${
                          isSelected ? 'bg-blue-300' : 'bg-blue-600'
                        }`}
                        style={{ width: `${summary.progressPercentage}%` }}
                      />
                    </div>

                    {/* Card Action */}
                    <div onClick={(e) => e.stopPropagation()}>
                      {transport.status === 'PENDIENTE' && (
                        <button
                          id={`btn-start-picking-${transport.id}`}
                          onClick={() => onStartPicking(transport.id)}
                          className={`w-full font-bold text-xs py-2 px-3 rounded-lg shadow-2xs flex items-center justify-center gap-1.5 transition-colors ${
                            isSelected
                              ? 'bg-white text-blue-700 hover:bg-blue-50'
                              : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Iniciar Picking</span>
                        </button>
                      )}

                      {transport.status === 'EN_PROCESO' && (
                        <button
                          id={`btn-finish-picking-${transport.id}`}
                          onClick={() => handleFinishWithCelebration(transport.id)}
                          className={`w-full font-bold text-xs py-2 px-3 rounded-lg shadow-2xs flex items-center justify-center gap-1.5 transition-colors ${
                            isSelected
                              ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Finalizar Picking</span>
                        </button>
                      )}

                      {transport.status === 'FINALIZADO' && (
                        <div className={`w-full text-[11px] font-bold py-1.5 text-center rounded-lg ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          ✓ Picking Completado ({transport.pickingDurationMinutes || 45} min)
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Active Interactive Picking Workbench (8 cols) */}
          <div className="lg:col-span-8">
            {activeSummary ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
                
                {/* Workbench Top Bar */}
                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded uppercase tracking-wider">
                        Ruta: {activeSummary.transport.textoAdicional3 || 'General'}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        SAP TR: #{activeSummary.transport.numeroTransporte}
                      </span>
                    </div>
                    
                    <h3 className="font-bold text-slate-900 text-2xl mt-1.5 flex items-center gap-2">
                      <span className="text-slate-500 font-medium text-lg">Placa:</span>
                      <span className="font-mono font-black text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
                        {getTransportPlate(activeSummary.transport)}
                      </span>
                    </h3>

                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-700">{activeSummary.distinctDeliveriesCount} Pedidos</span>
                      <span>•</span>
                      <span>{activeSummary.totalSKUsCount} SKUs Únicos</span>
                      <span>•</span>
                      <span>{activeSummary.totalBoxesCalculated} Cajas</span>
                      <span>•</span>
                      <span>{activeSummary.totalPalletsCalculated} Pallets</span>
                      <span>•</span>
                      <span>{activeSummary.totalWeightKg.toFixed(1)} Kg</span>
                      {activeSummary.transport.conductor && (
                        <>
                          <span>•</span>
                          <span className="font-semibold text-slate-700">Chofer: {activeSummary.transport.conductor}</span>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Actions (View Sheet / Excel / Start / Finish) */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* View Full Sheet Modal Button */}
                    <button
                      onClick={() => setInspectModalTransportId(activeSummary.transport.id)}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 border border-slate-200"
                      title="Ver Ficha Técnica y Hoja de Picking"
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-600" />
                      <span className="hidden sm:inline">Ver Ficha</span>
                    </button>

                    {/* Export Excel */}
                    <button
                      onClick={() => {
                        const fullSum = consolidateTransportPicking(activeSummary.transport, deliveries, masterProductsMap);
                        exportPickingSheetToExcel(fullSum);
                      }}
                      className="p-2 sm:px-3 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 border border-slate-200"
                      title="Descargar Hoja Excel"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="hidden sm:inline">Excel</span>
                    </button>

                    {activeSummary.transport.status === 'PENDIENTE' && (
                      <button
                        id="btn-active-start-picking"
                        onClick={() => onStartPicking(activeSummary.transport.id)}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Iniciar Picking</span>
                      </button>
                    )}

                    {activeSummary.transport.status === 'EN_PROCESO' && (
                      <button
                        id="btn-active-finish-picking"
                        onClick={() => handleFinishWithCelebration(activeSummary.transport.id)}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-2xs flex items-center gap-1.5 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Finalizar Picking</span>
                      </button>
                    )}

                    {activeSummary.transport.status === 'FINALIZADO' && (
                      <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Completado</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* VIEW MODE SELECTOR (Consolidado por Placa vs Desglose por Pedido) */}
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex bg-slate-200/80 p-1 rounded-xl gap-1 w-full sm:w-auto">
                    <button
                      onClick={() => setViewMode('by_order')}
                      className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                        viewMode === 'by_order'
                          ? 'bg-white text-blue-700 shadow-2xs font-extrabold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Por Pedido / Entrega ({ordersForActiveTransport.length})</span>
                    </button>

                    <button
                      onClick={() => setViewMode('consolidated')}
                      className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                        viewMode === 'consolidated'
                          ? 'bg-white text-blue-700 shadow-2xs font-extrabold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Consolidado por Placa ({activeSummary.totalSKUsCount} SKUs)</span>
                    </button>
                  </div>

                  {/* Progress Bar Meter */}
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="text-right hidden md:block">
                      <div className="text-[10px] text-slate-400 uppercase font-bold">Progreso Total</div>
                      <div className="text-xs font-bold text-slate-700">
                        {activeSummary.totalPickedSKUsCount} / {activeSummary.totalSKUsCount} SKUs
                      </div>
                    </div>
                    <div className="w-28 sm:w-36 bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-blue-600 h-full rounded-full transition-all duration-300"
                        style={{ width: `${activeSummary.progressPercentage}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs font-black text-blue-700">
                      {activeSummary.progressPercentage}%
                    </span>
                  </div>
                </div>

                {/* Search & Action Bar */}
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white">
                  <div className="relative flex-1 w-full">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder={
                        viewMode === 'by_order'
                          ? 'Buscar por N° Entrega, cliente, SKU o descripción...'
                          : 'Filtrar por código SKU, denominación o grupo...'
                      }
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  {viewMode === 'by_order' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={expandAllOrders}
                        className="text-[11px] font-semibold text-slate-600 hover:text-blue-600 px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                      >
                        Expandir Todos
                      </button>
                      <button
                        onClick={collapseAllOrders}
                        className="text-[11px] font-semibold text-slate-600 hover:text-blue-600 px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                      >
                        Colapsar Todos
                      </button>
                    </div>
                  )}
                </div>

                {/* WORKBENCH CONTENT BODY */}
                <div className="overflow-y-auto max-h-[560px] p-4 bg-slate-50 space-y-4">
                  
                  {/* ========================================================= */}
                  {/* OPTION 1: DETALLE POR PEDIDO / ENTREGA (VL06)             */}
                  {/* ========================================================= */}
                  {viewMode === 'by_order' && (
                    <div className="space-y-4">
                      {filteredOrders.length === 0 ? (
                        <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-500 text-xs">
                          No se encontraron pedidos con el criterio de búsqueda "{searchQuery}".
                        </div>
                      ) : (
                        filteredOrders.map((order, orderIndex) => {
                          const isExpanded = expandedOrders[order.entrega] !== false; // Default expanded
                          const completedItemsCount = order.items.filter(
                            (it) => it.isPicked || (it.pickedQuantity && it.pickedQuantity >= (it.cantidadEnUMB || it.ctdEntr || 0))
                          ).length;
                          const totalItemsCount = order.items.length;
                          const isOrderDone = totalItemsCount > 0 && completedItemsCount === totalItemsCount;

                          return (
                            <div
                              key={order.entrega}
                              className={`bg-white rounded-xl border transition-all shadow-2xs overflow-hidden ${
                                isOrderDone
                                  ? 'border-emerald-300 ring-1 ring-emerald-100'
                                  : order.hasStarted
                                  ? 'border-blue-300'
                                  : 'border-slate-200'
                              }`}
                            >
                              {/* Order Card Header */}
                              <div
                                onClick={() => toggleOrderAccordion(order.entrega)}
                                className={`p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer select-none transition-colors ${
                                  isOrderDone
                                    ? 'bg-emerald-50/40 hover:bg-emerald-50/70'
                                    : 'bg-white hover:bg-slate-50'
                                }`}
                              >
                                <div className="space-y-1 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono font-bold text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded">
                                      Entrega #{order.entrega}
                                    </span>
                                    {order.destinat && (
                                      <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                        Cod: {order.destinat}
                                      </span>
                                    )}
                                    {order.distrito && (
                                      <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                                        <MapPin className="w-3 h-3 text-slate-400" />
                                        {order.distrito}
                                      </span>
                                    )}
                                  </div>

                                  <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                                    <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                                    <span>{order.nombreDestinatario}</span>
                                  </div>

                                  <div className="text-[11px] text-slate-500 flex items-center gap-3 flex-wrap">
                                    <span>{totalItemsCount} productos</span>
                                    <span>•</span>
                                    <span>{order.totalQuantity} UMB</span>
                                    <span>•</span>
                                    <span>{order.totalWeight.toFixed(1)} Kg</span>
                                    {order.alm && <span>• Alm: {order.alm}</span>}
                                  </div>
                                </div>

                                {/* Order Status & Action */}
                                <div className="flex items-center gap-3 self-end sm:self-center" onClick={(e) => e.stopPropagation()}>
                                  <div className="text-right">
                                    <div className="text-[10px] text-slate-400 font-bold uppercase">Estado</div>
                                    <div className="text-xs font-mono font-bold">
                                      {isOrderDone ? (
                                        <span className="text-emerald-600 flex items-center gap-1">
                                          <CheckCircle2 className="w-3.5 h-3.5" /> Completo
                                        </span>
                                      ) : (
                                        <span className="text-slate-700">
                                          {completedItemsCount}/{totalItemsCount} Listos
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Toggle Order Complete */}
                                  {onToggleDeliveryOrder && (
                                    <button
                                      onClick={() =>
                                        onToggleDeliveryOrder(
                                          order.entrega,
                                          activeSummary.transport.id,
                                          !isOrderDone
                                        )
                                      }
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                                        isOrderDone
                                          ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300'
                                          : 'bg-slate-900 hover:bg-blue-600 text-white shadow-2xs'
                                      }`}
                                      title={isOrderDone ? 'Desmarcar pedido' : 'Marcar todo el pedido como listo'}
                                    >
                                      <CheckCheck className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">
                                        {isOrderDone ? 'Listo ✓' : 'Marcar Pedido'}
                                      </span>
                                    </button>
                                  )}

                                  <div
                                    onClick={() => toggleOrderAccordion(order.entrega)}
                                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                                  >
                                    {isExpanded ? (
                                      <ChevronUp className="w-4 h-4" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4" />
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Expanded Products list for this Order */}
                              {isExpanded && (
                                <div className="border-t border-slate-100 bg-slate-50/50 divide-y divide-slate-100 p-3 space-y-2">
                                  {order.items.map((item, itIndex) => {
                                    const req = item.cantidadEnUMB || item.ctdEntr || 0;
                                    const picked = item.pickedQuantity || (item.isPicked ? req : 0);
                                    const isItemDone = item.isPicked || picked >= req;

                                    // Location determinism
                                    const aisleLetter = String.fromCharCode(65 + (item.material.charCodeAt(item.material.length - 1) % 5));
                                    const aisleNumber = ((item.material.charCodeAt(0) * 3) % 20 + 1).toString().padStart(2, '0');
                                    const aisleCode = `PASILLO ${aisleLetter}-${aisleNumber}`;

                                    return (
                                      <div
                                        key={item.id || `${item.entrega}-${item.material}-${itIndex}`}
                                        className={`p-3 rounded-lg border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                                          isItemDone
                                            ? 'bg-emerald-50/50 border-emerald-200'
                                            : 'bg-white border-slate-200 hover:border-slate-300'
                                        }`}
                                      >
                                        <div className="space-y-0.5 flex-1">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-mono font-bold text-slate-800 text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                              {item.material}
                                            </span>
                                            <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded">
                                              {aisleCode}
                                            </span>
                                            {item.lote && (
                                              <span className="text-[10px] text-slate-500 font-mono">
                                                Lote: {item.lote}
                                              </span>
                                            )}
                                          </div>

                                          <div className="font-semibold text-slate-900 text-xs">
                                            {item.denominacion}
                                          </div>
                                        </div>

                                        {/* Qty & Item Check */}
                                        <div className="flex items-center gap-4 self-end sm:self-center">
                                          <div className="text-right">
                                            <div className="font-mono text-xs font-black text-slate-900">
                                              <span className={isItemDone ? 'text-emerald-600' : 'text-slate-900'}>
                                                {picked}
                                              </span>{' '}
                                              / {req} {item.umb || 'UND'}
                                            </div>
                                            {item.pesoTotal && (
                                              <div className="text-[10px] text-slate-400 font-mono">
                                                {item.pesoTotal.toFixed(1)} kg
                                              </div>
                                            )}
                                          </div>

                                          <button
                                            id={`btn-item-check-${item.id}`}
                                            onClick={() => {
                                              if (onToggleDeliveryItem) {
                                                onToggleDeliveryItem(item.id);
                                              } else {
                                                onUpdatePickedSKUQuantity(
                                                  activeSummary.transport.id,
                                                  item.material,
                                                  isItemDone ? 0 : req,
                                                  !isItemDone
                                                );
                                              }
                                            }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-2xs ${
                                              isItemDone
                                                ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                                                : 'bg-slate-900 hover:bg-blue-600 text-white'
                                            }`}
                                          >
                                            <Check className="w-3.5 h-3.5" />
                                            <span>{isItemDone ? 'Listo' : 'Marcar'}</span>
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* OPTION 2: VISTA CONSOLIDADA POR PLACA (SKUS TOTALES)      */}
                  {/* ========================================================= */}
                  {viewMode === 'consolidated' && (
                    <div className="space-y-3">
                      {filteredConsolidatedSKUs.length === 0 ? (
                        <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-500 text-xs">
                          No se encontraron artículos con el criterio "{searchQuery}".
                        </div>
                      ) : (
                        filteredConsolidatedSKUs.map((sku) => {
                          const isComplete = sku.isComplete;
                          const isPartiallyPicked = sku.pickedQuantity > 0 && !isComplete;

                          // Location deterministic aisle
                          const aisleLetter = String.fromCharCode(65 + (sku.material.charCodeAt(sku.material.length - 1) % 5));
                          const aisleNumber = ((sku.material.charCodeAt(0) * 3) % 20 + 1).toString().padStart(2, '0');
                          const aisleCode = `PASILLO ${aisleLetter}-${aisleNumber}`;

                          return (
                            <div
                              key={sku.material}
                              className={`p-4 rounded-xl border transition-all ${
                                isComplete
                                  ? 'bg-emerald-50/50 border-emerald-200'
                                  : isPartiallyPicked
                                  ? 'bg-blue-50/40 border-blue-200'
                                  : 'bg-white border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                {/* SKU info */}
                                <div className="space-y-1 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono font-bold text-slate-800 text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                      {sku.material}
                                    </span>
                                    <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded">
                                      {aisleCode}
                                    </span>
                                    <span className="text-xs text-slate-500">
                                      {sku.grupo}
                                    </span>
                                    {sku.entregasInvolucradas.length > 1 && (
                                      <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded font-semibold">
                                        En {sku.entregasInvolucradas.length} Pedidos
                                      </span>
                                    )}
                                  </div>

                                  <h4 className="font-bold text-slate-900 text-sm">
                                    {sku.descripcion}
                                  </h4>

                                  <div className="text-xs text-slate-600 flex items-center gap-2 flex-wrap mt-1.5">
                                    {sku.unidPAL > 0 && (
                                      <span className="bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded font-mono font-bold">
                                        📦 {sku.unidPAL} Pallet(s) completos ({sku.unidPAL * sku.cajasXPallet} {sku.uVentaUM})
                                      </span>
                                    )}
                                    {sku.picoUVenta > 0 && (
                                      <span className="bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded font-mono font-bold">
                                        ⚡ Pico: {sku.picoUVenta} {sku.uVentaUM} sueltas
                                      </span>
                                    )}
                                    {sku.picoUBase > 0 && (
                                      <span className="bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded font-mono font-bold">
                                        🔹 {sku.picoUBase} {sku.uBaseUM} sueltas
                                      </span>
                                    )}
                                    <span className="bg-slate-100 text-slate-800 border border-slate-200 px-2 py-0.5 rounded font-mono font-bold">
                                      Total: {sku.totalUVenta} {sku.uVentaUM}
                                    </span>
                                  </div>
                                </div>

                                {/* Qty & Action */}
                                <div className="flex items-center gap-4 self-end md:self-center">
                                  <div className="text-right">
                                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                      Total Cajas / Packs
                                    </div>
                                    <div className="font-mono text-sm font-black text-slate-900">
                                      <span className={isComplete ? 'text-emerald-600' : 'text-slate-900'}>
                                        {isComplete ? sku.totalUVenta : 0}
                                      </span>{' '}
                                      / {sku.totalUVenta} {sku.uVentaUM}
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      ({sku.totalCantidadUMB.toLocaleString()} {sku.umb})
                                    </div>
                                  </div>

                                  <button
                                    id={`btn-complete-sku-${sku.material}`}
                                    disabled={activeSummary.transport.status === 'FINALIZADO'}
                                    onClick={() => {
                                      if (isComplete) {
                                        onUpdatePickedSKUQuantity(activeSummary.transport.id, sku.material, 0, false);
                                      } else {
                                        onUpdatePickedSKUQuantity(
                                          activeSummary.transport.id,
                                          sku.material,
                                          sku.totalCantidadUMB,
                                          true
                                        );
                                      }
                                    }}
                                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                                      isComplete
                                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                                        : 'bg-slate-900 hover:bg-blue-600 text-white'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>{isComplete ? 'Listo ✓' : 'Marcar'}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                </div>

                {/* Footer of workbench */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap justify-between items-center text-xs text-slate-500">
                  <span>
                    Operario Responsable:{' '}
                    <strong className="text-slate-800">
                      {activeSummary.transport.assignedPickerName || currentUser.name}
                    </strong>
                  </span>
                  <span className="font-mono text-slate-400">ID #{activeSummary.transport.id}</span>
                </div>

              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
                Selecciona una placa del panel izquierdo para ver sus pedidos y checklist.
              </div>
            )}
          </div>

        </div>
      )}

      {/* Celebration Modal when finishing */}
      {celebrationModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-xl border border-slate-200">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-100">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              ¡Picking Finalizado con Éxito!
            </h3>
            <p className="text-xs text-slate-500">
              Se ha completado la recolección para la placa <strong className="text-slate-900 font-mono">{celebrationModal}</strong> y el transporte está listo para el despacho.
            </p>
            <button
              onClick={() => setCelebrationModal(null)}
              className="w-full bg-slate-900 hover:bg-blue-600 text-white py-2.5 rounded-xl text-xs font-bold transition-colors shadow-2xs"
            >
              Aceptar y Continuar
            </button>
          </div>
        </div>
      )}

      {/* Technical Detail Sheet Modal (PickingDetailModal) */}
      {inspectSummary && (
        <PickingDetailModal
          summary={inspectSummary}
          onClose={() => setInspectModalTransportId(null)}
          users={users}
          currentUser={currentUser}
          onAssignPicker={onAssignPicker || (() => {})}
          onStartPicking={onStartPicking}
          onFinishPicking={onFinishPicking}
        />
      )}

    </div>
  );
};
