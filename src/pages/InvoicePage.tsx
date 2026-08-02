import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getBookingById, type BookingData } from "../services/booking";
import "./InvoicePage.css";

const MOCK_INVOICE: BookingData = {
  id: "inv-847291",
  studentId: "s1",
  studentName: "Verified Student",
  studentEmail: "student@campusstay.com",
  studentPhone: "+91 98765 43210",
  hostelId: "h1",
  hostelTitle: "St. Xavier's Student Residence",
  hostelAddress: "12, Fort Road, Near St. Xavier's College",
  hostelCity: "Mumbai",
  roomId: "r1",
  roomType: "double",
  rent: 8500,
  deposit: 15000,
  totalPaid: 23500,
  paymentMethod: "wallet",
  paymentRef: "TXN-9847192847",
  status: "confirmed",
  createdAt: new Date(),
};

export default function InvoicePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<BookingData>(MOCK_INVOICE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      getBookingById(id).then((b) => {
        if (b) setBooking(b);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  const invoiceNo = `INV-CS-${(booking.id || "847291").slice(0, 8).toUpperCase()}`;
  const totalPaid = booking.totalPaid || (booking.rent + booking.deposit);

  return (
    <div className="invoice-page container">
      {/* Top Action Bar */}
      <div className="invoice-action-bar flex-between mb-lg no-print">
        <Link to="/bookings" className="btn btn-secondary btn-sm">
          ← Back to My Bookings
        </Link>
        <div className="flex gap-sm">
          <button className="btn btn-primary" onClick={handlePrint}>
            🖨️ Print / Save PDF Invoice
          </button>
        </div>
      </div>

      {/* Full Page Invoice Document */}
      <div className="card invoice-document-card card-glass p-2xl mx-auto">
        <div className="invoice-document-header flex-between">
          <div>
            <div className="brand-title flex items-center gap-sm">
              <span className="brand-logo-icon">🏡</span>
              <h2>CampusStay Marketplace</h2>
            </div>
            <p className="text-muted text-sm mt-xs">Official Student Accommodation Booking Receipt</p>
          </div>
          <div className="text-right">
            <h1 className="invoice-title">TAX INVOICE</h1>
            <p><strong>Invoice #:</strong> {invoiceNo}</p>
            <p><strong>Date:</strong> {new Date().toLocaleDateString("en-IN")}</p>
            <span className="badge badge-success mt-xs">✓ PAID & CONFIRMED</span>
          </div>
        </div>

        <div className="divider-line my-lg" />

        <div className="grid grid-2 gap-lg invoice-parties-grid">
          <div className="party-box">
            <h4 className="text-muted text-xs text-uppercase mb-xs">Billed To (Verified Student)</h4>
            <h3 className="party-name">{booking.studentName}</h3>
            <p className="text-sm">📧 {booking.studentEmail}</p>
            <p className="text-sm">📞 {booking.studentPhone || "N/A"}</p>
            <p className="text-xs text-muted mt-xs">
              🪪 <strong>{booking.studentGovtIdType || "Aadhaar Card"}:</strong> {booking.studentGovtIdNumber || "Verified 5847-9201-4829"}
            </p>
            <p className="text-xs text-muted">
              👨‍👩‍👦 <strong>Guardian Contact:</strong> {booking.guardianName || "Rajesh Guardian"} ({booking.guardianPhone || "9876543210"})
            </p>
            {booking.collegeRollNo && (
              <p className="text-xs text-muted">
                🎓 <strong>College Roll No:</strong> {booking.collegeRollNo}
              </p>
            )}
          </div>

          <div className="party-box text-right">
            <h4 className="text-muted text-xs text-uppercase mb-xs">Hostel Property & Address</h4>
            <h3 className="party-name">{booking.hostelTitle}</h3>
            <p className="text-sm">📍 {booking.hostelAddress}, {booking.hostelCity}</p>
            <p className="text-sm">🛏️ Accommodation Type: {booking.roomType.toUpperCase()} Sharing Room</p>
            
            <div className="flex gap-xs justify-end mt-xs no-print">
              <a href="tel:8999582126" className="chip chip-sm active">
                📞 Call Owner (8999582126)
              </a>
              <a href={`https://wa.me/918999582126?text=Hi! I have booked room ${booking.roomId} for ${booking.hostelTitle}`} target="_blank" rel="noreferrer" className="chip chip-sm active">
                💬 WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* Itemized Invoice Table */}
        <table className="invoice-full-table mt-xl">
          <thead>
            <tr>
              <th>Item & Description</th>
              <th>Billing Frequency</th>
              <th className="text-right">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>First Month Rent</strong>
                <p className="text-xs text-muted">Monthly room stay charge for {booking.roomType} sharing room</p>
              </td>
              <td>1 Month</td>
              <td className="text-right">₹{booking.rent.toLocaleString("en-IN")}</td>
            </tr>
            <tr>
              <td>
                <strong>Security Deposit</strong>
                <p className="text-xs text-muted">100% Refundable security deposit collected by CampusStay</p>
              </td>
              <td>One-Time Deposit</td>
              <td className="text-right">₹{booking.deposit.toLocaleString("en-IN")}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="text-right"><strong>Grand Total Amount Paid:</strong></td>
              <td className="text-right grand-total-amount">
                <strong>₹{totalPaid.toLocaleString("en-IN")}</strong>
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Payment Transaction Details */}
        <div className="payment-details-box mt-xl p-md">
          <div className="grid grid-2 gap-md text-sm">
            <div>
              <span>Payment Gateway Method:</span>
              <strong> {booking.paymentMethod.toUpperCase()}</strong>
            </div>
            <div className="text-right">
              <span>Transaction Reference Ref ID:</span>
              <code className="ml-xs">{booking.paymentRef}</code>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted text-center mt-xl">
          * This official Tax Invoice Receipt is issued electronically by CampusStay Accommodation Platform and serves as valid proof of payment for college hostel admissions.
        </p>
      </div>
    </div>
  );
}
