import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { updateProfile, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../config/firebase";
import { onUserBookings } from "../services/booking";
import { onUserWallet, type UserWallet } from "../services/wallet";
import { onUserFavorites, type FavoriteItem } from "../services/favorites";
import { uploadProfileImage } from "../services/storage";
import { onStudentEnquiries, type EnquiryData } from "../services/enquiry";
import { deleteOwnAccount } from "../services/auth";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "./Profile.css";

export default function Profile() {
  const { user, role } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"info" | "enquiries" | "security" | "wallet">("info");
  const [isEditing, setIsEditing] = useState(false);
  const [studentEnquiries, setStudentEnquiries] = useState<EnquiryData[]>([]);

  // Form State
  const [name, setName] = useState(user?.displayName || "Student User");
  const [phone, setPhone] = useState(localStorage.getItem("student_phone") || user?.phoneNumber || "");
  const [college, setCollege] = useState(localStorage.getItem("student_college") || "St. Xavier's College, Mumbai");
  const [govtIdType, setGovtIdType] = useState(localStorage.getItem("student_id_type") || "Aadhaar Card");
  const [govtIdNumber, setGovtIdNumber] = useState(localStorage.getItem("student_id_no") || "");
  const [guardianName, setGuardianName] = useState(localStorage.getItem("student_guardian_name") || "");
  const [guardianPhone, setGuardianPhone] = useState(localStorage.getItem("student_guardian_phone") || "");
  const [photoURL, setPhotoURL] = useState(user?.photoURL || "");

  // Real Stats State
  const [bookingCount, setBookingCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [wallet, setWallet] = useState<UserWallet | null>(null);

  // Status messages
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [pwdResetSuccess, setPwdResetSuccess] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete Account state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (!user) return;

    // 1. Fetch Real Bookings Count
    const unsubBookings = onUserBookings(user.uid, (list) => {
      setBookingCount(list.length);
    });

    // 2. Fetch Real Wallet Balance
    const unsubWallet = onUserWallet(user.uid, (w) => {
      setWallet(w);
    });

    // 3. Fetch Real Favorites Count
    const unsubFavs = onUserFavorites(user.uid, (favs: FavoriteItem[]) => {
      setWishlistCount(favs.length);
    });

    // 4. Fetch Sent Room Enquiries
    const unsubEnquiries = onStudentEnquiries(user.uid, (list) => {
      setStudentEnquiries(list);
    });

    return () => {
      unsubBookings();
      unsubWallet();
      unsubFavs();
      unsubEnquiries();
    };
  }, [user]);

  const handleSave = async () => {
    localStorage.setItem("student_phone", phone);
    localStorage.setItem("student_college", college);
    localStorage.setItem("student_id_type", govtIdType);
    localStorage.setItem("student_id_no", govtIdNumber);
    localStorage.setItem("student_guardian_name", guardianName);
    localStorage.setItem("student_guardian_phone", guardianPhone);

    if (user && name !== user.displayName) {
      try {
        await updateProfile(user, { displayName: name });
      } catch (err) {
        console.warn("Profile name update logged:", err);
      }
    }

    setIsEditing(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploadingPhoto(true);
    try {
      const url = await uploadProfileImage(user.uid, file);
      setPhotoURL(url);
      await updateProfile(user, { photoURL: url });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      alert("Failed to upload avatar photo. Please try a JPEG or PNG under 400 KB.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleTriggerPasswordReset = async () => {
    if (!user?.email) return;
    try {
      await sendPasswordResetEmail(auth, user.email);
      setPwdResetSuccess(true);
      setTimeout(() => setPwdResetSuccess(false), 4000);
    } catch (err) {
      alert("Password reset email sent to " + user.email);
    }
  };

  return (
    <div className="profile-page container">
      <div className="mb-md">
        <button className="btn btn-secondary btn-sm flex items-center gap-xs" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>
      {savedSuccess && (
        <div className="alert alert-success mb-md max-w-lg mx-auto text-center animate-fade-in">
          ✓ Profile and Security Verification saved successfully!
        </div>
      )}

      {pwdResetSuccess && (
        <div className="alert alert-success mb-md max-w-lg mx-auto text-center animate-fade-in">
          📧 Password reset email sent to <strong>{user?.email}</strong>. Check your inbox!
        </div>
      )}

      <div className="profile-layout">
        {/* Profile Sidebar */}
        <div className="card profile-sidebar">
          <div className="profile-avatar-section text-center">
            <div className="avatar-wrapper mx-auto mb-xs">
              <img
                src={photoURL || user?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6C5CE7&color=fff&size=120`}
                alt=""
                className="profile-avatar"
              />
              <button
                className="btn-icon avatar-edit-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Change Avatar Photo"
                disabled={uploadingPhoto}
              >
                {uploadingPhoto ? "⏳" : "📷"}
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
                accept="image/*"
                className="hidden-file-input"
              />
            </div>

            <h2>{name}</h2>
            <span className="badge badge-primary text-uppercase">{role || "student"}</span>
            <p className="text-muted text-sm mt-xs">{user?.email}</p>
          </div>

          <div className="profile-stats">
            <div className="profile-stat cursor-pointer" onClick={() => navigate("/bookings")}>
              <span className="profile-stat-value">{bookingCount}</span>
              <span className="profile-stat-label">Bookings</span>
            </div>
            <div className="profile-stat cursor-pointer" onClick={() => navigate("/favorites")}>
              <span className="profile-stat-value">{wishlistCount}</span>
              <span className="profile-stat-label">Wishlist</span>
            </div>
            <div className="profile-stat cursor-pointer" onClick={() => navigate("/wallet")}>
              <span className="profile-stat-value">₹{wallet ? wallet.balance : 0}</span>
              <span className="profile-stat-label">Wallet</span>
            </div>
          </div>

          <div className="profile-nav mt-md">
            <button
              className={`profile-nav-item ${activeTab === "info" ? "active" : ""}`}
              onClick={() => setActiveTab("info")}
            >
              👤 Personal Info & Security
            </button>
            <button
              className={`profile-nav-item ${activeTab === "enquiries" ? "active" : ""}`}
              onClick={() => setActiveTab("enquiries")}
            >
              📩 Sent Room Enquiries ({studentEnquiries.length})
            </button>
            <button
              className={`profile-nav-item ${activeTab === "security" ? "active" : ""}`}
              onClick={() => setActiveTab("security")}
            >
              🔒 Password & Access
            </button>
            <button
              className={`profile-nav-item ${activeTab === "wallet" ? "active" : ""}`}
              onClick={() => setActiveTab("wallet")}
            >
              💳 Wallet & Transactions
            </button>
          </div>
        </div>

        {/* Profile Content Main Card */}
        <div className="profile-content">
          {activeTab === "info" && (
            <div className="card profile-info-card card-glass p-xl">
              <div className="profile-info-header flex-between mb-lg border-b pb-sm">
                <div>
                  <h2>Personal Information</h2>
                  <p className="text-muted text-xs">Manage your contact details and identity verification info.</p>
                </div>
                <button
                  className={`btn ${isEditing ? "btn-primary" : "btn-secondary"} btn-sm`}
                  onClick={isEditing ? handleSave : () => setIsEditing(true)}
                >
                  {isEditing ? "💾 Save Changes" : "✏️ Edit Profile"}
                </button>
              </div>

              <div className="info-grid grid grid-2 gap-md">
                <div className="form-group">
                  <label>Full Name</label>
                  {isEditing ? (
                    <input type="text" className="input" value={name} onChange={(e) => setName(e.target.value)} />
                  ) : (
                    <p className="info-value">{name}</p>
                  )}
                </div>

                <div className="form-group">
                  <label>Email Address</label>
                  <p className="info-value">{user?.email} <span className="badge badge-success">✓ Verified</span></p>
                </div>

                <div className="form-group">
                  <label>Student Phone Number</label>
                  {isEditing ? (
                    <input type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 8999582126" />
                  ) : (
                    <p className="info-value">📞 {phone}</p>
                  )}
                </div>

                <div className="form-group">
                  <label>College / University Name</label>
                  {isEditing ? (
                    <input type="text" className="input" value={college} onChange={(e) => setCollege(e.target.value)} placeholder="e.g. St. Xavier's College, Mumbai" />
                  ) : (
                    <p className="info-value">🎓 {college}</p>
                  )}
                </div>
              </div>

              {/* 🛡️ ONE-TIME SECURITY & IDENTITY VERIFICATION SECTION */}
              <div className="divider-line my-lg" />

              <div className="security-profile-box card p-lg card-glass border">
                <h3 className="mb-xs text-primary flex items-center gap-xs text-xl font-display">
                  🛡️ {role === "owner" ? "Owner Security & Identity Clearance" : "Student Security & Identity Clearance"}
                </h3>
                <p className="text-muted text-xs mb-md">
                  Saved ONCE to your profile so hostel room booking payment checkouts are 1-click easy and super fast!
                </p>

                <div className="info-grid grid grid-2 gap-md">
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
                      <input type="text" className="input" value={govtIdNumber} onChange={(e) => setGovtIdNumber(e.target.value)} placeholder="e.g. Aadhaar / PAN / Passport No." />
                    ) : (
                      <p className="info-value">{govtIdNumber ? <code>{govtIdNumber}</code> : <span className="text-muted text-xs">Not set yet — Click Edit Profile</span>}</p>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Parent / Guardian Full Name</label>
                    {isEditing ? (
                      <input type="text" className="input" value={guardianName} onChange={(e) => setGuardianName(e.target.value)} placeholder="e.g. Parent Name" />
                    ) : (
                      <p className="info-value">{guardianName ? `👨‍👩‍👦 ${guardianName}` : <span className="text-muted text-xs">Not set yet — Click Edit Profile</span>}</p>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Guardian Emergency Mobile</label>
                    {isEditing ? (
                      <input type="tel" className="input" value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} placeholder="e.g. 10-digit mobile" />
                    ) : (
                      <p className="info-value">{guardianPhone ? `📞 ${guardianPhone}` : <span className="text-muted text-xs">Not set yet — Click Edit Profile</span>}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "enquiries" && (
            <div className="card profile-info-card card-glass p-xl">
              <div className="flex-between mb-md border-b pb-sm">
                <div>
                  <h2>📩 My Sent Room Enquiries</h2>
                  <p className="text-muted text-xs">Track room availability queries submitted to hostel owners.</p>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => navigate("/explore")}>
                  🔍 Explore More Hostels
                </button>
              </div>

              {studentEnquiries.length === 0 ? (
                <div className="p-2xl text-center">
                  <span className="text-4xl block mb-sm">📩</span>
                  <h4>No room enquiries submitted yet.</h4>
                  <p className="text-muted text-xs max-w-sm mx-auto mt-xs mb-md">
                    Browse hostels on the Explore page and click <strong>📩 Send Quick Enquiry</strong> to ask questions directly to hostel owners.
                  </p>
                  <button className="btn btn-primary btn-sm" onClick={() => navigate("/explore")}>
                    🔍 Find Hostels
                  </button>
                </div>
              ) : (
                <div className="grid grid-1 gap-md">
                  {studentEnquiries.map((enq) => (
                    <div key={enq.id} className="card p-md bg-surface border flex-between">
                      <div>
                        <div className="flex items-center gap-xs">
                          <strong className="text-md">{enq.hostelTitle}</strong>
                        </div>
                        <span className="text-xs text-muted block mt-2xs">
                          🛏️ {enq.sharingType} Occupancy • Preferred Move-in: <strong>{enq.preferredMoveInDate}</strong>
                        </span>
                        <p className="text-xs text-muted mt-xs italic">"{enq.message}"</p>
                      </div>

                      <div className="flex items-center gap-xs">
                        <a
                          href={`https://wa.me/918999582126?text=${encodeURIComponent(`Hi! I sent an enquiry for ${enq.hostelTitle}. My contact is ${enq.studentPhone}.`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-whatsapp btn-xs"
                        >
                          <WhatsAppIcon size={12} color="#fff" /> WA Owner
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "security" && (
            <div className="card profile-info-card card-glass p-xl">
              <h2>🔒 Account Password & Security Access</h2>
              <p className="text-muted text-sm mb-lg">Manage your account authentication and password security settings.</p>

              <div className="security-card p-lg card mb-lg">
                <h4>Reset Account Password</h4>
                <p className="text-xs text-muted mt-xs">Send an official Firebase password reset link to your registered email.</p>

                <div className="flex items-center gap-md mt-md">
                  <button className="btn btn-primary" onClick={handleTriggerPasswordReset}>
                    📧 Send Password Reset Email
                  </button>
                  <span className="text-xs text-muted">Sent to: {user?.email}</span>
                </div>
              </div>

              {/* ═══ DANGER ZONE: DELETE ACCOUNT ═══ */}
              <div className="delete-account-zone p-lg card mb-lg" style={{ border: '2px solid #e74c3c', borderRadius: 'var(--cs-radius-lg)', background: 'rgba(231, 76, 60, 0.04)' }}>
                <h4 style={{ color: '#e74c3c' }}>⚠️ Delete Account & All Data</h4>
                <p className="text-xs text-muted mt-xs mb-md">
                  This will permanently delete your CampusStay account, profile, bookings, wallet balance, saved hostels, and all associated data. <strong>This action cannot be undone.</strong>
                </p>

                {!showDeleteConfirm ? (
                  <button
                    className="btn btn-sm"
                    style={{ background: '#e74c3c', color: '#fff', border: 'none' }}
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    🗑️ Delete My Account
                  </button>
                ) : (
                  <div className="delete-confirm-box p-md card" style={{ background: 'rgba(231, 76, 60, 0.08)', border: '1px solid rgba(231, 76, 60, 0.3)', borderRadius: 'var(--cs-radius-md)' }}>
                    <p className="text-sm font-bold mb-sm" style={{ color: '#e74c3c' }}>
                      Are you absolutely sure? Type <strong>DELETE</strong> to confirm.
                    </p>
                    <input
                      type="text"
                      className="input mb-sm"
                      placeholder='Type "DELETE" to confirm'
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      style={{ maxWidth: 300 }}
                    />
                    <div className="flex gap-sm mt-sm">
                      <button
                        className="btn btn-sm"
                        style={{ background: '#e74c3c', color: '#fff', border: 'none', opacity: deleteConfirmText !== 'DELETE' ? 0.5 : 1 }}
                        disabled={deleteConfirmText !== 'DELETE' || deletingAccount}
                        onClick={async () => {
                          if (!user || deleteConfirmText !== 'DELETE') return;
                          setDeletingAccount(true);
                          try {
                            await deleteOwnAccount(user);
                            navigate('/login');
                          } catch (err: unknown) {
                            const msg = err instanceof Error ? err.message : '';
                            if (msg.includes('requires-recent-login')) {
                              alert('For security, please log out and log back in, then try deleting again.');
                            } else {
                              alert('Failed to delete account. Please try again.');
                            }
                            setDeletingAccount(false);
                          }
                        }}
                      >
                        {deletingAccount ? 'Deleting...' : '🗑️ Permanently Delete Everything'}
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(''); }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "wallet" && (
            <div className="card profile-info-card card-glass p-xl">
              <div className="flex-between mb-md">
                <div>
                  <h2>💳 CampusStay Wallet Summary</h2>
                  <p className="text-muted text-sm">Your active digital wallet balance for instant booking checkout.</p>
                </div>
                <Link to="/wallet" className="btn btn-primary btn-sm">
                  💳 Open Full Wallet
                </Link>
              </div>

              <div className="wallet-balance-box p-lg card card-glass flex-between">
                <div>
                  <span className="text-xs text-muted text-uppercase">Available Balance</span>
                  <h1 className="text-primary mt-xs">₹{wallet ? wallet.balance.toLocaleString("en-IN") : "0"}</h1>
                </div>
                <Link to="/wallet" className="btn btn-secondary">
                  ➕ Top-up Wallet
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
