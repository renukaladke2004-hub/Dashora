import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, LockKeyhole, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../utils/cartUtils.js';
import Logo from '../components/Logo.jsx';

export default function Checkout() {
  const { items, totals, changeQuantity, clearCart } = useCart();
  const { customer } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deliveryDetails, setDeliveryDetails] = useState({ name: '', phone: '', address: '' });

  useEffect(() => {
    if (customer) {
      setDeliveryDetails({
        name: customer.name,
        phone: customer.phone,
        address: customer.address,
      });
    }
  }, [customer]);

  function placeOrder(event) {
    event.preventDefault();
    if (!items.length || isSubmitting) return;
    setFormError('');
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const orderId = `DAS-${Date.now().toString(36).toUpperCase()}`;
    const order = {
      id: orderId,
      customer: formData.get('name').trim(),
      phone: formData.get('phone').trim(),
      address: formData.get('address').trim(),
      items: items.map(({ id, name, quantity, price, image, emoji }) => ({ id, name, quantity, price, image, emoji })),
      totals,
      placedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem('dashora-last-order', JSON.stringify(order));
      clearCart();
      navigate(`/order-confirmation/${orderId}`);
    } catch (error) {
      console.error('Unable to save the demo order:', error);
      setFormError('We couldn’t save this demo order. Please try again.');
      setIsSubmitting(false);
    }
  }

  return (
    <main className="checkout-page page-width">
      <div className="checkout-top"><Logo /><span className="checkout-safe"><LockKeyhole size={14} /> DEMO CHECKOUT · NO PAYMENT</span></div>
      <Link to="/" className="back-link"><ArrowLeft size={15} /> Back to shopping</Link>
      <div className="checkout-heading"><span className="eyebrow">JUST A FEW DETAILS</span><h1>Let’s get this to you.</h1><p>Your fresh finds are only a short dash away.</p></div>
      {items.length === 0 ? (
        <div className="checkout-empty"><ShoppingBag size={30} /><h2>Your basket is empty</h2><p>Add something fresh before heading to checkout.</p><Link className="button button-dark" to="/">Browse the shop <ArrowRight size={16} /></Link></div>
      ) : (
        <form className="checkout-layout" onSubmit={placeOrder}>
          <div className="checkout-form-column">
            <section className="checkout-card"><div className="checkout-card-heading"><span>01</span><div><h2>Delivery details</h2><p>Where should we bring the good stuff?</p></div><span className="step-check"><CheckCircle2 size={17} /></span></div>
              <label className="form-label">Your name<input name="name" type="text" autoComplete="name" placeholder="e.g. Aanya Mehta" value={deliveryDetails.name} onChange={(event) => setDeliveryDetails({ ...deliveryDetails, name: event.target.value })} required minLength={2} maxLength={70} /></label>
              <label className="form-label">Mobile number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile number" value={deliveryDetails.phone} onChange={(event) => setDeliveryDetails({ ...deliveryDetails, phone: event.target.value })} pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit Indian mobile number" required /></label>
              <label className="form-label">Delivery address<textarea name="address" autoComplete="street-address" rows="3" placeholder="Flat / house, street, landmark" value={deliveryDetails.address} onChange={(event) => setDeliveryDetails({ ...deliveryDetails, address: event.target.value })} required minLength={8} maxLength={250} /></label>
            </section>
            <div className="checkout-reassurance"><span className="checkout-reassurance-icon"><LockKeyhole size={16} /></span><span><strong>Just a demo, no surprises.</strong><small>This checkout won’t collect payment or create a real delivery.</small></span></div>
          </div>
          <aside className="order-summary checkout-card"><div className="summary-title"><div><span className="eyebrow">YOUR GOOD STUFF</span><h2>Order summary</h2></div><span className="summary-count">{items.reduce((sum, item) => sum + item.quantity, 0)} items</span></div>
            <div className="summary-items">{items.map((item) => <div className="summary-item" key={item.id}><div className="summary-item-image"><img src={item.image} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.nextSibling.style.display = 'grid'; }} /><span className="summary-emoji">{item.emoji}</span></div><div className="summary-item-copy"><strong>{item.name}</strong><small>{item.quantity} × {formatCurrency(item.price)}</small></div><div className="summary-quantity"><button type="button" onClick={() => changeQuantity(item.id, -1)} aria-label={`Remove one ${item.name}`}>−</button><span>{item.quantity}</span><button type="button" onClick={() => changeQuantity(item.id, 1)} aria-label={`Add one ${item.name}`}>+</button></div><strong className="summary-item-total">{formatCurrency(item.price * item.quantity)}</strong></div>)}</div>
            <div className="summary-totals"><div className="bill-row"><span>Subtotal</span><strong>{formatCurrency(totals.subtotal)}</strong></div><div className="bill-row"><span>Delivery fee</span><strong>{totals.delivery ? formatCurrency(totals.delivery) : 'FREE'}</strong></div><div className="bill-row bill-total"><span>Total to pay</span><strong>{formatCurrency(totals.total)}</strong></div></div>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <button className="button button-primary place-order-button" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Placing demo order…' : 'Place demo order'} <ArrowRight size={17} /></button>
            <p className="demo-disclaimer">No actual payment or delivery will be initiated.</p>
          </aside>
        </form>
      )}
    </main>
  );
}
