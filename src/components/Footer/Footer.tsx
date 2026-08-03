import { Link } from "react-router-dom";
import WhatsAppIcon from "../WhatsAppIcon";
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="main-footer">
      <div className="container footer-inner">
        <div className="footer-grid">
          {/* Brand Col */}
          <div className="footer-col brand-col">
            <Link to="/" className="footer-brand">
              <span className="brand-icon">🏡</span>
              <span className="brand-text">Campus<span className="brand-accent">Stay</span></span>
            </Link>
            <p className="footer-tagline text-muted text-sm mt-xs">
              India's #1 Verified Student Accommodation Platform. Discover 10,000+ hostels, PGs, and rooms with zero brokerage.
            </p>
            <div className="footer-socials flex items-center gap-xs mt-md">
              <a href="tel:8999582126" className="social-btn" title="Call Helpline">📞</a>
              <a href="https://wa.me/918999582126" target="_blank" rel="noreferrer" className="social-btn whatsapp-social" title="WhatsApp Chat">
                <WhatsAppIcon size={16} color="#fff" />
              </a>
              <a href="mailto:support@campusstay.com" className="social-btn" title="Email Desk">📧</a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-col">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links">
              <li><Link to="/explore">🔍 Explore Hostels</Link></li>
              <li><Link to="/support">🎧 Customer Support</Link></li>
              <li><Link to="/profile">👤 Student Profile</Link></li>
              <li><Link to="/my-hostel">🏠 Digital Resident Pass</Link></li>
            </ul>
          </div>

          {/* Top Cities */}
          <div className="footer-col">
            <h4 className="footer-heading">Top Student Cities</h4>
            <ul className="footer-links">
              <li><Link to="/explore?city=Mumbai">📍 Hostels in Mumbai</Link></li>
              <li><Link to="/explore?city=Pune">📍 Hostels in Pune</Link></li>
              <li><Link to="/explore?city=Bangalore">📍 Hostels in Bangalore</Link></li>
              <li><Link to="/explore?city=Kota">📍 Hostels in Kota</Link></li>
            </ul>
          </div>

          {/* Helpline Desk */}
          <div className="footer-col contact-col">
            <h4 className="footer-heading">24/7 Student Helpline</h4>
            <div className="footer-helpline-card card p-md mt-xs">
              <span className="text-xs text-muted block">Direct Support Helpline</span>
              <strong className="text-primary text-lg block font-display">+91 8999582126</strong>
              <div className="flex gap-xs mt-xs">
                <a href="tel:8999582126" className="btn btn-primary btn-xs">📞 Call</a>
                <a href="https://wa.me/918999582126" target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-xs">
                  <WhatsAppIcon size={12} color="#fff" /> WA
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom flex-between border-t pt-md mt-xl text-xs text-muted">
          <span>© {new Date().getFullYear()} CampusStay. All rights reserved. Made with ❤️ for Indian Students.</span>
          <span className="flex gap-md">
            <span>🛡️ 100% Verified</span>
            <span>⚡ Zero Brokerage</span>
            <span>🔒 Secure Payments</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
