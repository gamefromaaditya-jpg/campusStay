import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";

import { useAuth } from "./context/AuthContext";
import { Navigate } from "react-router-dom";

// ── Route-based code splitting ──
const Home = lazy(() => import("./pages/Home"));
const Explore = lazy(() => import("./pages/Explore"));
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const PropertyDetail = lazy(() => import("./pages/PropertyDetail"));
const Bookings = lazy(() => import("./pages/Bookings"));
const Profile = lazy(() => import("./pages/Profile"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const OwnerHostels = lazy(() => import("./pages/OwnerHostels"));
const OwnerVerificationPage = lazy(() => import("./pages/OwnerVerificationPage"));
const WelcomeSetup = lazy(() => import("./pages/WelcomeSetup"));
const Favorites = lazy(() => import("./pages/Favorites"));
const WalletPage = lazy(() => import("./pages/WalletPage"));
const PaymentPage = lazy(() => import("./pages/PaymentPage"));
const InvoicePage = lazy(() => import("./pages/InvoicePage"));
const MyHostel = lazy(() => import("./pages/MyHostel"));
const SupportPage = lazy(() => import("./pages/SupportPage"));

// ── Loading fallback ──
function PageLoader() {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "60vh",
      color: "var(--text-secondary, #888)",
      fontSize: "1rem",
    }}>
      <div style={{ textAlign: "center" }}>
        <div className="spinner" style={{
          width: 36,
          height: 36,
          border: "3px solid rgba(99,102,241,0.2)",
          borderTopColor: "#6366f1",
          borderRadius: "50%",
          animation: "spin 0.8s linear infinite",
          margin: "0 auto 12px",
        }} />
        Loading...
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (user) return <Navigate to="/explore" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <Router>
          <div className="app-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Navbar />
            <main style={{ flex: 1 }}>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<PublicOnlyRoute><Home /></PublicOnlyRoute>} />
                  <Route path="/explore" element={<Explore />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
                  <Route path="/wallet" element={<ProtectedRoute><WalletPage /></ProtectedRoute>} />
                  <Route path="/my-hostel" element={<ProtectedRoute><MyHostel /></ProtectedRoute>} />
                  <Route path="/payment" element={<ProtectedRoute><PaymentPage /></ProtectedRoute>} />
                  <Route path="/invoice/:id" element={<ProtectedRoute><InvoicePage /></ProtectedRoute>} />
                  <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
                  <Route path="/welcome" element={<ProtectedRoute><WelcomeSetup /></ProtectedRoute>} />
                  <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                  <Route path="/property/:id" element={<PropertyDetail />} />
                  <Route path="/bookings" element={<ProtectedRoute><Bookings /></ProtectedRoute>} />
                  <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                  <Route path="/admin" element={<ProtectedRoute><AdminPanel /></ProtectedRoute>} />
                  <Route path="/my-hostels" element={<ProtectedRoute><OwnerHostels /></ProtectedRoute>} />
                  <Route path="/owner-verification" element={<ProtectedRoute><OwnerVerificationPage /></ProtectedRoute>} />
                  <Route path="*" element={<Explore />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
  );
}
