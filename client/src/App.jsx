import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Sales from './pages/Sales.jsx';
import Payments from './pages/Payments.jsx';
import Expenses from './pages/Expenses.jsx';
import Products from './pages/Products.jsx';
import Breakfast from './pages/Breakfast.jsx';
import Reports from './pages/Reports.jsx';
import Users from './pages/Users.jsx';
import Audit from './pages/Audit.jsx';
import Settings from './pages/Settings.jsx';

// Frontend guard = nicer UX only. The REAL protection is the backend permission check on every API call.
const Guard = ({ module, children }) => { const { can } = useAuth(); return can(module, 'read') ? children : <Navigate to="/" replace />; };

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid min-h-screen place-items-center"><Spinner label="Starting MMC…" /></div>;
  if (!user) return <Routes><Route path="/login" element={<Auth />} /><Route path="*" element={<Navigate to="/login" replace />} /></Routes>;
  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route element={<Layout />}>
        <Route index element={<Guard module="dashboard"><Dashboard /></Guard>} />
        <Route path="sales" element={<Guard module="sales"><Sales /></Guard>} />
        <Route path="payments" element={<Guard module="payments"><Payments /></Guard>} />
        <Route path="expenses" element={<Guard module="expenses"><Expenses /></Guard>} />
        <Route path="products" element={<Guard module="products"><Products /></Guard>} />
        <Route path="breakfast" element={<Guard module="products"><Breakfast /></Guard>} />
        <Route path="reports" element={<Guard module="reports"><Reports /></Guard>} />
        <Route path="users" element={<Guard module="users"><Users /></Guard>} />
        <Route path="audit" element={<Guard module="audit"><Audit /></Guard>} />
        <Route path="settings" element={<Guard module="settings"><Settings /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
