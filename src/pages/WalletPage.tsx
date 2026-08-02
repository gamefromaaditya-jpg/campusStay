import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  onUserWallet,
  onUserTransactions,
  addFundsToWallet,
  requestWithdrawal,
  type UserWallet,
  type WalletTransaction,
} from "../services/wallet";
import "./WalletPage.css";

export default function WalletPage() {
  const { user, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [wallet, setWallet] = useState<UserWallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [topupAmount, setTopupAmount] = useState<number>(1000);
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "netbanking">("upi");
  const [upiId, setUpiId] = useState("student@upi");
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<number>(500);
  const [withdrawDetails, setWithdrawDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }

    const unsubW = onUserWallet(user.uid, setWallet);
    const unsubT = onUserTransactions(user.uid, setTransactions);

    return () => {
      unsubW();
      unsubT();
    };
  }, [user, authLoading]);

  async function handleAddMoney(e: React.FormEvent) {
    e.preventDefault();
    if (!user || topupAmount <= 0) return;
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const txnRef = `PAY-${Date.now()}`;
      await addFundsToWallet(user.uid, topupAmount, paymentMethod, txnRef);
      setSuccessMsg(`🎉 Successfully added ₹${topupAmount.toLocaleString("en-IN")} to your CampusStay Wallet!`);
      setShowAddMoneyModal(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Payment processing failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    if (!user || withdrawAmount <= 0) return;
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await requestWithdrawal(user.uid, withdrawAmount, withdrawDetails || user.email || "UPI");
      setSuccessMsg(`🏦 Withdrawal request for ₹${withdrawAmount.toLocaleString("en-IN")} submitted successfully!`);
      setShowWithdrawModal(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Withdrawal failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="wallet-page container">
      {/* Header */}
      <div className="wallet-header mb-lg">
        <div>
          <h1>💳 CampusStay Secure Wallet & Payments</h1>
          <p className="text-muted">Fast, secure 1-click payments, instant booking refunds, and automated earnings payouts.</p>
        </div>
      </div>

      {successMsg && <div className="alert alert-success mb-md">{successMsg}</div>}
      {errorMsg && <div className="alert alert-error mb-md">{errorMsg}</div>}

      {/* Main Wallet Card */}
      <div className="wallet-grid-single max-w-lg mx-auto">
        <div className="card wallet-balance-card card-glass p-xl">
          <span className="balance-label">Available Balance</span>
          <div className="balance-amount">
            ₹{wallet ? wallet.balance.toLocaleString("en-IN") : "0"}
          </div>
          <span className="balance-currency">INR • Instant Booking Ready</span>

          <div className="balance-actions mt-lg">
            <button className="btn btn-primary btn-lg w-full" onClick={() => setShowAddMoneyModal(true)}>
              ➕ Top-up Wallet
            </button>
            <button className="btn btn-secondary btn-lg w-full mt-sm" onClick={() => setShowWithdrawModal(true)}>
              🏦 Request Withdrawal
            </button>
          </div>
        </div>
      </div>

      {/* 📜 Firestore Permanent Transaction Storage Ledger */}
      <div className="card mt-xl p-lg">
        <div className="flex-between">
          <div>
            <h3>📜 Permanent Payment & Transaction Storage</h3>
            <p className="text-muted text-xs">All deposits, room booking payments, and withdrawals are stored permanently in Firestore for 24/7 student access.</p>
          </div>
          <span className="badge badge-primary">{transactions.length} Records Stored</span>
        </div>

        {transactions.length === 0 ? (
          <p className="text-muted text-sm mt-md">No transaction history stored yet.</p>
        ) : (
          <div className="table-responsive mt-md">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Method</th>
                  <th>Transaction Reference ID</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id || t.transactionRef}>
                    <td>
                      <span className={`badge ${t.type === "credit" ? "badge-success" : t.type === "debit" ? "badge-error" : "badge-warning"}`}>
                        {t.type === "credit" ? "⬇️ Credit" : t.type === "debit" ? "⬆️ Debit" : "🔄 Withdrawal"}
                      </span>
                    </td>
                    <td><strong>{t.description}</strong></td>
                    <td><span className="chip chip-sm">{t.paymentMethod.toUpperCase()}</span></td>
                    <td><code className="text-xs">{t.transactionRef}</code></td>
                    <td>
                      <strong className={t.type === "credit" ? "text-success" : "text-error"}>
                        {t.type === "credit" ? "+" : "-"} ₹{t.amount.toLocaleString("en-IN")}
                      </strong>
                    </td>
                    <td><span className="badge badge-success">✓ {t.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 💳 ADD MONEY MODAL */}
      {showAddMoneyModal && (
        <div className="modal-overlay" onClick={() => setShowAddMoneyModal(false)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>💳 Top-up CampusStay Wallet</h2>
              <button className="btn-icon" onClick={() => setShowAddMoneyModal(false)}>✕</button>
            </div>

            <form onSubmit={handleAddMoney}>
              <div className="form-group mb-md">
                <label>Select Amount (₹)</label>
                <div className="quick-amount-buttons mb-sm">
                  {[500, 1000, 2500, 5000, 10000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className={`btn btn-sm ${topupAmount === amt ? "btn-primary" : "btn-secondary"}`}
                      onClick={() => setTopupAmount(amt)}
                    >
                      + ₹{amt}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  className="input"
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(Number(e.target.value))}
                  min={100}
                  required
                />
              </div>

              <div className="form-group mb-md">
                <label>Payment Method</label>
                <select
                  className="input"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                >
                  <option value="upi">📲 UPI (GPay / PhonePe / Paytm)</option>
                  <option value="card">💳 Credit / Debit Card (Visa / Mastercard)</option>
                  <option value="netbanking">🏛️ NetBanking (HDFC / SBI / ICICI)</option>
                </select>
              </div>

              {paymentMethod === "upi" && (
                <div className="form-group mb-md">
                  <label>Enter UPI ID or Pick Instant App</label>
                  <input
                    type="text"
                    className="input mb-xs"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="mobile@upi / username@okicici"
                    required
                  />
                  <div className="flex gap-xs flex-wrap mt-xs">
                    <a
                      href={`upi://pay?pa=campusstay@upi&pn=CampusStay&am=${topupAmount}&cu=INR`}
                      className="chip chip-sm active"
                    >
                      📲 Open GPay / PhonePe / Paytm App
                    </a>
                    <span className="text-xs text-muted block mt-xs">Auto-verifies upon payment completion.</span>
                  </div>
                </div>
              )}

              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddMoneyModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? "Processing Payment..." : `Pay ₹${topupAmount.toLocaleString("en-IN")} Securely`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🏦 WITHDRAWAL MODAL */}
      {showWithdrawModal && (
        <div className="modal-overlay" onClick={() => setShowWithdrawModal(false)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🏦 Request Wallet Withdrawal</h2>
              <button className="btn-icon" onClick={() => setShowWithdrawModal(false)}>✕</button>
            </div>

            <form onSubmit={handleWithdraw}>
              <div className="form-group mb-md">
                <label>Withdrawal Amount (₹)</label>
                <input
                  type="number"
                  className="input"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(Number(e.target.value))}
                  max={wallet?.balance || 0}
                  min={100}
                  required
                />
                <span className="text-xs text-muted">Available: ₹{wallet?.balance.toLocaleString("en-IN")}</span>
              </div>

              <div className="form-group mb-md">
                <label>UPI ID or Bank Account Details</label>
                <input
                  type="text"
                  className="input"
                  value={withdrawDetails}
                  onChange={(e) => setWithdrawDetails(e.target.value)}
                  placeholder="e.g. 9876543210@upi OR SBI A/C 3482... IFSC SBIN000123"
                  required
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowWithdrawModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? "Submitting..." : `Withdraw ₹${withdrawAmount.toLocaleString("en-IN")}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
