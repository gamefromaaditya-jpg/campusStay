import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { onOwnerEnquiries, updateEnquiryStatus, type EnquiryData } from "../services/enquiry";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "./Dashboard.css";

export default function Dashboard() {
  const { user, role } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "hostels" | "enquiries" | "bookings" | "revenue">("overview");
  const [enquiries, setEnquiries] = useState<EnquiryData[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsub = onOwnerEnquiries(user.uid, (list) => {
      setEnquiries(list);
    });
    return () => unsub();
  }, [user]);

  const handleUpdateStatus = async (id: string, status: "pending" | "replied" | "closed") => {
    try {
      await updateEnquiryStatus(id, status);
    } catch (err) {
      alert("Failed to update status.");
    }
  };

  return (
    <div className="dashboard-page container">
      {/* Header */}
      <div className="dashboard-header flex-between">
        <div>
          <h1>{role === 'owner' ? 'Hostel Owner Dashboard' : 'Admin Control Center'}</h1>
          <p className="text-muted">Welcome back, {user?.displayName || 'Partner'}</p>
        </div>
        <button className="btn btn-primary btn-sm">+ Add New Hostel</button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-4 mb-xl">
        <div className="card stat-card">
          <span className="stat-icon">🏨</span>
          <div>
            <span className="stat-value">3</span>
            <span className="stat-name">Active Hostels</span>
          </div>
        </div>
        <div className="card stat-card">
          <span className="stat-icon">🛏️</span>
          <div>
            <span className="stat-value">24 / 30</span>
            <span className="stat-name">Beds Occupied (80%)</span>
          </div>
        </div>
        <div className="card stat-card">
          <span className="stat-icon">📋</span>
          <div>
            <span className="stat-value">12</span>
            <span className="stat-name">Total Bookings</span>
          </div>
        </div>
        <div className="card stat-card">
          <span className="stat-icon">💰</span>
          <div>
            <span className="stat-value">₹1,85,000</span>
            <span className="stat-name">Monthly Revenue</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="dashboard-tabs">
        {(["overview", "hostels", "enquiries", "bookings", "revenue"] as const).map((tab) => (
          <button
            key={tab}
            className={`tab-btn ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === "enquiries" ? `📩 Enquiries (${enquiries.filter(e => e.status === "pending").length})` : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="card dashboard-content">
        {activeTab === "overview" && (
          <div className="table-responsive">
            <h3 className="mb-md">Recent Booking Requests</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Hostel / Room</th>
                  <th>Check In</th>
                  <th>Rent</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <div className="student-cell">
                      <span className="avatar-placeholder">RS</span>
                      <div>
                        <strong>Rahul Sharma</strong>
                        <span className="text-tertiary">IIT Bombay</span>
                      </div>
                    </div>
                  </td>
                  <td>St. Xavier's Residence (Room 102)</td>
                  <td>15 Aug 2026</td>
                  <td>₹8,500</td>
                  <td><span className="badge badge-warning">Pending</span></td>
                  <td>
                    <div className="action-buttons">
                      <button className="btn btn-primary btn-sm">Approve</button>
                      <button className="btn btn-ghost btn-sm">Reject</button>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td>
                    <div className="student-cell">
                      <span className="avatar-placeholder">PS</span>
                      <div>
                        <strong>Priya Singh</strong>
                        <span className="text-tertiary">Symbiosis Pune</span>
                      </div>
                    </div>
                  </td>
                  <td>Royal Girls PG (Room 204)</td>
                  <td>10 Aug 2026</td>
                  <td>₹7,200</td>
                  <td><span className="badge badge-success">Approved</span></td>
                  <td><button className="btn btn-ghost btn-sm">Details</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "enquiries" && (
          <div>
            <h3 className="mb-xs">📩 Incoming Student Enquiries</h3>
            <p className="text-muted text-xs mb-md">Direct room queries submitted by interested students.</p>

            {enquiries.length === 0 ? (
              <p className="text-muted text-sm p-lg text-center">No student room enquiries received yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student Details</th>
                      <th>Hostel / Room Preference</th>
                      <th>Move-in Date</th>
                      <th>Message / Note</th>
                      <th>Status</th>
                      <th>Direct Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiries.map((enq) => (
                      <tr key={enq.id}>
                        <td>
                          <strong>{enq.studentName}</strong>
                          <span className="text-xs text-muted block">📞 {enq.studentPhone}</span>
                          <span className="text-xs text-tertiary block">{enq.studentEmail}</span>
                        </td>
                        <td>
                          <strong>{enq.hostelTitle}</strong>
                          <span className="text-xs text-muted block">🛏️ {enq.sharingType} Sharing</span>
                        </td>
                        <td><span className="badge badge-primary">{enq.preferredMoveInDate}</span></td>
                        <td><p className="text-xs text-muted max-w-xs">{enq.message}</p></td>
                        <td>
                          <span className={`badge ${enq.status === "pending" ? "badge-warning" : enq.status === "replied" ? "badge-success" : "badge-secondary"}`}>
                            {enq.status.toUpperCase()}
                          </span>
                        </td>
                        <td>
                          <div className="flex gap-xs">
                            <a
                              href={`https://wa.me/${enq.studentPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi ${enq.studentName}! Regarding your enquiry for ${enq.hostelTitle}:`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-whatsapp btn-xs"
                              onClick={() => enq.id && handleUpdateStatus(enq.id, "replied")}
                            >
                              <WhatsAppIcon size={12} color="#fff" /> WA
                            </a>
                            <a href={`tel:${enq.studentPhone}`} className="btn btn-secondary btn-xs">
                              📞 Call
                            </a>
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

        {activeTab === "bookings" && (
          <div>
            <h3>All Tenant Bookings</h3>
            <p className="text-muted mt-xs">Manage active stays, check-ins, and renewals</p>
          </div>
        )}

        {activeTab === "revenue" && (
          <div>
            <h3>Settlements & Invoices</h3>
            <p className="text-muted mt-xs">Download GST ready invoices and payout statements</p>
          </div>
        )}
      </div>
    </div>
  );
}
