import { useState, useEffect, useRef } from "react";
import logoImg from "./assets/logo.jpg";
import {
  signInWithGoogle,
  signOutUser,
  onAuthChange,
  loadUserCart,
  saveUserCart,
  loadUserWishlist,
  saveUserWishlist,
  saveUserProfile,
  loadStoreFromFirebase,
  setDocument,
  saveCatalogToFirebase,
  deleteCatalogItem,
  fetchProductReviews,
  addProductReview,
  updateProductRatingAndReviews,
  createCustomerOrder,
  loadAllOrders,
  updateOrderStatusInDb,
} from "./firebase.js";

// ─── BUSINESS CONSTANTS (from .env) ──────────────────────────────────────────
const WA_NUMBER   = import.meta.env.VITE_WHATSAPP_NUMBER   || "917866835940";
const BIZ_EMAIL   = import.meta.env.VITE_BUSINESS_EMAIL    || "chaanderalo.in@gmail.com";
const BIZ_PHONE   = import.meta.env.VITE_BUSINESS_PHONE    || "+917866835940";
const INSTAGRAM   = import.meta.env.VITE_INSTAGRAM_URL     || "https://www.instagram.com/chaanderalo";
const FACEBOOK    = import.meta.env.VITE_FACEBOOK_URL      || "https://www.facebook.com/profile.php?id=61577682175425";
const BIZ_ADDRESS = import.meta.env.VITE_BUSINESS_ADDRESS  || "Pandapara checkpost, Jalpaiguri. WB | India. 735132";
const ADMIN_PW    = import.meta.env.VITE_ADMIN_PASSWORD    || "chaanderalobusi";

// ─── MOCK DATA (empty by default — add real data via admin) ──────────────────
const CATEGORIES = [];
const PRODUCTS = [];
const BANNERS = [];
const FALLBACK_IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300' viewBox='0 0 300 300'%3E%3Crect width='300' height='300' fill='%23F5EFE6'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='14' fill='%238B7355'%3ENo Image%3C/text%3E%3C/svg%3E";
const DEFAULT_ANNOUNCEMENTS = [
  "Free Shipping on Orders Above ₹999",
  "New Collection Available Now",
  "Buy 2 Get 1 Free",
  "Use code GLOW10 for 10% off",
];

// ─── COLORS ───────────────────────────────────────────────────────────────────
const C = {
  cream: "#FAF7F2", beige: "#F5EFE6", blush: "#F9EEE8", pink: "#F7DDD5",
  gold: "#B8965A", goldLight: "#D4B483", brown: "#6B4C35", darkBrown: "#3D2B1F",
  text: "#3D2B1F", textMuted: "#8B7355", border: "#E8DDD0", white: "#FFFEFB",
};

const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Jost:wght@300;400;500;600&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body, #root { width: 100%; max-width: 100%; overflow-x: hidden; }
  body { font-family: 'Jost', sans-serif; background: ${C.cream}; color: ${C.text}; }
  img { max-width: 100%; display: block; }
  button {
    cursor: pointer;
    border: none;
    background: none;
    font-family: inherit;
    transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.15s ease, filter 0.15s ease;
  }
  button:hover {
    filter: brightness(1.05);
  }
  button:active {
    transform: scale(0.96);
    opacity: 0.85;
  }
  .slider-btn {
    transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.15s ease !important;
  }
  .slider-btn:active {
    transform: translateY(-50%) scale(0.9) !important;
    opacity: 0.8;
  }
  .card-hover {
    transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .card-hover:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 16px rgba(61,43,31,0.08);
  }
  .card-hover:active {
    transform: translateY(-2px) scale(0.98);
  }
  input, select, textarea { font-family: inherit; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: ${C.beige}; }
  ::-webkit-scrollbar-thumb { background: ${C.goldLight}; border-radius: 2px; }
  @keyframes slideIn { from { transform: translateX(100%); opacity:0; } to { transform: translateX(0); opacity:1; } }
  @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
  @keyframes ticker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
`;

function useIsCompact(bp = 390) {
  const [v, set] = useState(() => typeof window !== "undefined" ? window.innerWidth <= bp : false);
  useEffect(() => {
    const fn = () => set(typeof window !== "undefined" ? window.innerWidth <= bp : false);
    fn();
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, [bp]);
  return v;
}

// ─── ICONS ────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 20, color, style = {} }) => {
  const icons = {
    menu: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
    heart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>,
    heartFill: <svg width={size} height={size} viewBox="0 0 24 24" fill={color||C.gold} stroke={color||C.gold} strokeWidth="1.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>,
    cart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>,
    chevronRight: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><polyline points="9 18 15 12 9 6"/></svg>,
    chevronLeft: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><polyline points="15 18 9 12 15 6"/></svg>,
    star: <svg width={size} height={size} viewBox="0 0 24 24" fill={color||C.gold} stroke={color||C.gold} strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
    starEmpty: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||C.border} strokeWidth="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
    minus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    user: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    whatsapp: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"#25D366"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>,
    instagram: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>,
    facebook: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"#1877F2"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>,
    mail: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
    phone: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.08 6.08l1.27-.85a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
    location: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
    sparkle: <svg width={size} height={size} viewBox="0 0 24 24" fill={color||C.gold} stroke="none"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/></svg>,
    leaf: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M17 8C8 10 5.9 16.17 3.82 19.5l1.41 1.41C7.12 19.23 10.5 17 12 17c3-1 4-4 4-6 0 0 4-2 4-6 0-2-1-4-3-5z"/></svg>,
    gift: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>,
    flame: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>,
    logout: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
    settings: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
    back: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>,
    candle: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><rect x="8" y="10" width="8" height="12" rx="1"/><line x1="12" y1="10" x2="12" y2="7"/><path d="M12 7c0-1.5 1.5-2 1.5-3.5S12 2 12 2s-1.5.5-1.5 1.5S12 5.5 12 7z"/></svg>,
    filter: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
    sort: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
    package: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
    search: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    share: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>,
    shield: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color||"currentColor"} strokeWidth="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  };
  return <span style={{display:"inline-flex",alignItems:"center",...style}}>{icons[name]||null}</span>;
};

// ─── HERO SLIDER ──────────────────────────────────────────────────────────────
function HeroSlider({ banners }) {
  const isCompact = useIsCompact();
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (!banners.length) return;
    const t = setInterval(() => setCurrent(c => (c + 1) % banners.length), 4500);
    return () => clearInterval(t);
  }, [banners.length]);
  if (!banners.length) return null;
  const b = banners[current];
  const hasText = !!(b.title?.trim() || b.label?.trim());
  return (
    <div style={{ position: "relative", borderRadius: isCompact ? 16 : 20, overflow: "hidden", margin: isCompact ? "0 12px 20px" : "0 16px 24px", height: isCompact ? 240 : 300 }}>
      <img src={b.img} alt={b.title || "Banner"} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "opacity 0.6s" }} />
      {hasText && <div style={{ position: "absolute", inset: 0, background: "rgba(61, 43, 31, 0.45)" }} />}
      {hasText && (
        <div style={{ position: "absolute", inset: 0, padding: isCompact ? "20px" : "32px", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
          {b.label && <div style={{ fontSize: 10, letterSpacing: "0.25em", color: C.goldLight, marginBottom: 10, fontWeight: 600, textTransform: "uppercase" }}>{b.label}</div>}
          {b.title && <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isCompact ? 24 : 32, fontWeight: 600, color: C.white, lineHeight: 1.3, whiteSpace: "pre-line", maxWidth: isCompact ? 280 : 380 }}>{b.title}</div>}
        </div>
      )}
      <button className="slider-btn" onClick={() => setCurrent(c => (c - 1 + banners.length) % banners.length)} style={{ position: "absolute", left: isCompact ? 8 : 12, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.2)", borderRadius: "50%", width: isCompact ? 28 : 32, height: isCompact ? 28 : 32, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name="chevronLeft" size={16} color={C.white} />
      </button>
      <button className="slider-btn" onClick={() => setCurrent(c => (c + 1) % banners.length)} style={{ position: "absolute", right: isCompact ? 8 : 12, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.2)", borderRadius: "50%", width: isCompact ? 28 : 32, height: isCompact ? 28 : 32, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name="chevronRight" size={16} color={C.white} />
      </button>
      <div style={{ position: "absolute", bottom: 14, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 6 }}>
        {banners.map((_, i) => <div key={i} style={{ width: i === current ? 18 : 6, height: 6, borderRadius: 3, background: i === current ? C.white : "rgba(255,255,255,0.4)", transition: "all 0.3s" }} />)}
      </div>
    </div>
  );
}

// ─── PRODUCT CARD ─────────────────────────────────────────────────────────────
function ProductCard({ product, wishlist, onWishlist, onAddCart, onView }) {
  const inWishlist = wishlist.includes(product.id);
  return (
    <div className="card-hover" onClick={() => onView(product)} style={{ background: C.white, borderRadius: 16, overflow: "hidden", border: `1px solid ${C.border}`, cursor: "pointer", animation: "fadeIn 0.4s ease" }}>
      <div style={{ position: "relative" }}>
        <img src={product.img || FALLBACK_IMG} alt={product.name} style={{ width: "100%", height: 160, objectFit: "cover" }} onError={e => { e.target.onerror=null; e.target.src=FALLBACK_IMG; }} />
        {!product.inStock && <div style={{ position: "absolute", top: 8, left: 8, background: C.brown, color: C.white, fontSize: 10, padding: "3px 8px", borderRadius: 4, letterSpacing: "0.08em" }}>SOLD OUT</div>}
        <button onClick={e => { e.stopPropagation(); onWishlist(product.id); }} style={{ position: "absolute", top: 8, right: 8, background: "rgba(255,255,255,0.85)", borderRadius: "50%", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name={inWishlist ? "heartFill" : "heart"} size={16} />
        </button>
      </div>
      <div style={{ padding: "12px 12px 14px" }}>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, fontWeight: 600, color: C.darkBrown, marginBottom: 3 }}>{product.name}</div>
        <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 8, letterSpacing: "0.04em" }}>{product.fragrance}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
          <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.darkBrown }}>₹{product.price}</span>
          {product.originalPrice && <span style={{ fontSize: 12, color: C.textMuted, textDecoration: "line-through" }}>₹{product.originalPrice}</span>}
        </div>
        <button onClick={e => { e.stopPropagation(); onAddCart(product); }} disabled={!product.inStock} style={{ width: "100%", background: product.inStock ? C.brown : C.border, color: product.inStock ? C.white : C.textMuted, padding: "9px 0", fontSize: 11, letterSpacing: "0.12em", fontWeight: 600, borderRadius: 6 }}>
          {product.inStock ? "ADD TO CART" : "OUT OF STOCK"}
        </button>
      </div>
    </div>
  );
}

function Stars({ rating, size = 14 }) {
  return (
    <span style={{ display: "flex", gap: 2 }}>
      {[1,2,3,4,5].map(i => <Icon key={i} name={i <= Math.round(rating) ? "star" : "starEmpty"} size={size} />)}
    </span>
  );
}

// ─── HEADER ANNOUNCEMENT ──────────────────────────────────────────────────────
function HeaderAnnouncement({ items, onClick }) {
  const doubled = [...items, ...items];
  return (
    <div onClick={onClick} style={{ flex: 1, overflow: "hidden", cursor: "pointer", maxWidth: "100%", padding: "4px 0" }}>
      <div style={{ display: "flex", gap: 24, animation: "ticker 18s linear infinite", width: "max-content" }}>
        {doubled.map((item, i) => (
          <span key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: C.brown, letterSpacing: "0.04em", whiteSpace: "nowrap", fontWeight: 500 }}>
            <Icon name="sparkle" size={10} color={C.gold} />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── HEADER ───────────────────────────────────────────────────────────────────
function Header({ cartCount, wishlistCount, onMenu, onCart, onWishlist, onHome, announcements = [] }) {
  const isCompact = useIsCompact();
  return (
    <div style={{ background: C.cream, padding: isCompact ? "16px 12px 0" : "20px 20px 0", position: "relative" }}>
      {/* Round Logo in Top Left */}
      <img
        src={logoImg}
        alt="Chaanderalo Logo"
        style={{
          position: "absolute",
          top: isCompact ? 10 : 16,
          left: isCompact ? 12 : 20,
          width: isCompact ? 40 : 50,
          height: isCompact ? 40 : 50,
          borderRadius: "50%",
          objectFit: "cover",
          border: `1.5px solid ${C.border}`,
          cursor: "pointer",
          transition: "transform 0.2s ease"
        }}
        onClick={onHome}
        className="card-hover"
      />
      <div style={{ display: "flex", alignItems: "center", flexDirection: "column", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: isCompact ? 8 : 10, marginBottom: 6 }}>
          <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isCompact ? 22 : 28, fontWeight: 600, letterSpacing: isCompact ? "0.08em" : "0.12em", color: C.darkBrown }}>CHAANDERALO</span>
        </div>
        <p style={{ fontSize: 12, color: C.textMuted, textAlign: "center", lineHeight: 1.5, maxWidth: 280 }}>Handcrafted eco-friendly products made with love.</p>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderTop: `1px solid ${C.border}` }}>
        <button onClick={onMenu} style={{ padding: "6px 8px" }}><Icon name="menu" size={22} color={C.darkBrown} /></button>
        
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button onClick={onWishlist} style={{ position: "relative", padding: "6px 8px" }}>
            <Icon name="heart" size={22} color={C.darkBrown} />
            {wishlistCount > 0 && <span style={{ position: "absolute", top: 2, right: 2, background: C.gold, color: C.white, borderRadius: "50%", width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700 }}>{wishlistCount}</span>}
          </button>
          <button onClick={onCart} style={{ position: "relative", padding: "6px 8px" }}>
            <Icon name="cart" size={22} color={C.darkBrown} />
            {cartCount > 0 && <span style={{ position: "absolute", top: 2, right: 2, background: C.gold, color: C.white, borderRadius: "50%", width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700 }}>{cartCount}</span>}
          </button>
          {/* User profile button removed from header per user request */}
        </div>
      </div>

      {/* Announcement Bar: Placed below navigation, above ALL PRODUCTS banner */}
      {announcements.length > 0 && (
        <div style={{ borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, background: C.blush, margin: isCompact ? "0 -12px" : "0 -20px", padding: "8px 0", overflow: "hidden" }}>
          <HeaderAnnouncement items={announcements} onClick={onHome} />
        </div>
      )}
    </div>
  );
}

// ─── DRAWER MENU (Admin link REMOVED — access via URL /#admin) ────────────────
function DrawerMenu({ open, onClose, onNavigate, categories }) {
  const isCompact = useIsCompact();
  if (!open) return null;
  const items = [
    { label: "Home", page: "home" },
    { label: "All Products", page: "products" },
    { label: "About Us", page: "about" },
    { label: "Customize Order", page: "customize" },
    ...categories.map(c => ({ label: c.name, page: "category", data: c })),
    { label: "Wishlist", page: "wishlist" },
    { label: "My Account", page: "account" },
    // ── Admin is intentionally NOT listed here ──
    // Access admin at: yoursite.com/#admin
  ];
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex" }}>
      <div onClick={onClose} style={{ flex: 1, background: "rgba(61,43,31,0.4)" }} />
      <div style={{ width: isCompact ? "82vw" : 280, maxWidth: 280, background: C.white, height: "100%", overflow: "auto", animation: "slideIn 0.28s ease", padding: "32px 0" }}>
        <div style={{ padding: "0 24px 24px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: C.darkBrown }}>CHAANDERALO</span>
            <button onClick={onClose}><Icon name="x" size={20} color={C.brown} /></button>
          </div>
          <div style={{ fontSize: 11, color: C.textMuted, marginTop: 4 }}>Where every candle tells a story.</div>
        </div>
        <div style={{ padding: "12px 0" }}>
          {items.map((item, i) => (
            <button key={i} onClick={() => { onNavigate(item); onClose(); }} style={{ width: "100%", textAlign: "left", padding: "13px 24px", fontSize: 14, color: C.darkBrown, letterSpacing: "0.04em", borderBottom: `1px solid ${C.beige}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              {item.label}
              <Icon name="chevronRight" size={14} color={C.textMuted} />
            </button>
          ))}
        </div>
        <div style={{ padding: "24px", borderTop: `1px solid ${C.border}`, marginTop: "8px", background: C.cream }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.textMuted, letterSpacing: "0.08em", marginBottom: 12, textTransform: "uppercase" }}>Contact Us</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <a href={`tel:${BIZ_PHONE}`} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: C.darkBrown, fontSize: 13, fontWeight: 500 }}>
              <Icon name="phone" size={15} color={C.gold} />
              <span>{BIZ_PHONE}</span>
            </a>
            <a href={`mailto:${BIZ_EMAIL}`} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: C.darkBrown, fontSize: 13, fontWeight: 500, wordBreak: "break-all" }}>
              <Icon name="mail" size={15} color={C.gold} />
              <span>{BIZ_EMAIL}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── HOME PAGE ────────────────────────────────────────────────────────────────
function HomePage({ wishlist, onWishlist, onAddCart, onCategory, onProduct, categories, products, banners }) {
  const isCompact = useIsCompact();
  const benefits = [
    { icon: "candle", label: "100% Eco-Friendly" },
    { icon: "heart", label: "Handmade with Love" },
    { icon: "flame", label: "Premium Fragrance" },
    { icon: "gift", label: "Perfect for Gifting" },
  ];
  return (
    <div>
      {/* Banner slider section placed at the top, directly below the announcement bar */}
      <HeroSlider banners={banners} />

      {/* "ALL PRODUCTS" title banner */}
      <div style={{ background: C.blush, borderTop: `1px solid ${C.pink}`, borderBottom: `1px solid ${C.pink}`, padding: isCompact ? "16px 12px" : "24px 20px", textAlign: "center", letterSpacing: "0.15em" }}>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isCompact ? 26 : 36, fontWeight: 600, color: C.darkBrown, textTransform: "uppercase", margin: 0 }}>
          ALL PRODUCTS
        </h1>
      </div>
      <div style={{ margin: isCompact ? "8px 12px 12px" : "12px 16px 16px", padding: isCompact ? "8px 12px" : "10px 16px", background: C.blush, borderRadius: 14, border: `1px solid ${C.pink}`, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Icon name="sparkle" size={12} color={C.gold} style={{ display: "flex", flexShrink: 0 }} />
          <p style={{ fontSize: isCompact ? 10.5 : 12, color: C.brown, lineHeight: 1.5, flex: 1, margin: "0 6px", whiteSpace: "nowrap" }}>All our products are categorized by theme for easy discovery.</p>
          <Icon name="sparkle" size={12} color={C.gold} style={{ display: "flex", flexShrink: 0 }} />
        </div>
      </div>
      <div style={{ padding: "0 16px 28px" }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, letterSpacing: "0.1em", color: C.darkBrown, marginBottom: 4 }}>SHOP BY CATEGORY</h2>
          <Icon name="heart" size={16} color={C.gold} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
          {categories.map(cat => (
            <div key={cat.id} className="card-hover" onClick={() => onCategory(cat)} style={{ background: C.white, borderRadius: 14, overflow: "hidden", border: `1px solid ${C.border}`, cursor: "pointer" }}>
              <div style={{ position: "relative" }}>
                <img src={cat.img} alt={cat.name} style={{ width: "100%", height: 120, objectFit: "cover" }} />
                <button style={{ position: "absolute", bottom: 8, right: 8, background: "rgba(255,255,255,0.9)", borderRadius: "50%", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon name="chevronRight" size={14} color={C.brown} />
                </button>
              </div>
              <div style={{ padding: "10px 12px" }}>
                <div style={{ fontFamily: "'Jost', sans-serif", fontSize: 11, fontWeight: 600, color: C.darkBrown, letterSpacing: "0.06em" }}>{cat.name.toUpperCase()}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ padding: "0 16px 24px" }}>
        <div style={{ textAlign: "center", margin: "24px 0 16px" }}>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: C.darkBrown }}>Trending Now</h2>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
          {products.slice(0, 4).map(p => (
            <ProductCard key={p.id} product={p} wishlist={wishlist} onWishlist={onWishlist} onAddCart={onAddCart} onView={onProduct} />
          ))}
        </div>
      </div>
      <div style={{ background: C.beige, borderTop: `1px solid ${C.border}`, padding: isCompact ? "16px 8px" : "24px 16px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: isCompact ? 6 : 16 }}>
          {benefits.map((b, i) => (
            <div key={i} style={{ textAlign: "center", padding: isCompact ? "8px 2px" : "16px 8px" }}>
              <div style={{ marginBottom: 6, display: "flex", justifyContent: "center" }}><Icon name={b.icon} size={isCompact ? 20 : 28} color={C.gold} /></div>
              <div style={{ fontSize: isCompact ? 9 : 11, color: C.brown, fontWeight: 500, letterSpacing: "0.02em", lineHeight: 1.2 }}>{b.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── CATEGORY PAGE ────────────────────────────────────────────────────────────
function CategoryPage({ category, wishlist, onWishlist, onAddCart, onProduct, onBack, products }) {
  const isCompact = useIsCompact();
  const [sort, setSort] = useState("default");
  const categoryProducts = products.filter(p => p.categoryId === category.id);
  const sorted = [...categoryProducts].sort((a, b) => {
    if (sort === "priceLow") return a.price - b.price;
    if (sort === "priceHigh") return b.price - a.price;
    if (sort === "rating") return b.rating - a.rating;
    return 0;
  });
  return (
    <div>
      <div style={{ position: "relative", height: 160, overflow: "hidden" }}>
        <img src={category.img} alt={category.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: "rgba(61,43,31,0.55)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 26, fontWeight: 600, color: C.white, textAlign: "center", marginBottom: 6 }}>{category.name}</h1>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.8)", textAlign: "center" }}>{category.desc}</p>
        </div>
        <button onClick={onBack} style={{ position: "absolute", top: 12, left: 12, background: "rgba(255,255,255,0.2)", borderRadius: "50%", width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name="back" size={16} color={C.white} />
        </button>
      </div>
      <div style={{ padding: "16px 16px 8px", display: "flex", justifyContent: "space-between", alignItems: isCompact ? "flex-start" : "center", flexDirection: isCompact ? "column" : "row", gap: isCompact ? 10 : 0 }}>
        <span style={{ fontSize: 12, color: C.textMuted }}>{sorted.length} products</span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="sort" size={14} color={C.textMuted} />
          <select value={sort} onChange={e => setSort(e.target.value)} style={{ fontSize: 12, color: C.brown, background: C.white, border: `1px solid ${C.border}`, borderRadius: 6, padding: "4px 8px" }}>
            <option value="default">Default</option>
            <option value="priceLow">Price: Low to High</option>
            <option value="priceHigh">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>
      <div style={{ padding: "8px 16px 24px", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
        {sorted.length > 0 ? sorted.map(p => (
          <ProductCard key={p.id} product={p} wishlist={wishlist} onWishlist={onWishlist} onAddCart={onAddCart} onView={onProduct} />
        )) : (
          <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "40px 0", color: C.textMuted }}>
            <Icon name="candle" size={40} color={C.border} style={{ justifyContent: "center", marginBottom: 12 }} />
            <p>No products in this category yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── PRODUCT DETAIL ───────────────────────────────────────────────────────────
function ProductDetailPage({ product, wishlist, onWishlist, onAddCart, onBack, onProduct, products, user, onLoginRedirect }) {
  const isCompact = useIsCompact();
  const [imgIdx, setImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviews, setReviews] = useState([]);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let active = true;
    fetchProductReviews(product.id).then(res => {
      if (active) {
        setReviews(res);
      }
    });
    return () => { active = false; };
  }, [product.id]);

  const related = products.filter(p => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);

  const submitReview = async () => {
    if (!reviewText.trim()) return;
    const reviewData = { 
      name: user ? user.name : "Anonymous", 
      photoURL: user ? user.photoURL : null,
      rating: reviewRating, 
      text: reviewText, 
      date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) 
    };
    try {
      await addProductReview(product.id, reviewData);
      await updateProductRatingAndReviews(product.id);
      const updated = await fetchProductReviews(product.id);
      setReviews(updated);
    } catch (err) {
      console.warn("Failed to submit review", err);
    }
    setReviewText(""); setReviewRating(5);
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#product-${product.id}`;
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: `Check out this beautiful handcrafted candle: ${product.name}`,
        url: shareUrl,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl)
        .then(() => {
          setToast("Product link copied!");
          setTimeout(() => setToast(""), 2500);
        })
        .catch(() => {
          setToast("Failed to copy link");
          setTimeout(() => setToast(""), 2500);
        });
    }
  };

  const images = Array.isArray(product.images) && product.images.length > 0 ? product.images : (product.img ? [product.img] : []);

  return (
    <div>
      <div style={{ position: "relative" }}>
        <img src={images[imgIdx] || FALLBACK_IMG} alt={product.name} style={{ width: "100%", height: isCompact ? 240 : 300, objectFit: "cover" }} onError={e => { e.target.onerror=null; e.target.src=FALLBACK_IMG; }} />
        <button onClick={onBack} style={{ position: "absolute", top: 12, left: 12, background: "rgba(255,255,255,0.85)", borderRadius: "50%", width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name="back" size={16} color={C.brown} />
        </button>
        <button onClick={() => onWishlist(product.id)} style={{ position: "absolute", top: 12, right: 12, background: "rgba(255,255,255,0.85)", borderRadius: "50%", width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name={wishlist.includes(product.id) ? "heartFill" : "heart"} size={18} />
        </button>
        <button onClick={handleShare} style={{ position: "absolute", top: 54, right: 12, background: "rgba(255,255,255,0.85)", borderRadius: "50%", width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name="share" size={16} color={C.brown} />
        </button>
        {images.length > 1 && (
          <>
            <button className="slider-btn" onClick={() => setImgIdx(c => (c - 1 + images.length) % images.length)} style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.7)", borderRadius: "50%", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="chevronLeft" size={14} color={C.brown} />
            </button>
            <button className="slider-btn" onClick={() => setImgIdx(c => (c + 1) % images.length)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.7)", borderRadius: "50%", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="chevronRight" size={14} color={C.brown} />
            </button>
          </>
        )}
        {images.length > 1 && (
          <div style={{ position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 6 }}>
            {images.map((_, i) => <button key={i} onClick={() => setImgIdx(i)} style={{ width: i === imgIdx ? 18 : 7, height: 7, borderRadius: 4, background: i === imgIdx ? C.gold : "rgba(255,255,255,0.6)", border: "none" }} />)}
          </div>
        )}
      </div>
      <div style={{ padding: "20px 16px" }}>
        <div style={{ marginBottom: 4, fontSize: 11, color: C.textMuted, letterSpacing: "0.08em" }}>{product.fragrance}</div>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 26, fontWeight: 600, color: C.darkBrown, marginBottom: 8 }}>{product.name}</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <Stars rating={product.rating} />
          <span style={{ fontSize: 12, color: C.textMuted }}>({product.reviews} reviews)</span>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 26, fontWeight: 600, color: C.darkBrown }}>₹{product.price}</span>
          {product.originalPrice && <span style={{ fontSize: 14, color: C.textMuted, textDecoration: "line-through" }}>₹{product.originalPrice}</span>}
          {product.originalPrice && <span style={{ fontSize: 12, color: "#6B8F4A", fontWeight: 600 }}>{Math.round((1 - product.price / product.originalPrice) * 100)}% off</span>}
        </div>
        <p style={{ fontSize: 14, color: C.brown, lineHeight: 1.7, marginBottom: 16 }}>{product.desc}</p>
        <div style={{ background: C.blush, borderRadius: 10, padding: "12px 16px", marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: C.brown, marginBottom: 6 }}>FRAGRANCE NOTES</div>
          <div style={{ fontSize: 13, color: C.darkBrown }}>{product.fragrance}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, color: C.brown, fontWeight: 500 }}>Quantity</span>
          <div style={{ display: "flex", alignItems: "center", border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
            <button onClick={() => setQty(q => Math.max(1, q - 1))} style={{ width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", background: C.beige }}><Icon name="minus" size={14} color={C.brown} /></button>
            <span style={{ width: 36, textAlign: "center", fontSize: 14, fontWeight: 600, color: C.darkBrown }}>{qty}</span>
            <button onClick={() => setQty(q => q + 1)} style={{ width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", background: C.beige }}><Icon name="plus" size={14} color={C.brown} /></button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexDirection: isCompact ? "column" : "row" }}>
          <button disabled={!product.inStock} onClick={() => onAddCart({ ...product, qty })} style={{ flex: 1, background: product.inStock ? C.darkBrown : C.border, color: product.inStock ? C.white : C.textMuted, padding: "14px 0", fontSize: 12, letterSpacing: "0.14em", fontWeight: 600, borderRadius: 8 }}>
            {product.inStock ? "ADD TO CART" : "OUT OF STOCK"}
          </button>
          <button disabled={!product.inStock} onClick={async () => {
            if (!user) { onLoginRedirect(); return; }
            const total = product.price * qty;
            const lines = `• ${product.name} x${qty} = ₹${total}`;
            const orderData = {
              userId: user.uid,
              name: user.name || "Anonymous",
              email: user.email || "anonymous",
              product: `${product.name} (x${qty})`,
              amount: total,
              status: "Pending",
              date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
              items: [{ id: product.id, name: product.name, qty: qty, price: product.price }]
            };
            try {
              await createCustomerOrder(orderData);
            } catch (e) {
              console.warn("Failed to create order in Firestore", e);
            }
            const msg = encodeURIComponent(`Hi Chaanderalo! I'd like to place an order.\n\nName: ${user.name}\n\nOrder:\n${lines}\n\nTotal: ₹${total}\n\nPlease confirm availability.`);
            window.open(`https://wa.me/${WA_NUMBER}?text=${msg}`, "_blank");
          }} style={{ flex: 1, background: product.inStock ? "#25D366" : C.border, color: product.inStock ? C.white : C.textMuted, padding: "14px 0", fontSize: 12, letterSpacing: "0.14em", fontWeight: 600, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Icon name="whatsapp" size={18} color={product.inStock ? C.white : C.textMuted} />
            ORDER NOW
          </button>
        </div>
      </div>
      <div style={{ padding: "0 16px 24px", borderTop: `1px solid ${C.border}` }}>
        <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: C.darkBrown, padding: "20px 0 16px" }}>Reviews</h3>
        {user ? (
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              {user.photoURL ? (
                <img src={user.photoURL} alt="" style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} />
              ) : (
                <div style={{ width: 24, height: 24, borderRadius: "50%", background: C.blush, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: C.gold }}>{(user.name?.[0] || "U").toUpperCase()}</span>
                </div>
              )}
              <span style={{ fontSize: 13, color: C.brown }}>Reviewing as <strong>{user.name}</strong></span>
            </div>
            <div style={{ marginBottom: 10, display: "flex", gap: 4 }}>
              {[1,2,3,4,5].map(i => <button key={i} onClick={() => setReviewRating(i)}><Icon name={i <= reviewRating ? "star" : "starEmpty"} size={20} /></button>)}
            </div>
            <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} placeholder="Share your experience..." style={{ width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.darkBrown, background: C.white, resize: "none", height: 80, marginBottom: 10 }} />
            <button onClick={submitReview} style={{ background: C.gold, color: C.white, padding: "10px 24px", fontSize: 12, letterSpacing: "0.12em", fontWeight: 600, borderRadius: 6 }}>SUBMIT REVIEW</button>
          </div>
        ) : (
          <div style={{ background: C.blush, borderRadius: 10, padding: "16px", marginBottom: 20, textAlign: "center", border: `1px solid ${C.pink}` }}>
            <p style={{ fontSize: 13, color: C.brown, marginBottom: 10 }}>Please sign in to write a review for this product.</p>
            <button onClick={onLoginRedirect} style={{ background: C.darkBrown, color: C.white, padding: "8px 18px", fontSize: 11, letterSpacing: "0.08em", fontWeight: 600, borderRadius: 6 }}>
              SIGN IN WITH GOOGLE
            </button>
          </div>
        )}
        {reviews.map((r, i) => (
          <div key={i} style={{ padding: "14px 0", borderTop: `1px solid ${C.beige}`, display: "flex", gap: 12 }}>
            {r.photoURL ? (
              <img src={r.photoURL} alt="" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
            ) : (
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: C.blush, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.gold }}>{(r.name?.[0] || "A").toUpperCase()}</span>
              </div>
            )}
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.darkBrown }}>{r.name}</div>
                <div style={{ fontSize: 11, color: C.textMuted }}>{r.date}</div>
              </div>
              <Stars rating={r.rating} size={12} />
              <p style={{ fontSize: 13, color: C.brown, marginTop: 6, lineHeight: 1.6 }}>{r.text}</p>
            </div>
          </div>
        ))}
      </div>
      {related.length > 0 && (
        <div style={{ padding: "0 16px 28px", borderTop: `1px solid ${C.border}` }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: C.darkBrown, padding: "20px 0 16px" }}>You May Also Like</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            {related.map(p => <ProductCard key={p.id} product={p} wishlist={wishlist} onWishlist={onWishlist} onAddCart={onAddCart} onView={onProduct} />)}
          </div>
        </div>
      )}
      {toast && (
        <div style={{ position: "fixed", bottom: 80, left: "50%", transform: "translateX(-50%)", background: "rgba(61, 43, 31, 0.9)", color: C.white, padding: "10px 20px", borderRadius: 30, fontSize: 12, fontWeight: 500, letterSpacing: "0.06em", zIndex: 3000, boxShadow: "0 4px 12px rgba(0,0,0,0.15)", animation: "fadeIn 0.2s ease" }}>
          {toast}
        </div>
      )}
    </div>
  );
}

// ─── ABOUT US PAGE ────────────────────────────────────────────────────────────
function AboutUsPage({ onBack }) {
  const isCompact = useIsCompact();
  return (
    <div style={{ padding: isCompact ? "0 12px 28px" : "0 20px 36px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: isCompact ? "16px 0 20px" : "20px 0 24px" }}>
        <button onClick={onBack}><Icon name="back" size={20} color={C.brown} /></button>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isCompact ? 20 : 22, fontWeight: 600, color: C.darkBrown }}>About Us</h1>
      </div>
      <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: isCompact ? "20px 16px" : "24px 20px", display: "flex", flexDirection: "column", gap: 18, animation: "fadeIn 0.4s ease" }}>
        <div style={{ textAlign: "center", marginBottom: 6 }}>
          <span style={{ fontSize: 10, letterSpacing: "0.25em", color: C.gold, fontWeight: 600, textTransform: "uppercase" }}>Our Story</span>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isCompact ? 22 : 24, fontWeight: 600, color: C.darkBrown, marginTop: 4 }}>CHAANDERALO</h2>
        </div>
        <p style={{ fontSize: isCompact ? 13 : 14, color: C.brown, lineHeight: 1.8 }}>
          Hi, I'm the person behind Chaanderalo. 🌙
        </p>
        <p style={{ fontSize: isCompact ? 13 : 14, color: C.brown, lineHeight: 1.8 }}>
          Chaanderalo began its journey on 1st May 2025, starting with a simple idea and a passion for creating something meaningful with my own hands. What started as a small dream has slowly grown into a brand built on creativity, warmth, and the love of handmade products.
        </p>
        <p style={{ fontSize: isCompact ? 13 : 14, color: C.brown, lineHeight: 1.8 }}>
          At Chaanderalo, every candle is handcrafted with care and attention to detail. I love creating unique pieces that evoke memories, emotions, and little moments of happiness. From nostalgic fragrances and themed collections to customized gifts, each product is designed to tell its own story.
        </p>
        <p style={{ fontSize: isCompact ? 13 : 14, color: C.brown, lineHeight: 1.8 }}>
          Being a small homegrown business, I believe in creating products that feel personal and thoughtful. Every order is made with the hope that it will bring a little warmth, comfort, and joy into someone's life.
        </p>
        <p style={{ fontSize: isCompact ? 13 : 14, color: C.brown, lineHeight: 1.8 }}>
          The name Chaanderalo, meaning moonlight, reflects everything I want this brand to be a gentle glow that makes ordinary moments feel special. Whether you're buying a gift for a loved one or a candle for yourself, I hope you find something that speaks to you.
        </p>
        <p style={{ fontSize: isCompact ? 13 : 14, color: C.brown, lineHeight: 1.8 }}>
          Thank you for supporting my journey since day one. Every order, every share, and every kind word helps this dream grow a little brighter.
        </p>
        <div style={{ borderTop: `1px solid ${C.beige}`, paddingTop: 16, marginTop: 8, textAlign: "center" }}>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isCompact ? 16 : 18, fontStyle: "italic", color: C.darkBrown }}>With love,</div>
          <div style={{ fontSize: isCompact ? 12 : 13, fontWeight: 600, color: C.gold, marginTop: 4, letterSpacing: "0.08em" }}>Suchismita</div>
        </div>
      </div>
    </div>
  );
}

// ─── CUSTOMIZE ORDER PAGE ─────────────────────────────────────────────────────
function CustomizeOrderPage({ onBack }) {
  const isCompact = useIsCompact();
  const [customText, setCustomText] = useState("");

  const handleSend = () => {
    const defaultMsg = "Hey! I want to customize a product with Chaanderalo. Please let me know how I can choose custom fragrances, shapes, or gift packing.";
    const textToSend = customText.trim() ? `Hey! I want to customize something with Chaanderalo:\n\n${customText.trim()}` : defaultMsg;
    const msg = encodeURIComponent(textToSend);
    window.open(`https://wa.me/${WA_NUMBER}?text=${msg}`, "_blank");
  };

  const options = [
    { title: "Custom Fragrances", desc: "Select and blend your own unique scent combinations from our premium fragrance oils." },
    { title: "Custom Shapes & Colors", desc: "Design candles in specific vessels, colors, or shapes to match your home decor or events." },
    { title: "Bulk & Gift Hampers", desc: "Get customized labeling, tags, and packaging for weddings, corporate gifting, or birthdays." }
  ];

  return (
    <div style={{ padding: isCompact ? "0 12px 28px" : "0 20px 36px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: isCompact ? "16px 0 20px" : "20px 0 24px" }}>
        <button onClick={onBack}><Icon name="back" size={20} color={C.brown} /></button>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isCompact ? 20 : 22, fontWeight: 600, color: C.darkBrown }}>Customize Order</h1>
      </div>
      <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: isCompact ? "20px 16px" : "28px 24px", display: "flex", flexDirection: "column", gap: 20, animation: "fadeIn 0.4s ease" }}>
        <div style={{ textAlign: "center", marginBottom: 4 }}>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: isCompact ? 22 : 24, fontWeight: 600, color: C.darkBrown, marginTop: 4 }}>Create a Candle That's Uniquely Yours</h2>
        </div>
        
        <p style={{ fontSize: isCompact ? 13 : 14, color: C.brown, lineHeight: 1.7, textAlign: "center" }}>
          We love crafting custom orders! Whether it's a specific scent blend, specialized candle designs, or personalized gift hampers for your special occasions, we bring your vision to life.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {options.map((opt, idx) => (
            <div key={idx} style={{ background: C.cream, borderRadius: 12, padding: 14, border: `1px solid ${C.border}` }}>
              <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.darkBrown, marginBottom: 4 }}>{opt.title}</h3>
              <p style={{ fontSize: 12, color: C.brown, lineHeight: 1.5 }}>{opt.desc}</p>
            </div>
          ))}
        </div>

        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 18, marginTop: 6 }}>
          <label style={{ fontSize: 11, color: C.textMuted, letterSpacing: "0.06em", fontWeight: 600, display: "block", marginBottom: 8, textTransform: "uppercase" }}>Describe Your Custom Request</label>
          <textarea
            value={customText}
            onChange={e => setCustomText(e.target.value)}
            placeholder="Tell us what you want to customize (e.g. Lavender and Rose scent in a gold ceramic jar for a birthday gift...)"
            style={{ width: "100%", padding: "12px 14px", border: `1px solid ${C.border}`, borderRadius: 10, fontSize: 13, color: C.darkBrown, background: C.white, resize: "none", height: 100, marginBottom: 16, outline: "none", fontFamily: "inherit" }}
          />
          <button onClick={handleSend} style={{ width: "100%", background: "#25D366", color: C.white, padding: "14px 0", fontSize: 13, letterSpacing: "0.1em", fontWeight: 600, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <Icon name="whatsapp" size={20} color={C.white} />
            CUSTOMIZE VIA WHATSAPP
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── WISHLIST ─────────────────────────────────────────────────────────────────
function WishlistPage({ wishlist, onRemove, onAddCart, onProduct, onBack, products }) {
  const isCompact = useIsCompact();
  const items = products.filter(p => wishlist.includes(p.id));
  return (
    <div style={{ padding: "0 16px 28px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "20px 0 16px" }}>
        <button onClick={onBack}><Icon name="back" size={20} color={C.brown} /></button>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: C.darkBrown }}>My Wishlist</h1>
        <span style={{ fontSize: 12, color: C.textMuted }}>({items.length})</span>
      </div>
      {items.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: C.textMuted }}>
          <Icon name="heart" size={48} color={C.border} style={{ justifyContent: "center", marginBottom: 16 }} />
          <p style={{ marginBottom: 8 }}>Your wishlist is empty</p>
          <p style={{ fontSize: 12 }}>Save products you love</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {items.map(p => (
            <div key={p.id} style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: "hidden", display: "flex", flexDirection: isCompact ? "column" : "row" }}>
              <img onClick={() => onProduct(p)} src={p.img} alt={p.name} style={{ width: isCompact ? "100%" : 100, height: isCompact ? 180 : "auto", objectFit: "cover", cursor: "pointer" }} />
              <div style={{ padding: "12px 14px", flex: 1 }}>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.darkBrown, marginBottom: 4 }}>{p.name}</div>
                <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 8 }}>{p.fragrance}</div>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.darkBrown, marginBottom: 10 }}>₹{p.price}</div>
                <div style={{ display: "flex", gap: 8, flexDirection: isCompact ? "column" : "row" }}>
                  <button onClick={() => onAddCart(p)} disabled={!p.inStock} style={{ flex: 1, background: p.inStock ? C.brown : C.border, color: p.inStock ? C.white : C.textMuted, padding: "8px 0", fontSize: 10, letterSpacing: "0.12em", fontWeight: 600, borderRadius: 6 }}>
                    {p.inStock ? "ADD TO CART" : "OUT OF STOCK"}
                  </button>
                  <button onClick={() => onRemove(p.id)} style={{ width: isCompact ? "100%" : 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${C.border}`, borderRadius: 6 }}>
                    <Icon name="trash" size={14} color={C.textMuted} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── CART ─────────────────────────────────────────────────────────────────────
function CartPage({ cart, onUpdate, onRemove, onBack, user }) {
  const isCompact = useIsCompact();
  const [name, setName] = useState(user?.name || "");
  const total = cart.reduce((s, i) => s + i.price * (i.qty || 1), 0);
  const checkout = async () => {
    if (!name.trim()) { alert("Please enter your name to continue"); return; }
    const lines = cart.map(i => `• ${i.name} x${i.qty || 1} = ₹${i.price * (i.qty || 1)}`).join("\n");
    
    const orderData = {
      userId: user ? user.uid : "anonymous",
      name: name,
      email: user ? user.email : "anonymous",
      product: cart.map(i => `${i.name} (x${i.qty || 1})`).join(", "),
      amount: total,
      status: "Pending",
      date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      items: cart.map(i => ({ id: i.id, name: i.name, qty: i.qty || 1, price: i.price }))
    };

    try {
      await createCustomerOrder(orderData);
    } catch (e) {
      console.warn("Failed to create order in Firestore", e);
    }

    const msg = encodeURIComponent(`Hi Chaanderalo! I'd like to place an order.\n\nName: ${name}\n\nOrder:\n${lines}\n\nTotal: ₹${total}\n\nPlease confirm availability.`);
    window.open(`https://wa.me/${WA_NUMBER}?text=${msg}`, "_blank");
  };
  return (
    <div style={{ padding: "0 16px 100px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "20px 0 16px" }}>
        <button onClick={onBack}><Icon name="back" size={20} color={C.brown} /></button>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: C.darkBrown }}>My Cart</h1>
        <span style={{ fontSize: 12, color: C.textMuted }}>({cart.reduce((s, i) => s + (i.qty || 1), 0)} items)</span>
      </div>
      {cart.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: C.textMuted }}>
          <Icon name="cart" size={48} color={C.border} style={{ justifyContent: "center", marginBottom: 16 }} />
          <p>Your cart is empty</p>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
            {cart.map((item, idx) => (
              <div key={idx} style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, overflow: "hidden", display: "flex", flexDirection: isCompact ? "column" : "row" }}>
                <img src={item.img} alt={item.name} style={{ width: isCompact ? "100%" : 90, height: isCompact ? 180 : "auto", objectFit: "cover" }} />
                <div style={{ padding: "12px 14px", flex: 1 }}>
                  <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 15, fontWeight: 600, color: C.darkBrown, marginBottom: 3 }}>{item.name}</div>
                  <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 8 }}>{item.fragrance}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: isCompact ? "flex-start" : "center", flexDirection: isCompact ? "column" : "row", gap: isCompact ? 10 : 0 }}>
                    <div style={{ display: "flex", alignItems: "center", border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden" }}>
                      <button onClick={() => onUpdate(idx, (item.qty || 1) - 1)} style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", background: C.beige }}><Icon name="minus" size={12} color={C.brown} /></button>
                      <span style={{ width: 28, textAlign: "center", fontSize: 13, fontWeight: 600, color: C.darkBrown }}>{item.qty || 1}</span>
                      <button onClick={() => onUpdate(idx, (item.qty || 1) + 1)} style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", background: C.beige }}><Icon name="plus" size={12} color={C.brown} /></button>
                    </div>
                    <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.darkBrown }}>₹{item.price * (item.qty || 1)}</span>
                    <button onClick={() => onRemove(idx)}><Icon name="trash" size={16} color={C.textMuted} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ background: C.white, borderRadius: 14, border: `1px solid ${C.border}`, padding: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span style={{ fontSize: 13, color: C.textMuted }}>Subtotal</span><span style={{ fontSize: 13, color: C.darkBrown }}>₹{total}</span></div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span style={{ fontSize: 13, color: C.textMuted }}>Shipping</span><span style={{ fontSize: 13, color: "#6B8F4A", fontWeight: 600 }}>FREE</span></div>
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10, marginTop: 4, display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.darkBrown }}>Total</span>
              <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.darkBrown }}>₹{total}</span>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name for order" style={{ width: "100%", padding: "12px 14px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 14, color: C.darkBrown, background: C.white, marginBottom: 12 }} />
            <button onClick={checkout} style={{ width: "100%", background: "#25D366", color: C.white, padding: "15px 0", fontSize: 13, letterSpacing: "0.1em", fontWeight: 600, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
              <Icon name="whatsapp" size={20} color={C.white} />
              ORDER VIA WHATSAPP
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ─── ACCOUNT ──────────────────────────────────────────────────────────────────
function AccountPage({ user, onGoogleLogin, onLogout, onBack, wishlistCount }) {
  const [activeSection, setActiveSection] = useState(null);

  const handleGoogle = () => {
    // Must be synchronous — no await before the popup call
    onGoogleLogin();
  };

  if (!user) return (
    <div style={{ padding: "0 16px 28px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "20px 0 28px" }}>
        <button onClick={onBack}><Icon name="back" size={20} color={C.brown} /></button>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: C.darkBrown }}>My Account</h1>
      </div>
      <div style={{ textAlign: "center", padding: "20px 0 36px" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: C.blush, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}>
          <Icon name="user" size={40} color={C.gold} />
        </div>
        <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: C.darkBrown, marginBottom: 8 }}>Welcome to Chaanderalo</h2>
        <p style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.6 }}>Sign in to save your cart, wishlist,<br/>and order history across devices.</p>
      </div>
      {/* ── GOOGLE AUTH ONLY ── */}
      <button onClick={handleGoogle} style={{ width: "100%", background: C.white, color: C.darkBrown, padding: "15px 0", fontSize: 14, fontWeight: 600, borderRadius: 10, border: `1.5px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
        <svg width="20" height="20" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
        Continue with Google
      </button>
      <p style={{ fontSize: 11, color: C.textMuted, textAlign: "center", marginTop: 16, lineHeight: 1.6 }}>
        You'll be redirected to Google to sign in securely.
      </p>
    </div>
  );
  return (
    <div style={{ padding: "0 16px 28px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "20px 0 20px" }}>
        <button onClick={onBack}><Icon name="back" size={20} color={C.brown} /></button>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: C.darkBrown }}>My Account</h1>
      </div>
      {/* Profile card */}
      <div style={{ background: C.white, borderRadius: 16, border: `1px solid ${C.border}`, padding: "20px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 16 }}>
        {user.photoURL ? (
          <img src={user.photoURL} alt={user.name} style={{ width: 60, height: 60, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
        ) : (
          <div style={{ width: 60, height: 60, borderRadius: "50%", background: C.blush, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.gold }}>{(user.name?.[0] || "U").toUpperCase()}</span>
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.darkBrown, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</div>
          <div style={{ fontSize: 12, color: C.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.email}</div>
          <div style={{ fontSize: 10, color: C.gold, marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
            <svg width="10" height="10" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92(1.18c-2.08 1.92) -2.21 3.31z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Signed in with Google
          </div>
        </div>
      </div>
      {/* Stats */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: "16px", textAlign: "center" }}>
          <Icon name="heart" size={24} color={C.gold} style={{ justifyContent: "center", marginBottom: 8 }} />
          <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: C.darkBrown }}>{wishlistCount}</div>
          <div style={{ fontSize: 11, color: C.textMuted }}>Wishlist Items</div>
        </div>
      </div>
      {/* Menu items */}
      {[{ icon: "heart", label: "My Wishlist", key: "wishlist" }].map((item, i) => (
        <div key={i} onClick={() => setActiveSection(prev => prev === item.key ? null : item.key)} style={{ background: activeSection === item.key ? C.blush : C.white, borderRadius: 10, border: `1px solid ${activeSection === item.key ? C.gold : C.border}`, padding: "14px 16px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Icon name={item.icon} size={18} color={C.gold} />
            <span style={{ fontSize: 14, color: C.darkBrown }}>{item.label}</span>
          </div>
          <Icon name={activeSection === item.key ? "chevronLeft" : "chevronRight"} size={16} color={C.textMuted} />
        </div>
      ))}
      {activeSection === "wishlist" && (
        <div style={{ background: C.white, borderRadius: 10, border: `1px solid ${C.border}`, padding: 16, marginBottom: 8 }}>
          <p style={{ fontSize: 13, color: C.textMuted, textAlign: "center" }}>{wishlistCount > 0 ? `You have ${wishlistCount} item(s) in your wishlist.` : "Your wishlist is empty."}</p>
        </div>
      )}
      {/* Sign out */}
      <button onClick={onLogout} style={{ width: "100%", marginTop: 12, background: C.blush, color: C.brown, padding: "13px 0", fontSize: 12, letterSpacing: "0.12em", fontWeight: 600, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, border: `1px solid ${C.pink}` }}>
        <Icon name="logout" size={16} color={C.brown} /> SIGN OUT
      </button>
    </div>
  );
}

// ─── ALL PRODUCTS PAGE ────────────────────────────────────────────────────────
function AllProductsPage({ wishlist, onWishlist, onAddCart, onProduct, onBack, products }) {
  const [search, setSearch] = useState("");
  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.fragrance.toLowerCase().includes(search.toLowerCase()));
  return (
    <div style={{ padding: "0 16px 28px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "20px 0 16px" }}>
        <button onClick={onBack}><Icon name="back" size={20} color={C.brown} /></button>
        <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, color: C.darkBrown }}>All Products</h1>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: C.white, borderRadius: 10, border: `1px solid ${C.border}`, padding: "10px 14px", marginBottom: 20 }}>
        <Icon name="search" size={16} color={C.textMuted} />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search candles..." style={{ border: "none", outline: "none", fontSize: 14, color: C.darkBrown, flex: 1, background: "transparent" }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
        {filtered.map(p => <ProductCard key={p.id} product={p} wishlist={wishlist} onWishlist={onWishlist} onAddCart={onAddCart} onView={onProduct} />)}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN — PASSWORD GATE
// ═══════════════════════════════════════════════════════════════════════════════
function AdminLoginGate({ onSuccess, onBack }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(false);
  const attempt = () => {
    if (pw === ADMIN_PW) { setErr(false); onSuccess(); }
    else { setErr(true); setPw(""); }
  };
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 28px", background: C.cream }}>
      <div style={{ width: 64, height: 64, borderRadius: "50%", background: C.blush, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20, border: `2px solid ${C.gold}` }}>
        <Icon name="shield" size={28} color={C.gold} />
      </div>
      <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 26, fontWeight: 600, color: C.darkBrown, marginBottom: 6, textAlign: "center" }}>Admin Access</h1>
      <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 32, textAlign: "center" }}>Enter your admin password to manage the store</p>
      <input
        type="password"
        value={pw}
        onChange={e => { setPw(e.target.value); setErr(false); }}
        onKeyDown={e => e.key === "Enter" && attempt()}
        placeholder="Admin password"
        autoFocus
        style={{ width: "100%", maxWidth: 320, padding: "14px 16px", border: `1.5px solid ${err ? "#C0392B" : C.border}`, borderRadius: 10, fontSize: 15, color: C.darkBrown, background: C.white, outline: "none", marginBottom: err ? 8 : 14 }}
      />
      {err && <p style={{ fontSize: 12, color: "#C0392B", marginBottom: 12 }}>Incorrect password. Try again.</p>}
      <button onClick={attempt} style={{ width: "100%", maxWidth: 320, background: C.darkBrown, color: C.white, padding: "14px 0", fontSize: 12, letterSpacing: "0.14em", fontWeight: 600, borderRadius: 10, marginBottom: 14 }}>
        ENTER DASHBOARD
      </button>
      <button onClick={onBack} style={{ fontSize: 13, color: C.textMuted }}>← Back to store</button>
    </div>
  );
}

// ─── ADMIN PRODUCT MODAL ──────────────────────────────────────────────────────
function ProductModal({ product, categories, onSave, onClose }) {
  const isEdit = !!product?.id;
  const blank = { name: "", price: "", originalPrice: "", fragrance: "", desc: "", categoryId: categories[0]?.id || 1, inStock: true, img: "", extraImg1: "", extraImg2: "", images: [] };
  const [form, setForm] = useState(isEdit ? {
    ...product,
    price: String(product.price),
    originalPrice: String(product.originalPrice || ""),
    img: product.img || "",
    extraImg1: product.images?.[1] || "",
    extraImg2: product.images?.[2] || "",
    images: product.images || []
  } : blank);
  const [uploading, setUploading] = useState(false);
  const [uploadingKey, setUploadingKey] = useState(null);
  const [uploadErr, setUploadErr] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleImageFile = async (e, key) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true); setUploadErr(""); setUploadingKey(key);
    try {
      const { uploadImage } = await import("./cloudinary.js");
      const url = await uploadImage(file);
      set(key, url);
    } catch (err) {
      setUploadErr("Upload failed: " + err.message);
    } finally { setUploading(false); setUploadingKey(null); }
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.price) { alert("Name and price are required."); return; }
    const imagesArray = [form.img, form.extraImg1, form.extraImg2].filter(url => !!url && url.trim() !== "");
    onSave({
      ...form,
      price: Number(form.price),
      originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
      id: isEdit ? product.id : Date.now(),
      rating: form.rating || 4.5,
      reviews: form.reviews || 0,
      img: form.img || imagesArray[0] || "",
      images: imagesArray
    });
    onClose();
  };

  const inp = { width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.darkBrown, background: C.white, marginBottom: 10 };
  const lbl = { fontSize: 11, color: C.textMuted, letterSpacing: "0.06em", fontWeight: 600, display: "block", marginBottom: 4 };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2000, background: "rgba(61,43,31,0.55)", display: "flex", alignItems: "flex-end" }}>
      <div style={{ background: C.cream, borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 480, margin: "0 auto", maxHeight: "92vh", overflowY: "auto", padding: "20px 20px 48px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: C.darkBrown }}>{isEdit ? "Edit Product" : "Add New Product"}</h2>
          <button onClick={onClose}><Icon name="x" size={20} color={C.brown} /></button>
        </div>
        
        <label style={lbl}>PRODUCT IMAGES (Up to 3)</label>
        <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
          {[
            { key: "img", label: "Main" },
            { key: "extraImg1", label: "Extra 1" },
            { key: "extraImg2", label: "Extra 2" }
          ].map((item) => {
            const url = form[item.key];
            const isThisUploading = uploading && uploadingKey === item.key;
            return (
              <div key={item.key} style={{ flex: 1, textAlign: "center" }}>
                <div style={{ position: "relative", width: "100%", height: 75, background: C.beige, borderRadius: 8, border: `1.5px solid ${C.border}`, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 6 }}>
                  {url ? (
                    <>
                      <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      <button onClick={() => set(item.key, "")} style={{ position: "absolute", top: 4, right: 4, background: "rgba(61,43,31,0.85)", borderRadius: "50%", width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Icon name="x" size={10} color={C.white} />
                      </button>
                    </>
                  ) : (
                    <span style={{ fontSize: 10, color: C.textMuted }}>{isThisUploading ? "..." : item.label}</span>
                  )}
                </div>
                
                <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, background: C.blush, border: `1.5px dashed ${C.gold}`, borderRadius: 6, padding: "6px 2px", cursor: "pointer", fontSize: 10, color: C.brown, fontWeight: 600 }}>
                  <Icon name="plus" size={10} color={C.gold} />
                  {isThisUploading ? "Wait" : "Upload"}
                  <input type="file" accept="image/*" onChange={(e) => handleImageFile(e, item.key)} style={{ display: "none" }} disabled={uploading} />
                </label>
              </div>
            );
          })}
        </div>
        {uploadErr && <p style={{ fontSize: 11, color: "#C0392B", marginBottom: 6 }}>{uploadErr}</p>}
        <p style={{ fontSize: 10, color: C.textMuted, marginBottom: 4 }}>Or paste image URLs manually:</p>
        <input value={form.img} onChange={e => set("img", e.target.value)} placeholder="Main Image URL" style={{ ...inp, marginBottom: 6 }} />
        <input value={form.extraImg1} onChange={e => set("extraImg1", e.target.value)} placeholder="Extra Image 1 URL" style={{ ...inp, marginBottom: 6 }} />
        <input value={form.extraImg2} onChange={e => set("extraImg2", e.target.value)} placeholder="Extra Image 2 URL" style={{ ...inp, marginBottom: 12 }} />
        
        <label style={lbl}>PRODUCT NAME *</label>
        <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Lavender Dreams" style={inp} />
        <label style={lbl}>FRAGRANCE NOTES</label>
        <input value={form.fragrance} onChange={e => set("fragrance", e.target.value)} placeholder="e.g. Lavender & Vanilla" style={inp} />
        <label style={lbl}>DESCRIPTION</label>
        <textarea value={form.desc} onChange={e => set("desc", e.target.value)} placeholder="Short product description..." style={{ ...inp, resize: "none", height: 70 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div><label style={lbl}>PRICE (₹) *</label><input type="number" value={form.price} onChange={e => set("price", e.target.value)} placeholder="649" style={inp} /></div>
          <div><label style={lbl}>ORIGINAL PRICE (₹)</label><input type="number" value={form.originalPrice} onChange={e => set("originalPrice", e.target.value)} placeholder="849" style={inp} /></div>
        </div>
        <label style={lbl}>CATEGORY</label>
        <select value={form.categoryId} onChange={e => set("categoryId", Number(e.target.value))} style={{ ...inp, cursor: "pointer" }}>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <span style={{ fontSize: 13, color: C.darkBrown, fontWeight: 500 }}>In Stock</span>
          <button onClick={() => set("inStock", !form.inStock)} style={{ width: 44, height: 24, borderRadius: 12, background: form.inStock ? C.gold : C.border, position: "relative", transition: "background 0.2s" }}>
            <div style={{ width: 18, height: 18, borderRadius: "50%", background: C.white, position: "absolute", top: 3, left: form.inStock ? 23 : 3, transition: "left 0.2s" }} />
          </button>
        </div>
        <button onClick={handleSave} style={{ width: "100%", background: C.darkBrown, color: C.white, padding: "14px 0", fontSize: 12, letterSpacing: "0.14em", fontWeight: 600, borderRadius: 10 }}>
          {isEdit ? "SAVE CHANGES" : "ADD PRODUCT"}
        </button>
      </div>
    </div>
  );
}

// ─── ADMIN BANNER MODAL ───────────────────────────────────────────────────────
function BannerModal({ banner, onSave, onClose }) {
  const isEdit = !!banner?.id;
  const blank = { label: "", title: "", img: "" };
  const [form, setForm] = useState(isEdit ? { ...banner } : blank);
  const [uploading, setUploading] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleImageFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const { uploadImage } = await import("./cloudinary.js");
      const url = await uploadImage(file);
      set("img", url);
    } catch (err) { alert("Upload failed: " + err.message); }
    finally { setUploading(false); }
  };

  const handleSave = () => {
    if (!form.img.trim()) { alert("Please add a banner image."); return; }
    onSave({ ...form, id: isEdit ? banner.id : Date.now() });
    onClose();
  };

  const inp = { width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.darkBrown, background: C.white, marginBottom: 10 };
  const lbl = { fontSize: 11, color: C.textMuted, letterSpacing: "0.06em", fontWeight: 600, display: "block", marginBottom: 4 };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2000, background: "rgba(61,43,31,0.55)", display: "flex", alignItems: "flex-end" }}>
      <div style={{ background: C.cream, borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 480, margin: "0 auto", maxHeight: "90vh", overflowY: "auto", padding: "20px 20px 48px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: C.darkBrown }}>{isEdit ? "Edit Banner" : "Add Banner"}</h2>
          <button onClick={onClose}><Icon name="x" size={20} color={C.brown} /></button>
        </div>
        <label style={lbl}>BANNER IMAGE *</label>
        {form.img && <img src={form.img} alt="" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, marginBottom: 8 }} />}
        <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: C.blush, border: `1px dashed ${C.gold}`, borderRadius: 8, padding: 10, cursor: "pointer", fontSize: 13, color: C.brown, marginBottom: 6 }}>
          <Icon name="plus" size={16} color={C.gold} />
          {uploading ? "Uploading…" : "Upload Image"}
          <input type="file" accept="image/*" onChange={handleImageFile} style={{ display: "none" }} />
        </label>
        <p style={{ fontSize: 10, color: C.textMuted, marginBottom: 4 }}>Or paste an image URL:</p>
        <input value={form.img} onChange={e => set("img", e.target.value)} placeholder="https://…" style={inp} />
        <label style={lbl}>LABEL (small text above title)</label>
        <input value={form.label} onChange={e => set("label", e.target.value)} placeholder="e.g. NEW COLLECTION" style={inp} />
        <label style={lbl}>TITLE (headline on banner)</label>
        <input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Pure scents, pure joy" style={inp} />
        <button onClick={handleSave} style={{ width: "100%", background: C.darkBrown, color: C.white, padding: "14px 0", fontSize: 12, letterSpacing: "0.14em", fontWeight: 600, borderRadius: 10, marginTop: 4 }}>
          {isEdit ? "SAVE CHANGES" : "ADD BANNER"}
        </button>
      </div>
    </div>
  );
}

// ─── ADMIN CATEGORY MODAL ─────────────────────────────────────────────────────
function CategoryModal({ category, onSave, onClose }) {
  const isEdit = !!category?.id;
  const blank = { name: "", desc: "", img: "", count: 0 };
  const [form, setForm] = useState(isEdit ? { ...category } : blank);
  const [uploading, setUploading] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleImageFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const { uploadImage } = await import("./cloudinary.js");
      const url = await uploadImage(file);
      set("img", url);
    } catch (err) { alert("Upload failed: " + err.message); }
    finally { setUploading(false); }
  };

  const handleSave = () => {
    if (!form.name.trim()) { alert("Category name is required."); return; }
    onSave({ ...form, id: isEdit ? category.id : Date.now() });
    onClose();
  };

  const inp = { width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.darkBrown, background: C.white, marginBottom: 10 };
  const lbl = { fontSize: 11, color: C.textMuted, letterSpacing: "0.06em", fontWeight: 600, display: "block", marginBottom: 4 };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2000, background: "rgba(61,43,31,0.55)", display: "flex", alignItems: "flex-end" }}>
      <div style={{ background: C.cream, borderRadius: "20px 20px 0 0", width: "100%", maxWidth: 480, margin: "0 auto", maxHeight: "90vh", overflowY: "auto", padding: "20px 20px 48px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: C.darkBrown }}>{isEdit ? "Edit Category" : "Add Category"}</h2>
          <button onClick={onClose}><Icon name="x" size={20} color={C.brown} /></button>
        </div>
        <label style={lbl}>CATEGORY IMAGE</label>
        {form.img && <img src={form.img} alt="" style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 10, marginBottom: 8 }} />}
        <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: C.blush, border: `1px dashed ${C.gold}`, borderRadius: 8, padding: 10, cursor: "pointer", fontSize: 13, color: C.brown, marginBottom: 6 }}>
          <Icon name="plus" size={16} color={C.gold} />
          {uploading ? "Uploading…" : "Upload Image"}
          <input type="file" accept="image/*" onChange={handleImageFile} style={{ display: "none" }} />
        </label>
        <p style={{ fontSize: 10, color: C.textMuted, marginBottom: 4 }}>Or paste an image URL:</p>
        <input value={form.img} onChange={e => set("img", e.target.value)} placeholder="https://…" style={inp} />
        <label style={lbl}>CATEGORY NAME *</label>
        <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Floral Candles" style={inp} />
        <label style={lbl}>DESCRIPTION</label>
        <input value={form.desc} onChange={e => set("desc", e.target.value)} placeholder="Short description..." style={inp} />
        <button onClick={handleSave} style={{ width: "100%", background: C.darkBrown, color: C.white, padding: "14px 0", fontSize: 12, letterSpacing: "0.14em", fontWeight: 600, borderRadius: 10, marginTop: 4 }}>
          {isEdit ? "SAVE CHANGES" : "ADD CATEGORY"}
        </button>
      </div>
    </div>
  );
}

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────────
function AdminDashboard({ onBack, products: initProducts, categories, banners, initialAnnouncements, onCatalogUpdate }) {
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState("overview");
  const [products, setProducts] = useState(initProducts);
  const [localCategories, setLocalCategories] = useState(categories);
  const [categoryModal, setCategoryModal] = useState(null);
  const [localBanners, setLocalBanners] = useState(banners);
  const [bannerModal, setBannerModal] = useState(null); // null | "new" | banner obj
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [newAnn, setNewAnn] = useState("");
  const [editAnnIdx, setEditAnnIdx] = useState(null);
  const [editAnnText, setEditAnnText] = useState("");
  const [orders, setOrders] = useState([]);
  const [productModal, setProductModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const tabs = ["overview", "products", "categories", "banners", "announcements", "orders"];

  useEffect(() => {
    if (unlocked) {
      loadAllOrders().then(res => setOrders(res));
    }
  }, [unlocked]);

  if (!unlocked) return <AdminLoginGate onSuccess={() => setUnlocked(true)} onBack={onBack} />;

  const saveProduct = async (p) => {
    setSaving(true);
    try {
      await setDocument("products", String(p.id), p);
      const isNew = !products.find(x => x.id === p.id);
      const updated = isNew ? [...products, p] : products.map(x => x.id === p.id ? p : x);
      setProducts(updated);
      if (onCatalogUpdate) onCatalogUpdate("products", updated);
    } catch (e) { alert("Save failed: " + e.message); }
    finally { setSaving(false); }
  };

  const deleteProduct = async (id) => {
    if (!confirm("Delete this product?")) return;
    try {
      await deleteCatalogItem("products", String(id));
    } catch(e) { console.warn("Firestore delete failed", e); }
    const updated = products.filter(p => p.id !== id);
    setProducts(updated);
    if (onCatalogUpdate) onCatalogUpdate("products", updated);
  };

  const addAnn = async () => {
    if (!newAnn.trim()) return;
    const u = [...announcements, newAnn.trim()]; setAnnouncements(u); setNewAnn("");
    if (onCatalogUpdate) onCatalogUpdate("announcements", u);
    try { await saveCatalogToFirebase("announcements", u); } catch { /* ignore */ }
  };
  const delAnn = async (i) => { const u = announcements.filter((_,j)=>j!==i); setAnnouncements(u); if (onCatalogUpdate) onCatalogUpdate("announcements", u); try { await saveCatalogToFirebase("announcements", u); } catch { /* ignore */ } };
  const saveEditAnn = async (i) => {
    const u = announcements.map((a,j)=>j===i?editAnnText.trim():a); setAnnouncements(u); setEditAnnIdx(null);
    if (onCatalogUpdate) onCatalogUpdate("announcements", u);
    try { await saveCatalogToFirebase("announcements", u); } catch { /* ignore */ }
  };

  const stats = [{ label:"Total Products",val:products.length,icon:"candle"},{label:"Categories",val:localCategories.length,icon:"filter"},{label:"Orders",val:orders.length,icon:"package"},{label:"Customers",val:0,icon:"user"}];

  const saveCategory = async (cat) => {
    try {
      await setDocument("categories", String(cat.id), cat);
    } catch(e) { console.warn("Firestore category save failed", e); }
    const isNew = !localCategories.find(x => x.id === cat.id);
    const updated = isNew ? [...localCategories, cat] : localCategories.map(x => x.id === cat.id ? cat : x);
    setLocalCategories(updated);
    if (onCatalogUpdate) onCatalogUpdate("categories", updated);
  };
  const deleteCategory = async (id) => {
    if (!confirm("Delete this category?")) return;
    try {
      await deleteCatalogItem("categories", String(id));
    } catch(e) { console.warn("Firestore category delete failed", e); }
    const updated = localCategories.filter(c => c.id !== id);
    setLocalCategories(updated);
    if (onCatalogUpdate) onCatalogUpdate("categories", updated);
  };
  const saveBanner = async (b) => {
    try {
      await setDocument("banners", String(b.id), b);
    } catch(e) { console.warn("Firestore banner save failed", e); }
    const isNew = !localBanners.find(x => x.id === b.id);
    const updated = isNew ? [...localBanners, b] : localBanners.map(x => x.id === b.id ? b : x);
    setLocalBanners(updated);
    if (onCatalogUpdate) onCatalogUpdate("banners", updated);
  };
  const deleteBanner = async (id) => {
    if (!confirm("Delete this banner?")) return;
    try {
      await deleteCatalogItem("banners", String(id));
    } catch(e) { console.warn("Firestore banner delete failed", e); }
    const updated = localBanners.filter(b => b.id !== id);
    setLocalBanners(updated);
    if (onCatalogUpdate) onCatalogUpdate("banners", updated);
  };
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await updateOrderStatusInDb(orderId, newStatus);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    } catch (e) {
      console.warn("Failed to update status in database", e);
    }
  };

  return (
    <div>
      {productModal !== null && <ProductModal product={productModal === "new" ? null : productModal} categories={localCategories} onSave={saveProduct} onClose={() => setProductModal(null)} />}
      {categoryModal !== null && <CategoryModal category={categoryModal === "new" ? null : categoryModal} onSave={saveCategory} onClose={() => setCategoryModal(null)} />}
      {bannerModal !== null && <BannerModal banner={bannerModal === "new" ? null : bannerModal} onSave={saveBanner} onClose={() => setBannerModal(null)} />}
      <div style={{ background: C.darkBrown, padding: "16px 16px 0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <button onClick={onBack}><Icon name="back" size={20} color={C.white} /></button>
          <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 600, color: C.white, flex: 1 }}>Admin Dashboard</h1>
          {saving && <span style={{ fontSize: 11, color: C.goldLight }}>Saving…</span>}
        </div>
        <div style={{ display: "flex", overflowX: "auto" }}>
          {tabs.map(t => <button key={t} onClick={() => setTab(t)} style={{ padding: "8px 14px", fontSize: 11, letterSpacing: "0.08em", fontWeight: 600, color: t===tab?C.gold:"rgba(255,255,255,0.6)", borderBottom: `2px solid ${t===tab?C.gold:"transparent"}`, whiteSpace: "nowrap", textTransform: "uppercase" }}>{t}</button>)}
        </div>
      </div>
      <div style={{ padding: 16 }}>
        {tab === "overview" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
              {stats.map((s,i) => (
                <div key={i} style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: 16, textAlign: "center" }}>
                  <Icon name={s.icon} size={24} color={C.gold} style={{ justifyContent: "center", marginBottom: 8 }} />
                  <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600, color: C.darkBrown }}>{s.val}</div>
                  <div style={{ fontSize: 11, color: C.textMuted }}>{s.label}</div>
                </div>
              ))}
            </div>
            <div style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, padding: 16 }}>
              <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 16, fontWeight: 600, color: C.darkBrown, marginBottom: 12 }}>Recent Orders</h3>
              {orders.length === 0 && <p style={{ fontSize: 13, color: C.textMuted, textAlign: "center", padding: "16px 0" }}>No orders yet.</p>}
              {orders.slice(0, 3).map((o, i) => (
                <div key={o.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: i===0?"none":`1px solid ${C.beige}` }}>
                  <div><div style={{ fontSize: 13, fontWeight: 600, color: C.darkBrown }}>#{String(i+1).padStart(3,"0")}</div><div style={{ fontSize: 11, color: C.textMuted }}>{o.product}</div></div>
                  <div style={{ textAlign: "right" }}><div style={{ fontSize: 13, fontWeight: 600, color: C.darkBrown }}>₹{o.amount}</div><div style={{ fontSize: 11, color: o.status==="Delivered"?"#6B8F4A":o.status==="Processing"?C.gold:C.brown }}>{o.status}</div></div>
                </div>
              ))}
            </div>
          </div>
        )}
        {tab === "products" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.darkBrown }}>Products ({products.length})</h3>
              <button onClick={() => setProductModal("new")} style={{ background: C.darkBrown, color: C.white, padding: "8px 14px", fontSize: 11, letterSpacing: "0.1em", fontWeight: 600, borderRadius: 6 }}>+ ADD</button>
            </div>
            {products.map(p => (
              <div key={p.id} style={{ background: C.white, borderRadius: 10, border: `1px solid ${C.border}`, padding: 12, marginBottom: 8, display: "flex", gap: 12, alignItems: "center" }}>
                <img src={p.img} alt={p.name} style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 8 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.darkBrown }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: C.textMuted }}>₹{p.price} · {p.inStock?"In Stock":"Out of Stock"}</div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setProductModal(p)} style={{ fontSize: 11, color: C.gold, fontWeight: 600, padding: "4px 8px", border: `1px solid ${C.gold}`, borderRadius: 5 }}>Edit</button>
                  <button onClick={() => deleteProduct(p.id)} style={{ fontSize: 11, color: "#C0392B", fontWeight: 600, padding: "4px 8px", border: "1px solid #C0392B", borderRadius: 5 }}>Del</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === "categories" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.darkBrown }}>Categories ({localCategories.length})</h3>
              <button onClick={() => setCategoryModal("new")} style={{ background: C.darkBrown, color: C.white, padding: "8px 14px", fontSize: 11, letterSpacing: "0.1em", fontWeight: 600, borderRadius: 6 }}>+ ADD</button>
            </div>
            {localCategories.length === 0 && <p style={{ fontSize: 13, color: C.textMuted, textAlign: "center", padding: "30px 0" }}>No categories yet. Add your first one!</p>}
            {localCategories.map(c => (
              <div key={c.id} style={{ background: C.white, borderRadius: 10, border: `1px solid ${C.border}`, padding: 12, marginBottom: 8, display: "flex", gap: 12, alignItems: "center" }}>
                {c.img && <img src={c.img} alt={c.name} style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 8 }} />}
                {!c.img && <div style={{ width: 52, height: 52, borderRadius: 8, background: C.blush, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="filter" size={20} color={C.gold} /></div>}
                <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600, color: C.darkBrown }}>{c.name}</div><div style={{ fontSize: 11, color: C.textMuted }}>{c.desc || "No description"}</div></div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setCategoryModal(c)} style={{ fontSize: 11, color: C.gold, fontWeight: 600, padding: "4px 8px", border: `1px solid ${C.gold}`, borderRadius: 5 }}>Edit</button>
                  <button onClick={() => deleteCategory(c.id)} style={{ fontSize: 11, color: "#C0392B", fontWeight: 600, padding: "4px 8px", border: "1px solid #C0392B", borderRadius: 5 }}>Del</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === "banners" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.darkBrown }}>Hero Banners ({localBanners.length})</h3>
              <button onClick={() => setBannerModal("new")} style={{ background: C.darkBrown, color: C.white, padding: "8px 14px", fontSize: 11, letterSpacing: "0.1em", fontWeight: 600, borderRadius: 6 }}>+ ADD</button>
            </div>
            {localBanners.length === 0 && <p style={{ fontSize: 13, color: C.textMuted, textAlign: "center", padding: "30px 0" }}>No banners yet. Add your first one!</p>}
            {localBanners.map(b => (
              <div key={b.id} style={{ background: C.white, borderRadius: 12, border: `1px solid ${C.border}`, overflow: "hidden", marginBottom: 12 }}>
                {b.img && <img src={b.img} alt={b.title} style={{ width: "100%", height: 120, objectFit: "cover" }} />}
                {!b.img && <div style={{ width: "100%", height: 80, background: C.blush, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: 12, color: C.textMuted }}>No image</span></div>}
                <div style={{ padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 11, color: C.textMuted, letterSpacing: "0.08em" }}>{b.label}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.darkBrown }}>{(b.title||"").replace("\n"," ")}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => setBannerModal(b)} style={{ fontSize: 11, color: C.gold, fontWeight: 600, padding: "4px 8px", border: `1px solid ${C.gold}`, borderRadius: 5 }}>Edit</button>
                    <button onClick={() => deleteBanner(b.id)} style={{ fontSize: 11, color: "#C0392B", fontWeight: 600, padding: "4px 8px", border: "1px solid #C0392B", borderRadius: 5 }}>Del</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === "announcements" && (
          <div>
            <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.darkBrown, marginBottom: 16 }}>Announcement Bar</h3>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              <input value={newAnn} onChange={e=>setNewAnn(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addAnn()} placeholder="New announcement text..." style={{ flex: 1, padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 13, color: C.darkBrown, background: C.white }} />
              <button onClick={addAnn} style={{ background: C.darkBrown, color: C.white, padding: "10px 14px", fontSize: 12, fontWeight: 600, borderRadius: 8 }}>Add</button>
            </div>
            {announcements.map((a, i) => (
              <div key={i} style={{ background: C.white, borderRadius: 8, border: `1px solid ${C.border}`, padding: "12px 14px", marginBottom: 8 }}>
                {editAnnIdx === i ? (
                  <div style={{ display: "flex", gap: 8 }}>
                    <input value={editAnnText} onChange={e=>setEditAnnText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&saveEditAnn(i)} style={{ flex: 1, padding: "6px 10px", border: `1px solid ${C.gold}`, borderRadius: 6, fontSize: 13, color: C.darkBrown, background: C.white }} />
                    <button onClick={()=>saveEditAnn(i)} style={{ fontSize: 11, color: "#6B8F4A", fontWeight: 600, padding: "4px 8px", border: "1px solid #6B8F4A", borderRadius: 5 }}>Save</button>
                    <button onClick={()=>setEditAnnIdx(null)} style={{ fontSize: 11, color: C.textMuted, padding: "4px 8px", border: `1px solid ${C.border}`, borderRadius: 5 }}>Cancel</button>
                  </div>
                ) : (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 13, color: C.darkBrown, flex: 1, marginRight: 10 }}>{a}</span>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={()=>{setEditAnnIdx(i);setEditAnnText(a);}} style={{ fontSize: 11, color: C.gold, fontWeight: 600, padding: "3px 7px", border: `1px solid ${C.gold}`, borderRadius: 4 }}>Edit</button>
                      <button onClick={()=>delAnn(i)}><Icon name="trash" size={14} color={C.textMuted} /></button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {announcements.length === 0 && <p style={{ fontSize: 13, color: C.textMuted, textAlign: "center", padding: "30px 0" }}>No announcements yet.</p>}
          </div>
        )}
        {tab === "orders" && (
          <div>
            <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 600, color: C.darkBrown, marginBottom: 16 }}>All Orders</h3>
            {orders.length === 0 && <p style={{ fontSize: 13, color: C.textMuted, textAlign: "center", padding: "30px 0" }}>No orders yet.</p>}
            {orders.map((o, i) => (
              <div key={o.id} style={{ background: C.white, borderRadius: 10, border: `1px solid ${C.border}`, padding: 14, marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.darkBrown }}>#{String(i + 1).padStart(3,"0")} · {o.name}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.darkBrown }}>₹{o.amount}</span>
                </div>
                <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 10 }}>{o.product} · {o.date}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 11, color: C.textMuted }}>Status:</span>
                  {["Pending","Processing","Shipped","Delivered"].map(s => (
                    <button key={s} onClick={() => updateOrderStatus(o.id, s)} style={{ fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 20, border: `1.5px solid ${o.status===s?(s==="Delivered"?"#6B8F4A":s==="Shipped"?"#2980b9":s==="Processing"?C.gold:C.textMuted):C.border}`, background: o.status===s?(s==="Delivered"?"#EBF5E0":s==="Shipped"?"#E8F4FD":s==="Processing"?"#FFF8E7":"#F5F5F5"):C.cream, color: o.status===s?(s==="Delivered"?"#6B8F4A":s==="Shipped"?"#2980b9":s==="Processing"?C.gold:C.darkBrown):C.textMuted }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// FOOTER — real business info wired in
// ═══════════════════════════════════════════════════════════════════════════════
function Footer() {
  const isCompact = useIsCompact();
  return (
    <div style={{ background: C.cream, borderTop: `1px solid ${C.border}`, padding: isCompact ? "24px 12px 32px" : "32px 20px 40px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 6 }}>
        <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 600, letterSpacing: "0.12em", color: C.darkBrown }}>CHAANDERALO</span>
      </div>
      <p style={{ fontSize: 11, color: C.textMuted, marginBottom: 24, letterSpacing: "0.08em", textAlign: "center" }}>Where every candle tells a story.</p>

      {/* Social links */}
      <div style={{ display: "flex", justifyContent: "center", gap: 20, marginBottom: 24 }}>
        <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textDecoration: "none" }}>
          <Icon name="instagram" size={22} color={C.gold} />
          <span style={{ fontSize: 10, color: C.brown, fontWeight: 500 }}>Instagram</span>
        </a>
        <a href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textDecoration: "none" }}>
          <Icon name="whatsapp" size={22} color={C.gold} />
          <span style={{ fontSize: 10, color: C.brown, fontWeight: 500 }}>WhatsApp</span>
        </a>
        <a href={FACEBOOK} target="_blank" rel="noopener noreferrer" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textDecoration: "none" }}>
          <Icon name="facebook" size={22} color={C.gold} />
          <span style={{ fontSize: 10, color: C.brown, fontWeight: 500 }}>Facebook</span>
        </a>
        <a href={`mailto:${BIZ_EMAIL}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textDecoration: "none" }}>
          <Icon name="mail" size={22} color={C.gold} />
          <span style={{ fontSize: 10, color: C.brown, fontWeight: 500 }}>Email</span>
        </a>
      </div>

      {/* Contact info */}
      <div style={{ background: C.beige, borderRadius: 12, padding: isCompact ? "12px 10px" : "16px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <Icon name="phone" size={14} color={C.brown} style={{ flexShrink: 0 }} />
          <a href="tel:+917866835940" style={{ fontSize: isCompact ? 11 : 13, color: C.darkBrown, textDecoration: "none", fontWeight: 500 }}>+91 78668 35940</a>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <Icon name="whatsapp" size={14} color={C.brown} style={{ flexShrink: 0 }} />
          <a href={`https://wa.me/${WA_NUMBER}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: isCompact ? 11 : 13, color: C.darkBrown, textDecoration: "none", fontWeight: 500 }}>+91 98320 18896</a>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <Icon name="mail" size={14} color={C.brown} style={{ flexShrink: 0 }} />
          <a href={`mailto:${BIZ_EMAIL}`} style={{ fontSize: isCompact ? 11 : 13, color: C.darkBrown, textDecoration: "none", wordBreak: "break-all", fontWeight: 500 }}>{BIZ_EMAIL}</a>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name="location" size={14} color={C.brown} style={{ flexShrink: 0 }} />
          <span style={{ fontSize: isCompact ? 9.5 : 13, color: C.darkBrown, fontWeight: 500, whiteSpace: "nowrap" }}>{BIZ_ADDRESS}</span>
        </div>
      </div>

      <p style={{ fontSize: 10, color: C.textMuted, textAlign: "center" }}>© 2025 Chaanderalo. All rights reserved.</p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP — URL-based admin access via /#admin
// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {
  // ── URL hash router: supports admin, about, and product deep-linking ───────
  const getInitialPage = () => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      if (hash === "#admin") return { name: "admin" };
      if (hash === "#about") return { name: "about" };
      if (hash === "#customize") return { name: "customize" };
      if (hash.startsWith("#product-")) {
        const prodId = Number(hash.replace("#product-", ""));
        try {
          const saved = localStorage.getItem("chaanderalo_catalog");
          if (saved) {
            const parsed = JSON.parse(saved);
            const prod = parsed.products?.find(p => p.id === prodId);
            if (prod) return { name: "product", data: prod };
          }
        } catch { /* ignore */ }
      }
    }
    return { name: "home" };
  };

  const [page, setPage] = useState(getInitialPage);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [user, setUser] = useState(null);
  const [userUid, setUserUid] = useState(null); // Firebase UID for Firestore ops
  const [authLoading, setAuthLoading] = useState(true); // true until Firebase resolves
  const [menuOpen, setMenuOpen] = useState(false);

  // Load catalog from localStorage (persists admin edits across refresh)
  const [catalog, setCatalog] = useState(() => {
    try {
      const saved = localStorage.getItem("chaanderalo_catalog");
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return { categories: CATEGORIES, products: PRODUCTS, banners: BANNERS, announcements: DEFAULT_ANNOUNCEMENTS };
  });
  const scrollRef = useRef(null);

  // Listen for hash changes so /#admin, /#about, /#customize, and /#product-{id} work even mid-session
  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash;
      if (hash === "#admin") {
        setPage({ name: "admin" });
      } else if (hash === "#about") {
        setPage({ name: "about" });
      } else if (hash === "#customize") {
        setPage({ name: "customize" });
      } else if (hash.startsWith("#product-")) {
        const prodId = Number(hash.replace("#product-", ""));
        const prod = catalog.products.find(p => p.id === prodId);
        if (prod) setPage({ name: "product", data: prod });
      } else if (hash === "" || hash === "#home") {
        setPage({ name: "home" });
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [catalog.products]);

  // Keep URL hash synchronized with page state
  useEffect(() => {
    if (page.name === "admin") {
      if (window.location.hash !== "#admin") {
        history.replaceState(null, "", "#admin");
      }
    } else if (page.name === "about") {
      if (window.location.hash !== "#about") {
        history.replaceState(null, "", "#about");
      }
    } else if (page.name === "customize") {
      if (window.location.hash !== "#customize") {
        history.replaceState(null, "", "#customize");
      }
    } else if (page.name === "product" && page.data?.id) {
      const expectedHash = `#product-${page.data.id}`;
      if (window.location.hash !== expectedHash) {
        history.replaceState(null, "", expectedHash);
      }
    } else {
      if (["#admin", "#about", "#customize"].includes(window.location.hash) || window.location.hash.startsWith("#product-")) {
        history.replaceState(null, "", window.location.pathname);
      }
    }
  }, [page]);

  // Keep document title and description updated for SEO
  useEffect(() => {
    let title = "Chaanderalo | Best Handcrafted Scented Candles in Jalpaiguri";
    let desc = "Discover handmade scented candles crafted with love in Jalpaiguri. Explore aromatic, floral, luxury, and gifting collections at Chaanderalo.";

    if (page.name === "about") {
      title = "About Us | Chaanderalo - Scented Candles in Jalpaiguri";
    } else if (page.name === "customize") {
      title = "Customize Order | Chaanderalo - Scented Candles in Jalpaiguri";
    } else if (page.name === "products") {
      title = "All Products | Chaanderalo - Scented Candles in Jalpaiguri";
    } else if (page.name === "wishlist") {
      title = "My Wishlist | Chaanderalo";
    } else if (page.name === "cart") {
      title = "My Cart | Chaanderalo";
    } else if (page.name === "account") {
      title = "My Account | Chaanderalo";
    } else if (page.name === "admin") {
      title = "Admin Dashboard | Chaanderalo";
    } else if (page.name === "category" && page.data) {
      title = `${page.data.name} | Chaanderalo`;
      if (page.data.desc) desc = page.data.desc;
    } else if (page.name === "product" && page.data) {
      title = `${page.data.name} | Chaanderalo`;
      if (page.data.desc) desc = page.data.desc;
    }

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", desc);
    }
  }, [page]);

  // ── Firebase Auth listener — restores session on every page load ─────────────
  useEffect(() => {
    const unsub = onAuthChange(async (fbUser) => {
      if (fbUser) {
        const profile = { uid: fbUser.uid, name: fbUser.displayName, email: fbUser.email, photoURL: fbUser.photoURL };
        setUser(profile);
        setUserUid(fbUser.uid);
        // Save user profile to Firestore
        saveUserProfile(fbUser.uid, profile);
        // Load this user's cart & wishlist from Firestore
        const [firestoreCart, firestoreWishlist] = await Promise.all([
          loadUserCart(fbUser.uid),
          loadUserWishlist(fbUser.uid),
        ]);
        setCart(firestoreCart);
        setWishlist(firestoreWishlist);
      } else {
        setUser(null);
        setUserUid(null);
        setCart([]);
        setWishlist([]);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // ── Load catalog from Firestore on mount ──────────────────────────────────────
  useEffect(() => {
    loadStoreFromFirebase().then((data) => {
      const hasProducts = Array.isArray(data.products) && data.products.length > 0;
      const hasCategories = Array.isArray(data.categories) && data.categories.length > 0;
      const hasBanners = Array.isArray(data.banners) && data.banners.length > 0;
      let newProducts = catalog.products;
      if (hasProducts || hasCategories || hasBanners) {
        newProducts = hasProducts ? data.products : catalog.products;
        setCatalog(prev => ({
          categories: hasCategories ? data.categories : prev.categories,
          products:   hasProducts   ? data.products   : prev.products,
          banners:    hasBanners    ? data.banners     : prev.banners,
          announcements: (Array.isArray(data.announcements) && data.announcements.length > 0) ? data.announcements : prev.announcements,
        }));
      }
      // Check for deep link to product on catalog load
      if (typeof window !== "undefined" && window.location.hash.startsWith("#product-")) {
        const prodId = Number(window.location.hash.replace("#product-", ""));
        const prod = newProducts.find(p => p.id === prodId);
        if (prod) {
          setPage({ name: "product", data: prod });
        }
      }
    }).catch(e => console.warn("Firestore catalog load failed:", e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Sync cart to Firestore when it changes (only when logged in) ─────────────
  const cartSyncTimer = useRef(null);
  useEffect(() => {
    if (!userUid) return;
    clearTimeout(cartSyncTimer.current);
    cartSyncTimer.current = setTimeout(() => {
      saveUserCart(userUid, cart);
    }, 800); // debounce 800ms
    return () => clearTimeout(cartSyncTimer.current);
  }, [cart, userUid]);

  // ── Sync wishlist to Firestore when it changes (only when logged in) ─────────
  const wishlistSyncTimer = useRef(null);
  useEffect(() => {
    if (!userUid) return;
    clearTimeout(wishlistSyncTimer.current);
    wishlistSyncTimer.current = setTimeout(() => {
      saveUserWishlist(userUid, wishlist);
    }, 800);
    return () => clearTimeout(wishlistSyncTimer.current);
  }, [wishlist, userUid]);

  const navigate = (pg) => {
    setPage(pg);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  const handleCatalogUpdate = (key, value) => {
    setCatalog(prev => {
      const next = { ...prev, [key]: value };
      try { localStorage.setItem("chaanderalo_catalog", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const toggleWishlist = (id) => {
    if (!user) { navigate({ name: "account" }); return; }
    setWishlist(w => w.includes(id) ? w.filter(i => i !== id) : [...w, id]);
  };
  const addCart = (product) => {
    if (!user) { navigate({ name: "account" }); return; }
    setCart(c => {
      const idx = c.findIndex(i => i.id === product.id);
      if (idx >= 0) { const n = [...c]; n[idx] = { ...n[idx], qty: (n[idx].qty||1) + (product.qty||1) }; return n; }
      return [...c, { ...product, qty: product.qty || 1 }];
    });
  };
  const updateCart = (idx, qty) => { if (qty < 1) setCart(c => c.filter((_,i)=>i!==idx)); else setCart(c => { const n=[...c]; n[idx]={...n[idx],qty}; return n; }); };
  const removeCart = (idx) => setCart(c => c.filter((_,i)=>i!==idx));

  // ── Google Auth — popup called directly from click (no prior await = no popup-blocked) ──
  const handleGoogleLogin = () => {
    // signInWithGoogle must be called synchronously from click — no await before it.
    // onAuthChange fires automatically after login and loads cart/wishlist.
    signInWithGoogle().catch((e) => {
      if (e.code !== "auth/popup-closed-by-user") {
        alert("Google sign-in failed: " + e.message);
      }
    });
  };

  const handleLogout = async () => {
    try {
      await signOutUser(); // Firebase signOut → triggers onAuthChange → clears user/cart/wishlist
    } catch (e) {
      console.warn("Logout error", e);
    }
  };

  const handleMenu = (item) => {
    if (item.page === "category") navigate({ name: "category", data: item.data });
    else navigate({ name: item.page });
  };

  const showHeader = !["admin"].includes(page.name);

  // Show minimal loader until Firebase auth resolves (prevents flash of logged-out state)
  if (authLoading) {
    return (
      <div style={{ width: "100%", maxWidth: 480, margin: "0 auto", background: "#FAF7F2", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <img src={logoImg} alt="Chaanderalo" style={{ width: 72, height: 72, borderRadius: "50%", objectFit: "cover", opacity: 0.85 }} />
        <div style={{ width: 32, height: 3, background: "#C8A96E", borderRadius: 4, animation: "pulse 1.2s ease-in-out infinite" }} />
        <style>{`@keyframes pulse { 0%,100%{opacity:0.3} 50%{opacity:1} }`}</style>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", maxWidth: 480, margin: "0 auto", fontFamily: "'Jost', sans-serif", background: C.cream, minHeight: "100vh", position: "relative", overflowX: "hidden" }}>
      <style>{globalStyles}</style>
      {showHeader && (
        <Header
          cartCount={cart.reduce((s, i) => s + (i.qty || 1), 0)}
          wishlistCount={wishlist.length}
          onMenu={() => setMenuOpen(true)}
          onCart={() => navigate({ name: "cart" })}
          onWishlist={() => navigate({ name: "wishlist" })}
          onHome={() => navigate({ name: "home" })}
          announcements={catalog.announcements}
        />
      )}
      <DrawerMenu open={menuOpen} onClose={() => setMenuOpen(false)} onNavigate={handleMenu} categories={catalog.categories} />
      <div ref={scrollRef} style={{ overflowY: "auto" }}>
        {page.name === "home"     && <HomePage wishlist={wishlist} onWishlist={toggleWishlist} onAddCart={addCart} onCategory={cat=>navigate({name:"category",data:cat})} onProduct={p=>navigate({name:"product",data:p})} categories={catalog.categories} products={catalog.products} banners={catalog.banners} />}
        {page.name === "products" && <AllProductsPage wishlist={wishlist} onWishlist={toggleWishlist} onAddCart={addCart} onProduct={p=>navigate({name:"product",data:p})} onBack={()=>navigate({name:"home"})} products={catalog.products} />}
        {page.name === "category" && <CategoryPage category={page.data} wishlist={wishlist} onWishlist={toggleWishlist} onAddCart={addCart} onProduct={p=>navigate({name:"product",data:p,from:"category",fromData:page.data})} onBack={()=>navigate({name:"home"})} products={catalog.products} />}
        {page.name === "product"  && <ProductDetailPage product={page.data} fromPage={page.from || "home"} wishlist={wishlist} onWishlist={toggleWishlist} onAddCart={addCart} onBack={()=>navigate({name: page.from || "home", data: page.fromData})} onProduct={p=>navigate({name:"product",data:p,from:page.name,fromData:page.data})} products={catalog.products} user={user} onLoginRedirect={() => navigate({ name: "account" })} />}
        {page.name === "about"    && <AboutUsPage onBack={()=>navigate({name:"home"})} />}
        {page.name === "customize" && <CustomizeOrderPage onBack={()=>navigate({name:"home"})} />}
        {page.name === "wishlist" && <WishlistPage wishlist={wishlist} onRemove={toggleWishlist} onAddCart={addCart} onProduct={p=>navigate({name:"product",data:p})} onBack={()=>navigate({name:"home"})} products={catalog.products} />}
        {page.name === "cart"     && <CartPage key={user?.uid || "guest"} cart={cart} onUpdate={updateCart} onRemove={removeCart} onBack={()=>navigate({name:"home"})} user={user} />}
        {page.name === "account"  && <AccountPage user={user} onGoogleLogin={handleGoogleLogin} onLogout={handleLogout} onBack={()=>navigate({name:"home"})} wishlistCount={wishlist.length} />}
        {page.name === "admin"    && <AdminDashboard onBack={()=>navigate({name:"home"})} products={catalog.products} categories={catalog.categories} banners={catalog.banners} initialAnnouncements={catalog.announcements} onCatalogUpdate={handleCatalogUpdate} />}
        {["home", "products", "category", "about", "customize"].includes(page.name) && <Footer />}
      </div>
    </div>
  );
}
