import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Clock3, Leaf, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { motion } from 'framer-motion';
import CategorySection from '../components/CategorySection.jsx';
import ProductCard from '../components/ProductCard.jsx';
import PromoBanner from '../components/PromoBanner.jsx';
import { categories } from '../data/categories.js';
import { products } from '../data/products.js';
import { apiRequest } from '../utils/api.js';

export default function Home() {
  const [searchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [catalogue, setCatalogue] = useState(products);
  const [catalogueError, setCatalogueError] = useState('');
  const query = searchParams.get('q')?.trim().toLowerCase() ?? '';

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/products', { signal: controller.signal })
      .then(({ products: currentProducts }) => setCatalogue(currentProducts))
      .catch((error) => {
        if (error.name !== 'AbortError') setCatalogueError(error.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (query) {
      const timer = window.setTimeout(() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
      return () => window.clearTimeout(timer);
    }
  }, [query]);

  const visibleProducts = useMemo(() => catalogue.filter((product) => {
    const categoryName = categories.find((category) => category.id === product.category)?.name ?? '';
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesQuery = !query || `${product.name} ${product.category} ${categoryName}`.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  }), [catalogue, query, selectedCategory]);

  const activeCategory = categories.find((category) => category.id === selectedCategory)?.name;

  return (
    <main>
      <section className="hero page-width">
        <div className="hero-panel">
          <div className="hero-copy">
            <motion.div className="hero-kicker" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}><span className="hero-kicker-dot" /> YOUR NEIGHBOURHOOD, ON THE MOVE</motion.div>
            <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16 }}>Everything you need.<br /><span>Before you even wait.</span></motion.h1>
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>Fresh groceries and everyday favourites, hand-picked nearby and at your door in just 10 minutes.</motion.p>
            <motion.div className="hero-actions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.36 }}><a href="#products" className="button button-lime">Shop the good stuff <ArrowRight size={17} /></a><a href="#categories" className="hero-secondary">See what’s fresh <ArrowDown size={15} /></a></motion.div>
            <div className="hero-trust"><span><ShieldCheck size={15} /> Hand-picked fresh</span><i /> <span><Leaf size={15} /> Neighbourhood-first</span></div>
          </div>
          <div className="hero-art" aria-label="Fresh groceries delivered in ten minutes">
            <motion.div className="hero-image-shadow" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7 }} />
            {!heroImageFailed ? (
              <motion.img className="hero-food-image" src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=980&q=88" alt="A colorful market selection of fresh vegetables" onError={() => setHeroImageFailed(true)} initial={{ opacity: 0, scale: 0.9, rotate: 3 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.75, delay: 0.2 }} />
            ) : (
              <div className="hero-food-fallback" role="img" aria-label="Fresh groceries: vegetables, citrus, and avocados"><span>🥬</span><span>🍊</span><span>🥑</span><span>🍅</span></div>
            )}
            <motion.div className="floating-product floating-orange" animate={{ y: [0, -9, 0], rotate: [-5, -2, -5] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>🍊</motion.div>
            <motion.div className="floating-product floating-avocado" animate={{ y: [0, 8, 0], rotate: [5, 1, 5] }} transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}>🥑</motion.div>
            <motion.div className="hero-delivery-tag" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.65 }}><span className="delivery-tag-icon"><Truck size={18} /></span><span><b>On your way</b><small>Fresh from nearby</small></span><span className="tag-time">10′</span></motion.div>
            <div className="hero-fresh-stamp"><Sparkles size={13} /> FRESH TODAY</div>
          </div>
          <div className="hero-bottom-note"><span>01 — MADE FOR YOUR EVERYDAY</span><span><Clock3 size={14} /> A little more life, less waiting</span></div>
        </div>
        <div className="hero-micro-proof"><span className="proof-star">✳</span><span>Thoughtful picks.<br /><b>Delightfully quick.</b></span><span className="proof-divider" /><span>10<span className="proof-plus"> min</span><small>delivery promise</small></span></div>
      </section>

      <div id="categories"><CategorySection selected={selectedCategory} onSelect={setSelectedCategory} /></div>
      <PromoBanner />

      <section className="products-section page-width" id="products">
        <div className="section-heading product-section-heading">
          <div><span className="eyebrow">{query ? 'YOUR SEARCH, FRESHLY PICKED' : 'LOVED AROUND THE CORNER'}</span><h2>{query ? `Results for “${searchParams.get('q')}”` : activeCategory ? activeCategory : 'Popular Near You'}</h2></div>
          <div className="product-heading-actions">{query && <Link className="text-link" to="/#products">Clear search <ArrowUpRight size={14} /></Link>}<span className="product-count">{visibleProducts.length} fresh finds</span></div>
        </div>
        {catalogueError && <p className="form-error" role="alert">{catalogueError}</p>}
        <div className="product-grid">
          {visibleProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}
        </div>
        {visibleProducts.length === 0 && <div className="empty-search"><span className="empty-search-icon">⌕</span><h3>No fresh finds just yet</h3><p>Try a different product or category name.</p><Link className="button button-dark" to="/">See everything</Link></div>}
        {!query && !activeCategory && <div className="catalog-note"><span className="catalog-line" /><span>GOOD THINGS, CLOSE TO HOME</span><span className="catalog-line" /></div>}
      </section>

      <section className="why-section" id="why-dashora"><div className="why-inner page-width"><div><span className="eyebrow">A BETTER KIND OF QUICK</span><h2>Small errands.<br /><em>Big time back.</em></h2></div><div className="why-card"><span className="why-icon"><Clock3 size={20} /></span><h3>Ten minutes, thoughtfully</h3><p>Close-by stores. Real people. Your everyday made easier.</p></div><div className="why-card"><span className="why-icon why-icon-warm"><Leaf size={20} /></span><h3>Freshness, first</h3><p>Carefully picked essentials from the neighbourhood you love.</p></div></div></section>
      <section className="closing-cta page-width"><div><span className="eyebrow">YOUR NEXT GOOD THING IS CLOSE</span><h2>Ready when you are.</h2></div><a href="#products" className="button button-lime">Find your favourites <ArrowRight size={17} /></a></section>
    </main>
  );
}
