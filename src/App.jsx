import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Checkout from './pages/Checkout.jsx';
import Confirmation from './pages/Confirmation.jsx';
import Account from './pages/Account.jsx';
import { Register, SignIn } from './pages/AuthPages.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  function searchProducts(query) {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    navigate(`/${params.size ? `?${params}` : ''}#products`);
  }

  return (
    <div className="app-shell">
      {location.pathname.startsWith('/admin') ? null : <Header onSearch={searchProducts} />}
      <Routes>
        <Route path="/" element={<Home key={location.search} />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-confirmation/:orderId" element={<Confirmation />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/register" element={<Register />} />
        <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
        <Route path="/admin/*" element={<Admin />} />
        <Route path="*" element={<Home />} />
      </Routes>
      {location.pathname === '/' && <Footer />}
    </div>
  );
}
