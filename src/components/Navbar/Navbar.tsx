import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { logOut } from "../../services/auth";
import "./Navbar.css";

export default function Navbar() {
  const { user, role } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logOut();
    navigate("/");
  };

  const isAdmin = role === "admin";
  const isOwner = role === "owner" || isAdmin;
  const isLoginPage = location.pathname === "/login";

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
            {user && isOwner && <Link to="/dashboard" className="nav-link">Dashboard</Link>}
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
                  {(role === "student" || isAdmin) && <Link to="/my-hostel" className="dropdown-item">🏠 My Hostel / PG</Link>}
                  {(role === "student" || isAdmin) && <Link to="/bookings" className="dropdown-item">📋 My Bookings</Link>}
                  {isOwner && <Link to="/my-hostels" className="dropdown-item">🏨 My Hostels</Link>}
                  {isOwner && <Link to="/dashboard" className="dropdown-item">📊 Dashboard</Link>}
                  <Link to="/chat" className="dropdown-item">💬 Messages</Link>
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
    </nav>
  );
}
