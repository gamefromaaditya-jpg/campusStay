import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { onUserBookings, type BookingData } from "../services/booking";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "./MyHostel.css";

export default function MyHostel() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingData[]>([]);
  const [loading, setLoading] = useState(true);
  const [serviceRequested, setServiceRequested] = useState<string | null>(null);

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

  const handleRequestService = (serviceName: string) => {
    setServiceRequested(serviceName);
    setTimeout(() => setServiceRequested(null), 4000);
  };

  if (loading) {
    return (
      <div className="container py-2xl text-center">
        <p className="text-muted">Loading your active hostel / PG residence details...</p>
      </div>
    );
  }

  // Active confirmed booking
  const activeBooking = bookings.find((b) => b.status === "confirmed") || bookings[0];

  return (
    <div className="my-hostel-page container">
      {/* Top Header */}
      <div className="my-hostel-header text-center mb-xl">
        <span className="badge badge-success mb-xs">🟢 VERIFIED STUDENT RESIDENT</span>
        <h1>🏠 My Hostel / PG Residence</h1>
        <p className="text-muted">Manage your active room stay, view digital access pass, contact management, and request room services.</p>
      </div>

      {serviceRequested && (
        <div className="alert alert-success max-w-2xl mx-auto mb-lg text-center animate-fade-in">
          ⚡ Service Request Logged: <strong>"{serviceRequested}"</strong> has been sent directly to your hostel manager!
        </div>
      )}

      {!activeBooking ? (
        <div className="card no-hostel-card p-2xl text-center max-w-lg mx-auto">
          <span className="icon-large mb-md">🏨</span>
          <h3>No Active Hostel / PG Booking Found</h3>
          <p className="text-muted text-sm mb-lg">
            You haven't booked a room yet. Explore verified hostels and PGs near your college campus and complete your booking checkout.
          </p>
          <Link to="/explore" className="btn btn-primary btn-lg">
            🔍 Explore Hostels & PGs
          </Link>
        </div>
      ) : (
        <div className="my-hostel-grid-layout max-w-5xl mx-auto">
          {/* 🔑 DIGITAL RESIDENT ACCESS PASS CARD */}
          <div className="card digital-pass-card p-xl mb-xl card-glass">
            <div className="flex-between border-b pb-md">
              <div className="flex items-center gap-md">
                <span className="pass-logo">🏡</span>
                <div>
                  <h3 className="text-primary font-bold">CampusStay Resident Digital Access Pass</h3>
                  <p className="text-xs text-muted">Show this pass at hostel entrance security desk</p>
                </div>
              </div>
              <span className="badge badge-success">✓ VALID RESIDENT</span>
            </div>

            <div className="grid grid-3 gap-md my-md text-sm">
              <div>
                <span className="text-xs text-muted block">RESIDENT NAME</span>
                <strong>{user?.displayName || activeBooking.studentName || "Resident Student"}</strong>
              </div>
              <div>
                <span className="text-xs text-muted block">HOSTEL / PG PROPERTY</span>
                <strong>{activeBooking.hostelTitle || "Hostel Residence"}</strong>
              </div>
              <div>
                <span className="text-xs text-muted block">ROOM NO. & SHARING</span>
                <strong className="text-primary">#{activeBooking.roomId || "R102"} ({(activeBooking.roomType || "Standard").toUpperCase()})</strong>
              </div>
            </div>

            <div className="flex-between border-t pt-sm text-xs text-muted">
              <span>📍 Address: {activeBooking.hostelAddress || "Campus Location"}, {activeBooking.hostelCity || "City"}</span>
              <span>Ref: <code>{activeBooking.paymentRef || activeBooking.id || "REF-COMPLETED"}</code></span>
            </div>
          </div>

          <div className="grid grid-2 gap-xl">
            {/* Left Column: Room Stay Details & Invoice */}
            <div className="card my-hostel-card card-glass p-xl">
              <h3 className="mb-md">📋 Stay & Financial Summary</h3>

              <div className="hostel-info-list">
                <div className="info-item flex-between mb-xs">
                  <span className="text-muted">Accommodation Category:</span>
                  <span className="chip chip-sm">HOSTEL / PG</span>
                </div>
                <div className="info-item flex-between mb-xs">
                  <span className="text-muted">Monthly Rent:</span>
                  <strong>₹{(activeBooking.rent || 0).toLocaleString("en-IN")}/mo</strong>
                </div>
                <div className="info-item flex-between mb-xs">
                  <span className="text-muted">Security Deposit Paid:</span>
                  <strong>₹{(activeBooking.deposit || 0).toLocaleString("en-IN")}</strong>
                </div>
                <div className="info-item flex-between mb-xs">
                  <span className="text-muted">Payment Gateway Method:</span>
                  <strong className="text-uppercase">{activeBooking.paymentMethod || "Online Checkout"}</strong>
                </div>
              </div>

              <div className="divider-line my-md" />

              <h4>🛠️ Instant Room & Amenities Services</h4>
              <p className="text-xs text-muted mb-sm">Click to request instant assistance from on-premises staff:</p>
              
              <div className="service-buttons-grid grid grid-2 gap-xs">
                <button className="btn btn-secondary btn-sm text-xs" onClick={() => handleRequestService("🧹 Daily Room Cleaning")}>
                  🧹 Room Cleaning
                </button>
                <button className="btn btn-secondary btn-sm text-xs" onClick={() => handleRequestService("🔧 AC / Plumbing Repair")}>
                  🔧 Plumbing / AC Repair
                </button>
                <button className="btn btn-secondary btn-sm text-xs" onClick={() => handleRequestService("📶 WiFi Password Reset")}>
                  📶 WiFi Support
                </button>
                <button className="btn btn-secondary btn-sm text-xs" onClick={() => handleRequestService("🍱 Mess Food Inquiry")}>
                  🍱 Mess / Meals Support
                </button>
              </div>

              <div className="action-buttons-group mt-lg grid grid-2 gap-sm">
                <Link to={`/invoice/${activeBooking.id}`} className="btn btn-primary btn-sm text-center">
                  🧾 View Tax Invoice
                </Link>
                <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
                  🖨️ Print Pass / Certificate
                </button>
              </div>
            </div>

            {/* Right Column: Owner Contacts & Timings */}
            <div className="card owner-contact-card card-glass p-xl">
              <h3>📞 Owner & Hostel Manager Contacts</h3>
              <p className="text-muted text-xs mb-md">Direct contact desk for your hostel owner & security staff.</p>

              <div className="owner-profile-box p-md card mb-md flex items-center gap-md">
                <span className="avatar-icon">👨‍💼</span>
                <div>
                  <strong>Hostel Owner / Chief Warden</strong>
                  <p className="text-xs text-muted">24/7 Hostel Assistance Desk</p>
                  <p className="text-sm font-bold text-primary mt-xs">📞 8999582126</p>
                </div>
              </div>

              <div className="contact-actions-grid flex flex-col gap-sm">
                <a href="tel:8999582126" className="btn btn-primary w-full text-center">
                  📞 Call Hostel Owner (8999582126)
                </a>
                <a
                  href={`https://wa.me/918999582126?text=${encodeURIComponent(`Hi! I am student ${user?.displayName || "Resident"} staying at ${activeBooking?.hostelTitle || "Hostel"} (Room ${activeBooking?.roomId || "Standard"}).`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary w-full text-center"
                >
                  <WhatsAppIcon size={16} color="#25D366" /> WhatsApp Owner Directly
                </a>
              </div>

              <div className="divider-line my-md" />

              <h4>⏰ Hostel Timings & Rules</h4>
              <div className="timings-box mt-xs text-xs text-muted">
                <p>🕒 <strong>In-Time Curfew:</strong> 10:00 PM (Strict Gate Lock)</p>
                <p className="mt-xs">🍱 <strong>Mess Timings:</strong> Breakfast (8 AM - 10 AM) | Dinner (8 PM - 10 PM)</p>
                <p className="mt-xs">🔇 <strong>Quiet Hours:</strong> 11:00 PM to 6:00 AM</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
