import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Dashboard.css";

export default function Dashboard() {
  const { user, role } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "hostels" | "bookings" | "revenue">("overview");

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
        {(["overview", "hostels", "bookings", "revenue"] as const).map((tab) => (
          <button
            key={tab}
            className={`tab-btn ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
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

        {activeTab === "hostels" && (
          <div>
            <h3>Your Managed Hostels</h3>
            <p className="text-muted mt-xs">Edit room availability, rates, and amenities</p>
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
