import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { formatCurrency } from '../utils/cartUtils.js';

export default function ProductCard({ product, index = 0 }) {
  const [imageFailed, setImageFailed] = useState(false);
  const { items, addItem, changeQuantity } = useCart();
  const cartItem = items.find((item) => item.id === product.id);

  return (
    <motion.article className="product-card" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.35, delay: (index % 4) * 0.045 }}>
      <div className="product-visual">
        {product.badge && <span className="discount-badge">{product.badge}</span>}
        {!imageFailed && product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" onError={() => setImageFailed(true)} />
        ) : (
          <div className="product-image-fallback" aria-label={`${product.name} illustration`}>{product.emoji}</div>
        )}
        {cartItem ? (
          <div className="quantity-control" aria-label={`Quantity of ${product.name}`}>
            <button type="button" onClick={() => changeQuantity(product.id, -1)} aria-label={`Remove one ${product.name}`}><Minus size={14} /></button>
            <span>{cartItem.quantity}</span>
            <button type="button" onClick={() => changeQuantity(product.id, 1)} disabled={cartItem.quantity >= product.stock} aria-label={`Add one ${product.name}`}><Plus size={14} /></button>
          </div>
        ) : (
          <motion.button className="add-button" type="button" onClick={() => addItem(product)} whileTap={{ scale: 0.92 }} disabled={product.stock < 1} aria-label={product.stock < 1 ? `${product.name} is out of stock` : `Add ${product.name} to cart`}><Plus size={18} /><span>{product.stock < 1 ? 'Sold out' : 'Add'}</span></motion.button>
        )}
      </div>
      <div className="product-copy">
        <span className="product-quantity">{product.quantity}</span>
        <h3>{product.name}</h3>
        <div className="product-price"><strong>{formatCurrency(product.price)}</strong>{product.originalPrice && <del>{formatCurrency(product.originalPrice)}</del>}{cartItem && <span className="added-check"><Check size={12} /> Added</span>}</div>
      </div>
    </motion.article>
  );
}
