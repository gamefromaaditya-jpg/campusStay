import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Profile.css";

export default function Profile() {
  const { user, role } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.displayName || "");
  const [phone, setPhone] = useState(localStorage.getItem("student_phone") || "+91 8999582126");
  const [college, setCollege] = useState(localStorage.getItem("student_college") || "St. Xavier's College, Mumbai");
  const [collegeRollNo, setCollegeRollNo] = useState(localStorage.getItem("student_roll_no") || "CS-2026-847");
  const [govtIdType, setGovtIdType] = useState(localStorage.getItem("student_id_type") || "Aadhaar Card");
  const [govtIdNumber, setGovtIdNumber] = useState(localStorage.getItem("student_id_no") || "5847-9201-4829");
  const [guardianName, setGuardianName] = useState(localStorage.getItem("student_guardian_name") || "Rajesh Guardian");
  const [guardianPhone, setGuardianPhone] = useState(localStorage.getItem("student_guardian_phone") || "9876543210");
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = () => {
    localStorage.setItem("student_phone", phone);
    localStorage.setItem("student_college", college);
    localStorage.setItem("student_roll_no", collegeRollNo);
    localStorage.setItem("student_id_type", govtIdType);
    localStorage.setItem("student_id_no", govtIdNumber);
    localStorage.setItem("student_guardian_name", guardianName);
    localStorage.setItem("student_guardian_phone", guardianPhone);
    setIsEditing(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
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
                <label>College Roll No / Student ID</label>
                {isEditing ? (
                  <input type="text" className="input" value={collegeRollNo} onChange={(e) => setCollegeRollNo(e.target.value)} placeholder="e.g. CS-2026-847" />
                ) : (
                  <p className="info-value">{collegeRollNo || "Not set"}</p>
                )}
              </div>
            </div>

            {/* 🛡️ ONE-TIME SECURITY & IDENTITY VERIFICATION SECTION */}
            <div className="divider-line my-lg" />

            <div className="security-profile-box">
              <h3 className="mb-xs">🛡️ Student Security & Identity Verification</h3>
              <p className="text-muted text-xs mb-md">
                Added ONCE to your profile so hostel booking payment checkouts are 1-click easy and super fast!
              </p>

              <div className="info-grid">
                <div className="form-group">
                  <label>Govt Identity Proof Type</label>
                  {isEditing ? (
                    <select className="input" value={govtIdType} onChange={(e) => setGovtIdType(e.target.value)}>
                      <option value="Aadhaar Card">🪪 Aadhaar Card</option>
                      <option value="PAN Card">🪪 PAN Card</option>
                      <option value="Passport">🪪 Passport</option>
                      <option value="College Student ID">🎓 College Student ID</option>
                    </select>
                  ) : (
                    <p className="info-value">🪪 {govtIdType}</p>
                  )}
                </div>

                <div className="form-group">
                  <label>Govt ID Document Number</label>
                  {isEditing ? (
                    <input type="text" className="input" value={govtIdNumber} onChange={(e) => setGovtIdNumber(e.target.value)} placeholder="Enter ID number" />
                  ) : (
                    <p className="info-value"><code>{govtIdNumber || "Not added"}</code></p>
                  )}
                </div>

                <div className="form-group">
                  <label>Parent / Guardian Full Name</label>
                  {isEditing ? (
                    <input type="text" className="input" value={guardianName} onChange={(e) => setGuardianName(e.target.value)} placeholder="Parent / Emergency Contact Name" />
                  ) : (
                    <p className="info-value">👨‍👩‍👦 {guardianName || "Not added"}</p>
                  )}
                </div>

                <div className="form-group">
                  <label>Guardian Emergency Mobile</label>
                  {isEditing ? (
                    <input type="tel" className="input" value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} placeholder="Parent Mobile Number" />
                  ) : (
                    <p className="info-value">📞 {guardianPhone || "Not added"}</p>
                  )}
                </div>
                <div className="form-group">
                  <label>Account Role</label>
                  <p className="info-value">{role || "student"}</p>
                </div>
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
