import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PropertyCard from "../components/PropertyCard/PropertyCard";
import type { Property } from "../types";
import "./Landing.css";

const FEATURED_PROPERTIES: Property[] = [
  {
    id: "p1",
    ownerId: "o1",
    title: "St. Xavier's Student Residence",
    description: "Premium student hostel right opposite St. Xavier College campus. Includes 3 meals, high-speed WiFi, study rooms, and biometric security.",
    city: "Mumbai",
    address: "Fort, Mumbai - 400001 (Near St. Xavier's)",
    latitude: 18.9438,
    longitude: 72.8315,
    rent: 8500,
    deposit: 15000,
    available: true,
    gender: "both",
    amenities: ["WiFi", "AC", "3 Meals", "Laundry", "Gym", "Power Backup"],
    images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"],
    rating: 4.8,
    totalReviews: 42,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: "p2",
    ownerId: "o2",
    title: "Royal Girls Luxury PG",
    description: "Exclusive, safe girls hostel with 24/7 security warden, CCTV, attached bath, hot water, and healthy vegetarian food.",
    city: "Pune",
    address: "Viman Nagar, Pune (Near Symbiosis Campus)",
    latitude: 18.5679,
    longitude: 73.9143,
    rent: 7200,
    deposit: 10000,
    available: true,
    gender: "girls",
    amenities: ["WiFi", "Attached Bath", "Security Guard", "Veg Meals", "Housekeeping"],
    images: ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80"],
    rating: 4.9,
    totalReviews: 68,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: "p3",
    ownerId: "o3",
    title: "Campus Elite Boys Hostel",
    description: "Modern boys hostel with gaming room, rooftop lounge, high-speed fiber internet, and daily housekeeping.",
    city: "Bangalore",
    address: "Koramangala, Bangalore (Near Christ University)",
    latitude: 12.9352,
    longitude: 77.6245,
    rent: 9000,
    deposit: 18000,
    available: true,
    gender: "boys",
    amenities: ["WiFi", "AC", "Gaming Room", "Laundry", "Parking", "Biometric"],
    images: ["https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80"],
    rating: 4.7,
    totalReviews: 35,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("All");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingTargetUrl, setPendingTargetUrl] = useState("");

  const handleProtectedAction = (targetUrl: string) => {
    if (!user) {
      setPendingTargetUrl(targetUrl);
      setShowAuthModal(true);
    } else {
      navigate(targetUrl);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const url = `/explore?search=${encodeURIComponent(searchQuery)}&city=${selectedCity}`;
    handleProtectedAction(url);
  };

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-bg-glow" />
        <div className="container hero-container">
          <div className="hero-badge animate-fade-in-up">
            ✨ India's #1 Verified Student Accommodation Platform
          </div>
          <h1 className="hero-title animate-fade-in-up stagger-1">
            Find Your Ideal <span className="text-gradient">Student Home</span> Near Campus
          </h1>
          <p className="hero-subtitle animate-fade-in-up stagger-2">
            Discover 10,000+ verified hostels, PGs, and rooms around your college.
            Search, compare, visit, and book online in under 5 minutes.
          </p>

          {/* Search Box */}
          <form className="hero-search-box card-glass animate-fade-in-up stagger-3" onSubmit={handleSearch}>
            <div className="search-field">
              <span className="field-icon">🎓</span>
              <div className="field-inputs">
                <label>College or City</label>
                <input
                  type="text"
                  placeholder="e.g. St. Xavier's, Symbiosis, Pune"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="search-divider" />

            <div className="search-field">
              <span className="field-icon">📍</span>
              <div className="field-inputs">
                <label>City</label>
                <select value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)}>
                  <option value="All">All Cities</option>
                  <option value="Mumbai">Mumbai</option>
                  <option value="Pune">Pune</option>
                  <option value="Bangalore">Bangalore</option>
                  <option value="Delhi">Delhi / NCR</option>
                  <option value="Kota">Kota</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg search-submit-btn">
              <span>🔍 Search Accommodation</span>
            </button>
          </form>

          {/* Quick Stats */}
          <div className="hero-stats animate-fade-in-up stagger-4">
            <div className="stat-item">
              <span className="stat-number">10,000+</span>
              <span className="stat-label">Verified Hostels</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">50,000+</span>
              <span className="stat-label">Happy Students</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">250+</span>
              <span className="stat-label">College Campuses</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">4.9 ★</span>
              <span className="stat-label">Average Rating</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Section */}
      <section className="featured-section container">
        <div className="section-header flex-between">
          <div>
            <h2 className="text-2xl font-bold">Top Verified Hostels Near You</h2>
            <p className="text-muted">Hand-picked student accommodations with zero brokerage</p>
          </div>
          <button onClick={() => handleProtectedAction('/explore')} className="btn btn-secondary btn-sm">
            View All Hostels →
          </button>
        </div>

        <div className="grid grid-3 mt-lg">
          {FEATURED_PROPERTIES.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="features-section">
        <div className="container">
          <div className="text-center mb-xl">
            <h2 className="text-3xl font-bold">Why Students Choose <span className="text-gradient">CampusStay</span></h2>
            <p className="text-muted">Built ground-up to make student migration stress-free and safe</p>
          </div>

          <div className="grid grid-4">
            <div className="card feature-card">
              <span className="feature-icon">🛡️</span>
              <h3>100% Verified Listings</h3>
              <p>Every hostel physical address and owner identity is verified by our field agents.</p>
            </div>
            <div className="card feature-card">
              <span className="feature-icon">⚡</span>
              <h3>Book in 5 Minutes</h3>
              <p>Schedule visits online, pay security deposits, and receive instant invoices.</p>
            </div>
            <div className="card feature-card">
              <span className="feature-icon">💬</span>
              <h3>Direct Owner Chat</h3>
              <p>Chat directly with hostel owners without middleman brokers or hidden fees.</p>
            </div>
            <div className="card feature-card">
              <span className="feature-icon">📍</span>
              <h3>Campus Radius Search</h3>
              <p>Filter by walking distance to your exact college campus or department.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-it-works-section">
        <div className="container">
          <div className="text-center mb-xl">
            <h2 className="text-3xl font-bold">How <span className="text-gradient">It Works</span></h2>
            <p className="text-muted">Book your ideal student accommodation in 3 simple steps</p>
          </div>

          <div className="steps-grid">
            <div className="card step-card animate-fade-in-up stagger-1">
              <div className="step-number">1</div>
              <span className="step-icon">🔍</span>
              <h3>Search & Compare</h3>
              <p className="text-muted">Search by college name, city, or area. Compare rent, amenities, and reviews side-by-side.</p>
            </div>
            <div className="card step-card animate-fade-in-up stagger-2">
              <div className="step-number">2</div>
              <span className="step-icon">💬</span>
              <h3>Chat & Visit</h3>
              <p className="text-muted">Chat directly with the hostel owner on WhatsApp or in-app. Schedule a room visit instantly.</p>
            </div>
            <div className="card step-card animate-fade-in-up stagger-3">
              <div className="step-number">3</div>
              <span className="step-icon">🏠</span>
              <h3>Book & Move In</h3>
              <p className="text-muted">Pay security deposit online, get your digital resident pass, and move in the same day.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Student Testimonials */}
      <section className="testimonials-section">
        <div className="container">
          <div className="text-center mb-xl">
            <h2 className="text-3xl font-bold">What <span className="text-gradient">Students Say</span></h2>
            <p className="text-muted">Real reviews from verified CampusStay residents</p>
          </div>

          <div className="testimonials-grid">
            <div className="card testimonial-card animate-fade-in-up stagger-1">
              <p className="testimonial-quote">"Found my PG in Kota within 10 minutes! The owner chat feature saved me from 3 broker calls. Best platform for students."</p>
              <div className="testimonial-author">
                <div className="testimonial-avatar">AK</div>
                <div>
                  <div className="testimonial-name">Arjun Kumar</div>
                  <div className="testimonial-college">Allen Career Institute, Kota</div>
                </div>
              </div>
            </div>
            <div className="card testimonial-card animate-fade-in-up stagger-2">
              <p className="testimonial-quote">"As a girl student moving to Pune alone, safety was my #1 priority. CampusStay's verified listings gave me total peace of mind."</p>
              <div className="testimonial-author">
                <div className="testimonial-avatar">PS</div>
                <div>
                  <div className="testimonial-name">Priya Sharma</div>
                  <div className="testimonial-college">Symbiosis University, Pune</div>
                </div>
              </div>
            </div>
            <div className="card testimonial-card animate-fade-in-up stagger-3">
              <p className="testimonial-quote">"The digital resident pass and tax invoice feature is genius. My parents loved the transparency. Zero brokerage, zero hassle!"</p>
              <div className="testimonial-author">
                <div className="testimonial-avatar">RV</div>
                <div>
                  <div className="testimonial-name">Rohit Verma</div>
                  <div className="testimonial-college">Christ University, Bangalore</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container text-center">
          <h2 className="text-3xl font-bold mb-md">Ready to Find Your <span className="text-gradient">Perfect Hostel</span>?</h2>
          <p className="text-muted mb-xl" style={{ maxWidth: 500, margin: '0 auto var(--cs-space-xl)' }}>
            Join 50,000+ students who found their ideal accommodation through CampusStay.
          </p>
          <button onClick={() => handleProtectedAction('/explore')} className="btn btn-primary btn-lg" style={{ padding: '16px 40px', fontSize: '1.1rem' }}>
            🔍 Explore Hostels Now
          </button>
        </div>
      </section>

      {/* 🔒 AUTH / SIGN IN PROMPT MODAL */}
      {showAuthModal && (
        <div className="modal-overlay" onClick={() => setShowAuthModal(false)}>
          <div className="modal-content card text-center p-xl max-w-md animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <div className="auth-modal-icon mb-sm" style={{ fontSize: "3rem" }}>🔒</div>
            <h2 className="font-display">Sign In Required</h2>
            <p className="text-muted text-sm my-md">
              Please sign in or create your CampusStay account to search hostels, view room details, and contact owners directly.
            </p>

            <div className="flex flex-col gap-sm mt-lg" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <button
                className="btn btn-primary btn-lg w-full"
                onClick={() => {
                  setShowAuthModal(false);
                  navigate(`/login?redirect=${encodeURIComponent(pendingTargetUrl || "/explore")}`);
                }}
              >
                🔑 Sign In / Sign Up Now
              </button>

              <button
                className="btn btn-secondary w-full"
                onClick={() => {
                  setShowAuthModal(false);
                  if (pendingTargetUrl) navigate(pendingTargetUrl);
                }}
              >
                🌐 Continue as Guest
              </button>

              <button className="btn btn-ghost btn-sm mt-xs" onClick={() => setShowAuthModal(false)}>
                ✕ Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
