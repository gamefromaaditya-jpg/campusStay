import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateProfile } from "firebase/auth";
import { auth, db } from "../config/firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { getAllColleges, type College } from "../services/college";
import { applyReferralCode } from "../services/referral";
import "./WelcomeSetup.css";

export default function WelcomeSetup() {
  const { user, role: currentRole } = useAuth();
  const navigate = useNavigate();

  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [selectedRole, setSelectedRole] = useState<"student" | "owner">(currentRole === "owner" ? "owner" : "student");
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0); // 0 = welcome splash
  const [loading, setLoading] = useState(false);
  const [collegesList, setCollegesList] = useState<College[]>([]);

  // Referral State (One-time redeem during setup)
  const [referralCodeInput, setReferralCodeInput] = useState(localStorage.getItem("pending_referral_code") || "");
  const [referralApplied, setReferralApplied] = useState(false);
  const [referralStatusMsg, setReferralStatusMsg] = useState("");

  // Common
  const [name, setName] = useState(user?.displayName || "");
  const [phone, setPhone] = useState(localStorage.getItem("student_phone") || user?.phoneNumber || "");

  // Student
  const [targetCity, setTargetCity] = useState("Mumbai");
  const [targetCollege, setTargetCollege] = useState(localStorage.getItem("student_college") || "");
  const [budget, setBudget] = useState(10000);
  const [genderPref, setGenderPref] = useState<"boys" | "girls" | "both">("boys");
  const [guardianName, setGuardianName] = useState(localStorage.getItem("student_guardian_name") || "");
  const [guardianPhone, setGuardianPhone] = useState(localStorage.getItem("student_guardian_phone") || "");

  // Owner
  const [businessName, setBusinessName] = useState("");
  const [nearbyCollege, setNearbyCollege] = useState("");
  const [ownerAddress, setOwnerAddress] = useState("");
  const [upiId, setUpiId] = useState("");

  // Check if user already completed onboarding — if yes, redirect immediately
  useEffect(() => {
    if (!user) return;

    const checkOnboarding = async () => {
      try {
        // Check Firestore first (persistent across devices)
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data().onboardingComplete === true) {
          const role = snap.data().role || "student";
          navigate(role === "owner" ? "/dashboard" : "/explore", { replace: true });
          return;
        }

        // Fallback: check localStorage
        if (localStorage.getItem("onboarding_complete") === "true") {
          navigate(currentRole === "owner" ? "/dashboard" : "/explore", { replace: true });
          return;
        }
      } catch {
        // If Firestore fails, check localStorage
        if (localStorage.getItem("onboarding_complete") === "true") {
          navigate(currentRole === "owner" ? "/dashboard" : "/explore", { replace: true });
          return;
        }
      }
      setCheckingOnboarding(false);
    };

    checkOnboarding();
  }, [user, navigate, currentRole]);

  useEffect(() => {
    getAllColleges().then((cols) => setCollegesList(cols || []));
  }, []);

  const handleNextStep = () => {
    if (step === 0) {
      setStep(1);
    } else if (step === 1) {
      if (!name.trim()) return;
      setStep(2);
    } else if (step === 2) {
      handleCompleteSetup();
    }
  };

  const handleApplyReferralInSetup = async () => {
    if (!user || !referralCodeInput.trim()) return;
    try {
      const res = await applyReferralCode(user.uid, referralCodeInput.trim());
      setReferralApplied(true);
      setReferralStatusMsg(res.message);
      localStorage.removeItem("pending_referral_code");
    } catch (err) {
      setReferralStatusMsg(err instanceof Error ? err.message : "Failed to apply referral code.");
    }
  };

  const handleCompleteSetup = async () => {
    setLoading(true);
    try {
      if (auth.currentUser && name.trim()) {
        await updateProfile(auth.currentUser, { displayName: name });
      }

      localStorage.setItem("user_role", selectedRole);
      localStorage.setItem("student_phone", phone);

      const profilePayload: Record<string, unknown> = {
        displayName: name,
        phone,
        role: selectedRole,
        onboardingComplete: true,
        updatedAt: new Date(),
      };

      if (selectedRole === "student") {
        localStorage.setItem("student_college", targetCollege);
        localStorage.setItem("student_guardian_name", guardianName);
        localStorage.setItem("student_guardian_phone", guardianPhone);
        profilePayload.college = targetCollege;
        profilePayload.city = targetCity;
        profilePayload.budget = budget;
        profilePayload.genderPref = genderPref;
        profilePayload.guardianName = guardianName;
        profilePayload.guardianPhone = guardianPhone;
      } else {
        localStorage.setItem("owner_business_name", businessName);
        localStorage.setItem("owner_upi", upiId);
        profilePayload.businessName = businessName;
        profilePayload.nearbyCollege = nearbyCollege;
        profilePayload.address = ownerAddress;
        profilePayload.upiId = upiId;
        profilePayload.city = targetCity;
      }

      if (user?.uid) {
        await setDoc(doc(db, "users", user.uid), profilePayload, { merge: true });
        if (referralCodeInput.trim() && !referralApplied) {
          try {
            await applyReferralCode(user.uid, referralCodeInput.trim());
          } catch {}
        }
      }

      localStorage.setItem("onboarding_complete", "true");
      setStep(3);
    } catch {
      // Silent fail — still mark complete
      localStorage.setItem("onboarding_complete", "true");
      setStep(3);
    } finally {
      setLoading(false);
    }
  };

  const handleSkipSetup = async () => {
    localStorage.setItem("onboarding_complete", "true");
    if (user?.uid) {
      try {
        await setDoc(doc(db, "users", user.uid), { onboardingComplete: true }, { merge: true });
      } catch {}
    }
    handleFinish();
  };

  const handleFinish = () => {
    navigate(selectedRole === "owner" ? "/dashboard" : "/explore", { replace: true });
  };

  if (checkingOnboarding) {
    return (
      <div className="welcome-setup-page container flex items-center justify-center" style={{ minHeight: "60vh" }}>
        <div className="text-center">
          <div className="welcome-loader" />
          <p className="text-muted mt-md">Checking your profile...</p>
        </div>
      </div>
    );
  }

  const firstName = name.split(" ")[0] || "there";

  return (
    <div className="welcome-setup-page container page-enter">
      {/* Ambient glow orbs */}
      <div className="welcome-glow welcome-glow-1" />
      <div className="welcome-glow welcome-glow-2" />
      <div className="welcome-glow welcome-glow-3" />

      <div className="welcome-card card card-glass">
        {/* ═══ STEP 0: WELCOME SPLASH (like ChatGPT/Claude) ═══ */}
        {step === 0 && (
          <div className="welcome-splash animate-fade-in-up text-center">
            <div className="welcome-splash-icon">🏡</div>
            <h1 className="welcome-splash-title font-display">
              Welcome to CampusStay
            </h1>
            <p className="welcome-splash-subtitle text-muted">
              Let's set up your profile in under 60 seconds so you can start exploring verified hostels & PGs near your campus.
            </p>

            <div className="welcome-features-grid">
              <div className="welcome-feature-chip">
                <span className="wf-icon">🔍</span>
                <span>Find verified hostels</span>
              </div>
              <div className="welcome-feature-chip">
                <span className="wf-icon">💳</span>
                <span>Secure payments</span>
              </div>
              <div className="welcome-feature-chip">
                <span className="wf-icon">📞</span>
                <span>Direct owner contact</span>
              </div>
              <div className="welcome-feature-chip">
                <span className="wf-icon">⭐</span>
                <span>Verified reviews</span>
              </div>
            </div>

            <button className="btn btn-primary btn-xl welcome-cta-btn" onClick={handleNextStep}>
              Get Started →
            </button>
            <button className="btn btn-ghost text-muted text-xs mt-sm" onClick={handleSkipSetup}>
              Skip setup for now
            </button>
          </div>
        )}

        {/* ═══ STEP 1-2-3 HEADER & PROGRESS ═══ */}
        {step >= 1 && step <= 2 && (
          <div className="welcome-header text-center">
            <span className="welcome-badge">
              {selectedRole === "owner" ? "🏢 OWNER ACCOUNT SETUP" : "🎓 STUDENT ACCOUNT SETUP"}
            </span>

            {step === 1 && (
              <div className="role-switch-container flex justify-center gap-xs mt-md">
                <button
                  type="button"
                  className={`btn btn-sm ${selectedRole === "student" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setSelectedRole("student")}
                >
                  🎓 Student
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${selectedRole === "owner" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setSelectedRole("owner")}
                >
                  🏢 Owner
                </button>
              </div>
            )}

            {/* Progress Bar */}
            <div className="step-progress-wrap mt-lg">
              <div className="step-progress-bar">
                <div className="step-progress-fill" style={{ width: step === 1 ? "50%" : "100%" }} />
              </div>
              <span className="text-xs text-muted mt-xs block">Step {step} of 2</span>
            </div>
          </div>
        )}

        {/* ═══ STEP 1: IDENTITY ═══ */}
        {step === 1 && (
          <div className="setup-step-body mt-xl animate-fade-in-up">
            <h3 className="step-title">
              <span className="step-title-icon">👤</span>
              {selectedRole === "owner" ? "Owner Identity & Contact" : "Your Identity & Emergency Contact"}
            </h3>

            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={selectedRole === "owner" ? "e.g. Rajesh Kumar" : "e.g. Rahul Sharma"}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>{selectedRole === "owner" ? "Official Phone *" : "WhatsApp Number *"}</label>
                <input
                  type="tel"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98230 49182"
                  required
                />
              </div>
            </div>

            {selectedRole === "student" ? (
              <div className="form-row mt-md">
                <div className="form-group">
                  <label>Parent / Guardian Name *</label>
                  <input
                    type="text"
                    className="input"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Guardian Emergency Phone *</label>
                  <input
                    type="tel"
                    className="input"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="form-group mt-md">
                <label>Business / Hostel Brand Name *</label>
                <input
                  type="text"
                  className="input"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Royal Student Housing"
                  required
                />
              </div>
            )}

            {/* 🎁 Account Setup Referral Code (One-time redeem per account) */}
            <div className="form-group mt-lg p-md card border bg-background" style={{ borderRadius: "12px" }}>
              <div className="flex-between items-center mb-xs">
                <label className="font-semibold text-primary flex items-center gap-xs" style={{ margin: 0 }}>
                  <span>🎁 Referral Code (Optional)</span>
                </label>
                <span className="badge badge-success text-xs font-semibold">+500 CampusCoins (₹5)</span>
              </div>
              <p className="text-muted text-xs mb-sm">
                Enter your friend's referral code during account setup to claim 500 free CampusCoins!
              </p>
              <div className="flex gap-xs">
                <input
                  type="text"
                  className="input text-xs"
                  placeholder="e.g. CS-7A9B2X"
                  value={referralCodeInput}
                  onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                  disabled={referralApplied}
                />
                {!referralApplied ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-xs whitespace-nowrap"
                    onClick={handleApplyReferralInSetup}
                  >
                    Verify & Claim
                  </button>
                ) : (
                  <span className="badge badge-success text-xs flex items-center">✅ Applied</span>
                )}
              </div>
              {referralStatusMsg && (
                <p className={`text-xs mt-2xs font-semibold ${referralApplied ? "text-success" : "text-error"}`}>
                  {referralStatusMsg}
                </p>
              )}
            </div>

            <div className="step-actions mt-xl">
              <button type="button" className="btn btn-ghost text-muted" onClick={handleSkipSetup}>
                Skip for now
              </button>
              <button className="btn btn-primary btn-lg" onClick={handleNextStep} disabled={!name.trim()}>
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 2: PREFERENCES ═══ */}
        {step === 2 && (
          <div className="setup-step-body mt-xl animate-fade-in-up">
            {selectedRole === "student" ? (
              <>
                <h3 className="step-title">
                  <span className="step-title-icon">🎓</span>
                  Campus & Location Preferences
                </h3>

                <div className="form-row">
                  <div className="form-group">
                    <label>Target City *</label>
                    <select className="input" value={targetCity} onChange={(e) => setTargetCity(e.target.value)}>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Pune">Pune</option>
                      <option value="Bangalore">Bangalore</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Kota">Kota</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>College / Institute *</label>
                    <input
                      type="text"
                      className="input"
                      value={targetCollege}
                      onChange={(e) => setTargetCollege(e.target.value)}
                      placeholder="e.g. St. Xavier's / IIT Bombay"
                      list="college-options"
                    />
                    <datalist id="college-options">
                      {collegesList.map((c) => (
                        <option key={c.name} value={c.name} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="form-row mt-md">
                  <div className="form-group">
                    <label>Gender Preference</label>
                    <div className="gender-pills flex gap-xs mt-xs">
                      {([
                        { id: "boys" as const, label: "🧑 Boys", },
                        { id: "girls" as const, label: "👩 Girls", },
                        { id: "both" as const, label: "👫 Co-ed", },
                      ]).map(g => (
                        <button
                          key={g.id}
                          type="button"
                          className={`btn btn-sm ${genderPref === g.id ? "btn-primary" : "btn-secondary"}`}
                          onClick={() => setGenderPref(g.id)}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Monthly Budget: <strong className="text-primary">₹{budget.toLocaleString()}/mo</strong></label>
                    <input
                      type="range"
                      min="3000"
                      max="30000"
                      step="500"
                      value={budget}
                      onChange={(e) => setBudget(Number(e.target.value))}
                      className="range-input mt-xs"
                    />
                    <div className="flex-between text-xs text-muted mt-2xs">
                      <span>₹3,000</span>
                      <span>₹30,000</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <h3 className="step-title">
                  <span className="step-title-icon">🏢</span>
                  Property Location & Details
                </h3>

                <div className="form-row">
                  <div className="form-group">
                    <label>Property City *</label>
                    <select className="input" value={targetCity} onChange={(e) => setTargetCity(e.target.value)}>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Pune">Pune</option>
                      <option value="Bangalore">Bangalore</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Kota">Kota</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Nearest College Campus *</label>
                    <input
                      type="text"
                      className="input"
                      value={nearbyCollege}
                      onChange={(e) => setNearbyCollege(e.target.value)}
                      placeholder="e.g. Symbiosis / SPIT"
                      list="college-options"
                    />
                  </div>
                </div>

                <div className="form-row mt-md">
                  <div className="form-group">
                    <label>Property Full Address *</label>
                    <input
                      type="text"
                      className="input"
                      value={ownerAddress}
                      onChange={(e) => setOwnerAddress(e.target.value)}
                      placeholder="e.g. 12, MG Road, Near Station, Mumbai"
                    />
                  </div>

                  <div className="form-group">
                    <label>UPI ID for Rent Payouts *</label>
                    <input
                      type="text"
                      className="input"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="e.g. owner@upi"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div className="step-actions mt-xl">
              <button className="btn btn-secondary" onClick={() => setStep(1)}>
                ← Back
              </button>
              <div className="flex gap-xs">
                <button type="button" className="btn btn-ghost text-muted" onClick={handleSkipSetup}>
                  Skip
                </button>
                <button className="btn btn-primary btn-lg" onClick={handleCompleteSetup} disabled={loading}>
                  {loading ? "Saving..." : "Complete Setup ✨"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══ STEP 3: SUCCESS ═══ */}
        {step === 3 && (
          <div className="welcome-success text-center py-xl animate-fade-in-up">
            <div className="success-confetti">🎉</div>
            <div className="success-check-ring">
              <span className="success-check">✓</span>
            </div>
            <h2 className="font-display mt-lg">You're all set, {firstName}!</h2>
            <p className="text-muted max-w-md mx-auto mt-xs">
              Your CampusStay profile is ready. You're signed in as{" "}
              <strong>{selectedRole === "owner" ? "Hostel Owner" : "Student"}</strong>.
            </p>

            <div className="success-summary card card-glass p-lg my-lg max-w-md mx-auto">
              <div className="flex items-center gap-md">
                <div className="success-avatar">{name[0]?.toUpperCase() || "👤"}</div>
                <div className="text-left">
                  <h4 className="m-0">{name}</h4>
                  <span className="badge badge-primary text-xs mt-2xs">
                    {selectedRole === "owner" ? `🏢 ${businessName || "Owner"}` : `🎓 ${targetCollege || "Student"}`}
                  </span>
                  {phone && <p className="text-xs text-muted mt-2xs">📞 {phone}</p>}
                </div>
              </div>
            </div>

            <button className="btn btn-primary btn-xl welcome-cta-btn" onClick={handleFinish}>
              {selectedRole === "owner" ? "🏢 Open Dashboard →" : "🔍 Explore Hostels →"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
