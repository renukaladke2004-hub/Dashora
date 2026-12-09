import { ArrowUpRight, Sparkles } from 'lucide-react';

export default function PromoBanner() {
  return (
    <section className="promo-wrap page-width">
      <div className="promo-banner">
        <div className="promo-sparkle"><Sparkles size={20} /></div>
        <div><span className="eyebrow">A LITTLE EXTRA LOVE</span><h2>Fresh picks. <em>Crazy quick</em> delivery.</h2><p>Your first Dashora dash comes with <strong>free delivery.</strong></p></div>
        <a className="promo-link" href="#products" aria-label="Shop fresh picks"><ArrowUpRight size={21} /></a>
        <span className="promo-orbit orbit-one" /><span className="promo-orbit orbit-two" />
      </div>
    </section>
  );
}
