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
import {
  getUserScratchCards,
  createScratchCard,
  type ScratchCard,
} from "../services/rewards";
import {
  getReferralStats,
  applyReferralCode,
  type ReferralData,
} from "../services/referral";
import ScratchCardModal from "../components/ScratchCardModal";
import "./WalletPage.css";

export default function WalletPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [wallet, setWallet] = useState<UserWallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [scratchCards, setScratchCards] = useState<ScratchCard[]>([]);
  const [activeScratchCard, setActiveScratchCard] = useState<ScratchCard | null>(null);
  const [referralData, setReferralData] = useState<ReferralData | null>(null);
  const [inputRefCode, setInputRefCode] = useState("");
  const [applyingRef, setApplyingRef] = useState(false);
  const [copiedRefCode, setCopiedRefCode] = useState(false);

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
  const [copiedTxnId, setCopiedTxnId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }

    const unsubW = onUserWallet(user.uid, setWallet);
    const unsubT = onUserTransactions(user.uid, setTransactions);
    loadScratchCards();
    loadReferralInfo();

    return () => {
      unsubW();
      unsubT();
    };
  }, [user, authLoading]);

  async function loadReferralInfo() {
    if (!user) return;
    const stats = await getReferralStats(user.uid);
    setReferralData(stats);
  }

  async function loadScratchCards() {
    if (!user) return;
    const cards = await getUserScratchCards(user.uid);
    setScratchCards(cards);
  }

  async function handleGenerateTestScratchCard(rent: number) {
    if (!user) return;
    setLoading(true);
    try {
      const newCard = await createScratchCard(user.uid, rent);
      setActiveScratchCard(newCard);
      await loadScratchCards();
    } catch {
      setErrorMsg("Failed to generate scratch card.");
    } finally {
      setLoading(false);
    }
  }

  async function handleApplyReferral(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !inputRefCode.trim()) return;
    setApplyingRef(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await applyReferralCode(user.uid, inputRefCode);
      setSuccessMsg(res.message);
      setInputRefCode("");
      await loadReferralInfo();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to apply referral code.");
    } finally {
      setApplyingRef(false);
    }
  }

  function handleCopyReferralCode() {
    if (!referralData?.referralCode) return;
    navigator.clipboard.writeText(referralData.referralCode);
    setCopiedRefCode(true);
    setTimeout(() => setCopiedRefCode(false), 2000);
  }

  function handleShareWhatsApp() {
    if (!referralData?.referralCode) return;
    const shareText = `Hey! Join CampusStay with my code ${referralData.referralCode} and get 500 CampusCoins (₹5) on your first booking! 🏨 https://campusstay.in`;
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank");
  }

  async function handleAddMoney(e: React.FormEvent) {
    e.preventDefault();
    if (!user || topupAmount <= 0) return;
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const txnRef = `PAY-${Date.now().toString().slice(-6)}`;
      await addFundsToWallet(user.uid, topupAmount, paymentMethod, txnRef);
      setSuccessMsg(`🎉 Successfully added ₹${topupAmount.toLocaleString("en-IN")} to your CampusStay Wallet!`);
      setShowAddMoneyModal(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Payment processing failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickTopup(amount: number) {
    if (!user) return;
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const txnRef = `PAY-${Date.now().toString().slice(-6)}`;
      await addFundsToWallet(user.uid, amount, "upi", txnRef);
      setSuccessMsg(`🎉 Added ₹${amount.toLocaleString("en-IN")} instantly to your wallet!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Quick top-up failed");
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

  function handleCopyRef(refId: string) {
    navigator.clipboard.writeText(refId);
    setCopiedTxnId(refId);
    setTimeout(() => setCopiedTxnId(null), 2000);
  }

  return (
    <div className="wallet-page container">
      {/* Header */}
      <div className="wallet-header mb-lg flex-between items-center flex-wrap gap-sm">
        <div>
          <h1 className="font-display text-primary" style={{ margin: 0 }}>
            💳 CampusStay Secure Points & Wallet
          </h1>
          <p className="text-muted text-sm mt-2xs">
            Fast 1-click payments, instant booking refunds, and automated rewards using Campus Coins & Points.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleShareWhatsApp}
        >
          🤝 Share & Earn 500 Coins
        </button>
      </div>

      {successMsg && <div className="alert alert-success mb-md animate-fade-in">{successMsg}</div>}
      {errorMsg && <div className="alert alert-error mb-md animate-fade-in">{errorMsg}</div>}

      {/* Main Wallet Grid */}
      <div className="grid grid-2 gap-lg max-w-xl mx-auto items-stretch mb-xl">
        {/* Main Balance Card */}
        <div className="card wallet-balance-card card-glass p-xl flex flex-column justify-between">
          <div>
            <div className="flex-between items-center mb-xs">
              <span className="balance-label">Available Campus Points</span>
              <span className="badge badge-success text-xs font-semibold">🟢 100 Pts = ₹1 INR</span>
            </div>
            <div className="balance-amount flex items-baseline gap-xs">
              <span>🪙 {((wallet?.balance || 0) * 100).toLocaleString("en-IN")}</span>
              <span className="text-lg font-normal text-muted">Pts</span>
            </div>
            <div className="flex items-center gap-xs mt-2xs">
              <span className="balance-currency text-sm font-semibold">
                ≈ ₹{(wallet?.balance || 0).toLocaleString("en-IN")} INR
              </span>
              <span className="text-xs text-muted">• Instant Booking Ready</span>
            </div>
          </div>

          <div className="balance-actions mt-lg">
            <div className="grid grid-2 gap-sm mb-xs">
              <button className="btn btn-primary btn-lg" onClick={() => setShowAddMoneyModal(true)}>
                ➕ Top-up Points
              </button>
              <button className="btn btn-secondary btn-lg" onClick={() => setShowWithdrawModal(true)}>
                🏦 Withdraw Funds
              </button>
            </div>
          </div>
        </div>

        {/* Security & Features Banner */}
        <div className="card p-xl bg-surface border flex flex-column justify-between" style={{ borderRadius: "16px" }}>
          <div>
            <h3 className="font-display text-primary mb-xs">🔒 100% Escrow & Protection</h3>
            <p className="text-muted text-xs mb-md">
              Your Campus Points and money are protected by Escrow. Booking deposits are released to hostel owners only after student check-in.
            </p>
            <div className="security-badges-grid">
              <div className="security-item">
                <span className="security-icon">⚡</span>
                <div>
                  <strong className="text-xs block">1-Click Booking</strong>
                  <span className="text-muted text-xs">Use Points with zero OTP wait</span>
                </div>
              </div>
              <div className="security-item">
                <span className="security-icon">🛡️</span>
                <div>
                  <strong className="text-xs block">Instant Refunds</strong>
                  <span className="text-muted text-xs">100% Points returned on cancel</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-md mt-md border-t flex-between items-center" style={{ borderColor: "var(--cs-border)" }}>
            <span className="text-xs text-muted font-medium">Quick Deposit Test:</span>
            <div className="flex gap-2xs">
              <button type="button" className="btn btn-secondary btn-xs" onClick={() => handleQuickTopup(500)}>
                + 50,000 Pts (₹500)
              </button>
              <button type="button" className="btn btn-secondary btn-xs" onClick={() => handleQuickTopup(1000)}>
                + 100,000 Pts (₹1k)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 🤝 Refer a Friend & Earn 500 CampusCoins */}
      <div className="card p-lg border bg-surface mb-xl" style={{ borderRadius: "16px" }}>
        <div className="grid grid-2 gap-lg items-center">
          <div>
            <div className="flex items-center gap-xs mb-xs">
              <span style={{ fontSize: "1.8rem" }}>🤝</span>
              <h3 className="font-display text-primary" style={{ margin: 0 }}>
                Refer a Friend & Earn 500 CampusCoins
              </h3>
            </div>
            <p className="text-muted text-xs mb-md">
              Share your referral code. Both you and your friend get <strong>500 CampusCoins (₹5 Credit Value)</strong> as soon as they sign up or apply your code!
            </p>

            {/* Referral Code Display & Actions */}
            <div className="p-sm card border bg-background flex-between items-center flex-wrap gap-xs" style={{ borderRadius: "10px" }}>
              <div>
                <span className="text-xs text-muted block">Your Unique Referral Code:</span>
                <strong className="text-lg text-primary font-display tracking-wider">
                  {referralData?.referralCode || "CS-LOADING"}
                </strong>
              </div>
              <div className="flex gap-2xs">
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={handleCopyReferralCode}
                >
                  {copiedRefCode ? "✓ Copied!" : "📋 Copy Code"}
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  onClick={handleShareWhatsApp}
                >
                  📲 WhatsApp
                </button>
              </div>
            </div>
          </div>

          {/* Apply Friend's Code Form & Stats */}
          <div className="p-md card border bg-background" style={{ borderRadius: "12px" }}>
            <h4 className="font-display text-primary text-sm mb-xs">🎁 Have a Friend's Referral Code?</h4>
            <p className="text-muted text-xs mb-sm">
              Enter your friend's code below to claim 500 CampusCoins instantly!
            </p>
            <form onSubmit={handleApplyReferral} className="flex gap-xs mb-md">
              <input
                type="text"
                className="input text-xs"
                placeholder="e.g. CS-7A9B2X"
                value={inputRefCode}
                onChange={(e) => setInputRefCode(e.target.value.toUpperCase())}
                required
              />
              <button
                type="submit"
                className="btn btn-primary btn-xs whitespace-nowrap"
                disabled={applyingRef}
              >
                {applyingRef ? "Applying..." : "Apply Code"}
              </button>
            </form>

            <div className="grid grid-2 gap-xs pt-xs border-t" style={{ borderColor: "var(--cs-border)" }}>
              <div className="text-center p-2xs">
                <span className="text-xs text-muted block">Friends Referred</span>
                <strong className="text-md text-primary font-display">{referralData?.totalReferred || 0}</strong>
              </div>
              <div className="text-center p-2xs">
                <span className="text-xs text-muted block font-medium">Referral Coins Earned</span>
                <strong className="text-md text-success font-display">+{referralData?.totalCoinsEarned.toLocaleString("en-IN") || 0} Coins</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 🎯 CampusCoins Gamified Scratch Cards Hub */}
      <div className="card p-lg border bg-surface mb-xl" style={{ borderRadius: "16px" }}>
        <div className="flex-between items-center mb-md flex-wrap gap-xs">
          <div>
            <h3 className="font-display text-primary" style={{ margin: 0 }}>
              🎯 CampusCoins Gamified Scratch Cards
            </h3>
            <p className="text-muted text-xs mt-2xs">
              Guaranteed 0.05× to 0.15× rent reward in CampusCoins on every booking payment! (100 CampusCoins = ₹1 Credit).
            </p>
          </div>
          <div className="flex gap-xs">
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => handleGenerateTestScratchCard(10000)}
              disabled={loading}
            >
              ✨ Simulate ₹10,000 Rent Scratch Card
            </button>
          </div>
        </div>

        {/* Scratch Cards Deck */}
        {scratchCards.length === 0 ? (
          <div className="p-lg text-center border card bg-background" style={{ borderRadius: "12px" }}>
            <span style={{ fontSize: "2rem" }} className="block mb-xs">🎁</span>
            <h4 className="font-display text-primary text-sm">No Scratch Cards Earned Yet</h4>
            <p className="text-muted text-xs mb-sm">
              Pay hostel rent or simulate a ₹10,000 rent payment to generate a guaranteed scratch card!
            </p>
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => handleGenerateTestScratchCard(10000)}
              disabled={loading}
            >
              ⚡ Generate ₹10,000 Rent Scratch Card Now
            </button>
          </div>
        ) : (
          <div className="grid grid-3 gap-md">
            {scratchCards.map((c) => (
              <div
                key={c.id}
                className={`card p-md border cursor-pointer transition-all ${!c.scratched ? "bg-primary text-white shadow-lg" : "bg-background"}`}
                style={{ borderRadius: "12px", border: !c.scratched ? "2px solid var(--cs-primary)" : "1px solid var(--cs-border)" }}
                onClick={() => setActiveScratchCard(c)}
              >
                <div className="flex-between items-center mb-xs">
                  <span className="text-xs font-semibold">
                    {!c.scratched ? "✨ UNSCRATCHED CARD" : "✅ REVEALED"}
                  </span>
                  <span className="badge badge-warning text-xs">
                    ₹{c.rentAmount.toLocaleString("en-IN")} Rent
                  </span>
                </div>

                {!c.scratched ? (
                  <div className="text-center py-sm">
                    <span style={{ fontSize: "2.2rem" }} className="block animate-pulse">🎁</span>
                    <strong className="text-sm block mt-xs">Click to Scratch & Reveal!</strong>
                    <span className="text-xs opacity-80 block mt-2xs">0.05× to 0.15× Rent Reward</span>
                  </div>
                ) : (
                  <div className="text-center py-xs">
                    <strong className="text-primary text-md block font-display">
                      + {c.coinsEarned.toLocaleString("en-IN")} Coins
                    </strong>
                    <span className="text-xs text-muted block mt-2xs">
                      Worth ₹{c.inrCreditValue.toLocaleString("en-IN")} CampusStay Credit
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 📜 Firestore Permanent Transaction Storage Ledger */}
      <div className="card p-lg border bg-surface" style={{ borderRadius: "16px" }}>
        <div className="flex-between items-center mb-md flex-wrap gap-xs">
          <div>
            <h3 className="font-display text-primary" style={{ margin: 0 }}>
              📜 Permanent Payment & Transaction Storage
            </h3>
            <p className="text-muted text-xs mt-2xs">
              All deposits, room booking payments, and withdrawals are stored permanently in Firestore for 24/7 student access.
            </p>
          </div>
          <span className="badge badge-primary font-semibold">{transactions.length} Records Stored</span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-xl text-center border card bg-background" style={{ borderRadius: "12px" }}>
            <span style={{ fontSize: "2.5rem" }} className="block mb-xs">🪙</span>
            <h4 className="font-display text-primary">No Transactions Stored Yet</h4>
            <p className="text-muted text-xs max-w-sm mx-auto mb-md">
              Top-up your wallet or claim your 50,000 free student points to see your permanent transaction record here.
            </p>
            <div className="flex gap-sm justify-center flex-wrap">
              <button type="button" className="btn btn-primary btn-sm" onClick={handleClaimBonus} disabled={loading}>
                🎁 Claim 50,000 Free Pts (₹500)
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddMoneyModal(true)}>
                ➕ Top-up Points Now
              </button>
            </div>
          </div>
        ) : (
          <div className="table-responsive mt-md">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Method</th>
                  <th>Transaction Ref ID</th>
                  <th>Points & Amount</th>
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
                    <td>
                      <strong>{t.description}</strong>
                    </td>
                    <td><span className="chip chip-sm">{t.paymentMethod.toUpperCase()}</span></td>
                    <td>
                      <div className="flex items-center gap-xs">
                        <code className="text-xs p-2xs border bg-background" style={{ borderRadius: "4px" }}>
                          {t.transactionRef || t.id}
                        </code>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-muted p-none"
                          onClick={() => handleCopyRef(t.transactionRef || t.id || "")}
                          title="Copy Transaction Reference ID"
                        >
                          {copiedTxnId === (t.transactionRef || t.id) ? "✓ Copied" : "📋"}
                        </button>
                      </div>
                    </td>
                    <td>
                      <strong className={t.type === "credit" ? "text-success" : "text-error"}>
                        {t.type === "credit" ? "+" : "-"} {(t.amount * 100).toLocaleString("en-IN")} Pts
                      </strong>
                      <span className="text-xs text-muted block">
                        (₹{t.amount.toLocaleString("en-IN")} INR)
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${t.status === "success" ? "badge-success" : "badge-warning"}`}>
                        {t.status === "success" ? "✓ Success" : "⏳ Pending"}
                      </span>
                    </td>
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
                      + {(amt * 100).toLocaleString("en-IN")} Pts (₹{amt})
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

      {/* 🎯 Interactive Canvas ScratchCard Modal */}
      {activeScratchCard && user && (
        <ScratchCardModal
          card={activeScratchCard}
          userId={user.uid}
          onClose={() => setActiveScratchCard(null)}
          onClaimed={() => {
            loadScratchCards();
            if (user) onUserWallet(user.uid, setWallet);
          }}
        />
      )}
    </div>
  );
}
