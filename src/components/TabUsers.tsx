import React, { useState } from 'react';
import { 
  Users, 
  UserPlus, 
  ShieldCheck, 
  UserCheck, 
  Trash2, 
  Edit3, 
  KeyRound, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Lock, 
  Eye, 
  PackageCheck,
  Truck,
  Sparkles,
  User as UserIcon,
  Phone,
  Mail,
  Briefcase
} from 'lucide-react';
import { User, UserRole, TransportVT11 } from '../types/picking';

interface TabUsersProps {
  users: User[];
  onAddUser: (newUser: Omit<User, 'id' | 'createdAt'>) => void;
  onUpdateUser: (updatedUser: User) => void;
  onDeleteUser: (userId: string) => void;
  currentUser: User;
  onSwitchUser: (userId: string) => void;
  transports: TransportVT11[];
  onOpenProfileModal?: () => void;
}

export const TabUsers: React.FC<TabUsersProps> = ({
  users,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  currentUser,
  onSwitchUser,
  transports,
  onOpenProfileModal,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [cargoTitle, setCargoTitle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('123');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('PICKER');
  const [formError, setFormError] = useState<string | null>(null);

  // Handle submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) {
      setFormError('Por favor complete el nombre y el nombre de usuario.');
      return;
    }

    if (editingUserId) {
      const existing = users.find((u) => u.id === editingUserId);
      if (existing) {
        onUpdateUser({
          ...existing,
          name: name.trim(),
          username: username.trim().toLowerCase(),
          cargoTitle: cargoTitle.trim() || undefined,
          email: email.trim() || undefined,
          password: password.trim() || existing.password || '123',
          phone: phone.trim() || undefined,
          role,
        });
      }
      setEditingUserId(null);
    } else {
      // Check duplicate username or email
      if (users.some((u) => u.username.toLowerCase() === username.trim().toLowerCase())) {
        setFormError('El nombre de usuario ya existe. Elija otro.');
        return;
      }
      if (email.trim() && users.some((u) => u.email && u.email.toLowerCase() === email.trim().toLowerCase())) {
        setFormError('El correo electrónico ya se encuentra registrado para otro usuario.');
        return;
      }

      onAddUser({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        cargoTitle: cargoTitle.trim() || (role === 'ADMIN' ? 'Coordinador' : 'Operario Picker'),
        email: email.trim() || undefined,
        password: password.trim() || '123',
        phone: phone.trim() || undefined,
        role,
        active: true,
      });
      setIsCreating(false);
    }

    // Reset
    setName('');
    setUsername('');
    setCargoTitle('');
    setEmail('');
    setPassword('123');
    setPhone('');
    setRole('PICKER');
    setFormError(null);
  };

  const handleStartEdit = (user: User) => {
    setEditingUserId(user.id);
    setName(user.name);
    setUsername(user.username);
    setCargoTitle(user.cargoTitle || (user.role === 'ADMIN' ? 'Coordinador' : 'Operario Picker'));
    setEmail(user.email || '');
    setPassword(user.password || '123');
    setPhone(user.phone || '');
    setRole(user.role);
    setIsCreating(true);
  };

  const handleCancel = () => {
    setIsCreating(false);
    setEditingUserId(null);
    setName('');
    setUsername('');
    setCargoTitle('');
    setEmail('');
    setPassword('123');
    setPhone('');
    setRole('PICKER');
    setFormError(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Current User Profile Hero Card (Karim RB) */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md border border-slate-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 font-bold flex items-center justify-center text-2xl text-white shadow-lg shadow-blue-500/30 shrink-0">
            {currentUser.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-bold text-white tracking-tight">{currentUser.name}</h3>
              <span className="bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs px-2.5 py-0.5 rounded-full font-bold">
                {currentUser.cargoTitle || (currentUser.role === 'ADMIN' ? 'Coordinador' : 'Picker')}
              </span>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Sesión Activa
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1 flex items-center gap-3 flex-wrap font-mono">
              <span>@{currentUser.username}</span>
              {currentUser.email && <span>• {currentUser.email}</span>}
              {currentUser.phone && <span>• {currentUser.phone}</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          <button
            id="btn-edit-my-profile"
            onClick={() => {
              if (onOpenProfileModal) {
                onOpenProfileModal();
              } else {
                handleStartEdit(currentUser);
              }
            }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all"
          >
            <Edit3 className="w-4 h-4" />
            <span>Editar Mis Datos de Usuario</span>
          </button>
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] px-2.5 py-0.5 rounded font-bold uppercase tracking-wider">
              Control de Accesos & Roles
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1.5 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Gestión de Usuarios y Restricciones</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Cree y administre cuentas para <strong>Coordinadores</strong> (gestión y carga total) y operarios <strong>Pickers / Validadores</strong> (acceso restringido exclusivamente a las órdenes asignadas).
          </p>
        </div>

        {!isCreating && (
          <button
            id="btn-create-new-user"
            onClick={() => {
              setIsCreating(true);
              setEditingUserId(null);
              setName('');
              setUsername('');
              setCargoTitle('');
              setEmail('');
              setPhone('');
              setRole('PICKER');
            }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-2xs transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>Crear Nuevo Usuario</span>
          </button>
        )}
      </div>

      {/* Role Restriction Info Cards (Geometric Balance) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Card: Picker Restrictions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-700 rounded-xl border border-blue-100">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Perfil: User Picker / Validador</h3>
              <p className="text-[11px] text-slate-500">Restricciones y alcance operativo:</p>
            </div>
          </div>
          <ul className="mt-3.5 space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span><strong>Visualización restringida:</strong> Solo puede ver las placas y pedidos que el Coordinador le asigna a su usuario.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span><strong>Botón Iniciar Picking:</strong> Marca el transporte en proceso y registra la hora exacta de inicio.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">•</span>
              <span><strong>Checklist & Finalizar Picking:</strong> Valida SKU por SKU recogido y cierra la preparación.</span>
            </li>
          </ul>
        </div>

        {/* Card: Coordinator Permissions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 text-slate-800 rounded-xl border border-slate-200">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Perfil: Coordinador Logístico (Admin)</h3>
              <p className="text-[11px] text-slate-500">Acceso y control total del almacén:</p>
            </div>
          </div>
          <ul className="mt-3.5 space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <span className="text-slate-800 font-bold">•</span>
              <span><strong>Carga masiva SAP:</strong> Subida de reportes VT11, VL06 y Maestro de Artículos en Excel.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-slate-800 font-bold">•</span>
              <span><strong>Asignación por Placa:</strong> Asignar directamente con selector desplegable al picker responsable.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-slate-800 font-bold">•</span>
              <span><strong>Consolidado & Exportación:</strong> Visualización de carga, cálculo de paletizado y descarga en Excel.</span>
            </li>
          </ul>
        </div>

      </div>

      {/* User Creation / Edit Form */}
      {isCreating && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-600" />
              <span>{editingUserId ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}</span>
            </h3>
            <button
              onClick={handleCancel}
              className="text-xs text-slate-500 hover:text-slate-900 font-medium"
            >
              Cancelar
            </button>
          </div>

          {formError && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nombre Completo *
              </label>
              <input
                type="text"
                required
                placeholder="Ej. Karim RB"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cargo / Puesto Profesional
              </label>
              <input
                type="text"
                placeholder="Ej. Coordinador, Operario Picker, Validador"
                value={cargoTitle}
                onChange={(e) => setCargoTitle(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nombre de Usuario (Username / Login) *
              </label>
              <input
                type="text"
                required
                placeholder="Ej. karimrb"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs sm:text-sm font-mono focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rol / Nivel de Acceso *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="PICKER">📦 User Picker (Operario / Validador - Vista Restringida)</option>
                <option value="ADMIN">👑 Coordinador / Administrador (Acceso y Gestión Total)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Correo Electrónico (Login Principal) *
              </label>
              <input
                type="email"
                placeholder="Ej. karinarojas@lavoroperu.pe"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Este correo será usado por el operario/coordinador para iniciar sesión.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Contraseña / Clave de Acceso
              </label>
              <input
                type="text"
                placeholder="Por defecto: 123"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs sm:text-sm font-mono focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Clave de acceso al sistema (clave sugerida: 123)
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Teléfono / Celular (Opcional)
              </label>
              <input
                type="text"
                placeholder="Ej. +51 987 654 321"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors shadow-2xs"
              >
                {editingUserId ? 'Guardar Cambios' : 'Crear Usuario'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Users Directory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-white flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-600" />
            <span>Directorio de Usuarios Registrados ({users.length})</span>
          </h3>
          <span className="text-xs text-slate-400">
            Haga clic en <strong>"Simular Sesión"</strong> para probar la vista de cualquier operario.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
                <th className="py-3 px-4">Usuario & Nombre</th>
                <th className="py-3 px-4">Cargo & Rol</th>
                <th className="py-3 px-4">Contacto</th>
                <th className="py-3 px-4 text-center">Placas Asignadas</th>
                <th className="py-3 px-4 text-center">Completadas</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {users.map((user) => {
                const userTransports = transports.filter((t) => t.assignedPickerId === user.id);
                const completedCount = userTransports.filter((t) => t.status === 'FINALIZADO').length;
                const isCurrent = currentUser.id === user.id;

                return (
                  <tr
                    key={user.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      isCurrent ? 'bg-blue-50/30' : ''
                    }`}
                  >
                    {/* User Info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full font-bold flex items-center justify-center text-xs text-white ${
                          user.role === 'ADMIN' ? 'bg-slate-900' : 'bg-blue-600'
                        }`}>
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span>{user.name}</span>
                            {isCurrent && (
                              <span className="bg-blue-100 text-blue-900 text-[10px] px-1.5 py-0.2 rounded font-bold">
                                Tú (Sesión Actual)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            @{user.username}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role & Cargo */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">
                        {user.cargoTitle || (user.role === 'ADMIN' ? 'Coordinador' : 'Operario Picker')}
                      </div>
                      <div>
                        {user.role === 'ADMIN' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700">
                            👑 Coordinador / Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700">
                            📦 User Picker
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Contact & Login Credential */}
                    <td className="py-3.5 px-4 text-slate-600">
                      <div className="font-medium text-slate-900 flex items-center gap-1.5 font-mono text-[11px]">
                        <Mail className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>{user.email || `@${user.username}`}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>Clave: <code className="bg-slate-100 text-slate-600 px-1 py-0.2 rounded font-mono">{user.password || '123'}</code></span>
                        {user.phone && <span>• {user.phone}</span>}
                      </div>
                    </td>

                    {/* Assigned */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="bg-slate-100 text-slate-800 font-bold px-2.5 py-0.5 rounded-full border border-slate-200">
                        {userTransports.length} placas
                      </span>
                    </td>

                    {/* Completed */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="text-emerald-700 font-bold font-mono">
                        {completedCount} listas
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Switch user session button */}
                        <button
                          id={`btn-switch-user-${user.id}`}
                          onClick={() => onSwitchUser(user.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${
                            isCurrent
                              ? 'bg-blue-600 text-white shadow-2xs'
                              : 'bg-slate-800 hover:bg-slate-700 text-white'
                          }`}
                          title="Simular acceso de este usuario"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">
                            {isCurrent ? 'Activo' : 'Simular'}
                          </span>
                        </button>

                        <button
                          onClick={() => handleStartEdit(user)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Editar usuario"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {users.length > 1 && (
                          <button
                            onClick={() => onDeleteUser(user.id)}
                            className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Eliminar usuario"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
