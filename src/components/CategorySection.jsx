import { motion } from 'framer-motion';
import { categories } from '../data/categories.js';

export default function CategorySection({ selected, onSelect }) {
  return (
    <section className="category-section page-width" aria-labelledby="category-title">
      <div className="section-heading category-heading">
        <div><span className="eyebrow">A LITTLE BIT OF EVERYTHING</span><h2 id="category-title">Shop by category</h2></div>
        <span className="section-aside">Good things, just around the corner.</span>
      </div>
      <div className="category-list">
        <button type="button" className={`category-card category-all${selected === 'all' ? ' active' : ''}`} onClick={() => onSelect('all')}>
          <span className="category-icon category-all-icon">✳</span><span>Everything</span>
        </button>
        {categories.map(({ id, name, Icon, color }, index) => (
          <motion.button
            type="button"
            key={id}
            className={`category-card${selected === id ? ' active' : ''}`}
            onClick={() => onSelect(id)}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.35, delay: index * 0.035 }}
          >
            <span className="category-icon" style={{ backgroundColor: color }}><Icon size={24} strokeWidth={1.7} /></span><span>{name}</span>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
