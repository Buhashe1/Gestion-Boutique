import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Package, Users, ShoppingCart, 
  Wallet, Store, AlertCircle, Settings, FileText, Truck, Palette
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Clients from './pages/Clients';
import ClientDetail from './pages/ClientDetail';
import Sales from './pages/Sales';
import Expenses from './pages/Expenses';
import Debts from './pages/Debts';
import SettingsPage from './pages/Settings';
import Reports from './pages/Reports';
import Suppliers from './pages/Suppliers';
import SupplierDetail from './pages/SupplierDetail';
import Purchases from './pages/Purchases';
import Customization from './pages/Customization';
import Login from './pages/Login';
import Register from './pages/Register';

// Composant pour les routes protégées
const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="text-center py-20">Chargement...</div>;
  return user ? children : <Navigate to="/login" />;
};

function AppContent() {
  const { user, logout, loginWithToken } = useAuth();
  const navigate = useNavigate();

  // ✅ Capte le token venant de Google (dans l'URL)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const loginSuccess = params.get('login') === 'success';

    if (loginSuccess && token) {
      loginWithToken(token).then(() => {
        window.history.replaceState({}, '', '/');
        navigate('/', { replace: true });
      }).catch(() => {
        navigate('/login', { replace: true });
      });
    }
  }, []);

  const navItems = [
    { path: '/', name: 'Dashboard', icon: LayoutDashboard },
    { path: '/products', name: 'Produits', icon: Package },
    { path: '/clients', name: 'Clients', icon: Users },
    { path: '/sales', name: 'Ventes', icon: ShoppingCart },
    { path: '/debts', name: 'Dettes', icon: AlertCircle },
    { path: '/expenses', name: 'Dépenses', icon: Wallet },
    { path: '/reports', name: 'Rapports', icon: FileText },
    { path: '/suppliers', name: 'Fournisseurs', icon: Truck },
    { path: '/customization', name: 'Personnalisation', icon: Palette },
    { path: '/settings', name: 'Paramètres', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Sidebar Desktop */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col">
        <div className="flex flex-col flex-grow bg-slate-900 shadow-2xl">
          <div className="flex items-center gap-3 px-6 py-8 border-b border-slate-800">
            <div className="p-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
              <Store className="text-white" size={28} />
            </div>
            <div>
              <h1 className="text-white text-xl font-bold tracking-tight">Gestion Boutique</h1>
              <p className="text-slate-400 text-xs">Version Professionnelle</p>
            </div>
          </div>
          <nav className="flex-1 px-4 py-6 space-y-1.5">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white transition-all duration-200"
              >
                <item.icon size={20} className="text-slate-400 group-hover:text-white" />
                <span className="font-medium">{item.name}</span>
              </Link>
            ))}
          </nav>
          <div className="px-6 py-4 border-t border-slate-800">
            <div className="text-slate-400 text-sm mb-2">{user?.email}</div>
            <button onClick={logout} className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition">
              Déconnexion
            </button>
          </div>
        </div>
      </div>

      {/* Header Mobile */}
      <div className="lg:hidden sticky top-0 z-50 bg-slate-900 text-white shadow-lg">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2"><Store size={24} /><h1 className="text-lg font-bold">Gestion Boutique</h1></div>
          <div className="flex gap-1 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <Link key={item.path} to={item.path} className="p-2 rounded-lg hover:bg-slate-800 transition flex flex-col items-center">
                <item.icon size={18} />
                <span className="text-[10px] mt-1">{item.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="lg:pl-72">
        <main className="p-4 md:p-6 lg:p-8">
          <Routes>
            <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/products" element={<PrivateRoute><Products /></PrivateRoute>} />
            <Route path="/products/:id" element={<PrivateRoute><ProductDetail /></PrivateRoute>} />
            <Route path="/clients" element={<PrivateRoute><Clients /></PrivateRoute>} />
            <Route path="/clients/:id" element={<PrivateRoute><ClientDetail /></PrivateRoute>} />
            <Route path="/sales" element={<PrivateRoute><Sales /></PrivateRoute>} />
            <Route path="/debts" element={<PrivateRoute><Debts /></PrivateRoute>} />
            <Route path="/expenses" element={<PrivateRoute><Expenses /></PrivateRoute>} />
            <Route path="/reports" element={<PrivateRoute><Reports /></PrivateRoute>} />
            <Route path="/suppliers" element={<PrivateRoute><Suppliers /></PrivateRoute>} />
            <Route path="/suppliers/:id" element={<PrivateRoute><SupplierDetail /></PrivateRoute>} />
            <Route path="/purchases" element={<PrivateRoute><Purchases /></PrivateRoute>} />
            <Route path="/purchases/new" element={<PrivateRoute><Purchases /></PrivateRoute>} />
            <Route path="/customization" element={<PrivateRoute><Customization /></PrivateRoute>} />
            <Route path="/settings" element={<PrivateRoute><SettingsPage /></PrivateRoute>} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/*" element={<AppContent />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;