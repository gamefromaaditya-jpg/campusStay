import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { logOut } from "../../services/auth";
import { onOwnerEnquiries, type EnquiryData } from "../../services/enquiry";
import WhatsAppIcon from "../WhatsAppIcon";
import "./Navbar.css";

export default function Navbar() {
  const { user, role } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [pendingEnquiriesCount, setPendingEnquiriesCount] = useState(0);
  const [toastNotification, setToastNotification] = useState<EnquiryData | null>(null);

  const isAdmin = role === "admin";
  const isOwner = role === "owner" || isAdmin;
  const isLoginPage = location.pathname === "/login";

  useEffect(() => {
    if (!user || !isOwner) return;

    // 1. Subscribe to pending enquiries count
    const unsub = onOwnerEnquiries(user.uid, (list) => {
      const pending = list.filter((e) => e.status === "pending");
      setPendingEnquiriesCount(pending.length);
    });

    // 2. Listen to real-time custom event for new student enquiries
    const handleNewEnquiry = (e: Event) => {
      const detail = (e as CustomEvent).detail as EnquiryData;
      setToastNotification(detail);
      setTimeout(() => setToastNotification(null), 7000);
    };

    window.addEventListener("new_student_enquiry", handleNewEnquiry);

    return () => {
      unsub();
      window.removeEventListener("new_student_enquiry", handleNewEnquiry);
    };
  }, [user, isOwner]);

  const handleLogout = async () => {
    await logOut();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner container">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">🏡</span>
          <span className="brand-text">Campus<span className="brand-accent">Stay</span></span>
        </Link>

        {!isLoginPage && (
          <div className="navbar-links">
            <Link to="/explore" className="nav-link">Explore</Link>
            {user && <Link to="/favorites" className="nav-link">Wishlist</Link>}
            {user && <Link to="/wallet" className="nav-link">💳 Wallet</Link>}
            {user && (role === "student" || isAdmin) && <Link to="/bookings" className="nav-link">Bookings</Link>}
            {user && isOwner && <Link to="/my-hostels" className="nav-link">My Hostels</Link>}
            {user && isOwner && (
              <Link to="/dashboard" className="nav-link flex items-center gap-xs">
                Dashboard
                {pendingEnquiriesCount > 0 && (
                  <span className="nav-badge-pulse" title={`${pendingEnquiriesCount} Pending Student Enquiries`}>
                    {pendingEnquiriesCount}
                  </span>
                )}
              </Link>
            )}
            {user && <Link to="/profile" className="nav-link">👤 Profile</Link>}
            {user && isAdmin && <Link to="/admin" className="nav-link nav-link-admin">⚙️ Admin</Link>}
          </div>
        )}

        <div className="navbar-actions">
          {!isLoginPage && (
            <>
              <Link to="/support" className="btn btn-secondary btn-sm nav-support-link" title="Customer Support & Help Desk">
                🎧 Support
              </Link>

              <button
                className="btn-icon theme-toggle"
                onClick={toggle}
                aria-label="Toggle theme"
              >
                {theme === "light" ? "🌙" : "☀️"}
              </button>
            </>
          )}

          {user ? (
            !isLoginPage && (
              <div className="user-menu">
                <img
                  src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}&background=6C5CE7&color=fff`}
                  alt=""
                  className="avatar"
                />
                <div className="user-dropdown">
                  <div className="dropdown-header">
                    <strong>{user.displayName}</strong>
                    <span className={`text-sm ${isAdmin ? 'text-primary' : 'text-muted'}`}>{role}</span>
                  </div>
                  <div className="dropdown-divider" />
                  <Link to="/profile" className="dropdown-item">👤 Profile</Link>
                  <Link to="/welcome" className="dropdown-item">✨ Welcome Tour / Setup</Link>
                  {(role === "student" || isAdmin) && <Link to="/my-hostel" className="dropdown-item">🏠 My Hostel / PG</Link>}
                  {(role === "student" || isAdmin) && <Link to="/bookings" className="dropdown-item">📋 My Bookings</Link>}
                  {isOwner && <Link to="/my-hostels" className="dropdown-item">🏨 My Hostels</Link>}
                  {isOwner && !isAdmin && <Link to="/owner-verification" className="dropdown-item">🛡️ Owner Verification</Link>}
                  {isOwner && <Link to="/dashboard" className="dropdown-item">📊 Dashboard {pendingEnquiriesCount > 0 ? `(${pendingEnquiriesCount})` : ""}</Link>}
                  {isAdmin && (
                    <>
                      <div className="dropdown-divider" />
                      <Link to="/admin" className="dropdown-item dropdown-admin">⚙️ Admin Panel</Link>
                    </>
                  )}
                  <div className="dropdown-divider" />
                  <button className="dropdown-item logout" onClick={handleLogout}>🚪 Sign Out</button>
                </div>
              </div>
            )
          ) : (
            !isLoginPage && <Link to="/login" className="btn btn-primary btn-sm">Sign In</Link>
          )}
        </div>
      </div>

      {/* 🔔 Floating Real-Time Enquiry Toast Banner */}
      {toastNotification && (
        <div className="enquiry-toast-banner card card-glass p-md animate-fade-in-down">
          <div className="flex items-center justify-between gap-md">
            <div className="flex items-center gap-sm">
              <span className="toast-pulse-icon">🔔</span>
              <div>
                <strong className="block text-sm">New Room Enquiry from {toastNotification.studentName}!</strong>
                <span className="text-xs text-muted block">
                  🏡 {toastNotification.hostelTitle} • 📞 {toastNotification.studentPhone}
                </span>
                <p className="text-xs text-muted mt-2xs italic max-w-xs">"{toastNotification.message}"</p>
              </div>
            </div>
            <div className="flex items-center gap-xs">
              <a
                href={`https://wa.me/${toastNotification.studentPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi ${toastNotification.studentName}! Regarding your enquiry for ${toastNotification.hostelTitle}:`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp btn-xs"
              >
                <WhatsAppIcon size={12} color="#fff" /> WA
              </a>
              <Link to="/dashboard" className="btn btn-primary btn-xs" onClick={() => setToastNotification(null)}>
                Dashboard →
              </Link>
              <button className="btn-icon text-xs" onClick={() => setToastNotification(null)}>✕</button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
