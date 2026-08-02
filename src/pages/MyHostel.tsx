import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { onUserBookings, type BookingData } from "../services/booking";
import "./MyHostel.css";

export default function MyHostel() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }

    const unsub = onUserBookings(user.uid, (data) => {
      setBookings(data);
      setLoading(false);
    });

    return () => unsub();
  }, [user, authLoading]);

  if (loading) {
    return (
      <div className="container py-2xl text-center">
        <p className="text-muted">Loading your active hostel residence details...</p>
      </div>
    );
  }

  // Active confirmed booking
  const activeBooking = bookings.find((b) => b.status === "confirmed") || bookings[0];

  return (
    <div className="my-hostel-page container">
      {/* Top Header */}
      <div className="my-hostel-header text-center mb-xl">
        <span className="badge badge-success mb-xs">🟢 ACTIVE STUDENT RESIDENCE</span>
        <h1>🏠 My Hostel Residence</h1>
        <p className="text-muted">View your current room reservation details, official tax invoice, and hostel owner contact info.</p>
      </div>

      {!activeBooking ? (
        <div className="card no-hostel-card p-2xl text-center max-w-lg mx-auto">
          <span className="icon-large mb-md">🏨</span>
          <h3>No Active Hostel Booking Found</h3>
          <p className="text-muted text-sm mb-lg">
            You haven't booked a hostel room yet. Explore available hostels near your college campus and complete your booking payment.
          </p>
          <Link to="/explore" className="btn btn-primary btn-lg">
            🔍 Explore & Book Hostels
          </Link>
        </div>
      ) : (
        <div className="my-hostel-grid grid grid-2 gap-xl max-w-4xl mx-auto">
          {/* Left Card: Hostel Property Overview */}
          <div className="card my-hostel-card card-glass p-xl">
            <div className="flex-between mb-sm">
              <span className="chip chip-sm active">ROOM #{activeBooking.roomId || "R102"}</span>
              <span className="badge badge-success">✓ CONFIRMED & PAID</span>
            </div>

            <h2 className="hostel-name">{activeBooking.hostelTitle}</h2>
            <p className="text-muted text-sm mb-md">📍 {activeBooking.hostelAddress}, {activeBooking.hostelCity}</p>

            <div className="divider-line my-md" />

            <div className="hostel-info-list">
              <div className="info-item flex-between mb-xs">
                <span className="text-muted">Sharing Type:</span>
                <strong>{activeBooking.roomType.toUpperCase()} Sharing Room</strong>
              </div>
              <div className="info-item flex-between mb-xs">
                <span className="text-muted">Monthly Rent:</span>
                <strong>₹{activeBooking.rent.toLocaleString("en-IN")}/mo</strong>
              </div>
              <div className="info-item flex-between mb-xs">
                <span className="text-muted">Security Deposit:</span>
                <strong>₹{activeBooking.deposit.toLocaleString("en-IN")}</strong>
              </div>
              <div className="info-item flex-between mb-xs">
                <span className="text-muted">Payment Reference ID:</span>
                <code>{activeBooking.paymentRef}</code>
              </div>
              <div className="info-item flex-between mb-xs">
                <span className="text-muted">Payment Gateway Method:</span>
                <span className="chip chip-sm">{activeBooking.paymentMethod.toUpperCase()}</span>
              </div>
            </div>

            <div className="action-buttons-group mt-lg grid grid-2 gap-sm">
              <Link to={`/invoice/${activeBooking.id}`} className="btn btn-primary btn-sm text-center">
                🧾 View Tax Invoice
              </Link>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(activeBooking.hostelAddress + " " + activeBooking.hostelCity)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm text-center"
              >
                📍 Map Directions
              </a>
            </div>
          </div>

          {/* Right Card: Owner Contact & Resident Support */}
          <div className="card owner-contact-card card-glass p-xl">
            <h3>📞 Hostel Owner & Resident Support</h3>
            <p className="text-muted text-xs mb-md">Contact your hostel manager directly for room keys, maintenance, or queries.</p>

            <div className="owner-profile-box p-md card mb-md flex items-center gap-md">
              <span className="avatar-icon">👨‍💼</span>
              <div>
                <strong>Hostel Management Desk</strong>
                <p className="text-xs text-muted">24/7 On-Premises Manager</p>
                <p className="text-sm font-bold text-primary mt-xs">📞 8999582126</p>
              </div>
            </div>

            <div className="contact-actions-grid flex flex-col gap-sm">
              <a href="tel:8999582126" className="btn btn-primary w-full text-center">
                📞 Call Hostel Owner (8999582126)
              </a>
              <a
                href={`https://wa.me/918999582126?text=Hi! I am student ${user?.displayName || "Resident"} staying at ${activeBooking.hostelTitle} (Room ${activeBooking.roomId}).`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary w-full text-center"
              >
                💬 WhatsApp Owner Directly
              </a>
            </div>

            <div className="divider-line my-md" />

            <div className="resident-perks p-sm text-xs text-muted">
              <p>🛡️ Covered by CampusStay Student Protection Guarantee.</p>
              <p className="mt-xs">⚡ Instant 0-second refund policy on wallet booking cancellations.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
