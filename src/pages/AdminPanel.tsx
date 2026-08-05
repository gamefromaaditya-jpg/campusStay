import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  addOwnerByAdmin,
  getAllUsers,
  updateUserStatus,
  deleteUserByAdmin,
  getPendingOwners,
  deletePendingOwner,
  getOwnerApplications,
  approveOwnerApplication,
  type OwnerRecord,
} from "../services/auth";
import { getAllHostelsAdmin, addHostel, verifyHostel, updateHostel, deleteHostelByAdmin, invalidateHostelCache, type HostelData } from "../services/hostel";
import { getOrCreateChat } from "../services/chat";
import { addCollegeByAdmin, getAllColleges, onCollegesList, deleteCollegeByAdmin, type College } from "../services/college";
import "./AdminPanel.css";

type AdminTab = "applications" | "kyc" | "add-owner" | "owners" | "hostels" | "colleges" | "pending" | "analytics";

export default function AdminPanel() {
  const { user, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>("applications");
  const [users, setUsers] = useState<OwnerRecord[]>([]);
  const [hostels, setHostels] = useState<HostelData[]>([]);
  const [pendingOwners, setPendingOwners] = useState<Array<{ id: string; [k: string]: unknown }>>([]);
  const [ownerApps, setOwnerApps] = useState<OwnerRecord[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [rejectionReason, setRejectionReason] = useState<Record<string, string>>({});

  // Add college form state
  const [colName, setColName] = useState("");
  const [colCity, setColCity] = useState("Mumbai");
  const [colAddress, setColAddress] = useState("");
  const [colMapsUrl, setColMapsUrl] = useState("");

  // Global Search State
  const [searchQuery, setSearchQuery] = useState("");

  // Inspection Modal States
  const [inspectOwner, setInspectOwner] = useState<OwnerRecord | null>(null);
  const [inspectHostel, setInspectHostel] = useState<HostelData | null>(null);
  const [activeModalImg, setActiveModalImg] = useState(0);

  // Add owner form
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerBusiness, setOwnerBusiness] = useState("");

  // Add Hostel Modal State for Admin
  const [showAddHostelModal, setShowAddHostelModal] = useState(false);
  const [hTitle, setHTitle] = useState("");
  const [hCity, setHCity] = useState("Mumbai");
  const [hAddress, setHAddress] = useState("");
  const [hMapsUrl, setHMapsUrl] = useState("");
  const [hRent, setHRent] = useState("8500");
  const [hDeposit, setHDeposit] = useState("15000");
  const [hTotalRooms, setHTotalRooms] = useState("12");
  const [hGender, setHGender] = useState<"boys" | "girls" | "both">("boys");

  useEffect(() => {
    if (authLoading) return;
    const isAdmin = role === "admin" || (user?.email && user.email.toLowerCase() === "yuvrajlaptop2008@gmail.com");
    if (!isAdmin) {
      navigate("/");
      return;
    }
    loadData();

    const unsubColleges = onCollegesList((list) => {
      setColleges(list);
    });

    return () => {
      unsubColleges();
    };
  }, [role, authLoading, user]);

  async function loadData() {
    setLoading(true);
    try {
      const [u, h, p, apps, cols] = await Promise.all([
        getAllUsers(),
        getAllHostelsAdmin(),
        getPendingOwners(),
        getOwnerApplications(),
        getAllColleges(),
      ]);
      setUsers(u || []);
      setHostels(h || []);
      setPendingOwners(p || []);
      setOwnerApps(apps || []);
      setColleges(cols || []);
    } catch (err) {
      console.warn("Admin loadData error:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddCollege(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!colName || !colAddress) {
      setError("College Name and Address are required.");
      return;
    }
    try {
      setLoading(true);
      await addCollegeByAdmin({
        name: colName.trim(),
        city: colCity,
        address: colAddress.trim(),
        googleMapsUrl: colMapsUrl.trim(),
      });
      setSuccess(`College "${colName}" added successfully to the platform database!`);
      setColName(""); setColAddress(""); setColMapsUrl("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add college");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteCollege(id: string, name: string) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      setLoading(true);
      setColleges((prev) => prev.filter((c) => c.id !== id && c.name.toLowerCase() !== name.toLowerCase()));
      await deleteCollegeByAdmin(id);
      setSuccess(`College "${name}" deleted successfully.`);
    } catch (err) {
      setError("Failed to delete college.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateHostelAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!hTitle || !hAddress) return;
    setLoading(true);
    try {
      const hostelId = await addHostel({
        ownerId: user?.uid || "admin",
        ownerName: "Admin Verified Property",
        ownerPhone: user?.phoneNumber || "+91 8999582126",
        title: hTitle,
        description: `Property verified & published live by Admin on CampusStay.`,
        city: hCity,
        address: hAddress,
        googleMapsUrl: hMapsUrl,
        latitude: 18.9438,
        longitude: 72.8315,
        rent: Number(hRent),
        deposit: Number(hDeposit),
        gender: hGender,
        amenities: ["WiFi", "AC", "CCTV", "Food Included", "Security Guard"],
        images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"],
        available: true,
        totalRooms: Number(hTotalRooms),
        occupiedRooms: 0,
      });

      await verifyHostel(hostelId, true);
      invalidateHostelCache();

      setSuccess(`Hostel "${hTitle}" created and published live on CampusStay!`);
      setShowAddHostelModal(false);
      setHTitle(""); setHAddress(""); setHMapsUrl("");
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Failed to add hostel.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddOwner(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!ownerEmail || !ownerName) {
      setError("Name and email are required");
      return;
    }
    try {
      setLoading(true);
      await addOwnerByAdmin({
        email: ownerEmail,
        displayName: ownerName,
        phone: ownerPhone,
        businessName: ownerBusiness,
        adminUid: user!.uid,
      });
      setSuccess(`Owner "${ownerName}" added and pre-approved successfully! They can now sign up with ${ownerEmail}.`);
      setOwnerEmail(""); setOwnerName(""); setOwnerPhone(""); setOwnerBusiness("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add owner");
    } finally {
      setLoading(false);
    }
  }

  async function handleApproveOwner(uid: string, approve: boolean) {
    try {
      const reason = rejectionReason[uid] || "";
      setUsers(prev => prev.map(u => u.uid === uid ? { ...u, verified: approve, verificationStatus: approve ? "approved" : "rejected" } : u));
      setOwnerApps(prev => prev.map(u => u.uid === uid ? { ...u, verified: approve, verificationStatus: approve ? "approved" : "rejected" } : u));
      await approveOwnerApplication(uid, approve, reason);
      setSuccess(approve ? "Owner KYC APPROVED! The owner can now add & publish hostels." : "Owner KYC REJECTED.");
      if (inspectOwner?.uid === uid) {
        setInspectOwner(prev => prev ? { ...prev, verified: approve, verificationStatus: approve ? "approved" : "rejected" } : null);
      }
      await loadData();
    } catch (err) {
      setError("Failed to update owner approval status.");
      await loadData();
    }
  }

  async function handleStatusToggle(uid: string, current: string) {
    try {
      const next = current === "active" ? "suspended" : "active";
      setUsers(prev => prev.map(u => u.uid === uid ? { ...u, status: next } : u));
      await updateUserStatus(uid, next);
      setSuccess(`Owner status updated to ${next.toUpperCase()}`);
      if (inspectOwner?.uid === uid) {
        setInspectOwner(prev => prev ? { ...prev, status: next } : null);
      }
      await loadData();
    } catch (err) {
      setError("Failed to update owner status.");
      await loadData();
    }
  }

  async function handleDeleteHostel(id: string) {
    if (!confirm("Are you sure you want to permanently delete this hostel listing?")) return;
    try {
      setLoading(true);
      setHostels(prev => prev.filter(h => h.id !== id));
      await deleteHostelByAdmin(id);
      invalidateHostelCache();
      setSuccess("Hostel listing permanently deleted.");
      if (inspectHostel?.id === id) setInspectHostel(null);
      await loadData();
    } catch (err) {
      setError("Failed to delete hostel listing.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteUser(uid: string, name: string) {
    if (!confirm(`Are you sure you want to permanently delete owner account "${name}"?`)) return;
    try {
      setLoading(true);
      setUsers(prev => prev.filter(u => u.uid !== uid));
      await deleteUserByAdmin(uid);
      setSuccess(`Owner account "${name}" deleted.`);
      if (inspectOwner?.uid === uid) setInspectOwner(null);
      await loadData();
    } catch (err) {
      setError("Failed to delete owner profile.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyHostel(id: string, current: boolean) {
    try {
      setHostels(prev => prev.map(h => h.id === id ? { ...h, verified: !current, available: !current } : h));
      await verifyHostel(id, !current);
      invalidateHostelCache();
      setSuccess(!current ? "Hostel approved and published live!" : "Hostel unpublished.");
      if (inspectHostel?.id === id) {
        setInspectHostel(prev => prev ? { ...prev, verified: !current, available: !current } : null);
      }
      await loadData();
    } catch (err) {
      setError("Failed to change hostel verification status.");
      await loadData();
    }
  }

  async function handleToggleHostelAvailability(id: string, current: boolean) {
    try {
      setHostels(prev => prev.map(h => h.id === id ? { ...h, available: !current } : h));
      await updateHostel(id, { available: !current });
      invalidateHostelCache();
      setSuccess(!current ? "Hostel bookings opened live!" : "Hostel bookings closed.");
      if (inspectHostel?.id === id) {
        setInspectHostel(prev => prev ? { ...prev, available: !current } : null);
      }
      await loadData();
    } catch (err) {
      setError("Failed to update availability status.");
      await loadData();
    }
  }

  async function handleDeletePending(id: string) {
    await deletePendingOwner(id);
    await loadData();
  }

  async function handleAdminChat(targetPhone: string, targetName: string) {
    const phoneClean = (targetPhone || "").replace(/\D/g, "");
    if (!phoneClean) {
      alert(`No phone number available for ${targetName}.`);
      return;
    }
    const fullPhone = phoneClean.length === 10 ? `91${phoneClean}` : phoneClean;
    const msg = encodeURIComponent(`Hello ${targetName}, reaching out from CampusStay Admin Team regarding your hostel platform account.`);
    window.open(`https://wa.me/${fullPhone}?text=${msg}`, "_blank");
  }

  const registeredOwners = users.filter((u) => u.role === "owner");
  const pendingApps = ownerApps.filter((o) => !o.verified && o.verificationStatus !== "rejected");
  const kycPendingApps = ownerApps.filter((o) => o.verificationStatus === "pending_verification");
  const unverifiedHostels = hostels.filter((h) => !h.verified);

  // Search Filtering
  const q = searchQuery.toLowerCase().trim();

  const filteredPendingApps = pendingApps.filter(o =>
    !q || o.displayName?.toLowerCase().includes(q) || o.email?.toLowerCase().includes(q) || o.businessName?.toLowerCase().includes(q) || o.phone?.includes(q)
  );

  const filteredKYCApps = kycPendingApps.filter(o =>
    !q || o.displayName?.toLowerCase().includes(q) || o.email?.toLowerCase().includes(q) || o.govtIdNumber?.toLowerCase().includes(q) || o.bankAccount?.toLowerCase().includes(q)
  );

  const filteredOwners = registeredOwners.filter(o =>
    !q || o.displayName?.toLowerCase().includes(q) || o.email?.toLowerCase().includes(q) || o.businessName?.toLowerCase().includes(q) || o.phone?.includes(q)
  );

  const filteredHostels = hostels.filter(h =>
    !q || h.title?.toLowerCase().includes(q) || h.city?.toLowerCase().includes(q) || h.address?.toLowerCase().includes(q) || h.ownerName?.toLowerCase().includes(q)
  );

  const filteredColleges = colleges.filter(c =>
    !q || c.name?.toLowerCase().includes(q) || c.city?.toLowerCase().includes(q) || c.address?.toLowerCase().includes(q)
  );

  return (
    <div className="admin-page container">
      {/* Header */}
      <div className="admin-header">
        <div>
          <h1>⚙️ Admin Control Center</h1>
          <p className="text-muted">Review owner KYC, inspect uploaded data & documents, approve hostels, and manage operations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddHostelModal(true)}>
          ➕ Add Hostel via Google Maps
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-4 mb-xl">
        <div className="card stat-card clickable" onClick={() => setTab("applications")}>
          <span className="stat-icon">📋</span>
          <div><span className="stat-value">{pendingApps.length}</span><span className="stat-name">Pending Owner Apps</span></div>
        </div>
        <div className="card stat-card clickable" onClick={() => setTab("kyc")}>
          <span className="stat-icon">🛡️</span>
          <div><span className="stat-value">{kycPendingApps.length}</span><span className="stat-name">KYC Pending Review</span></div>
        </div>
        <div className="card stat-card clickable" onClick={() => setTab("hostels")}>
          <span className="stat-icon">🏨</span>
          <div><span className="stat-value">{unverifiedHostels.length}</span><span className="stat-name">Unverified Hostels</span></div>
        </div>
        <div className="card stat-card clickable" onClick={() => setTab("hostels")}>
          <span className="stat-icon">🚀</span>
          <div><span className="stat-value">{hostels.filter(h => h.verified).length}</span><span className="stat-name">Live Hostels</span></div>
        </div>
      </div>

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Global Search Bar */}
      <div className="card admin-search-card mb-lg">
        <div className="admin-search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="input admin-search-input"
            placeholder="Search by owner name, email, hostel title, city, govt ID, bank account..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="btn btn-ghost btn-sm" onClick={() => setSearchQuery("")}>✕ Clear</button>
          )}
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="dashboard-tabs">
        {([
          ["applications", `📋 Owner Apps (${filteredPendingApps.length})`],
          ["kyc", `🛡️ KYC Verifications (${filteredKYCApps.length})`],
          ["add-owner", "➕ Add Owner"],
          ["owners", `🏢 All Owners (${filteredOwners.length})`],
          ["hostels", `🏨 All Hostels (${filteredHostels.length})`],
          ["colleges", `🎓 Colleges & Institutes (${filteredColleges.length})`],
          ["pending", `⏳ Pending Invites (${pendingOwners.length})`],
          ["analytics", "📊 Analytics"],
        ] as const).map(([key, label]) => (
          <button key={key} className={`tab-btn ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      <div className="card admin-content">
        {/* Owner Applications Tab */}
        {tab === "applications" && (
          <div className="verification-section">
            <h2>📋 Hostel Owner Applications</h2>
            <p className="text-muted mb-md">
              Review registered owner accounts. Click any owner card to view full profile, uploaded documents & hostels.
            </p>

            <div className="verification-subsection mb-xl">
              <h3>⏳ Pending Owner Applications ({filteredPendingApps.length})</h3>
              {filteredPendingApps.length === 0 ? (
                <div className="empty-box">✅ No pending owner applications matching search.</div>
              ) : (
                <div className="verification-list mt-md">
                  {filteredPendingApps.map((o) => (
                    <div key={o.uid} className="card verification-card">
                      <div className="verification-card-header">
                        <div>
                          <h4 className="clickable-title" onClick={() => setInspectOwner(o)}>
                            🔍 {o.displayName} ({o.businessName || "No Business Name"})
                          </h4>
                          <p className="text-muted text-sm">✉️ {o.email} • 📞 {o.phone || "No phone"}</p>
                        </div>
                        <span className="badge badge-warning">Awaiting Approval</span>
                      </div>

                      <div className="kyc-details-grid clickable" onClick={() => setInspectOwner(o)}>
                        <div className="kyc-detail-item"><span>Full Name</span><strong>{o.displayName || "—"}</strong></div>
                        <div className="kyc-detail-item"><span>Business Name</span><strong>{o.businessName || "—"}</strong></div>
                        <div className="kyc-detail-item"><span>Email</span><strong>{o.email}</strong></div>
                        <div className="kyc-detail-item"><span>Phone</span><strong>{o.phone || "—"}</strong></div>
                        {o.govtIdType && <div className="kyc-detail-item"><span>Govt ID</span><strong>{o.govtIdType}: {o.govtIdNumber}</strong></div>}
                        {o.bankAccount && <div className="kyc-detail-item"><span>Bank</span><strong>{o.bankAccount}</strong></div>}
                        {o.upiId && <div className="kyc-detail-item"><span>UPI ID</span><strong>{o.upiId}</strong></div>}
                      </div>

                      <div className="verification-actions mt-md">
                        <button className="btn btn-primary btn-sm" onClick={() => handleApproveOwner(o.uid, true)}>
                          ✓ Approve Owner
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setInspectOwner(o)}>
                          🔍 Inspect Full Details & Documents
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => handleAdminChat(o.uid, o.displayName || o.businessName || "Owner")}>
                          💬 Chat Direct
                        </button>
                        <div className="reject-inline">
                          <input
                            type="text"
                            className="input input-sm"
                            placeholder="Rejection reason..."
                            value={rejectionReason[o.uid] || ""}
                            onChange={(e) => setRejectionReason({ ...rejectionReason, [o.uid]: e.target.value })}
                          />
                          <button className="btn btn-ghost btn-sm text-error" onClick={() => handleApproveOwner(o.uid, false)}>
                            ✕ Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Unverified Hostels Queue */}
            <div className="verification-subsection">
              <h3>🏨 Unverified Hostel Listings ({unverifiedHostels.length})</h3>
              {unverifiedHostels.length === 0 ? (
                <div className="empty-box">✅ No unverified hostels in queue.</div>
              ) : (
                <div className="table-responsive mt-md">
                  <table className="data-table">
                    <thead>
                      <tr><th>Hostel Title</th><th>Location</th><th>Rent</th><th>Gender</th><th>Rooms</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {unverifiedHostels.map((h) => (
                        <tr key={h.id}>
                          <td><strong className="clickable-title" onClick={() => { setInspectHostel(h); setActiveModalImg(0); }}>🏨 {h.title}</strong></td>
                          <td>{h.address}, {h.city}</td>
                          <td>₹{h.rent?.toLocaleString("en-IN")}/mo</td>
                          <td>{h.gender}</td>
                          <td>{h.totalRooms} rooms</td>
                          <td>
                            <div className="action-buttons">
                              <button className="btn btn-primary btn-sm" onClick={() => handleVerifyHostel(h.id!, false)}>
                                ✓ Approve & Publish
                              </button>
                              <button className="btn btn-secondary btn-sm" onClick={() => { setInspectHostel(h); setActiveModalImg(0); }}>
                                🔍 Inspect Hostel
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* KYC Verifications Tab */}
        {tab === "kyc" && (
          <div className="verification-section">
            <h2>🛡️ Owner KYC Verification Queue</h2>
            <p className="text-muted mb-md">
              Review Government ID, proof document, and bank account details. Click any owner card to view full uploaded data.
            </p>

            {filteredKYCApps.length === 0 ? (
              <div className="empty-box">✅ No pending KYC verifications matching search.</div>
            ) : (
              <div className="verification-list mt-md">
                {filteredKYCApps.map((o) => (
                  <div key={o.uid} className="card verification-card kyc-review-card">
                    <div className="verification-card-header">
                      <div>
                        <h4 className="clickable-title" onClick={() => setInspectOwner(o)}>
                          🛡️ {o.displayName}
                        </h4>
                        <p className="text-muted text-sm">✉️ {o.email} • 🏢 {o.businessName || "No Business Name"}</p>
                      </div>
                      <span className="badge badge-warning">⏳ KYC Pending Admin Review</span>
                    </div>

                    <div className="kyc-full-review">
                      <div className="kyc-section">
                        <h5>📄 Government ID Verification</h5>
                        <div className="kyc-details-grid">
                          <div className="kyc-detail-item"><span>ID Type</span><strong>{o.govtIdType || "Not Submitted"}</strong></div>
                          <div className="kyc-detail-item"><span>ID Number</span><strong className={o.govtIdNumber ? "" : "text-error"}>{o.govtIdNumber || "❌ Missing"}</strong></div>
                          <div className="kyc-detail-item"><span>License / Reg. No.</span><strong>{o.licenseNumber || "— (Optional)"}</strong></div>
                        </div>

                        {/* Document Proof Viewer */}
                        {o.govtIdProofURL ? (
                          <div className="proof-viewer mt-md">
                            <div className="proof-viewer-header">
                              <span>📎 Uploaded ID Proof Document:</span>
                              <a href={o.govtIdProofURL} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                                📥 Download / View Full Document
                              </a>
                            </div>
                            <p className="text-sm text-muted">{o.govtIdProofFileName || "Document"}</p>
                            {o.govtIdProofURL.match(/\.(jpg|jpeg|png|webp)/i) ? (
                              <img src={o.govtIdProofURL} alt={`${o.displayName} Govt ID`} className="proof-preview-img" />
                            ) : (
                              <div className="proof-pdf-badge">
                                <span>📄</span>
                                <span>PDF Document — Click "Download / View" to open</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="proof-missing mt-md">
                            <span className="text-error">⚠️ No Govt ID proof document uploaded by owner</span>
                          </div>
                        )}
                      </div>

                      <div className="kyc-section">
                        <h5>🏦 Bank & Payment Details (For Rent Payouts)</h5>
                        <div className="kyc-details-grid">
                          <div className="kyc-detail-item"><span>Bank Account Number</span><strong className={o.bankAccount ? "" : "text-error"}>{o.bankAccount || "❌ Missing"}</strong></div>
                          <div className="kyc-detail-item"><span>IFSC Code</span><strong className={o.ifscCode ? "" : "text-error"}>{o.ifscCode || "❌ Missing"}</strong></div>
                          <div className="kyc-detail-item"><span>UPI ID / Number</span><strong className={o.upiId ? "" : "text-error"}>{o.upiId || "❌ Missing"}</strong></div>
                        </div>
                      </div>
                    </div>

                    <div className="verification-actions mt-md">
                      <button className="btn btn-primary" onClick={() => handleApproveOwner(o.uid, true)}>
                        ✓ Approve KYC & Verify Owner
                      </button>
                      <button className="btn btn-secondary" onClick={() => setInspectOwner(o)}>
                        🔍 View Owner Profile & Hostels
                      </button>
                      <button className="btn btn-ghost" onClick={() => handleAdminChat(o.phone || "", o.displayName || o.businessName || "Owner")}>
                        💬 Chat Direct
                      </button>
                      <div className="reject-inline">
                        <input
                          type="text"
                          className="input input-sm"
                          placeholder="Rejection reason..."
                          value={rejectionReason[o.uid] || ""}
                          onChange={(e) => setRejectionReason({ ...rejectionReason, [o.uid]: e.target.value })}
                        />
                        <button className="btn btn-ghost btn-sm text-error" onClick={() => handleApproveOwner(o.uid, false)}>
                          ✕ Reject KYC
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Add Owner Tab */}
        {tab === "add-owner" && (
          <div className="add-owner-section">
            <h2>Add New Hostel Owner</h2>
            <p className="text-muted mb-md">
              Pre-approve an owner by email. When they sign up with this email, they will automatically be approved as a Hostel Owner.
            </p>

            <form onSubmit={handleAddOwner} className="owner-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input type="text" className="input" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="e.g. Rajesh Kumar" required />
                </div>
                <div className="form-group">
                  <label>Email Address *</label>
                  <input type="email" className="input" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} placeholder="owner@hostel.com" required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phone Number</label>
                  <input type="tel" className="input" value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} placeholder="+91 98765 43210" />
                </div>
                <div className="form-group">
                  <label>Business / Hostel Name</label>
                  <input type="text" className="input" value={ownerBusiness} onChange={(e) => setOwnerBusiness(e.target.value)} placeholder="e.g. Royal Student Hostels" />
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                {loading ? "Adding..." : "➕ Pre-Approve & Add Owner"}
              </button>
            </form>
          </div>
        )}

        {/* All Owners Tab */}
        {tab === "owners" && (
          <div>
            <h2>Registered Hostel Owners ({filteredOwners.length})</h2>
            <p className="text-muted mb-md">Click any owner row to view full profile, uploaded KYC documents, and all their hostels.</p>
            {filteredOwners.length === 0 ? (
              <p className="text-muted mt-md">No owners found matching search query.</p>
            ) : (
              <div className="table-responsive mt-md">
                <table className="data-table">
                  <thead>
                    <tr><th>Name</th><th>Email</th><th>Phone</th><th>Business</th><th>KYC State</th><th>Admin Approval</th><th>Status</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredOwners.map((o) => (
                      <tr key={o.uid} className="clickable-row" onClick={() => setInspectOwner(o)}>
                        <td>
                          <div className="student-cell">
                            <span className="avatar-placeholder">{o.displayName?.[0] || "O"}</span>
                            <strong>{o.displayName}</strong>
                          </div>
                        </td>
                        <td>{o.email}</td>
                        <td>{o.phone || "—"}</td>
                        <td>{o.businessName || "—"}</td>
                        <td>
                          <span className={`badge ${o.govtIdNumber ? "badge-success" : "badge-secondary"}`}>
                            {o.govtIdNumber ? `${o.govtIdType}: ${o.govtIdNumber.slice(0, 4)}****` : "No KYC"}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${o.verified ? "badge-success" : o.verificationStatus === "rejected" ? "badge-error" : "badge-warning"}`}>
                            {o.verified ? "✅ Approved" : o.verificationStatus === "rejected" ? "✕ Rejected" : "⏳ Pending"}
                          </span>
                        </td>
                        <td><span className={`badge ${o.status === "active" ? "badge-success" : "badge-error"}`}>{o.status}</span></td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="action-buttons">
                            <button className="btn btn-secondary btn-sm" onClick={() => setInspectOwner(o)}>
                              🔍 Inspect
                            </button>
                            <button className="btn btn-ghost btn-sm" onClick={() => handleAdminChat(o.phone || "", o.displayName || o.businessName || "Owner")}>
                              💬 Chat
                            </button>
                            {!o.verified ? (
                              <button className="btn btn-primary btn-sm" onClick={() => handleApproveOwner(o.uid, true)}>Approve</button>
                            ) : (
                              <button className="btn btn-ghost btn-sm" onClick={() => handleApproveOwner(o.uid, false)}>Revoke</button>
                            )}
                            <button className="btn btn-ghost btn-sm" onClick={() => handleStatusToggle(o.uid, o.status)}>
                              {o.status === "active" ? "Suspend" : "Activate"}
                            </button>
                            <button className="btn btn-ghost btn-sm text-error" onClick={() => handleDeleteUser(o.uid, o.displayName || "Owner")}>
                              🗑️ Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* All Hostels Tab */}
        {tab === "hostels" && (
          <div>
            <h2>All Platform Hostels ({filteredHostels.length})</h2>
            <p className="text-muted mb-md">Click any hostel row to view uploaded photos, Google Maps location, amenities, and owner profile.</p>
            {filteredHostels.length === 0 ? (
              <p className="text-muted mt-md">No hostels found matching search query.</p>
            ) : (
              <div className="table-responsive mt-md">
                <table className="data-table">
                  <thead>
                    <tr><th>Hostel Name</th><th>Location</th><th>Gender</th><th>Rent</th><th>Verified & Live</th><th>Availability</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredHostels.map((h) => (
                      <tr key={h.id} className="clickable-row" onClick={() => { setInspectHostel(h); setActiveModalImg(0); }}>
                        <td>
                          <div className="hostel-cell-title">
                            {h.images?.[0] && <img src={h.images[0]} alt="" className="table-thumb" />}
                            <div>
                              <strong>{h.title}</strong>
                              <span className="text-muted text-sm">{h.ownerName || "Owner"}</span>
                            </div>
                          </div>
                        </td>
                        <td>{h.city}</td>
                        <td>{h.gender}</td>
                        <td>₹{h.rent?.toLocaleString("en-IN")}</td>
                        <td>
                          <span className={`badge ${h.verified ? "badge-success" : "badge-warning"}`}>
                            {h.verified ? "🚀 Verified & Live" : "⏳ Unverified"}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${h.available ? "badge-success" : "badge-error"}`}>
                            {h.available ? "🟢 Open" : "🔴 Closed"}
                          </span>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="action-buttons">
                            <button className="btn btn-secondary btn-sm" onClick={() => { setInspectHostel(h); setActiveModalImg(0); }}>
                              🔍 Inspect
                            </button>
                            <button className={`btn ${h.verified ? "btn-ghost" : "btn-primary"} btn-sm`} onClick={() => handleVerifyHostel(h.id!, h.verified)}>
                              {h.verified ? "Unpublish" : "✓ Approve"}
                            </button>
                            <button className={`btn ${h.available ? "btn-secondary" : "btn-primary"} btn-sm`} onClick={() => handleToggleHostelAvailability(h.id!, h.available)}>
                              {h.available ? "Close" : "Open"}
                            </button>
                            <button className="btn btn-ghost btn-sm text-error" onClick={() => handleDeleteHostel(h.id!)}>
                              🗑️ Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 🎓 Colleges & Institutes Management Tab */}
        {tab === "colleges" && (
          <div className="colleges-section">
            <div className="flex-between gap-md mb-md">
              <div>
                <h2>🎓 Colleges & Institutes Management ({filteredColleges.length})</h2>
                <p className="text-muted text-sm">Add colleges, universities, coaching hubs, and campus addresses so students can easily find nearby hostels.</p>
              </div>
            </div>

            {/* Add College Form */}
            <div className="card card-glass p-lg mb-xl">
              <h3>➕ Add New College / Institute</h3>
              <form onSubmit={handleAddCollege} className="college-form mt-md">
                <div className="form-row">
                  <div className="form-group">
                    <label>College / Institute Name *</label>
                    <input
                      type="text"
                      className="input"
                      value={colName}
                      onChange={(e) => setColName(e.target.value)}
                      placeholder="e.g. Sardar Patel Institute of Technology (SPIT) / Symbiosis"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>City *</label>
                    <select className="input" value={colCity} onChange={(e) => setColCity(e.target.value)} required>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Pune">Pune</option>
                      <option value="Bangalore">Bangalore</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Kota">Kota</option>
                      <option value="Hyderabad">Hyderabad</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Full Campus Address *</label>
                    <input
                      type="text"
                      className="input"
                      value={colAddress}
                      onChange={(e) => setColAddress(e.target.value)}
                      placeholder="e.g. Bhavans Campus, Munshi Nagar, Andheri West, Mumbai, 400058"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Google Maps Link / Query (Optional)</label>
                    <input
                      type="text"
                      className="input"
                      value={colMapsUrl}
                      onChange={(e) => setColMapsUrl(e.target.value)}
                      placeholder="e.g. https://maps.google.com/maps?q=SPIT+Mumbai&output=embed"
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? "Adding..." : "➕ Save College / Institute"}
                </button>
              </form>
            </div>

            {/* Colleges Table */}
            <h3>📜 Colleges & Institutes List ({filteredColleges.length})</h3>
            {filteredColleges.length === 0 ? (
              <p className="text-muted mt-md">No colleges found matching search query.</p>
            ) : (
              <div className="table-responsive mt-md">
                <table className="table">
                  <thead>
                    <tr>
                      <th>College Name</th>
                      <th>City</th>
                      <th>Full Campus Address</th>
                      <th>Google Maps</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredColleges.map((c) => (
                      <tr key={c.id || c.name}>
                        <td><strong>🎓 {c.name}</strong></td>
                        <td><span className="badge badge-primary">{c.city}</span></td>
                        <td><span className="text-sm text-muted">📍 {c.address}</span></td>
                        <td>
                          {c.googleMapsUrl ? (
                            <a href={c.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-xs">
                              🗺️ View Map
                            </a>
                          ) : (
                            <span className="text-xs text-muted">-</span>
                          )}
                        </td>
                        <td>
                          <button className="btn btn-ghost btn-sm text-error" onClick={() => handleDeleteCollege(c.id || c.name, c.name)}>
                            🗑️ Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Pending Owners Tab */}
        {tab === "pending" && (
          <div>
            <h2>Pending Owner Pre-Approvals ({pendingOwners.length})</h2>
            {pendingOwners.length === 0 ? (
              <p className="text-muted mt-md">No pending pre-approvals.</p>
            ) : (
              <div className="table-responsive mt-md">
                <table className="data-table">
                  <thead>
                    <tr><th>Name</th><th>Email</th><th>Business</th><th>Status</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {pendingOwners.map((p) => (
                      <tr key={p.id}>
                        <td>{String(p.displayName || "")}</td>
                        <td>{String(p.email || "")}</td>
                        <td>{String(p.businessName || "—")}</td>
                        <td><span className="badge badge-warning">Pre-Approved (Awaiting Signup)</span></td>
                        <td><button className="btn btn-ghost btn-sm" onClick={() => handleDeletePending(p.id)}>Cancel</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Analytics Tab */}
        {tab === "analytics" && (
          <div className="analytics-section">
            <h2>📊 Platform Analytics</h2>
            <p className="text-muted mb-md">Overview of CampusStay platform metrics</p>

            <div className="grid grid-3 mb-xl">
              <div className="card analytics-card">
                <div className="analytics-icon">🏢</div>
                <div className="analytics-value">{registeredOwners.length}</div>
                <div className="analytics-label">Total Owners</div>
                <div className="analytics-breakdown">
                  <span>✅ {registeredOwners.filter(o => o.verified).length} Verified</span>
                  <span>⏳ {pendingApps.length} Pending</span>
                </div>
              </div>
              <div className="card analytics-card">
                <div className="analytics-icon">🏨</div>
                <div className="analytics-value">{hostels.length}</div>
                <div className="analytics-label">Total Hostels</div>
                <div className="analytics-breakdown">
                  <span>🚀 {hostels.filter(h => h.verified).length} Live</span>
                  <span>⏳ {unverifiedHostels.length} Pending</span>
                </div>
              </div>
              <div className="card analytics-card">
                <div className="analytics-icon">🛏️</div>
                <div className="analytics-value">{hostels.reduce((s, h) => s + (h.totalRooms || 0), 0)}</div>
                <div className="analytics-label">Total Rooms</div>
                <div className="analytics-breakdown">
                  <span>🧑 {hostels.filter(h => h.gender === "boys").length} Boys</span>
                  <span>👩 {hostels.filter(h => h.gender === "girls").length} Girls</span>
                  <span>👫 {hostels.filter(h => h.gender === "both").length} Co-ed</span>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="mb-md">🏙️ Hostels by City</h3>
              <div className="city-breakdown">
                {Array.from(new Set(hostels.map(h => h.city))).filter(Boolean).map(city => {
                  const count = hostels.filter(h => h.city === city).length;
                  const liveCount = hostels.filter(h => h.city === city && h.verified).length;
                  return (
                    <div key={city} className="city-row">
                      <span className="city-name">📍 {city}</span>
                      <div className="city-bar">
                        <div className="city-bar-fill" style={{ width: `${(count / Math.max(hostels.length, 1)) * 100}%` }} />
                      </div>
                      <span className="city-count">{liveCount}/{count} live</span>
                    </div>
                  );
                })}
                {hostels.length === 0 && <p className="text-muted">No hostels data yet.</p>}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ════════════════════════════════════════ */}
      {/* 🔍 INSPECT OWNER MODAL */}
      {/* ════════════════════════════════════════ */}
      {inspectOwner && (
        <div className="modal-overlay" onClick={() => setInspectOwner(null)}>
          <div className="modal-content card admin-inspect-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>👤 Owner Inspection: {inspectOwner.displayName}</h2>
                <p className="text-muted text-sm">✉️ {inspectOwner.email} • 📞 {inspectOwner.phone || "No phone"}</p>
              </div>
              <button className="btn-icon" onClick={() => setInspectOwner(null)}>✕</button>
            </div>

            <div className="modal-body inspect-modal-body">
              {/* Badges */}
              <div className="modal-badges-row mb-md">
                <span className={`badge ${inspectOwner.verified ? "badge-success" : inspectOwner.verificationStatus === "rejected" ? "badge-error" : "badge-warning"}`}>
                  {inspectOwner.verified ? "✅ Approved Owner" : inspectOwner.verificationStatus === "rejected" ? "✕ Rejected" : "⏳ Pending Verification"}
                </span>
                <span className={`badge ${inspectOwner.status === "active" ? "badge-success" : "badge-error"}`}>
                  Status: {inspectOwner.status || "active"}
                </span>
                <span className="badge badge-primary">
                  Business: {inspectOwner.businessName || "Individual Owner"}
                </span>
              </div>

              {/* Owner KYC Documents */}
              <div className="kyc-section mb-lg">
                <h4>📄 Government ID & Bank Verification Details</h4>
                <div className="kyc-details-grid">
                  <div className="kyc-detail-item"><span>Govt ID Type</span><strong>{inspectOwner.govtIdType || "Not Submitted"}</strong></div>
                  <div className="kyc-detail-item"><span>Govt ID Number</span><strong>{inspectOwner.govtIdNumber || "❌ Missing"}</strong></div>
                  <div className="kyc-detail-item"><span>Property License</span><strong>{inspectOwner.licenseNumber || "— (Optional)"}</strong></div>
                  <div className="kyc-detail-item"><span>Bank Account</span><strong>{inspectOwner.bankAccount || "❌ Missing"}</strong></div>
                  <div className="kyc-detail-item"><span>IFSC Code</span><strong>{inspectOwner.ifscCode || "❌ Missing"}</strong></div>
                  <div className="kyc-detail-item"><span>UPI ID / Number</span><strong>{inspectOwner.upiId || "❌ Missing"}</strong></div>
                </div>

                {inspectOwner.govtIdProofURL ? (
                  <div className="proof-viewer mt-sm">
                    <div className="proof-viewer-header">
                      <span>📎 Uploaded Govt ID Proof Document:</span>
                      <a href={inspectOwner.govtIdProofURL} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                        📥 Open Full Document
                      </a>
                    </div>
                    {inspectOwner.govtIdProofURL.match(/\.(jpg|jpeg|png|webp)/i) ? (
                      <img src={inspectOwner.govtIdProofURL} alt="ID Proof" className="inspect-proof-img" />
                    ) : (
                      <div className="proof-pdf-badge"><span>📄</span><span>PDF File: {inspectOwner.govtIdProofFileName || "Document"}</span></div>
                    )}
                  </div>
                ) : (
                  <div className="proof-missing mt-sm"><span className="text-error">⚠️ Owner has not uploaded a Govt ID proof document file yet.</span></div>
                )}
              </div>

              {/* Owner Hostels List */}
              <div className="owner-hostels-section">
                <h4>🏨 Hostels Owned by {inspectOwner.displayName} ({hostels.filter(h => h.ownerId === inspectOwner.uid).length})</h4>

                {hostels.filter(h => h.ownerId === inspectOwner.uid).length === 0 ? (
                  <p className="text-muted text-sm mt-xs">This owner has not added any hostels yet.</p>
                ) : (
                  <div className="inspect-hostels-grid mt-sm">
                    {hostels.filter(h => h.ownerId === inspectOwner.uid).map(h => (
                      <div key={h.id} className="card inspect-hostel-mini-card" onClick={() => { setInspectHostel(h); setActiveModalImg(0); }}>
                        <div className="mini-card-header">
                          <strong>🏨 {h.title}</strong>
                          <span className={`badge ${h.verified ? "badge-success" : "badge-warning"}`}>{h.verified ? "Live" : "Unverified"}</span>
                        </div>
                        <p className="text-muted text-xs">📍 {h.address}, {h.city}</p>
                        <p className="text-sm mt-xs"><strong>₹{h.rent?.toLocaleString("en-IN")}/mo</strong> • {h.totalRooms} rooms • {h.gender}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => handleAdminChat(inspectOwner.phone || "", inspectOwner.displayName || inspectOwner.businessName || "Owner")}>
                💬 Chat with Owner
              </button>
              <button className="btn btn-ghost" onClick={() => handleStatusToggle(inspectOwner.uid, inspectOwner.status)}>
                {inspectOwner.status === "active" ? "Suspend Account" : "Activate Account"}
              </button>
              {!inspectOwner.verified ? (
                <button className="btn btn-primary" onClick={() => handleApproveOwner(inspectOwner.uid, true)}>
                  ✓ Approve Owner
                </button>
              ) : (
                <button className="btn btn-ghost text-error" onClick={() => handleApproveOwner(inspectOwner.uid, false)}>
                  Revoke Approval
                </button>
              )}
              <button className="btn btn-ghost text-error" onClick={() => handleDeleteUser(inspectOwner.uid, inspectOwner.displayName || "Owner")}>
                🗑️ Delete Owner
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════ */}
      {/* 🔍 INSPECT HOSTEL MODAL */}
      {/* ════════════════════════════════════════ */}
      {inspectHostel && (
        <div className="modal-overlay" onClick={() => setInspectHostel(null)}>
          <div className="modal-content card admin-inspect-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>🏨 Hostel Inspection: {inspectHostel.title}</h2>
                <p className="text-muted text-sm">📍 {inspectHostel.address}, {inspectHostel.city}</p>
              </div>
              <button className="btn-icon" onClick={() => setInspectHostel(null)}>✕</button>
            </div>

            <div className="modal-body inspect-modal-body">
              {/* Badges */}
              <div className="modal-badges-row mb-md">
                <span className={`badge ${inspectHostel.verified ? "badge-success" : "badge-warning"}`}>
                  {inspectHostel.verified ? "🚀 Verified & Live for Students" : "⏳ Unverified Listing"}
                </span>
                <span className={`badge ${inspectHostel.available ? "badge-primary" : "badge-error"}`}>
                  {inspectHostel.available ? "🟢 Open for Booking" : "🔴 Closed"}
                </span>
                <span className="badge badge-secondary">
                  {inspectHostel.gender === "boys" ? "🧑 Boys Only" : inspectHostel.gender === "girls" ? "👩 Girls Only" : "👫 Co-ed"}
                </span>
              </div>

              {/* Photos Gallery */}
              {inspectHostel.images?.length > 0 ? (
                <div className="inspect-gallery mb-md">
                  <img src={inspectHostel.images[activeModalImg] || inspectHostel.images[0]} alt="Hostel Main" className="inspect-hero-img" />
                  <div className="inspect-thumbs-row mt-xs">
                    {inspectHostel.images.map((img, i) => (
                      <img key={i} src={img} alt={`Thumb ${i + 1}`} className={`inspect-thumb ${activeModalImg === i ? "active" : ""}`} onClick={() => setActiveModalImg(i)} />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="empty-box mb-md">📷 No photos uploaded for this hostel yet.</div>
              )}

              {/* Specs Grid */}
              <div className="kyc-details-grid mb-md">
                <div className="kyc-detail-item"><span>Monthly Rent</span><strong>₹{inspectHostel.rent?.toLocaleString("en-IN")}/mo</strong></div>
                <div className="kyc-detail-item"><span>Security Deposit</span><strong>₹{inspectHostel.deposit?.toLocaleString("en-IN")}</strong></div>
                <div className="kyc-detail-item"><span>Total Rooms</span><strong>{inspectHostel.totalRooms} rooms</strong></div>
                <div className="kyc-detail-item"><span>Owner Contact</span><strong>{inspectHostel.ownerPhone || "—"}</strong></div>
              </div>

              {/* Description */}
              {inspectHostel.description && (
                <div className="mb-md">
                  <h5>Description</h5>
                  <p className="text-sm text-muted">{inspectHostel.description}</p>
                </div>
              )}

              {/* Amenities */}
              {inspectHostel.amenities?.length > 0 && (
                <div className="mb-md">
                  <h5>Amenities ({inspectHostel.amenities.length})</h5>
                  <div className="hostel-mgmt-amenities mt-xs">
                    {inspectHostel.amenities.map(a => <span key={a} className="chip chip-sm">{a}</span>)}
                  </div>
                </div>
              )}

              {/* Google Maps Location Embed */}
              <div className="mb-md">
                <h5>📍 Map Location</h5>
                <div className="map-embed-container mt-xs">
                  <iframe
                    title="Inspect Map"
                    width="100%"
                    height="200"
                    style={{ border: 0, borderRadius: "8px" }}
                    loading="lazy"
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(inspectHostel.googleMapsUrl || `${inspectHostel.address}, ${inspectHostel.city}`)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => handleAdminChat(inspectHostel.ownerPhone || "", inspectHostel.ownerName || "Owner")}>
                💬 Chat with Owner
              </button>
              <button className={`btn ${inspectHostel.available ? "btn-ghost" : "btn-primary"}`} onClick={() => handleToggleHostelAvailability(inspectHostel.id!, inspectHostel.available)}>
                {inspectHostel.available ? "🔴 Close Booking" : "🟢 Open Booking"}
              </button>
              <button className={`btn ${inspectHostel.verified ? "btn-ghost text-error" : "btn-primary"}`} onClick={() => handleVerifyHostel(inspectHostel.id!, inspectHostel.verified)}>
                {inspectHostel.verified ? "Unpublish Listing" : "✓ Approve & Publish Live"}
              </button>
              <button className="btn btn-ghost text-error" onClick={() => handleDeleteHostel(inspectHostel.id!)}>
                🗑️ Delete Hostel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════ */}
      {/* ➕ ADD HOSTEL VIA GOOGLE MAPS MODAL */}
      {/* ════════════════════════════════════════ */}
      {showAddHostelModal && (
        <div className="modal-overlay" onClick={() => setShowAddHostelModal(false)}>
          <div className="modal-content card admin-inspect-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>➕ Add Hostel via Google Maps</h2>
                <p className="text-muted text-sm">Directly verify, register, and publish a student property live</p>
              </div>
              <button className="btn-icon" onClick={() => setShowAddHostelModal(false)}>✕</button>
            </div>

            <form onSubmit={handleCreateHostelAdmin} className="modal-body p-md">
              <div className="form-row">
                <div className="form-group">
                  <label>Hostel Title / Property Name *</label>
                  <input
                    type="text"
                    className="input"
                    value={hTitle}
                    onChange={(e) => setHTitle(e.target.value)}
                    placeholder="e.g. SPIT Student Residence"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>City *</label>
                  <select className="input" value={hCity} onChange={(e) => setHCity(e.target.value)} required>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Pune">Pune</option>
                    <option value="Bangalore">Bangalore</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Kota">Kota</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Full Campus Address *</label>
                <input
                  type="text"
                  className="input"
                  value={hAddress}
                  onChange={(e) => setHAddress(e.target.value)}
                  placeholder="e.g. Near SPIT College, Munshi Nagar, Andheri West, Mumbai"
                  required
                />
              </div>

              <div className="form-group">
                <label>🗺️ Google Maps Location Share Link / Embed Query</label>
                <input
                  type="text"
                  className="input"
                  value={hMapsUrl}
                  onChange={(e) => setHMapsUrl(e.target.value)}
                  placeholder="e.g. https://maps.google.com/maps?q=SPIT+Andheri+Mumbai&output=embed"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Monthly Rent (₹) *</label>
                  <input
                    type="number"
                    className="input"
                    value={hRent}
                    onChange={(e) => setHRent(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Security Deposit (₹) *</label>
                  <input
                    type="number"
                    className="input"
                    value={hDeposit}
                    onChange={(e) => setHDeposit(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Total Rooms *</label>
                  <input
                    type="number"
                    className="input"
                    value={hTotalRooms}
                    onChange={(e) => setHTotalRooms(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer mt-md">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddHostelModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? "Publishing..." : "🚀 Publish Live Hostel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
