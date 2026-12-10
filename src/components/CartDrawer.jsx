import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { formatCurrency, FREE_DELIVERY_THRESHOLD } from '../utils/cartUtils.js';

export default function CartDrawer({ open, onClose, onCheckout }) {
  const { items, totals, itemCount, changeQuantity, removeItem } = useCart();
  const amountForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - totals.subtotal);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="drawer-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.button className="drawer-backdrop" type="button" aria-label="Close cart" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }}>
            <div className="drawer-heading">
              <div><span className="eyebrow">YOUR BAG · {itemCount} ITEMS</span><h2 id="cart-title">Your basket</h2></div>
              <button type="button" className="icon-action" onClick={onClose} aria-label="Close cart"><X size={20} /></button>
            </div>
            {items.length > 0 ? (
              <>
                {amountForFreeDelivery > 0 && <div className="free-delivery-note">Add <strong>{formatCurrency(amountForFreeDelivery)}</strong> for free delivery</div>}
                <div className="drawer-items">
                  {items.map((item) => (
                    <div className="cart-line" key={item.id}>
                      {item.image
                        ? <img src={item.image} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.nextSibling.style.display = 'grid'; }} />
                        : <span className="cart-fallback cart-fallback-visible" aria-hidden="true">{item.emoji}</span>}
                      <div className="cart-line-info"><strong>{item.name}</strong><span>{item.unit}</span><b>{formatCurrency(item.price)}</b></div>
                      <div className="cart-line-controls">
                        <button type="button" onClick={() => changeQuantity(item.id, -1)} aria-label={`Decrease ${item.name}`}><Minus size={13} /></button>
                        <span>{item.quantity}</span>
                        <button type="button" onClick={() => changeQuantity(item.id, 1)} disabled={item.stock !== undefined && item.quantity >= item.stock} aria-label={`Increase ${item.name}`}><Plus size={13} /></button>
                        <button type="button" className="remove-item" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`}><Trash2 size={15} /></button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="drawer-bottom">
                  <div className="bill-row"><span>Subtotal</span><strong>{formatCurrency(totals.subtotal)}</strong></div>
                  <div className="bill-row"><span>Delivery fee</span><strong>{totals.delivery === 0 ? 'FREE' : formatCurrency(totals.delivery)}</strong></div>
                  <div className="bill-row bill-total"><span>Total</span><strong>{formatCurrency(totals.total)}</strong></div>
                  <button type="button" className="button button-primary checkout-cta" onClick={onCheckout}>Continue to checkout <ArrowRight size={17} /></button>
                  <p className="demo-disclaimer">Demo checkout · no payment collected</p>
                </div>
              </>
            ) : (
              <div className="empty-cart">
                <span className="empty-cart-icon"><ShoppingBag size={32} /></span>
                <h3>Your basket is taking a breather</h3>
                <p>Add a few fresh favourites and we’ll be on our way.</p>
                <button type="button" className="button button-dark" onClick={onClose}>Explore products</button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
