import React, { useState, useRef, useEffect } from 'react';
import { 
  Truck, 
  Search, 
  Filter, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Boxes, 
  UserCheck, 
  Layers, 
  Calendar, 
  FileSpreadsheet, 
  Eye, 
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  SlidersHorizontal,
  LayoutGrid,
  Table as TableIcon,
  Package,
  MapPin,
  UserPlus,
  ChevronDown,
  User as UserIcon,
  Check,
  X
} from 'lucide-react';
import { 
  TransportVT11, 
  DeliveryItemVL06, 
  MasterProduct, 
  User, 
  TransportPickingSummary 
} from '../types/picking';
import { consolidateTransportPicking, exportPickingSheetToExcel, getTransportPlate, formatQuantity } from '../utils/excelParser';
import { PickingDetailModal } from './PickingDetailModal';

// Interactive Searchable Picker Dropdown Component
interface SearchablePickerDropdownProps {
  currentPickerId?: string;
  currentPickerName?: string;
  users: User[];
  onSelectPicker: (pickerId: string, pickerName: string) => void;
  compact?: boolean;
}

const SearchablePickerDropdown: React.FC<SearchablePickerDropdownProps> = ({
  currentPickerId,
  currentPickerName,
  users,
  onSelectPicker,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Filter pickers and users
  const assignableUsers = users.filter((u) => u.active);
  const filteredUsers = assignableUsers.filter((u) => {
    const term = search.toLowerCase();
    return (
      u.name.toLowerCase().includes(term) ||
      u.username.toLowerCase().includes(term) ||
      (u.cargoTitle && u.cargoTitle.toLowerCase().includes(term))
    );
  });

  return (
    <div 
      className="relative inline-block text-left w-full" 
      ref={dropdownRef} 
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
          currentPickerId
            ? 'bg-blue-50/90 text-blue-900 border-blue-200 hover:bg-blue-100 hover:border-blue-300'
            : 'bg-amber-50/80 text-amber-900 border-amber-200 hover:bg-amber-100 hover:border-amber-300'
        } ${compact ? 'text-[11px] py-1' : ''}`}
        title="Asignar o cambiar picker / validador responsable"
      >
        <div className="flex items-center gap-1.5 truncate">
          <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0 ${
            currentPickerId ? 'bg-blue-600' : 'bg-amber-500'
          }`}>
            {currentPickerName ? currentPickerName.charAt(0).toUpperCase() : '?'}
          </div>
          <span className="truncate font-medium">
            {currentPickerName ? currentPickerName : '⚠️ Sin Asignar'}
          </span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Popover Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-1 w-64 max-w-[90vw] bg-white rounded-xl shadow-xl border border-slate-200 z-50 py-1.5 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          
          {/* Search Box */}
          <div className="p-2 border-b border-slate-100 bg-slate-50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                placeholder="Buscar picker o usuario..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-7 pr-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* User List */}
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-50 text-xs">
            {/* Option: Unassign */}
            <button
              type="button"
              onClick={() => {
                onSelectPicker('', '');
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-slate-100 transition-colors ${
                !currentPickerId ? 'bg-blue-50 font-bold text-blue-800' : 'text-slate-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-[10px]">
                  ∅
                </div>
                <span>Sin Asignar (Pendiente)</span>
              </div>
              {!currentPickerId && <Check className="w-4 h-4 text-blue-600" />}
            </button>

            {/* List users */}
            {filteredUsers.length === 0 ? (
              <div className="p-3 text-center text-slate-400 text-xs">
                No se encontraron usuarios
              </div>
            ) : (
              filteredUsers.map((u) => {
                const isSelected = currentPickerId === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      onSelectPicker(u.id, u.name);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-slate-50 transition-colors ${
                      isSelected ? 'bg-blue-50/80 font-bold text-blue-900' : 'text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 ${
                        u.role === 'ADMIN' ? 'bg-indigo-600' : 'bg-blue-600'
                      }`}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="truncate">
                        <div className="truncate font-semibold">{u.name}</div>
                        <div className="text-[10px] text-slate-400 font-normal truncate">
                          {u.cargoTitle || (u.role === 'ADMIN' ? 'Coordinador' : 'Picker')}
                        </div>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0 ml-2" />}
                  </button>
                );
              })
            )}
          </div>

          <div className="p-2 border-t border-slate-100 bg-slate-50 text-[10px] text-slate-400 text-center">
            {assignableUsers.length} usuarios registrados en DoMove
          </div>
        </div>
      )}
    </div>
  );
};

interface TabVT11Props {
  transports: TransportVT11[];
  deliveries: DeliveryItemVL06[];
  masterProductsMap: Map<string, MasterProduct>;
  users: User[];
  onAssignPicker: (transportId: string, pickerId: string, pickerName: string) => void;
  onStartPicking: (transportId: string) => void;
  onFinishPicking: (transportId: string) => void;
  currentUser: User;
  onNavigateToUpload: () => void;
}

export const TabVT11: React.FC<TabVT11Props> = ({
  transports,
  deliveries,
  masterProductsMap,
  users,
  onAssignPicker,
  onStartPicking,
  onFinishPicking,
  currentUser,
  onNavigateToUpload,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [pickerFilter, setPickerFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'split' | 'table'>('split');
  const [selectedTransportId, setSelectedTransportId] = useState<string | null>(
    transports.length > 0 ? transports[0].id : null
  );
  const [selectedTransportForModalId, setSelectedTransportForModalId] = useState<string | null>(null);

  // Compute summary for all transports
  const transportSummaries: TransportPickingSummary[] = transports.map((tr) =>
    consolidateTransportPicking(tr, deliveries, masterProductsMap)
  );

  // Dynamically resolve the modal's summary to always have live consolidated data
  const activeModalSummary = selectedTransportForModalId
    ? transportSummaries.find((s) => s.transport.id === selectedTransportForModalId) || null
    : null;

  // Filter summaries
  const filteredSummaries = transportSummaries.filter((s) => {
    const term = searchTerm.toLowerCase();
    const plate = getTransportPlate(s.transport).toLowerCase();
    const matchesSearch =
      plate.includes(term) ||
      s.transport.identifExterna1.toLowerCase().includes(term) ||
      s.transport.numeroTransporte.toLowerCase().includes(term) ||
      (s.transport.conductor && s.transport.conductor.toLowerCase().includes(term)) ||
      (s.transport.nombreAgente && s.transport.nombreAgente.toLowerCase().includes(term)) ||
      (s.transport.textoAdicional3 && s.transport.textoAdicional3.toLowerCase().includes(term)) ||
      (s.transport.assignedPickerName && s.transport.assignedPickerName.toLowerCase().includes(term));

    const matchesStatus = statusFilter === 'ALL' || s.transport.status === statusFilter;
    const matchesPicker =
      pickerFilter === 'ALL' ||
      (pickerFilter === 'UNASSIGNED' && !s.transport.assignedPickerId) ||
      s.transport.assignedPickerId === pickerFilter;

    return matchesSearch && matchesStatus && matchesPicker;
  });

  // Active selected summary for the split view
  const activeSelectedSummary = 
    filteredSummaries.find((s) => s.transport.id === selectedTransportId) ||
    filteredSummaries[0] ||
    transportSummaries[0];

  // Calculate global metrics
  const totalTransports = transports.length;
  const totalDeliveries = Array.from(new Set(deliveries.map((d) => d.entrega))).length;
  const totalWeightKg = transportSummaries.reduce((acc, curr) => acc + curr.totalWeightKg, 0);
  const totalPallets = transportSummaries.reduce((acc, curr) => acc + curr.totalPalletsCalculated, 0);
  const totalCompleted = transports.filter((t) => t.status === 'FINALIZADO').length;
  const totalInProgress = transports.filter((t) => t.status === 'EN_PROCESO').length;
  const totalPending = transports.filter((t) => t.status === 'PENDIENTE').length;

  return (
    <div className="space-y-6">
      {/* Top Banner / KPIs (Geometric Balance Theme) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {/* KPI 1 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3.5">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600 border border-blue-100 shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Placas / VT11
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              {totalTransports}
            </div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3.5">
          <div className="p-3 bg-slate-100 rounded-xl text-slate-700 border border-slate-200 shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Pedidos (VL06)
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              {totalDeliveries}
            </div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3.5">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-700 border border-blue-100 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Pallets Consolidados
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              {totalPallets} <span className="text-xs text-slate-400 font-normal">pal</span>
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3.5">
          <div className="p-3 bg-slate-100 rounded-xl text-slate-700 border border-slate-200 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Peso de Carga
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
              {(totalWeightKg / 1000).toFixed(2)} <span className="text-xs text-slate-400 font-normal">Ton</span>
            </div>
          </div>
        </div>

        {/* KPI 5 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3.5 col-span-2 lg:col-span-1">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 border border-emerald-100 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Estado Picking
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold mt-0.5">
              <span className="text-emerald-600">{totalCompleted} listos</span>
              <span className="text-slate-300">•</span>
              <span className="text-blue-600">{totalInProgress} proc</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">{totalPending} pend</span>
            </div>
          </div>
        </div>
      </div>

      {/* Controls & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por placa, transporte, ruta o cliente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors"
          />
        </div>

        {/* Filters and View Mode Switch */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs rounded-lg px-3 py-2 font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Todos los Estados</option>
            <option value="PENDIENTE">⏳ Pendientes</option>
            <option value="EN_PROCESO">🔄 En Proceso</option>
            <option value="FINALIZADO">✅ Finalizados</option>
          </select>

          {/* Picker Filter */}
          <select
            value={pickerFilter}
            onChange={(e) => setPickerFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs rounded-lg px-3 py-2 font-medium text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Todos los Pickers</option>
            <option value="UNASSIGNED">⚠️ Sin Asignar</option>
            {users
              .filter((u) => u.role === 'PICKER')
              .map((u) => (
                <option key={u.id} value={u.id}>
                  📦 {u.name}
                </option>
              ))}
          </select>

          {/* View Mode Toggle Buttons */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setViewMode('split')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                viewMode === 'split'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Vista Geométrica Dividida"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Consolidado</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                viewMode === 'table'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Vista de Tabla Completa"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tabla Directorio</span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW MODE 1: GEOMETRIC BALANCE SPLIT WORKSPACE */}
      {viewMode === 'split' && (
        <section className="grid grid-cols-12 gap-6">
          {/* Left Column: Grupos por Placa (col-span-4) */}
          <div className="col-span-12 lg:col-span-4 flex flex-col space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                Grupos por Placa
              </h2>
              <span className="text-xs text-slate-400 font-mono">
                {filteredSummaries.length} Placas Activas
              </span>
            </div>

            {/* List of Placa Cards */}
            <div className="space-y-3 max-h-[700px] overflow-y-auto pr-1">
              {filteredSummaries.length === 0 ? (
                <div className="p-6 bg-white rounded-xl border border-slate-200 text-center text-slate-500">
                  <p className="text-xs">No hay placas que coincidan con la búsqueda.</p>
                </div>
              ) : (
                filteredSummaries.map((summary) => {
                  const { transport } = summary;
                  const isSelected = activeSelectedSummary?.transport.id === transport.id;
                  const progressPct =
                    transport.status === 'FINALIZADO'
                      ? 100
                      : transport.status === 'EN_PROCESO'
                      ? 50
                      : 0;

                  return (
                    <div
                      key={transport.id}
                      onClick={() => setSelectedTransportId(transport.id)}
                      className={`p-4 rounded-xl transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-lg ring-4 ring-blue-100 border-blue-600 scale-[1.01]'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-blue-300 hover:shadow-2xs'
                      }`}
                    >
                      {/* Top Header: Placa & SAP Code & Status */}
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] uppercase font-bold tracking-wider opacity-80">
                              PLACA
                            </span>
                            <span className="font-bold text-lg font-mono tracking-tight">
                              {getTransportPlate(transport)}
                            </span>
                          </div>
                          {transport.conductor && (
                            <span className={`text-[10px] block truncate max-w-[180px] ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                              Chofer: {transport.conductor}
                            </span>
                          )}
                          {transport.identifExterna2 && (
                            <span className={`text-[10px] font-mono block ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                              Carreta: {transport.identifExterna2}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <span 
                            className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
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
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                            isSelected ? 'bg-blue-700/80 text-blue-100' : 'bg-slate-100 text-slate-700'
                          }`}>
                            SAP TR: {transport.numeroTransporte}
                          </span>
                        </div>
                      </div>

                      {/* Transport info */}
                      <p className={`text-xs mb-2.5 line-clamp-1 ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                        {summary.distinctDeliveriesCount} Pedidos • {summary.totalSKUsCount} SKUs • {summary.totalPalletsCalculated} Pallets ({summary.totalBoxesCalculated} Cjas)
                      </p>

                      {/* Progress bar */}
                      <div className={`h-1.5 w-full rounded-full overflow-hidden mb-3 ${isSelected ? 'bg-blue-800' : 'bg-slate-100'}`}>
                        <div
                          className={`h-full transition-all duration-300 ${
                            isSelected ? 'bg-blue-300' : 'bg-blue-500'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      {/* Searchable Picker Assignment Dropdown right on card */}
                      <div className="pt-2 border-t border-slate-100/20" onClick={(e) => e.stopPropagation()}>
                        <div className={`text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center justify-between ${
                          isSelected ? 'text-blue-100' : 'text-slate-400'
                        }`}>
                          <span>Picker Asignado:</span>
                          <span className="text-[9px] font-normal lowercase">(clic para cambiar)</span>
                        </div>
                        <SearchablePickerDropdown
                          currentPickerId={transport.assignedPickerId}
                          currentPickerName={transport.assignedPickerName}
                          users={users}
                          onSelectPicker={(pId, pName) => onAssignPicker(transport.id, pId, pName)}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Detalle de Consolidación (col-span-8) */}
          <div className="col-span-12 lg:col-span-8 bg-white border border-slate-200 rounded-2xl flex flex-col shadow-2xs overflow-hidden">
            {activeSelectedSummary ? (
              <>
                {/* Header of Detail */}
                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded uppercase tracking-wider">
                        Ruta: {activeSelectedSummary.transport.textoAdicional3 || 'General'}
                      </span>
                      <span className="text-xs text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded font-mono font-bold">
                        SAP TR: {activeSelectedSummary.transport.numeroTransporte}
                      </span>
                      {activeSelectedSummary.transport.signatura && (
                        <span className="text-xs text-slate-500 font-mono">
                          Signatura: {activeSelectedSummary.transport.signatura}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mt-1.5 flex items-center gap-2">
                      <span>Consolidado de Carga Placa:</span>
                      <span className="font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {getTransportPlate(activeSelectedSummary.transport)}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeSelectedSummary.distinctDeliveriesCount} entregas VL06 consolidadas • {activeSelectedSummary.totalSKUsCount} artículos a preparar • {activeSelectedSummary.totalPalletsCalculated} pallets totales.
                      {activeSelectedSummary.transport.conductor && ` • Chofer: ${activeSelectedSummary.transport.conductor}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
                    {/* Picker assignment in header */}
                    <div className="min-w-[180px] max-w-[220px]">
                      <SearchablePickerDropdown
                        currentPickerId={activeSelectedSummary.transport.assignedPickerId}
                        currentPickerName={activeSelectedSummary.transport.assignedPickerName}
                        users={users}
                        onSelectPicker={(pId, pName) => onAssignPicker(activeSelectedSummary.transport.id, pId, pName)}
                        compact
                      />
                    </div>

                    {/* Full Detail Modal Trigger */}
                    <button
                      onClick={() => setSelectedTransportForModalId(activeSelectedSummary.transport.id)}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-colors flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>Ver Ficha</span>
                    </button>

                    {/* Export Excel Button */}
                    <button
                      onClick={() => exportPickingSheetToExcel(activeSelectedSummary)}
                      className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 transition-colors flex items-center gap-1.5"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel</span>
                    </button>

                    {/* Action button based on state */}
                    {activeSelectedSummary.transport.status === 'PENDIENTE' ? (
                      <button
                        onClick={() => onStartPicking(activeSelectedSummary.transport.id)}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-2xs flex items-center gap-1.5 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Iniciar Picking</span>
                      </button>
                    ) : activeSelectedSummary.transport.status === 'EN_PROCESO' ? (
                      <button
                        onClick={() => onFinishPicking(activeSelectedSummary.transport.id)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-2xs flex items-center gap-1.5 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Finalizar Picking</span>
                      </button>
                    ) : (
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Despacho Listo</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Consolidated Items Table */}
                <div className="flex-1 overflow-auto max-h-[520px]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          SKU / Artículo
                        </th>
                        <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">
                          Cant. Total
                        </th>
                        <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">
                          Desglose Palletizado
                        </th>
                        <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">
                          Pedidos
                        </th>
                        <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Ubicación
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {activeSelectedSummary.consolidatedSKUs.map((sku, idx) => {
                        // Generate deterministic warehouse aisle based on SKU hash
                        const aisleLetter = String.fromCharCode(65 + (sku.material.charCodeAt(sku.material.length - 1) % 5));
                        const aisleNumber = ((sku.material.charCodeAt(0) * 3) % 20 + 1).toString().padStart(2, '0');
                        const aisleCode = `PASILLO ${aisleLetter}-${aisleNumber}`;

                        return (
                          <tr key={sku.material} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-6 py-3.5">
                              <div className="text-sm font-bold text-slate-800 font-mono">
                                {sku.material}
                              </div>
                              <div className="text-xs text-slate-500 font-normal">
                                {sku.descripcion}
                              </div>
                            </td>

                            <td className="px-6 py-3.5 text-center">
                              <div className="font-mono text-sm font-bold text-slate-900">
                                {formatQuantity(sku.totalCantidadUMB)} <span className="text-[10px] font-normal text-slate-400">{sku.umb}</span>
                              </div>
                            </td>

                            <td className="px-6 py-3.5 text-center">
                              <div className="font-medium text-slate-700">
                                <span className="font-bold text-blue-700">{sku.calculatedPallets}</span> pal •{' '}
                                <span className="font-bold text-slate-800">{sku.calculatedBoxes}</span> cjs
                                {sku.calculatedLooseUnits > 0 && ` • ${formatQuantity(sku.calculatedLooseUnits)} und`}
                              </div>
                            </td>

                            <td className="px-6 py-3.5 text-center text-xs text-slate-600 font-mono">
                              {sku.entregasInvolucradas.slice(0, 3).join(', ')}
                              {sku.entregasInvolucradas.length > 3 && ` +${sku.entregasInvolucradas.length - 3}`}
                            </td>

                            <td className="px-6 py-3.5">
                              <span className="px-2 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded">
                                {aisleCode}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Footer of Detail */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                      Sincronizado con Maestro de Artículos SAP
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 font-mono font-medium">
                    ID Consolidado: #{activeSelectedSummary.transport.id}
                  </div>
                </div>
              </>
            ) : (
              <div className="p-12 text-center text-slate-500">
                <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="font-bold text-slate-700">Seleccione una placa para ver el consolidado</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* VIEW MODE 2: FULL TABLE DIRECTORY */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3.5 px-4">Placa / Signatura</th>
                  <th className="py-3.5 px-4">N° Transporte SAP</th>
                  <th className="py-3.5 px-4">Transportista & Ruta</th>
                  <th className="py-3.5 px-4 text-center">Entregas (VL06)</th>
                  <th className="py-3.5 px-4 text-center">SKUs Consolidados</th>
                  <th className="py-3.5 px-4 text-center">Volumen / Pallets</th>
                  <th className="py-3.5 px-4 min-w-[180px]">Picker / Validador Asignado</th>
                  <th className="py-3.5 px-4 text-center">Estado</th>
                  <th className="py-3.5 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredSummaries.map((summary) => {
                  const { transport } = summary;
                  return (
                    <tr
                      key={transport.id}
                      onClick={() => setSelectedTransportForModalId(transport.id)}
                      className="hover:bg-blue-50/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded text-xs inline-block">
                          {getTransportPlate(transport)}
                        </div>
                        {transport.conductor && (
                          <div className="text-[10px] text-slate-500 font-sans mt-0.5 truncate max-w-[160px]">
                            Chofer: {transport.conductor}
                          </div>
                        )}
                        {transport.identifExterna2 && (
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            Carreta: {transport.identifExterna2}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {transport.numeroTransporte}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 truncate max-w-[200px]">
                          {transport.nombreAgente || 'TRANSPORTISTA'}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          {transport.textoAdicional3 || 'Ruta estándar'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="bg-slate-100 text-slate-800 font-bold px-2.5 py-0.5 rounded-full border border-slate-200 text-[11px]">
                          {summary.distinctDeliveriesCount} pedidos
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="font-bold text-slate-900">
                          {summary.totalSKUsCount} SKUs
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {summary.totalUnitsCount.toLocaleString()} unid.
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="font-bold text-blue-700 font-mono">
                          {summary.totalPalletsCalculated} Pallets
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {summary.totalBoxesCalculated} cajas • {(summary.totalWeightKg / 1000).toFixed(2)} Tn
                        </div>
                      </td>
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <SearchablePickerDropdown
                          currentPickerId={transport.assignedPickerId}
                          currentPickerName={transport.assignedPickerName}
                          users={users}
                          onSelectPicker={(pId, pName) => onAssignPicker(transport.id, pId, pName)}
                          compact
                        />
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {transport.status === 'FINALIZADO' ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Finalizado
                          </span>
                        ) : transport.status === 'EN_PROCESO' ? (
                          <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-900 font-bold px-2.5 py-0.5 rounded-full text-[11px]">
                            <Clock className="w-3.5 h-3.5 text-blue-700 animate-spin" />
                            En Proceso
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 font-medium px-2.5 py-0.5 rounded-full text-[11px]">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          id={`btn-open-detail-${transport.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTransportForModalId(transport.id);
                          }}
                          className="inline-flex items-center gap-1 bg-slate-900 hover:bg-blue-600 text-white font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors shadow-2xs"
                        >
                          <span>Ver Ficha</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal for detailed view */}
      {activeModalSummary && (
        <PickingDetailModal
          summary={activeModalSummary}
          onClose={() => setSelectedTransportForModalId(null)}
          users={users}
          onAssignPicker={(trId, pickerId, pickerName) => {
            onAssignPicker(trId, pickerId, pickerName);
          }}
          currentUser={currentUser}
          onStartPicking={onStartPicking}
          onFinishPicking={onFinishPicking}
        />
      )}
    </div>
  );
};
