import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Search, ShoppingBag, UserRound, X, ChevronDown } from 'lucide-react';
import Logo from './Logo.jsx';
import CartDrawer from './CartDrawer.jsx';
import { useCart } from '../context/CartContext.jsx';

const neighborhoods = ['Indiranagar, Bengaluru', 'Koramangala, Bengaluru', 'HSR Layout, Bengaluru'];

export default function Header({ onSearch }) {
  const [locationOpen, setLocationOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(neighborhoods[0]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const [searchText, setSearchText] = useState(searchParams.get('q') ?? '');
  const { itemCount } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    setSearchText(searchParams.get('q') ?? '');
  }, [searchParams]);

  function submitSearch(event) {
    event.preventDefault();
    onSearch(searchText);
  }

  function openCart() {
    setCartOpen(true);
  }

  return (
    <>
      <header className="site-header">
        <div className="header-main page-width">
          <Logo />
          <div className="location-wrap">
            <button
              className="location-button"
              type="button"
              aria-expanded={locationOpen}
              onClick={() => setLocationOpen((open) => !open)}
            >
              <span className="location-pin"><MapPin size={16} /></span>
              <span className="location-copy"><small>Delivering to</small><strong>{selectedLocation.split(',')[0]}</strong></span>
              <ChevronDown size={15} />
            </button>
            <AnimatePresence>
              {locationOpen && (
                <motion.div className="location-menu" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 7 }}>
                  <span className="menu-eyebrow">Choose your area</span>
                  {neighborhoods.map((place) => (
                    <button
                      type="button"
                      key={place}
                      className={place === selectedLocation ? 'location-option selected' : 'location-option'}
                      onClick={() => { setSelectedLocation(place); setLocationOpen(false); }}
                    >
                      <MapPin size={15} />{place}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <form className="search-field" onSubmit={submitSearch} role="search">
            <Search size={18} />
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search milk, apples, snacks..."
              aria-label="Search products"
            />
            {searchText && <button className="search-clear" type="button" onClick={() => { setSearchText(''); onSearch(''); }} aria-label="Clear search"><X size={15} /></button>}
          </form>
          <div className="delivery-promise"><span className="delivery-dot" /><span><strong>10 min</strong><small>at your door</small></span></div>
          <span className="icon-action profile-action" role="img" aria-label="Guest profile" title="Browsing as a guest"><UserRound size={20} /></span>
          <button className="cart-button" type="button" onClick={openCart} aria-label={`Open cart, ${itemCount} items`}>
            <ShoppingBag size={19} /><span className="cart-label">Cart</span>
            <AnimatePresence mode="popLayout"><motion.span key={itemCount} className="cart-count" initial={{ scale: 0.6 }} animate={{ scale: 1 }} exit={{ scale: 0.6 }}>{itemCount}</motion.span></AnimatePresence>
          </button>
        </div>
        <div className="mobile-search page-width">
          <form className="search-field" onSubmit={submitSearch} role="search">
            <Search size={18} /><input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search your everyday favourites" aria-label="Search products" />
            {searchText && <button className="search-clear" type="button" onClick={() => { setSearchText(''); onSearch(''); }} aria-label="Clear search"><X size={15} /></button>}
          </form>
        </div>
      </header>
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={() => { setCartOpen(false); navigate('/checkout'); }}
      />
    </>
  );
}
