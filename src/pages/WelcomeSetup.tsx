import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateProfile } from "firebase/auth";
import { auth } from "../config/firebase";
import { getAllColleges, type College } from "../services/college";
import "./WelcomeSetup.css";

export default function WelcomeSetup() {
  const { user, role: currentRole } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Core Account & Role
  const [selectedRole, setSelectedRole] = useState<"student" | "owner">(currentRole === "owner" ? "owner" : "student");
  const [name, setName] = useState(user?.displayName || "");
  const [phone, setPhone] = useState(localStorage.getItem("student_phone") || "+91 8999582126");
  const [avatarIndex, setAvatarIndex] = useState(0);

  // Step 2: Student Preferences
  const [targetCity, setTargetCity] = useState("Mumbai");
  const [targetCollege, setTargetCollege] = useState("St. Xavier's College, Mumbai");
  const [genderPref, setGenderPref] = useState<"boys" | "girls" | "both">("boys");
  const [budget, setBudget] = useState(10000);
  const [collegesList, setCollegesList] = useState<College[]>([]);

  // Step 2: Owner Details
  const [businessName, setBusinessName] = useState("Deshmukh Student Living");
  const [govtIdType, setGovtIdType] = useState("Aadhaar Card");
  const [govtIdNumber, setGovtIdNumber] = useState("5847-9201-4829");
  const [upiId, setUpiId] = useState("owner@upi");

  const avatarOptions = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80",
    "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=250&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=250&q=80",
  ];

  useEffect(() => {
    getAllColleges().then((cols) => setCollegesList(cols));
  }, []);

  const handleNextStep = () => {
    if (step === 1) {
      if (!name.trim()) {
        alert("Please enter your name to continue setup.");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      handleCompleteSetup();
    }
  };

  const handleCompleteSetup = async () => {
    setLoading(true);
    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: name,
          photoURL: avatarOptions[avatarIndex],
        });
      }

      // Save locally
      localStorage.setItem("user_role", selectedRole);
      localStorage.setItem("student_phone", phone);
      localStorage.setItem("student_college", targetCollege);
      localStorage.setItem("student_id_type", govtIdType);
      localStorage.setItem("student_id_no", govtIdNumber);
      localStorage.setItem("onboarding_complete", "true");

      setStep(3);
    } catch {
      alert("Failed to save profile settings.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    if (selectedRole === "owner") {
      navigate("/dashboard");
    } else {
      navigate("/explore");
    }
  };

  return (
    <div className="welcome-setup-page container page-enter">
      <div className="welcome-card card card-glass">
        {/* Step Progress Header */}
        <div className="welcome-header text-center">
          <span className="welcome-badge">👋 WELCOME TO CAMPUSSTAY</span>
          <h1 className="font-display mt-xs">Let's Setup Your Account</h1>
          <p className="text-muted text-sm max-w-md mx-auto">
            Personalize your experience to find verified student accommodation or manage properties seamlessly.
          </p>

          <div className="step-bar mt-lg">
            <div className={`step-item ${step >= 1 ? "active" : ""}`}>
              <div className="step-circle">1</div>
              <span>Role & Identity</span>
            </div>
            <div className="step-line" />
            <div className={`step-item ${step >= 2 ? "active" : ""}`}>
              <div className="step-circle">2</div>
              <span>Preferences</span>
            </div>
            <div className="step-line" />
            <div className={`step-item ${step >= 3 ? "active" : ""}`}>
              <div className="step-circle">3</div>
              <span>Ready!</span>
            </div>
          </div>
        </div>

        {/* STEP 1: ROLE & CORE INFO */}
        {step === 1 && (
          <div className="setup-step-body mt-xl">
            <h3 className="mb-md">1️⃣ Choose Your Role on CampusStay</h3>
            
            <div className="role-selection-grid grid grid-2 gap-md mb-lg">
              <div
                className={`role-option-card ${selectedRole === "student" ? "selected" : ""}`}
                onClick={() => setSelectedRole("student")}
              >
                <div className="role-icon">🎓</div>
                <h4>Student / Resident</h4>
                <p className="text-muted text-xs">
                  Looking for verified hostels, PGs, or apartments near my college campus.
                </p>
                {selectedRole === "student" && <span className="selected-check">✓ Selected</span>}
              </div>

              <div
                className={`role-option-card ${selectedRole === "owner" ? "selected" : ""}`}
                onClick={() => setSelectedRole("owner")}
              >
                <div className="role-icon">🏢</div>
                <h4>Hostel Owner / Manager</h4>
                <p className="text-muted text-xs">
                  Listing hostels or PGs, receiving student enquiries & managing bookings.
                </p>
                {selectedRole === "owner" && <span className="selected-check">✓ Selected</span>}
              </div>
            </div>

            <h3 className="mb-md border-t pt-lg">👤 Profile Information</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Your Full Name *</label>
                <input
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  required
                />
              </div>
              <div className="form-group">
                <label>WhatsApp / Phone Number *</label>
                <input
                  type="text"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98230 49182"
                  required
                />
              </div>
            </div>

            <div className="form-group mt-md">
              <label>Choose Profile Avatar</label>
              <div className="avatar-options-row flex gap-md mt-xs">
                {avatarOptions.map((url, i) => (
                  <img
                    key={url}
                    src={url}
                    alt={`Avatar ${i}`}
                    className={`avatar-pick-img ${avatarIndex === i ? "active" : ""}`}
                    onClick={() => setAvatarIndex(i)}
                  />
                ))}
              </div>
            </div>

            <div className="flex-end mt-xl">
              <button className="btn btn-primary btn-lg" onClick={handleNextStep}>
                Next: Preferences →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PREFERENCES (STUDENT OR OWNER) */}
        {step === 2 && (
          <div className="setup-step-body mt-xl">
            {selectedRole === "student" ? (
              <>
                <h3 className="mb-md">🎯 Student Campus & Location Setup</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label>Target City for Accommodation *</label>
                    <select className="input" value={targetCity} onChange={(e) => setTargetCity(e.target.value)}>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Pune">Pune</option>
                      <option value="Bangalore">Bangalore</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Kota">Kota</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Target College / Institute *</label>
                    <input
                      type="text"
                      className="input"
                      value={targetCollege}
                      onChange={(e) => setTargetCollege(e.target.value)}
                      placeholder="e.g. St. Xavier's / Symbiosis / SPIT"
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
                    <label>Occupancy Gender Preference</label>
                    <div className="gender-toggle-row flex gap-xs mt-xs">
                      <button
                        type="button"
                        className={`btn ${genderPref === "boys" ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => setGenderPref("boys")}
                      >
                        🧑 Boys Hostel
                      </button>
                      <button
                        type="button"
                        className={`btn ${genderPref === "girls" ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => setGenderPref("girls")}
                      >
                        👩 Girls Hostel
                      </button>
                      <button
                        type="button"
                        className={`btn ${genderPref === "both" ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => setGenderPref("both")}
                      >
                        👫 Co-ed / Any
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Max Monthly Budget: <strong>₹{budget.toLocaleString()}/mo</strong></label>
                    <input
                      type="range"
                      min="3000"
                      max="30000"
                      step="500"
                      value={budget}
                      onChange={(e) => setBudget(Number(e.target.value))}
                      className="range-input mt-xs"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <h3 className="mb-md">🏢 Hostel Business & Payout Setup</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label>Property / Business Brand Name *</label>
                    <input
                      type="text"
                      className="input"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Deshmukh Student Living"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Government Identity Proof *</label>
                    <select className="input" value={govtIdType} onChange={(e) => setGovtIdType(e.target.value)}>
                      <option value="Aadhaar Card">Aadhaar Card</option>
                      <option value="PAN Card">PAN Card</option>
                      <option value="Passport">Passport</option>
                    </select>
                  </div>
                </div>

                <div className="form-row mt-md">
                  <div className="form-group">
                    <label>Govt ID Number *</label>
                    <input
                      type="text"
                      className="input"
                      value={govtIdNumber}
                      onChange={(e) => setGovtIdNumber(e.target.value)}
                      placeholder="e.g. 5847-9201-4829"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>UPI ID for Student Rent Payouts *</label>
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

            <div className="flex-between mt-xl">
              <button className="btn btn-secondary" onClick={() => setStep(1)}>
                ← Back
              </button>
              <button className="btn btn-primary btn-lg" onClick={handleNextStep} disabled={loading}>
                {loading ? "Saving Profile..." : "Complete Setup ✨"}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: CELEBRATION & LAUNCH */}
        {step === 3 && (
          <div className="setup-step-body text-center py-xl mt-md">
            <div className="celebration-badge">🎉 SETUP COMPLETE!</div>
            <h2 className="font-display mt-md">Welcome Aboard, {name}!</h2>
            <p className="text-muted max-w-md mx-auto mt-xs">
              Your CampusStay account is configured and ready. You are now logged in as a{" "}
              <strong>{selectedRole === "owner" ? "Hostel Owner / Manager" : "Student Resident"}</strong>.
            </p>

            <div className="setup-summary-card card p-lg my-xl max-w-lg mx-auto">
              <div className="flex items-center gap-md">
                <img src={avatarOptions[avatarIndex]} alt={name} className="summary-avatar" />
                <div className="text-left">
                  <h4 className="m-0">{name}</h4>
                  <span className="badge badge-primary text-xs mt-xs">
                    {selectedRole === "owner" ? "🏢 Verified Host Owner" : `🎓 Student • ${targetCity}`}
                  </span>
                  <p className="text-xs text-muted mt-xs">📞 {phone}</p>
                </div>
              </div>
            </div>

            <button className="btn btn-primary btn-lg px-xl" onClick={handleFinish}>
              {selectedRole === "owner" ? "🏢 Open Owner Dashboard →" : "🔍 Explore Hostels Now →"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
