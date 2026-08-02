import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Profile.css";

export default function Profile() {
  const { user, role } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.displayName || "");
  const [phone, setPhone] = useState("");
  const [college, setCollege] = useState("");
  const [year, setYear] = useState("");

  const handleSave = () => {
    // In production: updateDoc in Firestore users collection
    setIsEditing(false);
  };

  return (
    <div className="profile-page container">
      <div className="profile-layout">
        {/* Profile Sidebar */}
        <div className="card profile-sidebar">
          <div className="profile-avatar-section">
            <img
              src={user?.photoURL || `https://ui-avatars.com/api/?name=${user?.displayName || 'U'}&background=6C5CE7&color=fff&size=120`}
              alt=""
              className="profile-avatar"
            />
            <h2>{user?.displayName || "Student"}</h2>
            <span className="badge badge-primary">{role || "student"}</span>
            <p className="text-muted text-sm">{user?.email}</p>
          </div>

          <div className="profile-stats">
            <div className="profile-stat">
              <span className="profile-stat-value">2</span>
              <span className="profile-stat-label">Bookings</span>
            </div>
            <div className="profile-stat">
              <span className="profile-stat-value">5</span>
              <span className="profile-stat-label">Reviews</span>
            </div>
            <div className="profile-stat">
              <span className="profile-stat-value">3</span>
              <span className="profile-stat-label">Wishlist</span>
            </div>
          </div>

          <div className="profile-nav">
            <button className="profile-nav-item active">👤 Personal Info</button>
            <button className="profile-nav-item">🔒 Security</button>
            <button className="profile-nav-item">🔔 Notifications</button>
            <button className="profile-nav-item">💳 Payment Methods</button>
          </div>
        </div>

        {/* Profile Content */}
        <div className="profile-content">
          <div className="card profile-info-card">
            <div className="profile-info-header">
              <h2>Personal Information</h2>
              <button
                className={`btn ${isEditing ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                onClick={isEditing ? handleSave : () => setIsEditing(true)}
              >
                {isEditing ? '💾 Save Changes' : '✏️ Edit Profile'}
              </button>
            </div>

            <div className="info-grid">
              <div className="form-group">
                <label>Full Name</label>
                {isEditing ? (
                  <input type="text" className="input" value={name} onChange={(e) => setName(e.target.value)} />
                ) : (
                  <p className="info-value">{user?.displayName || "Not set"}</p>
                )}
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <p className="info-value">{user?.email || "Not set"} <span className="badge badge-success">Verified</span></p>
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                {isEditing ? (
                  <input type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" />
                ) : (
                  <p className="info-value">{phone || "Not added"}</p>
                )}
              </div>

              <div className="form-group">
                <label>College / University</label>
                {isEditing ? (
                  <input type="text" className="input" value={college} onChange={(e) => setCollege(e.target.value)} placeholder="e.g. St. Xavier's College, Mumbai" />
                ) : (
                  <p className="info-value">{college || "Not set"}</p>
                )}
              </div>

              <div className="form-group">
                <label>Year of Study</label>
                {isEditing ? (
                  <select className="input" value={year} onChange={(e) => setYear(e.target.value)}>
                    <option value="">Select Year</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="PG">Post Graduate</option>
                  </select>
                ) : (
                  <p className="info-value">{year || "Not set"}</p>
                )}
              </div>

              <div className="form-group">
                <label>Account Role</label>
                <p className="info-value">{role || "student"}</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card quick-actions-card">
            <h3>Quick Actions</h3>
            <div className="quick-actions-grid">
              <button className="quick-action-btn">
                <span className="qa-icon">📋</span>
                <span>My Bookings</span>
              </button>
              <button className="quick-action-btn">
                <span className="qa-icon">❤️</span>
                <span>Wishlist</span>
              </button>
              <button className="quick-action-btn">
                <span className="qa-icon">💬</span>
                <span>Messages</span>
              </button>
              <button className="quick-action-btn">
                <span className="qa-icon">📄</span>
                <span>Invoices</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
