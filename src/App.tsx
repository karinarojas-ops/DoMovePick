import React, { useState, useEffect, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { TabVT11 } from './components/TabVT11';
import { TabPicker } from './components/TabPicker';
import { TabUpload } from './components/TabUpload';
import { TabUsers } from './components/TabUsers';
import { LoginScreen } from './components/LoginScreen';
import { UserProfileModal } from './components/UserProfileModal';
import { 
  TransportVT11, 
  DeliveryItemVL06, 
  MasterProduct, 
  User 
} from './types/picking';
import { 
  INITIAL_USERS, 
  INITIAL_TRANSPORTS, 
  INITIAL_DELIVERIES, 
  INITIAL_MASTER_PRODUCTS 
} from './utils/sampleData';
import { matchesTransport } from './utils/excelParser';

const STORAGE_KEYS = {
  USERS: 'picking_sap_users_v2',
  CURRENT_USER_ID: 'picking_sap_current_user_id_v2',
  IS_AUTHENTICATED: 'picking_sap_is_auth_v2',
  TRANSPORTS: 'picking_sap_transports_v2',
  DELIVERIES: 'picking_sap_deliveries_v2',
  MASTER: 'picking_sap_master_v2',
  ACTIVE_TAB: 'picking_sap_active_tab_v2',
};

export default function App() {
  // Mobile sidebar drawer state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  // User Profile Modal state
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // 1. Users State
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.USERS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return INITIAL_USERS;
  });

  // Current logged in user ID
  const [currentUserId, setCurrentUserId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
    return saved || INITIAL_USERS[0].id;
  });

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.IS_AUTHENTICATED);
    return saved === 'true';
  });

  // 2. Active Tab State ('vt11' | 'picker' | 'upload' | 'users')
  const [activeTab, setActiveTab] = useState<'vt11' | 'picker' | 'upload' | 'users'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB) as any;
    return saved || 'vt11';
  });

  // 3. VT11 Transports State
  const [transports, setTransports] = useState<TransportVT11[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TRANSPORTS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return INITIAL_TRANSPORTS;
  });

  // 4. VL06 Deliveries State
  const [deliveries, setDeliveries] = useState<DeliveryItemVL06[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.DELIVERIES);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return INITIAL_DELIVERIES;
  });

  // 5. Master Products State
  const [masterProducts, setMasterProducts] = useState<MasterProduct[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.MASTER);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return INITIAL_MASTER_PRODUCTS;
  });

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.IS_AUTHENTICATED, isAuthenticated ? 'true' : 'false');
  }, [isAuthenticated]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSPORTS, JSON.stringify(transports));
  }, [transports]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DELIVERIES, JSON.stringify(deliveries));
  }, [deliveries]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MASTER, JSON.stringify(masterProducts));
  }, [masterProducts]);

  // Current User Object
  const currentUser = useMemo(() => {
    return users.find((u) => u.id === currentUserId) || users[0];
  }, [users, currentUserId]);

  // Enforce role-based access: PICKER users can ONLY view 'picker' (Mi Picking)
  useEffect(() => {
    if (currentUser.role === 'PICKER' && activeTab !== 'picker') {
      setActiveTab('picker');
    }
  }, [currentUser.role, activeTab]);

  // Handlers for Login / Logout
  const handleLogin = (user: User) => {
    setCurrentUserId(user.id);
    setIsAuthenticated(true);
    if (user.role === 'PICKER') {
      setActiveTab('picker');
    } else {
      setActiveTab('vt11');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  // Fast lookup Map for Master Products
  const masterProductsMap = useMemo(() => {
    const map = new Map<string, MasterProduct>();
    for (const p of masterProducts) {
      map.set(p.material.trim(), p);
    }
    return map;
  }, [masterProducts]);

  // Handler: Assign Picker to a Transport
  const handleAssignPicker = (transportId: string, pickerId: string, pickerName: string) => {
    setTransports((prev) =>
      prev.map((t) => {
        if (t.id === transportId) {
          return {
            ...t,
            assignedPickerId: pickerId || undefined,
            assignedPickerName: pickerName || undefined,
          };
        }
        return t;
      })
    );
  };

  // Handler: Iniciar Picking
  const handleStartPicking = (transportId: string) => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setTransports((prev) =>
      prev.map((t) => {
        if (t.id === transportId) {
          return {
            ...t,
            status: 'EN_PROCESO',
            startedAt: now,
          };
        }
        return t;
      })
    );
  };

  // Handler: Finalizar Picking
  const handleFinishPicking = (transportId: string) => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setTransports((prev) =>
      prev.map((t) => {
        if (t.id === transportId) {
          return {
            ...t,
            status: 'FINALIZADO',
            completedAt: now,
            pickingDurationMinutes: t.startedAt ? Math.max(15, Math.round((new Date().getTime() - new Date(t.startedAt).getTime()) / 60000)) : 45,
          };
        }
        return t;
      })
    );

    // Also mark all delivery items under this transport as picked
    const targetTransport = transports.find((t) => t.id === transportId);
    if (targetTransport) {
      setDeliveries((prev) =>
        prev.map((d) => {
          if (matchesTransport(d.transporte, targetTransport)) {
            return {
              ...d,
              isPicked: true,
              pickedQuantity: d.cantidadEnUMB || d.ctdEntr,
            };
          }
          return d;
        })
      );
    }
  };

  // Handler: Update individual SKU picked qty
  const handleUpdatePickedSKUQuantity = (
    transportId: string,
    material: string,
    newPickedQty: number,
    isComplete: boolean
  ) => {
    const targetTransport = transports.find((t) => t.id === transportId);
    if (!targetTransport) return;

    setDeliveries((prev) => {
      // Find matching items for this transport & material
      const matchingItems = prev.filter(
        (d) =>
          matchesTransport(d.transporte, targetTransport) &&
          d.material.trim().toLowerCase() === material.trim().toLowerCase()
      );

      if (matchingItems.length === 0) return prev;

      // Distribute picked quantity across matching deliveries
      let remainingToDistribute = newPickedQty;

      return prev.map((d) => {
        const isMatch =
          matchesTransport(d.transporte, targetTransport) &&
          d.material.trim().toLowerCase() === material.trim().toLowerCase();

        if (!isMatch) return d;

        const req = d.cantidadEnUMB || d.ctdEntr || 0;
        const allocated = Math.min(remainingToDistribute, req);
        remainingToDistribute -= allocated;

        return {
          ...d,
          pickedQuantity: allocated,
          isPicked: allocated >= req,
        };
      });
    });
  };

  // Handler: Toggle single delivery item picked status
  const handleToggleDeliveryItem = (deliveryId: string) => {
    setDeliveries((prev) =>
      prev.map((d) => {
        if (d.id === deliveryId) {
          const req = d.cantidadEnUMB || d.ctdEntr || 0;
          const nextPicked = !d.isPicked;
          return {
            ...d,
            isPicked: nextPicked,
            pickedQuantity: nextPicked ? req : 0,
          };
        }
        return d;
      })
    );
  };

  // Handler: Toggle entire delivery order
  const handleToggleDeliveryOrder = (entregaNumber: string, transportId: string, markComplete: boolean) => {
    const targetTransport = transports.find((t) => t.id === transportId);
    if (!targetTransport) return;

    setDeliveries((prev) =>
      prev.map((d) => {
        if (matchesTransport(d.transporte, targetTransport) && d.entrega === entregaNumber) {
          const req = d.cantidadEnUMB || d.ctdEntr || 0;
          return {
            ...d,
            isPicked: markComplete,
            pickedQuantity: markComplete ? req : 0,
          };
        }
        return d;
      })
    );
  };

  // Handler: Add User
  const handleAddUser = (newUser: Omit<User, 'id' | 'createdAt'>) => {
    const userWithId: User = {
      ...newUser,
      id: `u-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setUsers((prev) => [...prev, userWithId]);
  };

  // Handler: Update User
  const handleUpdateUser = (updatedUser: User) => {
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
  };

  // Handler: Delete User
  const handleDeleteUser = (userId: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    if (currentUserId === userId) {
      setCurrentUserId(users[0].id);
    }
  };

  // Handler: Switch active user session
  const handleSwitchUser = (userId: string) => {
    setCurrentUserId(userId);
    const target = users.find((u) => u.id === userId);
    if (target?.role === 'PICKER') {
      setActiveTab('picker');
    }
  };

  // Handler: Load new imported Excel files
  const handleDataLoaded = (
    newTransports: TransportVT11[],
    newDeliveries: DeliveryItemVL06[],
    newMasterProducts: MasterProduct[]
  ) => {
    if (newTransports.length > 0) setTransports(newTransports);
    if (newDeliveries.length > 0) setDeliveries(newDeliveries);
    if (newMasterProducts.length > 0) setMasterProducts(newMasterProducts);
    setActiveTab('vt11');
  };

  // Handler: Reset to full Sample Data
  const handleResetToSampleData = () => {
    setTransports(INITIAL_TRANSPORTS);
    setDeliveries(INITIAL_DELIVERIES);
    setMasterProducts(INITIAL_MASTER_PRODUCTS);
    setUsers(INITIAL_USERS);
    setCurrentUserId(INITIAL_USERS[0].id);
  };

  // Count pending picking assignments for current picker
  const pendingPickerAssignmentsCount = transports.filter(
    (t) => t.assignedPickerId === currentUser.id && t.status !== 'FINALIZADO'
  ).length;

  // If not logged in, render Login Screen
  if (!isAuthenticated || !currentUser) {
    return (
      <LoginScreen
        users={users}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900 overflow-x-hidden">
      {/* 1. Left Sidebar Navigation (Geometric Balance Theme) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        pendingPickerAssignmentsCount={pendingPickerAssignmentsCount}
        transportsCount={transports.length}
        deliveriesCount={deliveries.length}
        masterCount={masterProducts.length}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onLogout={handleLogout}
      />

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <Navbar
          activeTab={activeTab}
          currentUser={currentUser}
          users={users}
          onSwitchUser={handleSwitchUser}
          onResetToSampleData={handleResetToSampleData}
          onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          onLogout={handleLogout}
        />

        {/* Tab Content Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {currentUser.role === 'PICKER' ? (
            <TabPicker
              transports={transports}
              deliveries={deliveries}
              masterProductsMap={masterProductsMap}
              currentUser={currentUser}
              users={users}
              onAssignPicker={handleAssignPicker}
              onStartPicking={handleStartPicking}
              onFinishPicking={handleFinishPicking}
              onUpdatePickedSKUQuantity={handleUpdatePickedSKUQuantity}
              onToggleDeliveryItem={handleToggleDeliveryItem}
              onToggleDeliveryOrder={handleToggleDeliveryOrder}
            />
          ) : (
            <>
              {activeTab === 'vt11' && (
                <TabVT11
                  transports={transports}
                  deliveries={deliveries}
                  masterProductsMap={masterProductsMap}
                  users={users}
                  onAssignPicker={handleAssignPicker}
                  onStartPicking={handleStartPicking}
                  onFinishPicking={handleFinishPicking}
                  currentUser={currentUser}
                  onNavigateToUpload={() => setActiveTab('upload')}
                />
              )}

              {activeTab === 'picker' && (
                <TabPicker
                  transports={transports}
                  deliveries={deliveries}
                  masterProductsMap={masterProductsMap}
                  currentUser={currentUser}
                  users={users}
                  onAssignPicker={handleAssignPicker}
                  onStartPicking={handleStartPicking}
                  onFinishPicking={handleFinishPicking}
                  onUpdatePickedSKUQuantity={handleUpdatePickedSKUQuantity}
                  onToggleDeliveryItem={handleToggleDeliveryItem}
                  onToggleDeliveryOrder={handleToggleDeliveryOrder}
                />
              )}

              {activeTab === 'upload' && (
                <TabUpload
                  onDataLoaded={handleDataLoaded}
                  onResetToSampleData={handleResetToSampleData}
                  currentTransportsCount={transports.length}
                  currentDeliveriesCount={deliveries.length}
                  currentMasterCount={masterProducts.length}
                />
              )}

              {activeTab === 'users' && (
                <TabUsers
                  users={users}
                  onAddUser={handleAddUser}
                  onUpdateUser={handleUpdateUser}
                  onDeleteUser={handleDeleteUser}
                  currentUser={currentUser}
                  onSwitchUser={handleSwitchUser}
                  transports={transports}
                  onOpenProfileModal={() => setIsProfileModalOpen(true)}
                />
              )}
            </>
          )}
        </main>

        {/* Crisp Geometric Footer */}
        <footer className="bg-white border-t border-slate-200 py-3.5 px-6 sm:px-8 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span className="font-bold text-slate-900">DoMove</span>
            <span>• Consolidación Logística de Picking SAP (VT11 / VL06)</span>
          </div>
          <div className="text-slate-500 font-mono text-[11px]">
            Usuario Activo: <span className="text-blue-700 font-bold">{currentUser.name}</span> ({currentUser.cargoTitle || (currentUser.role === 'ADMIN' ? 'Coordinador' : 'Picker')})
          </div>
        </footer>
      </div>

      {/* User Profile Modal */}
      {isProfileModalOpen && (
        <UserProfileModal
          user={currentUser}
          onClose={() => setIsProfileModalOpen(false)}
          onSave={(updatedUser) => {
            handleUpdateUser(updatedUser);
            setIsProfileModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
