import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Navbar from "./components/Navbar/Navbar";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import PropertyDetail from "./pages/PropertyDetail";
import Bookings from "./pages/Bookings";
import Profile from "./pages/Profile";
import AdminPanel from "./pages/AdminPanel";
import OwnerHostels from "./pages/OwnerHostels";
import OwnerVerificationPage from "./pages/OwnerVerificationPage";
import WelcomeSetup from "./pages/WelcomeSetup";

import Favorites from "./pages/Favorites";
import WalletPage from "./pages/WalletPage";
import PaymentPage from "./pages/PaymentPage";
import InvoicePage from "./pages/InvoicePage";
import MyHostel from "./pages/MyHostel";
import SupportPage from "./pages/SupportPage";
import Footer from "./components/Footer/Footer";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <Router>
          <div className="app-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Navbar />
            <main style={{ flex: 1 }}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/explore" element={<Explore />} />
                <Route path="/support" element={<SupportPage />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/wallet" element={<WalletPage />} />
                <Route path="/my-hostel" element={<MyHostel />} />
                <Route path="/payment" element={<PaymentPage />} />
                <Route path="/invoice/:id" element={<InvoicePage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/welcome" element={<WelcomeSetup />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/property/:id" element={<PropertyDetail />} />
                <Route path="/bookings" element={<Bookings />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/my-hostels" element={<OwnerHostels />} />
                <Route path="/owner-verification" element={<OwnerVerificationPage />} />
                <Route path="*" element={<Explore />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
  );
}
