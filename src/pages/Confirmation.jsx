import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, Clock3, MapPin, PackageCheck } from 'lucide-react';
import { formatCurrency } from '../utils/cartUtils.js';
import Logo from '../components/Logo.jsx';

function getOrder(orderId) {
  try {
    const order = JSON.parse(localStorage.getItem('dashora-last-order') ?? 'null');
    return order?.id === orderId ? order : null;
  } catch (error) {
    console.error('Unable to restore the demo order:', error);
    return null;
  }
}

export default function Confirmation() {
  const { orderId } = useParams();
  const order = getOrder(orderId);

  return (
    <main className="confirmation-page page-width">
      <div className="confirmation-top"><Logo /><span className="checkout-safe">DASHORA DEMO</span></div>
      {order ? (
        <section className="confirmation-card">
          <div className="confirmation-success"><span><Check size={28} /></span><small>ORDER CONFIRMED</small></div>
          <h1>Good things are<br /><em>on their way.</em></h1>
          <p className="confirmation-greeting">Thanks, {order.customer}. Your demo order is all set.</p>
          <div className="confirmation-id"><span>DEMO ORDER ID</span><strong>{order.id}</strong></div>
          <div className="delivery-estimate"><span className="estimate-icon"><Clock3 size={20} /></span><span><small>YOUR ESTIMATED DELIVERY</small><strong>About 10 minutes</strong></span><span className="estimate-time">10′</span></div>
          <div className="confirmation-address"><MapPin size={17} /><span><small>DELIVERING TO</small><strong>{order.address}</strong></span></div>
          <div className="confirmation-items"><h2><PackageCheck size={18} /> Your good stuff</h2>{order.items.map((item) => <div key={item.id} className="confirmation-item"><span className="confirmation-item-emoji">{item.emoji}</span><span>{item.name}<small>Qty {item.quantity}</small></span><strong>{formatCurrency(item.price * item.quantity)}</strong></div>)}<div className="confirmation-total"><span>Demo total</span><strong>{formatCurrency(order.totals.total)}</strong></div></div>
          <div className="confirmation-disclaimer">This is a demo experience. No payment has been taken and no real order or delivery has been created.</div>
          <Link className="button button-dark confirmation-home" to="/">Back to Dashora <ArrowRight size={16} /></Link>
        </section>
      ) : (
        <section className="confirmation-missing"><span><PackageCheck size={28} /></span><h1>We can’t find that order.</h1><p>Demo orders are saved only on this device. Head back to the shop to start again.</p><Link className="button button-dark" to="/">Back to Dashora <ArrowRight size={16} /></Link></section>
      )}
    </main>
  );
}
