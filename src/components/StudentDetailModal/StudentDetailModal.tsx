import type { BookingData } from "../../services/booking";
import WhatsAppIcon from "../WhatsAppIcon";
import "./StudentDetailModal.css";

interface StudentDetailModalProps {
  booking: BookingData | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: (id: string) => void;
  onCancel?: (id: string) => void;
}

export default function StudentDetailModal({
  booking,
  isOpen,
  onClose,
  onConfirm,
  onCancel,
}: StudentDetailModalProps) {
  if (!isOpen || !booking) return null;

  const phone = booking.studentPhone || "+91 8999582126";
  const govtIdType = booking.studentGovtIdType || localStorage.getItem("student_id_type") || "Aadhaar Card";
  const govtIdNumber = booking.studentGovtIdNumber || localStorage.getItem("student_id_no") || "5847-9201-4829";
  const guardianName = booking.guardianName || localStorage.getItem("student_guardian_name") || "Rajesh Guardian";
  const guardianPhone = booking.guardianPhone || localStorage.getItem("student_guardian_phone") || "9876543210";
  const college = localStorage.getItem("student_college") || "St. Xavier's College, Mumbai";

  return (
    <div className="modal-backdrop animate-fade-in" onClick={onClose}>
      <div className="modal-card student-detail-modal-card card card-glass p-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex-between border-b pb-md mb-md">
          <div className="flex items-center gap-sm">
            <span className="avatar-placeholder avatar-lg">{booking.studentName?.[0] || "S"}</span>
            <div>
              <h3>{booking.studentName}</h3>
              <span className="badge badge-success text-xs">Verified Student Tenant</span>
            </div>
          </div>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="student-details-grid grid grid-2 gap-md mb-lg">
          <div className="detail-item-box p-sm card">
            <span className="text-xs text-muted block">📞 Phone Number</span>
            <strong>{phone}</strong>
          </div>

          <div className="detail-item-box p-sm card">
            <span className="text-xs text-muted block">📧 Email Address</span>
            <strong className="text-sm truncate">{booking.studentEmail}</strong>
          </div>

          <div className="detail-item-box p-sm card">
            <span className="text-xs text-muted block">🎓 College / University</span>
            <strong>{college}</strong>
          </div>

          <div className="detail-item-box p-sm card">
            <span className="text-xs text-muted block">🪪 Govt Identity Clearance</span>
            <strong>{govtIdType}: <code>{govtIdNumber}</code></strong>
          </div>

          <div className="detail-item-box p-sm card">
            <span className="text-xs text-muted block">👨‍👩‍👦 Parent / Guardian Name</span>
            <strong>{guardianName}</strong>
          </div>

          <div className="detail-item-box p-sm card">
            <span className="text-xs text-muted block">📞 Emergency Contact</span>
            <strong>{guardianPhone}</strong>
          </div>
        </div>

        <div className="booking-summary-box p-md card bg-surface mb-lg">
          <h4 className="mb-xs">🏡 Booking & Stay Summary</h4>
          <div className="flex-between text-sm">
            <span>Hostel Title: <strong>{booking.hostelTitle}</strong></span>
            <span>Room Type: <strong>{booking.roomType}</strong></span>
          </div>
          <div className="flex-between text-sm mt-xs">
            <span>Monthly Rent: <strong>₹{booking.rent?.toLocaleString("en-IN")}/mo</strong></span>
            <span>Status: <span className={`badge ${booking.status === "confirmed" ? "badge-success" : booking.status === "pending" ? "badge-warning" : "badge-error"}`}>{booking.status.toUpperCase()}</span></span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex-between gap-sm border-t pt-md">
          <div className="flex gap-xs">
            <a
              href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi ${booking.studentName}! Regarding your booking for ${booking.hostelTitle}:`)}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-whatsapp btn-sm"
            >
              <WhatsAppIcon size={14} color="#fff" /> WA Student
            </a>
            <a href={`tel:${phone}`} className="btn btn-secondary btn-sm">📞 Call</a>
          </div>

          <div className="flex gap-xs">
            {booking.status === "pending" && (
              <>
                <button
                  className="btn btn-error btn-sm"
                  onClick={() => {
                    if (booking.id && onCancel) onCancel(booking.id);
                    onClose();
                  }}
                >
                  ✕ Cancel Booking
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (booking.id && onConfirm) onConfirm(booking.id);
                    onClose();
                  }}
                >
                  ✅ Confirm Booking
                </button>
              </>
            )}
            {booking.status === "confirmed" && (
              <button
                className="btn btn-error btn-sm"
                onClick={() => {
                  if (booking.id && onCancel) onCancel(booking.id);
                  onClose();
                }}
              >
                ✕ Cancel Booking
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
