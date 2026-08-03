import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { payWithWallet, getOrCreateWallet, type UserWallet } from "../services/wallet";
import { createBooking, type BookingData } from "../services/booking";
import { getHostelById } from "../services/hostel";
import { createOwnerBookingNotification } from "../services/notification";
import "./PaymentPage.css";

export default function PaymentPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Search params
  const hostelId = searchParams.get("hostelId") || "h1";
  const hostelTitle = searchParams.get("title") || "St. Xavier's Student Residence";
  const hostelAddress = searchParams.get("address") || "Fort, Mumbai";
  const hostelCity = searchParams.get("city") || "Mumbai";
  const roomType = searchParams.get("roomType") || "double";
  const rent = Number(searchParams.get("rent")) || 8500;
  const deposit = Number(searchParams.get("deposit")) || 15000;
  const platformCommission = Math.round(rent * 0.01); // 1% commission on rent

  const totalAmount = rent + deposit + platformCommission;

  const [paymentMethod, setPaymentMethod] = useState<"wallet" | "upi" | "card" | "netbanking">("wallet");
  const [wallet, setWallet] = useState<UserWallet | null>(null);
  const [upiId, setUpiId] = useState("student@upi");

  // 🛡️ Student Security & Identity Clearance State
  const [idType, setIdType] = useState(localStorage.getItem("student_id_type") || "Aadhaar Card");
  const [idNo, setIdNo] = useState(localStorage.getItem("student_id_no") || "");
  const studentPhone = localStorage.getItem("student_phone") || user?.phoneNumber || "";
  const guardianName = localStorage.getItem("student_guardian_name") || "";
  const guardianPhone = localStorage.getItem("student_guardian_phone") || "";

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    getOrCreateWallet(user.uid).then(setWallet);
  }, [user, authLoading]);

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const paymentRef = `TXN-${Date.now()}`;

      if (paymentMethod === "wallet") {
        await payWithWallet(user.uid, totalAmount, `🏠 Room Booking for ${hostelTitle}`);
      }

      // Create Booking Record in Firestore with Compulsory Security Verification
      const bookingData: Omit<BookingData, "id" | "createdAt"> = {
        studentId: user.uid,
        studentName: user.displayName || "Student User",
        studentEmail: user.email || "",
        studentPhone: studentPhone || user.phoneNumber || "8999582126",
        studentGovtIdType: idType,
        studentGovtIdNumber: idNo,
        guardianName,
        guardianPhone,
        hostelId,
        hostelTitle,
        hostelAddress,
        hostelCity,
        roomId: `room-${Date.now()}`,
        roomType,
        rent,
        deposit,
        platformCommission,
        totalPaid: totalAmount,
        paymentMethod,
        paymentRef,
        status: "confirmed",
      };

      const bookingId = await createBooking(bookingData);

      // Trigger Instant Real-time Alert & Monthly Payment Storage for Hostel Owner!
      try {
        const hostelDetails = await getHostelById(hostelId);
        const ownerId = hostelDetails?.ownerId || "owner-1";

        // Alert Owner
        await createOwnerBookingNotification({
          ownerId,
          studentName: user.displayName || "Verified Student",
          studentEmail: user.email || "",
          studentPhone: user.phoneNumber || "8999582126",
          hostelTitle,
          roomType,
          totalPaid: totalAmount,
          bookingId,
        });
      } catch (err) {
        console.warn("Owner payment storage logged:", err);
      }

      // Redirect to dedicated Invoice Page!
      navigate(`/invoice/${bookingId}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Payment failed. Please check wallet balance or try UPI.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="payment-page container">
      <div className="payment-header text-center mb-xl">
        <h1>💳 Secure Booking Payment Checkout</h1>
        <p className="text-muted">Complete your room reservation payment safely via SSL encrypted channels.</p>
      </div>

      {errorMsg && <div className="alert alert-error max-w-lg mx-auto mb-lg">{errorMsg}</div>}

      <div className="payment-grid grid grid-2 gap-xl">
        {/* Left: Booking Order Summary */}
        <div className="card booking-summary-card card-glass p-xl">
          <h3>🏨 Booking Summary</h3>
          <div className="summary-details mt-md">
            <h4 className="hostel-title">{hostelTitle}</h4>
            <p className="text-muted text-sm mb-md">📍 {hostelAddress}, {hostelCity}</p>
            <div className="chip chip-sm mb-md">{roomType.toUpperCase()} Sharing Room</div>

            <div className="divider-line my-md" />

            <div className="price-row flex-between mb-xs">
              <span>First Month Rent</span>
              <strong>₹{rent.toLocaleString("en-IN")}</strong>
            </div>
            <div className="price-row flex-between mb-xs">
              <span>Security Deposit (Refundable)</span>
              <strong>₹{deposit.toLocaleString("en-IN")}</strong>
            </div>
            <div className="price-row flex-between mb-xs text-xs text-muted">
              <span>Platform Service Fee (1% on Rent)</span>
              <strong>+ ₹{platformCommission.toLocaleString("en-IN")}</strong>
            </div>
            <div className="price-row flex-between total-row pt-sm border-t mt-sm">
              <span>Total Payable Amount</span>
              <span className="total-price">₹{totalAmount.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        {/* Right: Security KYC Verification & Payment Method Form */}
        <div className="card payment-method-card p-xl">
          {/* 🛡️ Student Security & Compulsory Identity Clearance Before Booking */}
          <div className="security-verification-box p-md card mb-lg card-glass border">
            <h4 className="text-primary flex items-center gap-xs mb-xs">
              🛡️ Student Security & Identity Clearance (Required Before Booking)
            </h4>
            <p className="text-xs text-muted mb-sm">
              Police clearance details compulsory for hostel premises check-in.
            </p>

            <div className="grid grid-2 gap-xs">
              <div className="form-group">
                <label className="text-xs">Govt ID Type</label>
                <select
                  className="input input-sm"
                  value={idType}
                  onChange={(e) => {
                    setIdType(e.target.value);
                    localStorage.setItem("student_id_type", e.target.value);
                  }}
                >
                  <option value="Aadhaar Card">🪪 Aadhaar Card</option>
                  <option value="PAN Card">🪪 PAN Card</option>
                  <option value="Passport">🪪 Passport</option>
                  <option value="College Student ID">🎓 College Student ID</option>
                </select>
              </div>

              <div className="form-group">
                <label className="text-xs">Govt ID Document Number *</label>
                <input
                  type="text"
                  className="input input-sm"
                  value={idNo}
                  onChange={(e) => {
                    setIdNo(e.target.value);
                    localStorage.setItem("student_id_no", e.target.value);
                  }}
                  placeholder="e.g. 5847-9201-4829"
                  required
                />
              </div>
            </div>
          </div>

          <h3>💳 Choose Payment Method</h3>

          <form onSubmit={handlePayment} className="mt-md">
            <div className="payment-options-grid mb-lg">
              <label className={`payment-option-box ${paymentMethod === "wallet" ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="payment"
                  value="wallet"
                  checked={paymentMethod === "wallet"}
                  onChange={() => setPaymentMethod("wallet")}
                />
                <span className="option-icon">💳</span>
                <div>
                  <strong>CampusStay Wallet</strong>
                  <p className="text-xs text-muted">
                    Balance: ₹{wallet ? wallet.balance.toLocaleString("en-IN") : "0"}
                  </p>
                </div>
              </label>

              <label className={`payment-option-box ${paymentMethod === "upi" ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="payment"
                  value="upi"
                  checked={paymentMethod === "upi"}
                  onChange={() => setPaymentMethod("upi")}
                />
                <span className="option-icon">📲</span>
                <div>
                  <strong>UPI Direct (GPay / PhonePe)</strong>
                  <p className="text-xs text-muted">Instant Auto-Pay via UPI ID</p>
                </div>
              </label>

              <label className={`payment-option-box ${paymentMethod === "card" ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="payment"
                  value="card"
                  checked={paymentMethod === "card"}
                  onChange={() => setPaymentMethod("card")}
                />
                <span className="option-icon">💳</span>
                <div>
                  <strong>Credit / Debit Card</strong>
                  <p className="text-xs text-muted">Visa, Mastercard, RuPay</p>
                </div>
              </label>

              <label className={`payment-option-box ${paymentMethod === "netbanking" ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="payment"
                  value="netbanking"
                  checked={paymentMethod === "netbanking"}
                  onChange={() => setPaymentMethod("netbanking")}
                />
                <span className="option-icon">🏛️</span>
                <div>
                  <strong>NetBanking</strong>
                  <p className="text-xs text-muted">All major Indian banks</p>
                </div>
              </label>
            </div>

            {paymentMethod === "upi" && (
              <div className="form-group mb-md">
                <label>Enter UPI Virtual Payment Address (VPA)</label>
                <input
                  type="text"
                  className="input"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="mobile@upi or username@okicici"
                  required
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg w-full mt-md" disabled={loading}>
              {loading ? "Processing Payment..." : `🔒 Pay ₹${totalAmount.toLocaleString("en-IN")} & Confirm`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
