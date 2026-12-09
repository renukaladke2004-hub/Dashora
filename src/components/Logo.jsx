import { Link } from 'react-router-dom';

export default function Logo({ light = false }) {
  return (
    <Link className={`brand-lockup${light ? ' brand-lockup-light' : ''}`} to="/" aria-label="Dashora home">
      <svg className="brand-mark" viewBox="0 0 42 42" role="img" aria-label="Dashora">
        <path d="M5 8.5 18.5 8c9.8-.4 16.9 5.2 17 13.2.1 8.1-7.4 13-17 12.8L5 33.5V8.5Z" fill="currentColor" />
        <path d="m22 13-8.5 9h6l-2 7 10-10h-6l2-6Z" fill="#17152B" />
      </svg>
      <span>DASHORA</span>
    </Link>
  );
}
