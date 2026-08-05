import React from "react";
import type { BookingData } from "../../services/booking";
import "./InvoiceModal.css";

interface InvoiceModalProps {
  booking: BookingData;
  onClose: () => void;
}

export default function InvoiceModal({ booking, onClose }: InvoiceModalProps) {
  const handlePrint = () => {
    window.print();
  };

  const invoiceNo = `INV-CS-${(booking.id || "847291").slice(0, 8).toUpperCase()}`;
  const totalPaid = booking.totalPaid || (booking.rent + booking.deposit);

  return (
    <div className="modal-overlay invoice-modal-overlay" onClick={onClose}>
      <div className="modal-content card invoice-card" onClick={(e) => e.stopPropagation()}>
        {/* Invoice Header */}
        <div className="invoice-header">
          <div className="brand-logo-area">
            <span className="brand-icon">🏡</span>
            <h2>CampusStay</h2>
            <span className="receipt-tag">Official Payment Receipt</span>
          </div>
          <div className="invoice-meta text-right">
            <h3>TAX INVOICE</h3>
            <p><strong>Invoice No:</strong> {invoiceNo}</p>
            <p><strong>Date:</strong> {new Date().toLocaleDateString("en-IN")}</p>
            <p><strong>Status:</strong> <span className="badge badge-success">✓ PAID</span></p>
          </div>
        </div>

        <div className="divider-line" />

        {/* Billed To / Hostel Details */}
        <div className="grid grid-2 gap-md invoice-info-grid">
          <div className="billed-box">
            <h4>👤 Billed To (Student)</h4>
            <p><strong>{booking.studentName}</strong></p>
            <p>📧 {booking.studentEmail}</p>
            <p>📞 {booking.studentPhone || "Not provided"}</p>
          </div>

          <div className="hostel-box text-right">
            <h4>🏨 Hostel Property Details</h4>
            <p><strong>{booking.hostelTitle}</strong></p>
            <p>📍 {booking.hostelAddress}, {booking.hostelCity}</p>
            <p>🛏️ Room Type: {booking.roomType.toUpperCase()} Sharing</p>
          </div>
        </div>

        {/* Itemized Payment Table */}
        <table className="invoice-table mt-lg">
          <thead>
            <tr>
              <th>Description</th>
              <th>Period / Type</th>
              <th className="text-right">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>First Month Room Rent ({booking.roomType || "Standard"} Sharing)</td>
              <td>1 Month</td>
              <td className="text-right">₹{(booking.rent || 0).toLocaleString("en-IN")}</td>
            </tr>
            <tr>
              <td>Security Deposit (Refundable)</td>
              <td>One-time Deposit</td>
              <td className="text-right">₹{(booking.deposit || 0).toLocaleString("en-IN")}</td>
            </tr>
            <tr>
              <td>Platform Service Fee (1% Commission on Rent)</td>
              <td>Platform Fee</td>
              <td className="text-right">₹{(booking.platformCommission || Math.round((booking.rent || 0) * 0.01)).toLocaleString("en-IN")}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="text-right"><strong>Total Amount Paid:</strong></td>
              <td className="text-right total-amount"><strong>₹{(totalPaid || 0).toLocaleString("en-IN")}</strong></td>
            </tr>
          </tfoot>
        </table>

        {/* Payment Reference & Note */}
        <div className="invoice-footer mt-lg">
          <div className="payment-ref-box">
            <p><strong>Payment Mode:</strong> {booking.paymentMethod.toUpperCase()}</p>
            <p><strong>Transaction Ref ID:</strong> {booking.paymentRef}</p>
          </div>
          <p className="text-xs text-muted mt-xs">
            * This is a computer-generated official receipt issued by CampusStay Platform. No physical signature required.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="modal-footer no-print">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button className="btn btn-primary" onClick={handlePrint}>
            🖨️ Print / Download PDF
          </button>
        </div>
      </div>
    </div>
  );
}
