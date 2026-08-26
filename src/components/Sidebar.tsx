import React from 'react';
import { 
  Truck, 
  PackageCheck, 
  UploadCloud, 
  Users, 
  Boxes, 
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  X,
  LogOut
} from 'lucide-react';
import { User, TransportVT11, DeliveryItemVL06, MasterProduct } from '../types/picking';

interface SidebarProps {
  activeTab: 'vt11' | 'picker' | 'upload' | 'users';
  setActiveTab: (tab: 'vt11' | 'picker' | 'upload' | 'users') => void;
  currentUser: User;
  pendingPickerAssignmentsCount: number;
  transportsCount: number;
  deliveriesCount: number;
  masterCount: number;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  onOpenProfileModal?: () => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  pendingPickerAssignmentsCount,
  transportsCount,
  deliveriesCount,
  masterCount,
  mobileOpen,
  setMobileOpen,
  onOpenProfileModal,
  onLogout,
}) => {
  const isPicker = currentUser.role === 'PICKER';

  // For PICKER users: ONLY show 'Mi Picking' tab. Hide VT11, Excel Reports, and Users.
  const navItems = isPicker
    ? [
        {
          id: 'picker' as const,
          label: 'Mi Picking (Operario)',
          shortLabel: 'Mi Picking',
          icon: PackageCheck,
          badge: pendingPickerAssignmentsCount > 0 ? `${pendingPickerAssignmentsCount} Asignados` : undefined,
          badgeColor: 'bg-emerald-500 text-white',
        },
      ]
    : [
        {
          id: 'vt11' as const,
          label: 'Control de Picking (VT11)',
          shortLabel: 'Control VT11',
          icon: Truck,
          badge: `${transportsCount} Placas`,
        },
        {
          id: 'picker' as const,
          label: 'Mi Picking (Operario)',
          shortLabel: 'Mi Picking',
          icon: PackageCheck,
          badge: pendingPickerAssignmentsCount > 0 ? `${pendingPickerAssignmentsCount} Asignados` : undefined,
          badgeColor: 'bg-emerald-500 text-white',
        },
        {
          id: 'upload' as const,
          label: 'Reportes Excel (SAP)',
          shortLabel: 'Reportes Excel',
          icon: FileSpreadsheet,
        },
        {
          id: 'users' as const,
          label: 'Usuarios & Accesos',
          shortLabel: 'Usuarios',
          icon: Users,
        },
      ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/70 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside 
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-200 flex flex-col justify-between shrink-0 border-r border-slate-800/90 transform transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col flex-1">
          {/* Brand Logo & Header - DoMove */}
          <div className="p-6 mb-2 flex items-center justify-between border-b border-slate-800/60">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center font-black text-white shadow-md shadow-blue-500/30 text-lg tracking-tighter">
                DM
              </div>
              <div>
                <span className="text-xl font-black tracking-tight text-white flex items-center gap-1">
                  Do<span className="text-blue-400">Move</span>
                </span>
                <span className="text-[10px] block text-slate-400 uppercase tracking-widest font-semibold">
                  Picking Logistics
                </span>
              </div>
            </div>
            {/* Close button for mobile */}
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 space-y-1.5 mt-2">
            <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Navegación Principal
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  id={`nav-link-${item.id}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-white/10 text-white font-semibold shadow-inner ring-1 ring-white/15'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-blue-400' : 'text-slate-400 opacity-80'}`} />
                    <span className="tracking-tight">{item.label}</span>
                  </div>

                  {item.badge && (
                    <span 
                      className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                        item.badgeColor || (isActive ? 'bg-blue-500/30 text-blue-300' : 'bg-slate-800 text-slate-400')
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card & Status Widget in Footer */}
        <div className="p-3 space-y-2">
          {/* User Profile Card */}
          <div className="p-3 bg-slate-800/90 border border-slate-700/60 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                {currentUser.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-bold text-white truncate">
                  {currentUser.name}
                </div>
                <div className="text-[10px] text-blue-300 font-semibold truncate">
                  {currentUser.cargoTitle || (currentUser.role === 'ADMIN' ? 'Coordinador' : 'Picker')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {onOpenProfileModal && (
                <button
                  onClick={onOpenProfileModal}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg text-xs transition-colors shrink-0"
                  title="Editar mis datos"
                >
                  <span className="text-[10px] bg-slate-700 hover:bg-blue-600 px-2 py-1 rounded text-white font-semibold">
                    Editar
                  </span>
                </button>
              )}

              {onLogout && (
                <button
                  onClick={onLogout}
                  className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/20 rounded-lg text-xs transition-colors"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* SAP Status count */}
          <div className="px-3 py-2 bg-slate-900/60 border border-slate-800 rounded-xl text-[11px] text-slate-400 flex justify-between items-center">
            <span>SAP: {transportsCount} Placas / {deliveriesCount} Entregas</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        </div>
      </aside>
    </>
  );
};
