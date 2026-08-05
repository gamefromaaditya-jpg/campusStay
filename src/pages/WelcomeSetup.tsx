import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateProfile } from "firebase/auth";
import { auth, db } from "../config/firebase";
import { doc, setDoc } from "firebase/firestore";
import { getAllColleges, type College } from "../services/college";
import "./WelcomeSetup.css";

export default function WelcomeSetup() {
  const { user, role: currentRole } = useAuth();
  const navigate = useNavigate();

  // Role Selection
  const [selectedRole, setSelectedRole] = useState<"student" | "owner">(currentRole === "owner" ? "owner" : "student");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [collegesList, setCollegesList] = useState<College[]>([]);

  // Common Profile Fields
  const [name, setName] = useState(user?.displayName || "");
  const [phone, setPhone] = useState(localStorage.getItem("student_phone") || user?.phoneNumber || "");

  // 🎓 Student-Specific Fields
  const [targetCity, setTargetCity] = useState("Mumbai");
  const [targetCollege, setTargetCollege] = useState(localStorage.getItem("student_college") || "St. Xavier's College, Mumbai");
  const [budget, setBudget] = useState(10000);
  const [genderPref, setGenderPref] = useState<"boys" | "girls" | "both">("boys");
  const [guardianName, setGuardianName] = useState(localStorage.getItem("student_guardian_name") || "");
  const [guardianPhone, setGuardianPhone] = useState(localStorage.getItem("student_guardian_phone") || "");

  // 🏢 Owner-Specific Fields
  const [businessName, setBusinessName] = useState("Deshmukh Student Living");
  const [nearbyCollege, setNearbyCollege] = useState("St. Xavier's College, Mumbai");
  const [totalCapacity, setTotalCapacity] = useState(25);
  const [upiId, setUpiId] = useState("owner@upi");

  useEffect(() => {
    if (localStorage.getItem("onboarding_complete") === "true") {
      if (currentRole === "owner" || localStorage.getItem("user_role") === "owner") {
        navigate("/dashboard");
      } else {
        navigate("/explore");
      }
      return;
    }
    getAllColleges().then((cols) => setCollegesList(cols || []));
  }, [currentRole, navigate]);

  const handleNextStep = () => {
    if (step === 1) {
      if (!name.trim()) {
        alert("Please enter your full name to proceed.");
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
      if (auth.currentUser && name.trim()) {
        await updateProfile(auth.currentUser, {
          displayName: name,
        });
      }

      // Save complete details locally
      localStorage.setItem("user_role", selectedRole);
      localStorage.setItem("student_phone", phone);

      const profilePayload: Record<string, unknown> = {
        displayName: name,
        phone,
        role: selectedRole,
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
        profilePayload.totalCapacity = totalCapacity;
        profilePayload.upiId = upiId;
        profilePayload.city = targetCity;
      }

      if (user?.uid) {
        await setDoc(doc(db, "users", user.uid), profilePayload, { merge: true });
      }

      localStorage.setItem("onboarding_complete", "true");
      setStep(3);
    } catch {
      alert("Failed to save profile settings.");
    } finally {
      setLoading(false);
    }
  };

  const handleSkipSetup = () => {
    localStorage.setItem("onboarding_complete", "true");
    handleFinish();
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
              ? "Set up your verified business profile & property management details."
              : "Set up your verified profile and campus preferences for smooth room bookings."}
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

          {/* 3-Step Streamlined Progress Indicator Bar */}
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
              <span>Ready!</span>
            </div>
          </div>
        </div>

        {/* STEP 1: IDENTITY & CONTACT DETAILS */}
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

            <div className="flex-between mt-xl">
              <button type="button" className="btn btn-ghost text-muted" onClick={handleSkipSetup}>
                ⏩ Skip for Now
              </button>
              <button className="btn btn-primary btn-lg" onClick={handleNextStep}>
                Next: {selectedRole === "owner" ? "Property Details" : "Campus Preferences"} →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CAMPUS OR PROPERTY PREFERENCES */}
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

                <div className="form-row mt-md">
                  <div className="form-group">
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
              <div className="flex gap-xs">
                <button type="button" className="btn btn-ghost text-muted" onClick={handleSkipSetup}>
                  ⏩ Skip for Now
                </button>
                <button className="btn btn-primary btn-lg" onClick={handleCompleteSetup} disabled={loading}>
                  {loading ? "Saving Setup..." : "Complete & Finish ✨"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS LAUNCH SCREEN */}
        {step === 3 && (
          <div className="setup-step-body text-center py-xl mt-md animate-fade-in-up">
            <div className="celebration-badge">🎉 SETUP COMPLETE!</div>
            <h2 className="font-display mt-md">Welcome Aboard, {name}!</h2>
            <p className="text-muted max-w-md mx-auto mt-xs">
              Your CampusStay profile is configured and ready. You are logged in as a{" "}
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
