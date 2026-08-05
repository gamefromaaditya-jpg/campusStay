import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { onUserBookings, deleteBooking, type BookingData } from "../services/booking";
import InvoiceModal from "../components/InvoiceModal/InvoiceModal";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "./Bookings.css";

import { getOrCreateChat } from "../services/chat";
import { getHostelById } from "../services/hostel";

const STATUS_MAP = {
  confirmed: { label: "Active Stay", className: "badge-success" },
  pending: { label: "Pending", className: "badge-warning" },
  cancelled: { label: "Cancelled", className: "badge-error" },
};

export default function Bookings() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingData[]>([]);
  const [filter, setFilter] = useState<"all" | "confirmed" | "cancelled">("all");
  const [activeInvoice, setActiveInvoice] = useState<BookingData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }

    const unsub = onUserBookings(user.uid, (data) => {
      setBookings(data || []);
      setLoading(false);
    });

    return () => unsub();
  }, [user, authLoading]);

  const handleChatBookingOwner = async (booking: BookingData) => {
    try {
      const hostelDetails = await getHostelById(booking.hostelId);
      const rawPhone = hostelDetails?.ownerPhone || "8999582126";
      const cleanPhone = rawPhone.replace(/[^0-9]/g, "");
      const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      const msg = encodeURIComponent(`Hi! I am ${booking.studentName || "a student"}. I booked a room at ${booking.hostelTitle} (${booking.roomType}). Want to chat with you regarding my stay!`);
      window.open(`https://wa.me/${fullPhone}?text=${msg}`, "_blank");
    } catch {
      window.open(`https://wa.me/918999582126?text=${encodeURIComponent(`Hi! I booked a room at ${booking.hostelTitle}. Want to connect regarding my stay!`)}`, "_blank");
    }
  };

  const handleDeleteBooking = async (id?: string) => {
    if (!id) return;
    if (!confirm("Are you sure you want to remove this booking record?")) return;
    setBookings((prev) => prev.filter((b) => b.id !== id));
    await deleteBooking(id);
  };

  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  if (loading) {
    return <div className="container p-xl text-center text-muted">Loading your bookings...</div>;
  }

  return (
    <div className="bookings-page container page-enter">
      <div className="bookings-header">
        <h1>My Bookings</h1>
        <p className="text-muted">Manage your accommodation stays, invoices, and renewals</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-4 mb-xl">
        <div className="card stat-card-mini">
          <span className="stat-mini-icon">📋</span>
          <span className="stat-mini-value">{bookings.length}</span>
          <span className="stat-mini-label">Total Bookings</span>
        </div>
        <div className="card stat-card-mini">
          <span className="stat-mini-icon">✅</span>
          <span className="stat-mini-value">{bookings.filter((b) => b.status === "confirmed").length}</span>
          <span className="stat-mini-label">Active Stays</span>
        </div>
        <div className="card stat-card-mini">
          <span className="stat-mini-icon">💰</span>
          <span className="stat-mini-value">₹{bookings.filter((b) => b.status === "confirmed").reduce((s, b) => s + b.rent, 0).toLocaleString("en-IN")}</span>
          <span className="stat-mini-label">Monthly Rent</span>
        </div>
        <div className="card stat-card-mini">
          <span className="stat-mini-icon">🔒</span>
          <span className="stat-mini-value">₹{bookings.filter((b) => b.status === "confirmed").reduce((s, b) => s + b.deposit, 0).toLocaleString("en-IN")}</span>
          <span className="stat-mini-label">Deposit Held</span>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="filter-bar mb-lg">
        {(["all", "confirmed", "cancelled"] as const).map((f) => (
          <button key={f} className={`chip ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>
            {f === "all" ? "All Bookings" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Booking Cards */}
      <div className="booking-list">
        {filtered.length === 0 ? (
          <div className="card no-results card-glass p-xl text-center">
            <span className="no-results-icon text-3xl block mb-xs">📭</span>
            <h3>No Bookings Found</h3>
            <p className="text-muted text-sm mb-md">You don't have any {filter !== "all" ? filter : ""} bookings yet.</p>
            <button className="btn btn-primary" onClick={() => navigate("/explore")}>
              🔍 Find & Book Hostels Now
            </button>
          </div>
        ) : (
          filtered.map((b) => (
            <div key={b.id || b.paymentRef} className="card booking-card p-lg mb-md card-glass">
              <div className="booking-info w-full">
                <div className="booking-top flex-between mb-sm">
                  <div>
                    <h3>{b.hostelTitle}</h3>
                    <p className="text-muted text-sm">📍 {b.hostelAddress}, {b.hostelCity} • {b.roomType.toUpperCase()} Sharing Room</p>
                  </div>
                  <div className="flex items-center gap-xs">
                    <span className={`badge ${STATUS_MAP[b.status]?.className || "badge-success"}`}>
                      {STATUS_MAP[b.status]?.label || b.status}
                    </span>
                    {b.id && (
                      <button
                        type="button"
                        className="btn btn-ghost text-error btn-sm p-xs"
                        onClick={() => handleDeleteBooking(b.id)}
                        title="Remove booking record"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>

                <div className="booking-bottom flex-between mt-md pt-sm border-t">
                  <div className="booking-pricing">
                    <strong className="text-lg">₹{(b.rent || 0).toLocaleString("en-IN")}/month</strong>
                    <span className="text-tertiary text-xs block">+ ₹{(b.deposit || 0).toLocaleString("en-IN")} deposit (Total Paid: ₹{(b.totalPaid || (b.rent || 0) + (b.deposit || 0)).toLocaleString("en-IN")})</span>
                  </div>
                  <div className="booking-actions flex gap-sm">
                    <button className="btn btn-secondary btn-sm" onClick={() => setActiveInvoice(b)}>
                      📄 View Official Invoice
                    </button>
                    <button className="btn btn-whatsapp btn-sm flex items-center gap-xs" onClick={() => handleChatBookingOwner(b)}>
                      <WhatsAppIcon size={14} color="#fff" /> Chat with Owner on WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Invoice Receipt Modal */}
      {activeInvoice && (
        <InvoiceModal booking={activeInvoice} onClose={() => setActiveInvoice(null)} />
      )}
    </div>
  );
}
