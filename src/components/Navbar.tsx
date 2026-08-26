import React from 'react';
import { 
  Menu,
  ShieldCheck, 
  UserCheck, 
  Sparkles, 
  RefreshCw,
  ChevronDown,
  LogOut
} from 'lucide-react';
import { User } from '../types/picking';

interface NavbarProps {
  activeTab: 'vt11' | 'picker' | 'upload' | 'users';
  currentUser: User;
  users: User[];
  onSwitchUser: (userId: string) => void;
  onResetToSampleData: () => void;
  onToggleMobileSidebar: () => void;
  onOpenProfileModal?: () => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  currentUser,
  users,
  onSwitchUser,
  onResetToSampleData,
  onToggleMobileSidebar,
  onOpenProfileModal,
  onLogout,
}) => {
  const getHeaderInfo = () => {
    switch (activeTab) {
      case 'vt11':
        return {
          title: 'Consolidado de Picking (VT11)',
          badge: 'Procesamiento Automático',
          badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
        };
      case 'picker':
        return {
          title: 'Operación de Picking (Mi Picking)',
          badge: 'Checklist Operativo',
          badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
      case 'upload':
        return {
          title: 'Reportes SAP y Maestro de Artículos',
          badge: 'Módulo de Importación',
          badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        };
      case 'users':
        return {
          title: 'Usuarios y Restricciones de Perfiles',
          badge: 'Control de Roles',
          badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
        };
    }
  };

  const headerInfo = getHeaderInfo();

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0 z-20">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          onClick={onToggleMobileSidebar}
          className="p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
            {headerInfo.title}
          </h1>
          <span className={`hidden sm:inline-block px-2.5 py-0.5 text-[10px] font-bold rounded uppercase tracking-wide border ${headerInfo.badgeColor}`}>
            {headerInfo.badge}
          </span>
        </div>
      </div>

      {/* Right: Actions & User Session Switcher */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Reset / Sync button */}
        <button
          id="btn-sync-demo-data"
          onClick={onResetToSampleData}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg border border-slate-200 transition-colors shadow-2xs"
          title="Sincronizar datos con escenario SAP demo"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span className="hidden sm:inline">Sincronizar SAP</span>
        </button>

        {/* User Session Quick Switcher */}
        <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-1">
          <button 
            onClick={onOpenProfileModal}
            className="flex items-center gap-2 pl-1.5 pr-2 hover:bg-slate-200/60 rounded transition-colors text-left"
            title="Haga clic para ver o editar sus datos de usuario"
          >
            <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-2xs ${
              currentUser.role === 'ADMIN' ? 'bg-blue-600' : 'bg-slate-800'
            }`}>
              {currentUser.name.charAt(0)}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-xs font-bold text-slate-900 leading-tight">
                {currentUser.name}
              </div>
              <div className="text-[10px] font-semibold text-blue-600 uppercase tracking-wide leading-none">
                {currentUser.cargoTitle || (currentUser.role === 'ADMIN' ? 'Coordinador' : 'Picker')}
              </div>
            </div>
          </button>

          <div className="relative border-l border-slate-200 pl-1 ml-1">
            <select
              id="user-session-select"
              aria-label="Cambiar usuario activo"
              value={currentUser.id}
              onChange={(e) => onSwitchUser(e.target.value)}
              className="bg-white text-xs font-semibold text-slate-700 border border-slate-300 rounded py-1 pl-2 pr-6 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 cursor-pointer appearance-none shadow-2xs"
            >
              <optgroup label="Coordinadores / Admins">
                {users
                  .filter((u) => u.role === 'ADMIN')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      👑 {u.name} ({u.cargoTitle || 'Coordinador'})
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Operarios Pickers / Validadores">
                {users
                  .filter((u) => u.role === 'PICKER')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      📦 {p.name} ({p.cargoTitle || 'Picker'})
                    </option>
                  ))}
              </optgroup>
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 absolute right-1.5 top-2 pointer-events-none" />
          </div>

          {onLogout && (
            <button
              onClick={onLogout}
              id="btn-navbar-logout"
              className="p-1.5 ml-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-200"
              title="Cerrar sesión e ingresar con otra cuenta"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
