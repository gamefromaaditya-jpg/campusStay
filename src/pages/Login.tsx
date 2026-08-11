import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithGoogle, signInWithEmail, signUpWithEmail } from "../services/auth";
import { doc, getDoc } from "firebase/firestore";
import { db, auth } from "../config/firebase";
import type { UserRole } from "../types";
import "./Login.css";

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  // Check Firestore for onboarding status and navigate accordingly
  const navigateAfterAuth = async (uid: string, isNewUser: boolean = false) => {
    // Check admin custom claim (with force refresh for newly assigned claim)
    try {
      if (auth.currentUser) {
        const tokenResult = await auth.currentUser.getIdTokenResult(true);
        if (tokenResult.claims.admin === true) {
          navigate("/admin");
          return;
        }
      }
    } catch {}

    // New signup → always go to welcome
    if (isNewUser) {
      navigate("/welcome");
      return;
    }

    // Returning user → check Firestore onboardingComplete
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (snap.exists() && snap.data().onboardingComplete === true) {
        const userRole = snap.data().role || "student";
        localStorage.setItem("onboarding_complete", "true");
        navigate(userRole === "owner" ? "/dashboard" : "/explore");
        return;
      }
    } catch {}

    // Fallback: check localStorage
    if (localStorage.getItem("onboarding_complete") === "true") {
      const storedRole = localStorage.getItem("user_role") || role;
      navigate(storedRole === "owner" ? "/dashboard" : "/explore");
      return;
    }

    // No onboarding record → show welcome
    navigate("/welcome");
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError("");
      const userObj = await signInWithGoogle();
      await navigateAfterAuth(userObj.uid, false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to sign in with Google");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");
      if (isSignUp) {
        const userObj = await signUpWithEmail(email, password, name, role, phone, businessName);
        await navigateAfterAuth(userObj.uid, true);
      } else {
        const userObj = await signInWithEmail(email, password);
        await navigateAfterAuth(userObj.uid, false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page container">
      <div className="card login-card card-glass animate-fade-in-up">
        <div className="login-header">
          <span className="login-brand-icon">🏡</span>
          <h2>{isSignUp ? "Create CampusStay Account" : "Welcome Back"}</h2>
          <p className="text-muted">
            {isSignUp
              ? "Join as a student or hostel owner"
              : "Sign in to access your bookings and saved hostels"}
          </p>
        </div>

        {error && <div className="badge badge-error error-banner">{error}</div>}

        <button className="btn btn-secondary google-btn" onClick={handleGoogleSignIn} disabled={loading}>
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="20" />
          <span>Continue with Google</span>
        </button>

        <div className="divider-text">or sign in with email</div>

        <form onSubmit={handleSubmit} className="login-form">
          {isSignUp && (
            <div className="form-group">
              <label>I am a</label>
              <div className="role-selector">
                <button
                  type="button"
                  className={`role-card ${role === "student" ? "active" : ""}`}
                  onClick={() => setRole("student")}
                >
                  <span className="role-emoji">🎓</span>
                  <strong>Student</strong>
                  <span className="role-desc">Find & book hostels</span>
                </button>
                <button
                  type="button"
                  className={`role-card ${role === "owner" ? "active" : ""}`}
                  onClick={() => setRole("owner")}
                >
                  <span className="role-emoji">🏢</span>
                  <strong>Hostel Owner</strong>
                  <span className="role-desc">List & manage hostels</span>
                </button>
              </div>
            </div>
          )}

          {isSignUp && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                className="input"
                placeholder={role === "owner" ? "e.g. Rajesh Kumar" : "e.g. Rahul Sharma"}
                value={name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
                required
              />
            </div>
          )}

          {/* Owner-specific fields */}
          {isSignUp && role === "owner" && (
            <>
              <div className="form-group">
                <label>Business / Hostel Name</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Royal Student Hostels"
                  value={businessName}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBusinessName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  className="input"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              className="input"
              placeholder=""
              value={email}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                required
              />
              <span
                className="eye-icon"
                onClick={() => setShowPassword(!showPassword)}
                role="button"
                tabIndex={0}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{ color: showPassword ? "#007BFF" : undefined }}
              >
                &#128065;
              </span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
            {loading
              ? "Processing..."
              : isSignUp
                ? role === "owner"
                  ? "Register as Hostel Owner"
                  : "Create Student Account"
                : "Sign In"}
          </button>

          {isSignUp && role === "owner" && (
            <p className="owner-note text-sm text-muted">
              ℹ️ After registration, you can add your hostels. Admin will verify your listings before they appear to students.
            </p>
          )}
        </form>

        <div className="login-footer">
          <button className="btn-ghost text-sm" onClick={() => setIsSignUp(!isSignUp)}>
            {isSignUp ? "Already have an account? Sign In" : "Don't have an account? Register"}
          </button>
        </div>
      </div>
    </div>
  );
}
