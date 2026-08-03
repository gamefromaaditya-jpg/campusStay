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

  // Role Selection (Default based on login state or student)
  const [selectedRole, setSelectedRole] = useState<"student" | "owner">(currentRole === "owner" ? "owner" : "student");
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [loading, setLoading] = useState(false);
  const [collegesList, setCollegesList] = useState<College[]>([]);

  // Common Profile Fields
  const [name, setName] = useState(user?.displayName || "");
  const [phone, setPhone] = useState(localStorage.getItem("student_phone") || "+91 8999582126");
  const [govtIdType, setGovtIdType] = useState(localStorage.getItem("student_id_type") || "Aadhaar Card");
  const [govtIdNumber, setGovtIdNumber] = useState(localStorage.getItem("student_id_no") || "5847-9201-4829");

  // 🎓 Student-Specific Fields
  const [targetCity, setTargetCity] = useState("Mumbai");
  const [targetCollege, setTargetCollege] = useState(localStorage.getItem("student_college") || "St. Xavier's College, Mumbai");
  const [budget, setBudget] = useState(10000);
  const [genderPref, setGenderPref] = useState<"boys" | "girls" | "both">("boys");
  const [guardianName, setGuardianName] = useState(localStorage.getItem("student_guardian_name") || "Rajesh Guardian");
  const [guardianPhone, setGuardianPhone] = useState(localStorage.getItem("student_guardian_phone") || "9876543210");

  // 🏢 Owner-Specific Fields
  const [businessName, setBusinessName] = useState("Deshmukh Student Living");
  const [nearbyCollege, setNearbyCollege] = useState("St. Xavier's College, Mumbai");
  const [totalCapacity, setTotalCapacity] = useState(25);
  const [upiId, setUpiId] = useState("owner@upi");

  useEffect(() => {
    getAllColleges().then((cols) => setCollegesList(cols || []));
  }, []);

  const handleNextStep = () => {
    if (step === 1) {
      if (!name.trim()) {
        alert("Please enter your full name to proceed.");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      handleCompleteSetup();
    }
  };

  const handleCompleteSetup = async () => {
    setLoading(true);
    try {
      if (auth.currentUser && name.trim()) {
        await updateProfile(auth.currentUser, {
          displayName: name,
        });
      }

      // Save complete details locally
      localStorage.setItem("user_role", selectedRole);
      localStorage.setItem("student_phone", phone);
      localStorage.setItem("student_id_type", govtIdType);
      localStorage.setItem("student_id_no", govtIdNumber);

      if (selectedRole === "student") {
        localStorage.setItem("student_college", targetCollege);
        localStorage.setItem("student_guardian_name", guardianName);
        localStorage.setItem("student_guardian_phone", guardianPhone);
      } else {
        localStorage.setItem("owner_business_name", businessName);
        localStorage.setItem("owner_upi", upiId);
      }

      localStorage.setItem("onboarding_complete", "true");
      setStep(4);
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
        {/* Header Badge & Title */}
        <div className="welcome-header text-center">
          <span className="welcome-badge">
            {selectedRole === "owner" ? "🏢 OWNER ACCOUNT SETUP" : "🎓 STUDENT ACCOUNT SETUP"}
          </span>
          <h1 className="font-display mt-xs">
            {selectedRole === "owner" ? "Configure Your Hostel Management Profile" : "Personalize Your Student Home Experience"}
          </h1>
          <p className="text-muted text-sm max-w-md mx-auto">
            {selectedRole === "owner"
              ? "Set up your verified business profile, receiving account & hostel payout details."
              : "Set up your verified profile and campus preferences for 1-click room bookings."}
          </p>

          {/* Role Switch Toggle */}
          {step === 1 && (
            <div className="role-switch-container flex justify-center gap-xs mt-md">
              <button
                type="button"
                className={`btn btn-sm ${selectedRole === "student" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setSelectedRole("student")}
              >
                🎓 Student Account
              </button>
              <button
                type="button"
                className={`btn btn-sm ${selectedRole === "owner" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setSelectedRole("owner")}
              >
                🏢 Hostel Owner / Manager
              </button>
            </div>
          )}

          {/* 4-Step Progress Indicator Bar */}
          <div className="step-bar mt-lg">
            <div className={`step-item ${step >= 1 ? "active" : ""}`}>
              <div className="step-circle">1</div>
              <span>Identity</span>
            </div>
            <div className="step-line" />
            <div className={`step-item ${step >= 2 ? "active" : ""}`}>
              <div className="step-circle">2</div>
              <span>{selectedRole === "owner" ? "Property" : "Campus"}</span>
            </div>
            <div className="step-line" />
            <div className={`step-item ${step >= 3 ? "active" : ""}`}>
              <div className="step-circle">3</div>
              <span>Verification</span>
            </div>
            <div className="step-line" />
            <div className={`step-item ${step >= 4 ? "active" : ""}`}>
              <div className="step-circle">4</div>
              <span>Launch</span>
            </div>
          </div>
        </div>

        {/* ========================================== */}
        {/* STEP 1: IDENTITY & CONTACT DETAILS */}
        {/* ========================================== */}
        {step === 1 && (
          <div className="setup-step-body mt-xl animate-fade-in-up">
            <h3 className="mb-md">1️⃣ {selectedRole === "owner" ? "Owner Identity & Phone" : "Student Contact & Emergency Contact"}</h3>
            
            <div className="form-row">
              <div className="form-group">
                <label>{selectedRole === "owner" ? "Owner Full Name *" : "Student Full Name *"}</label>
                <input
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={selectedRole === "owner" ? "e.g. Rajesh Kumar" : "e.g. Rahul Sharma"}
                  required
                />
              </div>

              <div className="form-group">
                <label>{selectedRole === "owner" ? "Official Phone Number *" : "WhatsApp Mobile Number *"}</label>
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
                  <label>Parent / Guardian Full Name *</label>
                  <input
                    type="text"
                    className="input"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="e.g. Rajesh Guardian"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Guardian Emergency Mobile *</label>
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
                <label>Property / Business Brand Name *</label>
                <input
                  type="text"
                  className="input"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Royal Student Housing & Hostels"
                  required
                />
              </div>
            )}

            <div className="flex-end mt-xl">
              <button className="btn btn-primary btn-lg" onClick={handleNextStep}>
                Next: {selectedRole === "owner" ? "Property Details" : "Campus Preferences"} →
              </button>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* STEP 2: CAMPUS OR PROPERTY PREFERENCES */}
        {/* ========================================== */}
        {step === 2 && (
          <div className="setup-step-body mt-xl animate-fade-in-up">
            {selectedRole === "student" ? (
              <>
                <h3 className="mb-md">2️⃣ Student Campus & Location Setup</h3>
                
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
                    <label>Gender Occupancy Preference</label>
                    <div className="flex gap-xs mt-xs">
                      <button
                        type="button"
                        className={`btn ${genderPref === "boys" ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => setGenderPref("boys")}
                      >
                        🧑 Boys Only
                      </button>
                      <button
                        type="button"
                        className={`btn ${genderPref === "girls" ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => setGenderPref("girls")}
                      >
                        👩 Girls Only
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
                <h3 className="mb-md">2️⃣ Property Location & Campus Proximity</h3>
                
                <div className="form-row">
                  <div className="form-group">
                    <label>Property Location City *</label>
                    <select className="input" value={targetCity} onChange={(e) => setTargetCity(e.target.value)}>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Pune">Pune</option>
                      <option value="Bangalore">Bangalore</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Kota">Kota</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Nearest Student College Campus *</label>
                    <input
                      type="text"
                      className="input"
                      value={nearbyCollege}
                      onChange={(e) => setNearbyCollege(e.target.value)}
                      placeholder="e.g. Symbiosis / St. Xavier's Campus"
                      list="college-options"
                    />
                  </div>
                </div>

                <div className="form-group mt-md">
                  <label>Total Rooms Capacity in Hostel / PG *</label>
                  <input
                    type="number"
                    className="input"
                    value={totalCapacity}
                    onChange={(e) => setTotalCapacity(Number(e.target.value))}
                    min={1}
                    max={500}
                  />
                </div>
              </>
            )}

            <div className="flex-between mt-xl">
              <button className="btn btn-secondary" onClick={() => setStep(1)}>
                ← Back
              </button>
              <button className="btn btn-primary btn-lg" onClick={handleNextStep}>
                Next: Identity Verification →
              </button>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* STEP 3: IDENTITY & PAYOUT CLEARANCE */}
        {/* ========================================== */}
        {step === 3 && (
          <div className="setup-step-body mt-xl animate-fade-in-up">
            <h3 className="mb-xs">3️⃣ {selectedRole === "owner" ? "Owner Identity & Rent Payout Setup" : "Student Security & Identity Clearance"}</h3>
            <p className="text-muted text-xs mb-lg">
              Saved ONCE to your profile so hostel room booking payment checkouts are 1-click easy and super fast!
            </p>

            <div className="form-row">
              <div className="form-group">
                <label>Government Identity Proof Type *</label>
                <select className="input" value={govtIdType} onChange={(e) => setGovtIdType(e.target.value)}>
                  <option value="Aadhaar Card">🪪 Aadhaar Card</option>
                  <option value="PAN Card">🪪 PAN Card</option>
                  <option value="Passport">🪪 Passport</option>
                  {selectedRole === "student" && <option value="College Student ID">🎓 College Student ID</option>}
                </select>
              </div>

              <div className="form-group">
                <label>Govt ID Document Number *</label>
                <input
                  type="text"
                  className="input"
                  value={govtIdNumber}
                  onChange={(e) => setGovtIdNumber(e.target.value)}
                  placeholder="e.g. 5847-9201-4829"
                  required
                />
              </div>
            </div>

            {selectedRole === "owner" && (
              <div className="form-group mt-md">
                <label>UPI ID for Direct Student Rent Settlements *</label>
                <input
                  type="text"
                  className="input"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. owner@upi"
                  required
                />
              </div>
            )}

            <div className="flex-between mt-xl">
              <button className="btn btn-secondary" onClick={() => setStep(2)}>
                ← Back
              </button>
              <button className="btn btn-primary btn-lg" onClick={handleCompleteSetup} disabled={loading}>
                {loading ? "Saving Setup..." : "Complete & Verify ✨"}
              </button>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* STEP 4: SUCCESS LAUNCH SCREEN */}
        {/* ========================================== */}
        {step === 4 && (
          <div className="setup-step-body text-center py-xl mt-md animate-fade-in-up">
            <div className="celebration-badge">🎉 SETUP COMPLETE!</div>
            <h2 className="font-display mt-md">Welcome Aboard, {name}!</h2>
            <p className="text-muted max-w-md mx-auto mt-xs">
              Your CampusStay profile is fully verified and ready. You are logged in as a{" "}
              <strong>{selectedRole === "owner" ? "Hostel Owner / Manager" : "Student Resident"}</strong>.
            </p>

            <div className="setup-summary-card card p-lg my-xl max-w-lg mx-auto">
              <div className="flex items-center gap-md">
                <span className="avatar-placeholder text-2xl font-bold">{name[0] || "👤"}</span>
                <div className="text-left">
                  <h4 className="m-0">{name}</h4>
                  <span className="badge badge-primary text-xs mt-xs">
                    {selectedRole === "owner" ? `🏢 Owner • ${businessName}` : `🎓 Student • ${targetCollege}`}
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
