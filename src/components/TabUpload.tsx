import React, { useState } from 'react';
import { 
  UploadCloud, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  ArrowRight, 
  Boxes, 
  Truck, 
  Package, 
  Sparkles, 
  Layers, 
  FileText,
  RefreshCw
} from 'lucide-react';
import { 
  parseExcelFile, 
  mapRawToVT11, 
  mapRawToVL06, 
  mapRawToMasterProducts, 
  downloadExcelTemplate 
} from '../utils/excelParser';
import { TransportVT11, DeliveryItemVL06, MasterProduct } from '../types/picking';

interface TabUploadProps {
  onDataLoaded: (
    newTransports: TransportVT11[],
    newDeliveries: DeliveryItemVL06[],
    newMasterProducts: MasterProduct[]
  ) => void;
  onResetToSampleData: () => void;
  currentTransportsCount: number;
  currentDeliveriesCount: number;
  currentMasterCount: number;
}

export const TabUpload: React.FC<TabUploadProps> = ({
  onDataLoaded,
  onResetToSampleData,
  currentTransportsCount,
  currentDeliveriesCount,
  currentMasterCount,
}) => {
  const [vt11File, setVt11File] = useState<File | null>(null);
  const [vl06File, setVl06File] = useState<File | null>(null);
  const [maestroFile, setMaestroFile] = useState<File | null>(null);

  const [vt11Data, setVt11Data] = useState<TransportVT11[] | null>(null);
  const [vl06Data, setVl06Data] = useState<DeliveryItemVL06[] | null>(null);
  const [maestroData, setMaestroData] = useState<MasterProduct[] | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Handle VT11 file change
  const handleVT11Upload = async (file: File) => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      setVt11File(file);
      const raw = await parseExcelFile(file);
      const mapped = mapRawToVT11(raw);
      setVt11Data(mapped);
    } catch (err: any) {
      setErrorMessage(`Error al leer archivo VT11: ${err?.message || 'Formato no válido'}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle VL06 file change
  const handleVL06Upload = async (file: File) => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      setVl06File(file);
      const raw = await parseExcelFile(file);
      const mapped = mapRawToVL06(raw);
      setVl06Data(mapped);
    } catch (err: any) {
      setErrorMessage(`Error al leer archivo VL06: ${err?.message || 'Formato no válido'}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Maestro file change
  const handleMaestroUpload = async (file: File) => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      setMaestroFile(file);
      const raw = await parseExcelFile(file);
      const mapped = mapRawToMasterProducts(raw);
      setMaestroData(mapped);
    } catch (err: any) {
      setErrorMessage(`Error al leer archivo Maestro: ${err?.message || 'Formato no válido'}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Process and Consolidate
  const handleProcessAndConsolidate = () => {
    if (!vt11Data && !vl06Data && !maestroData) {
      setErrorMessage('Por favor suba al menos uno de los reportes Excel para consolidar.');
      return;
    }

    onDataLoaded(
      vt11Data || [],
      vl06Data || [],
      maestroData || []
    );

    setSuccessMessage('¡Datos procesados y consolidados exitosamente en el sistema de picking!');
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] px-2.5 py-0.5 rounded font-bold uppercase tracking-wider">
              Módulo de Importación
            </span>
            <span className="text-xs text-slate-400">Archivos .xlsx, .xls o .csv</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1.5 flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-blue-600" />
            <span>Cargar Reportes SAP y Maestro de Artículos</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Cargue los reportes exportados de SAP: el sistema utiliza el <strong>N° de Transporte</strong> como llave central para consolidar los pedidos y productos (VL06) con su respectiva placa/camión (VT11) y calcular el paletizado con el Maestro de Artículos.
          </p>
        </div>

        {/* Action button */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-load-demo-sap"
            onClick={onResetToSampleData}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-2xs"
          >
            <Sparkles className="w-4 h-4 text-blue-300" />
            <span>Cargar Escenario Demo SAP</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* 3 Upload Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* CARD 1: VT11 */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 border border-blue-100">
                <Truck className="w-5 h-5" />
              </div>
              <button
                onClick={() => downloadExcelTemplate('VT11')}
                className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 hover:underline"
                title="Descargar formato VT11"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Plantilla</span>
              </button>
            </div>

            <h3 className="font-bold text-slate-900 text-base mt-3">
              1. Reporte VT11
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Grupos de pedidos por Placa de Transporte
            </p>

            {/* Headers Badge List */}
            <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-100 text-[10px] text-slate-600 space-y-1">
              <div className="font-bold text-slate-700">Cabeceras requeridas:</div>
              <div className="font-mono text-slate-500 line-clamp-2">
                N° de transporte, Identif.externa 1 (Placa), Nombre agente servicios transp., Creado el, Hora, Texto adicional 3
              </div>
            </div>

            {/* Status indicator */}
            <div className="mt-4">
              {vt11Data ? (
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="font-bold">{vt11File?.name}</div>
                    <div className="text-[10px]">{vt11Data.length} placas cargadas</div>
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-slate-400">
                  Actualmente: <strong className="text-slate-700 font-mono">{currentTransportsCount}</strong> placas activas
                </div>
              )}
            </div>
          </div>

          {/* Upload Drop Area */}
          <div className="mt-4">
            <label
              htmlFor="upload-vt11"
              className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl cursor-pointer bg-slate-50 hover:bg-blue-50/20 transition-all text-center"
            >
              <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
              <span className="text-xs font-bold text-slate-700">Seleccionar archivo VT11</span>
              <span className="text-[10px] text-slate-400 mt-0.5">.xlsx, .xls o .csv</span>
              <input
                id="upload-vt11"
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleVT11Upload(file);
                }}
              />
            </label>
          </div>
        </div>

        {/* CARD 2: VL06 */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 border border-blue-100">
                <Boxes className="w-5 h-5" />
              </div>
              <button
                onClick={() => downloadExcelTemplate('VL06')}
                className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 hover:underline"
                title="Descargar formato VL06"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Plantilla</span>
              </button>
            </div>

            <h3 className="font-bold text-slate-900 text-base mt-3">
              2. Reporte VL06
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Pedidos detallados por SKU y Entrega
            </p>

            {/* Headers Badge List */}
            <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-100 text-[10px] text-slate-600 space-y-1">
              <div className="font-bold text-slate-700">Cabeceras requeridas:</div>
              <div className="font-mono text-slate-500 line-clamp-2">
                Entrega, Transporte, Destinat., Nombre destinatario, Material, Denominación, Ctd.entr., Peso total, Distrito, Lote
              </div>
            </div>

            {/* Status indicator */}
            <div className="mt-4">
              {vl06Data ? (
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="font-bold">{vl06File?.name}</div>
                    <div className="text-[10px]">{vl06Data.length} líneas de pedido cargadas</div>
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-slate-400">
                  Actualmente: <strong className="text-slate-700 font-mono">{currentDeliveriesCount}</strong> entregas activas
                </div>
              )}
            </div>
          </div>

          {/* Upload Drop Area */}
          <div className="mt-4">
            <label
              htmlFor="upload-vl06"
              className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl cursor-pointer bg-slate-50 hover:bg-blue-50/20 transition-all text-center"
            >
              <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
              <span className="text-xs font-bold text-slate-700">Seleccionar archivo VL06</span>
              <span className="text-[10px] text-slate-400 mt-0.5">.xlsx, .xls o .csv</span>
              <input
                id="upload-vl06"
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleVL06Upload(file);
                }}
              />
            </label>
          </div>
        </div>

        {/* CARD 3: MAESTRO DE ARTÍCULOS */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 border border-blue-100">
                <Layers className="w-5 h-5" />
              </div>
              <button
                onClick={() => downloadExcelTemplate('MAESTRO')}
                className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 hover:underline"
                title="Descargar formato Maestro"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Plantilla</span>
              </button>
            </div>

            <h3 className="font-bold text-slate-900 text-base mt-3">
              3. Maestro de Artículos
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Datos maestros de SKU y equivalencias
            </p>

            {/* Headers Badge List */}
            <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-100 text-[10px] text-slate-600 space-y-1">
              <div className="font-bold text-slate-700">Cabeceras requeridas:</div>
              <div className="font-mono text-slate-500 line-clamp-2">
                Material, Descripción SKU, UMB, Unidades x Caja, Tbl cama, Tbl nivel, Cajas x Pallet, UMB x Pallet, Linea, Grupo
              </div>
            </div>

            {/* Status indicator */}
            <div className="mt-4">
              {maestroData ? (
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="font-bold">{maestroFile?.name}</div>
                    <div className="text-[10px]">{maestroData.length} productos maestros cargados</div>
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-slate-400">
                  Actualmente: <strong className="text-slate-700 font-mono">{currentMasterCount}</strong> artículos en maestro
                </div>
              )}
            </div>
          </div>

          {/* Upload Drop Area */}
          <div className="mt-4">
            <label
              htmlFor="upload-maestro"
              className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl cursor-pointer bg-slate-50 hover:bg-blue-50/20 transition-all text-center"
            >
              <UploadCloud className="w-6 h-6 text-slate-400 mb-1" />
              <span className="text-xs font-bold text-slate-700">Seleccionar Maestro Artículos</span>
              <span className="text-[10px] text-slate-400 mt-0.5">.xlsx, .xls o .csv</span>
              <input
                id="upload-maestro"
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleMaestroUpload(file);
                }}
              />
            </label>
          </div>
        </div>

      </div>

      {/* Linkage Verification Preview when files are loaded */}
      {(vt11Data || vl06Data) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>Diagnóstico de Vinculación VT11 ↔ VL06</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs mb-4">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-slate-500 block text-[11px]">Placas / Transportes (VT11):</span>
              <strong className="text-base text-slate-900 font-mono">
                {vt11Data ? `${vt11Data.length} cargados` : `${currentTransportsCount} existentes`}
              </strong>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-slate-500 block text-[11px]">Líneas de Pedido (VL06):</span>
              <strong className="text-base text-slate-900 font-mono">
                {vl06Data ? `${vl06Data.length} cargadas` : `${currentDeliveriesCount} existentes`}
              </strong>
            </div>
            <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-200">
              <span className="text-blue-700 block text-[11px] font-semibold">Regla de Cruce:</span>
              <span className="text-slate-700 text-[11px]">
                Cruce automático por <strong className="text-blue-900">N° Transporte SAP</strong> o <strong className="text-blue-900">Placa</strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Process & Consolidate Action Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-2xs border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-400" />
            <span>Consolidación Automática de Picking</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            El sistema relacionará cada N° de transporte con sus entregas correspondientes y calculará las equivalencias en pallets, cajas y unidades base.
          </p>
        </div>

        <button
          id="btn-process-and-consolidate"
          onClick={handleProcessAndConsolidate}
          disabled={!vt11Data && !vl06Data && !maestroData}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all shadow-2xs ${
            vt11Data || vl06Data || maestroData
              ? 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <span>Procesar y Consolidar Datos</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};
