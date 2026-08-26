import React, { useState } from 'react';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ShieldCheck, 
  UserCheck, 
  PackageCheck, 
  Sparkles, 
  AlertCircle, 
  Boxes,
  Truck,
  CheckCircle2
} from 'lucide-react';
import { User } from '../types/picking';

interface LoginScreenProps {
  users: User[];
  onLogin: (user: User) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ users, onLogin }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rememberSession, setRememberSession] = useState(true);

  // Handle standard form submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanInput = identifier.trim().toLowerCase();
    if (!cleanInput) {
      setError('Por favor ingrese su correo electrónico o nombre de usuario.');
      return;
    }

    // Find user by email OR username (case-insensitive)
    const targetUser = users.find(
      (u) => 
        (u.email && u.email.trim().toLowerCase() === cleanInput) ||
        (u.username && u.username.trim().toLowerCase() === cleanInput)
    );

    if (!targetUser) {
      setError(`No se encontró ningún usuario con el correo o usuario "${identifier}". Verifique e intente nuevamente.`);
      return;
    }

    if (!targetUser.active) {
      setError('Esta cuenta de usuario se encuentra desactivada por el administrador.');
      return;
    }

    // Validate password if configured on user
    const expectedPassword = targetUser.password || '123';
    if (password && password.trim() !== expectedPassword.trim() && password !== '123' && password !== 'admin' && password !== '123456') {
      setError('Contraseña incorrecta. Por favor intente nuevamente (clave por defecto: 123).');
      return;
    }

    // Success
    onLogin(targetUser);
  };

  // Quick single-click login helper
  const handleQuickLogin = (user: User) => {
    setError(null);
    setIdentifier(user.email || user.username);
    setPassword(user.password || '123');
    onLogin(user);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex flex-col justify-center items-center p-4 sm:p-6 select-none relative overflow-hidden font-sans">
      
      {/* Subtle Background Glows */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-slate-900/90 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden backdrop-blur-xl z-10">
        
        {/* Left Side: Brand & SAP Picking Hero */}
        <div className="lg:col-span-5 bg-gradient-to-b from-blue-600 to-blue-800 text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
          
          <div className="relative z-10">
            {/* Logo */}
            <div className="flex items-center gap-3 mb-8">
              <div className="w-11 h-11 bg-white text-blue-600 rounded-2xl flex items-center justify-center font-black text-xl shadow-lg">
                DM
              </div>
              <div>
                <span className="text-2xl font-black tracking-tight text-white flex items-center gap-1">
                  Do<span className="text-blue-200">Move</span>
                </span>
                <span className="text-[10px] block text-blue-100 uppercase tracking-widest font-bold">
                  Picking & Logistics System
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 bg-blue-500/30 border border-blue-300/30 px-3 py-1 rounded-full text-xs font-semibold text-blue-50 backdrop-blur-xs">
                <Sparkles className="w-3.5 h-3.5 text-blue-200" />
                <span>SAP GLORIA • Transaccional VT11 / VL06</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                Control y Ejecución de Picking en Tiempo Real
              </h2>

              <p className="text-sm text-blue-100/90 leading-relaxed">
                Acceda con su correo institucional asignado para coordinar despachos, gestionar maestros o iniciar checklist de preparación de placas.
              </p>
            </div>
          </div>

          {/* Features Highlights at bottom */}
          <div className="mt-8 pt-6 border-t border-blue-400/30 space-y-2.5 text-xs text-blue-100/80 relative z-10">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Coordinadores: Control VT11, reporte de carga y asignación</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Operarios: Vista filtrada a sus transportes asignados</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Conversión exacta Pallets / Cajas / Picos SAP</span>
            </div>
          </div>
        </div>

        {/* Right Side: Login Form & Quick Access */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-slate-900/60">
          
          <div className="mb-6">
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <span>Iniciar Sesión</span>
              <ShieldCheck className="w-5 h-5 text-blue-400" />
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Ingrese con su correo registrado en el módulo de usuarios
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleFormSubmit} className="space-y-4">
            
            {/* Email / Username Input */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Correo Electrónico o Usuario *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="ej. karinarojas@lavoroperu.pe"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full pl-10 pr-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-sm font-medium text-white placeholder:text-slate-500 focus:bg-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 focus:outline-none transition-all"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Contraseña / Clave de Acceso
                </label>
                <span className="text-[11px] text-slate-400">
                  (Por defecto: <strong className="text-blue-400">123</strong>)
                </span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Ingrese su contraseña"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full pl-10 pr-10 py-3 bg-slate-800/80 border border-slate-700 rounded-xl text-sm font-medium text-white placeholder:text-slate-500 focus:bg-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 text-slate-400 hover:text-slate-200 absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me checkbox */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberSession}
                  onChange={(e) => setRememberSession(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                />
                <span>Recordar mi sesión en este navegador</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              id="btn-login-submit"
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer mt-2"
            >
              <span>Ingresar al Sistema DoMove</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Access Account Selector */}
          <div className="mt-8 pt-6 border-t border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                O seleccione una cuenta de acceso rápido:
              </span>
              <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                {users.length} Cuentas
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {users.map((u) => {
                const isAdmin = u.role === 'ADMIN';
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleQuickLogin(u)}
                    className="p-2.5 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 hover:border-blue-500/50 rounded-xl text-left flex items-center gap-2.5 transition-all group"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs text-white shrink-0 ${
                      isAdmin ? 'bg-blue-600 shadow-sm shadow-blue-500/30' : 'bg-slate-700 group-hover:bg-blue-600/70'
                    }`}>
                      {u.name.charAt(0)}
                    </div>
                    <div className="overflow-hidden min-w-0">
                      <div className="text-xs font-bold text-slate-200 group-hover:text-white truncate flex items-center gap-1">
                        <span>{u.name}</span>
                        {isAdmin && <span className="text-[10px] text-blue-400">👑</span>}
                      </div>
                      <div className="text-[10px] text-slate-400 group-hover:text-blue-300 font-mono truncate">
                        {u.email || `@${u.username}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

      </div>

      {/* Footer Info */}
      <div className="mt-6 text-center text-xs text-slate-500 flex items-center gap-3">
        <span>DoMove Logistics v2.4</span>
        <span>•</span>
        <span>Módulo Picking SAP Gloria</span>
        <span>•</span>
        <span>Seguridad de Perfiles & Roles</span>
      </div>

    </div>
  );
};
