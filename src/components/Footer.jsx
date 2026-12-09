import { ArrowUpRight, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import Logo from './Logo.jsx';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main page-width">
        <div className="footer-brand"><Logo light /><p>Good food, good mood.<br />At your door in ten.</p><div className="social-links"><a href="https://www.instagram.com/" aria-label="Instagram"><Instagram size={17} /></a><a href="mailto:hello@dashora.example" aria-label="Email Dashora"><Mail size={17} /></a></div></div>
        <div className="footer-column"><span className="footer-title">The good stuff</span><a href="/#categories">Shop categories</a><a href="/#products">Popular near you</a><a href="/#why-dashora">Why Dashora <ArrowUpRight size={12} /></a></div>
        <div className="footer-column"><span className="footer-title">Say hello</span><a href="mailto:hello@dashora.example"><Mail size={14} /> hello@dashora.example</a><a href="tel:+918000000000"><Phone size={14} /> +91 80000 00000</a><span className="footer-demo-note"><MapPin size={14} /> Demo service · Bengaluru</span></div>
        <div className="footer-note"><span className="eyebrow">FRESHNESS MEETS SPEED</span><p>More time for the<br />things you love.</p><span className="footer-smile">:) delivered with care</span></div>
      </div>
      <div className="footer-bottom page-width"><span>© {new Date().getFullYear()} DASHORA. Made for everyday living.</span><span>Demo experience · No real orders are placed</span></div>
    </footer>
  );
}
