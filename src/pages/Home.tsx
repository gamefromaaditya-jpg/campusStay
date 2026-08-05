import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getVerifiedHostelsForStudents, type HostelData } from "../services/hostel";
import { getAllColleges, type College } from "../services/college";
import PropertyCard from "../components/PropertyCard/PropertyCard";
import type { Property } from "../types";
import "./Home.css";

export default function Home() {
  const navigate = useNavigate();
  const [colleges, setColleges] = useState<College[]>([]);
  const [featuredHostels, setFeaturedHostels] = useState<Property[]>([]);
  const [searchCity, setSearchCity] = useState("Mumbai");
  const [selectedCollege, setSelectedCollege] = useState("");
  const [genderFilter, setGenderFilter] = useState("all");

  useEffect(() => {
    Promise.all([getVerifiedHostelsForStudents(), getAllColleges()]).then(([hostelData, collegeData]) => {
      setColleges(collegeData || []);
      
      const formatted: Property[] = (hostelData || []).slice(0, 6).map((h: HostelData) => ({
        id: h.id!,
        ownerId: h.ownerId,
        ownerName: h.ownerName,
        ownerPhone: h.ownerPhone,
        ownerWhatsApp: h.ownerWhatsApp,
        collegeNearby: h.collegeNearby,
        distanceToCollege: h.distanceToCollege,
        type: h.type,
        inTime: h.inTime,
        title: h.title,
        description: h.description,
        city: h.city,
        address: h.address,
        latitude: h.latitude || 19.076,
        longitude: h.longitude || 72.8777,
        rent: h.rent,
        deposit: h.deposit,
        available: h.available,
        verified: h.verified,
        rating: h.rating || 4.8,
        totalReviews: h.totalReviews || 12,
        gender: h.gender,
        amenities: h.amenities || ["WiFi", "AC", "3 Meals", "Security"],
        images: h.images?.length ? h.images : ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"],
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      setFeaturedHostels(formatted);
    });
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCity) params.set("city", searchCity);
    if (selectedCollege) params.set("college", selectedCollege);
    if (genderFilter !== "all") params.set("gender", genderFilter);
    navigate(`/explore?${params.toString()}`);
  };

  return (
    <div className="home-page">
      {/* 🚀 PREMIUM HERO SECTION */}
      <section className="hero-section text-center">
        <div className="hero-glow-orb hero-glow-1" />
        <div className="hero-glow-orb hero-glow-2" />
        
        <div className="container hero-content py-3xl relative z-10">
          <div className="hero-top-tag animate-fade-in-down mb-md inline-flex items-center gap-xs px-md py-xs rounded-full border border-primary-alpha bg-primary-alpha text-primary text-xs font-semibold">
            <span className="sparkle-icon">✨</span> Zero Brokerage Student Stay Marketplace
          </div>

          <h1 className="hero-title font-display text-5xl mb-lg leading-tight">
            Find Your Campus Residence <br />
            <span className="hero-highlight">Safe, Verified & Broker Free</span>
          </h1>

          <p className="hero-subtitle text-muted max-w-2xl mx-auto mb-2xl text-lg">
            Discover student hostels & PGs within walking distance of top universities. 
            Verified owners, biometric security clearance, 3 meals daily & digital resident pass.
          </p>

          <div className="hero-cta-wrapper flex items-center justify-center gap-md mb-2xl flex-wrap">
            <Link to="/login" className="btn btn-primary btn-lg glow-btn shadow-lg px-xl py-md text-md">
              🚀 Sign In to Explore Hostels
            </Link>
            <Link to="/login" className="btn btn-secondary btn-lg px-xl py-md text-md">
              🔑 Create Student Account
            </Link>
          </div>

          {/* DYNAMIC CAMPUS EXPLORER PILLS */}
          <div className="hero-colleges-row flex flex-col items-center justify-center gap-sm max-w-4xl mx-auto p-lg card card-glass rounded-xl border border-border">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">🎓 Explore Hostels by Popular University:</span>
            <div className="flex items-center justify-center gap-xs flex-wrap">
              {colleges.slice(0, 8).map((c) => (
                <button
                  key={c.id || c.name}
                  type="button"
                  className="chip chip-hover text-xs py-xs px-md"
                  onClick={() => navigate(`/login`)}
                >
                  📍 {c.name} {c.city ? `(${c.city})` : ''}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM METRICS COUNTER */}
      <section className="stats-strip border-y py-lg bg-surface">
        <div className="container grid grid-4 text-center">
          <div className="stat-box">
            <h2 className="stat-number text-primary">500+</h2>
            <p className="text-xs text-muted">Verified Hostels & PGs</p>
          </div>
          <div className="stat-box">
            <h2 className="stat-number text-primary">100%</h2>
            <p className="text-xs text-muted">Zero Brokerage Guarantee</p>
          </div>
          <div className="stat-box">
            <h2 className="stat-number text-primary">25,000+</h2>
            <p className="text-xs text-muted">Happy Student Residents</p>
          </div>
          <div className="stat-box">
            <h2 className="stat-number text-primary">50+</h2>
            <p className="text-xs text-muted">College & University Hubs</p>
          </div>
        </div>
      </section>

      {/* WHY CAMPUSSTAY FEATURES */}
      <section className="features-section py-2xl bg-surface">
        <div className="container">
          <div className="text-center max-w-xl mx-auto mb-2xl">
            <span className="badge badge-primary mb-xs">🛡️ TRUST & SAFETY FIRST</span>
            <h2>Why 25,000+ Students Choose CampusStay</h2>
            <p className="text-muted text-sm">Built specifically for college students seeking safe, comfortable, and affordable living.</p>
          </div>

          <div className="grid grid-3 gap-xl">
            <div className="card p-xl feature-card card-glass text-center">
              <span className="feature-icon text-3xl mb-md block">⚡</span>
              <h3>Zero Brokerage Always</h3>
              <p className="text-muted text-sm mt-xs">
                No middleman brokers or hidden fees. Connect directly with verified hostel owners and pay official room rent.
              </p>
            </div>

            <div className="card p-xl feature-card card-glass text-center">
              <span className="feature-icon text-3xl mb-md block">🛡️</span>
              <h3>Physical KYC & Biometric Security</h3>
              <p className="text-muted text-sm mt-xs">
                Every owner undergoes mandatory Aadhaar/PAN Govt ID clearance with 24/7 CCTV surveillance and warden security.
              </p>
            </div>

            <div className="card p-xl feature-card card-glass text-center">
              <span className="feature-icon text-3xl mb-md block">🍱</span>
              <h3>3 Meals & Home Style Mess</h3>
              <p className="text-muted text-sm mt-xs">
                Nutritious breakfast, lunch, and dinner included in your monthly stay fee with daily housekeeping and laundry.
              </p>
            </div>

            <div className="card p-xl feature-card card-glass text-center">
              <span className="feature-icon text-3xl mb-md block">🚶</span>
              <h3>Walking Proximity to College</h3>
              <p className="text-muted text-sm mt-xs">
                All hostelled properties are mapped strictly within 100m to 1km walking distance of top colleges and institutes.
              </p>
            </div>

            <div className="card p-xl feature-card card-glass text-center">
              <span className="feature-icon text-3xl mb-md block">💳</span>
              <h3>Instant 1-Click Wallet Checkout</h3>
              <p className="text-muted text-sm mt-xs">
                Book your room instantly via UPI, Cards, or CampusStay Wallet with digital tax receipts and instant refund protection.
              </p>
            </div>

            <div className="card p-xl feature-card card-glass text-center">
              <span className="feature-icon text-3xl mb-md block">📱</span>
              <h3>Digital Access Pass & Support</h3>
              <p className="text-muted text-sm mt-xs">
                Get a digital resident entry pass on your phone with 1-click room cleaning & plumbing repair service requests.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STUDENT TESTIMONIALS */}
      <section className="container py-2xl">
        <div className="text-center max-w-lg mx-auto mb-xl">
          <span className="badge badge-success mb-xs">⭐ STUDENT REVIEWS</span>
          <h2>Loved by College Students Across India</h2>
        </div>

        <div className="grid grid-3 gap-lg">
          <div className="card p-xl card-glass">
            <div className="flex items-center gap-md mb-md">
              <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80" alt="" className="avatar avatar-lg" />
              <div>
                <strong>Aaditya Sharma</strong>
                <p className="text-xs text-tertiary">SPIT Mumbai • B.Tech Student</p>
              </div>
            </div>
            <p className="text-sm text-muted">
              "CampusStay made finding a hostel near SPIT Andheri super easy! Booked St. Xavier's Residence without any broker hassle."
            </p>
            <div className="mt-md text-warning">⭐⭐⭐⭐⭐</div>
          </div>

          <div className="card p-xl card-glass">
            <div className="flex items-center gap-md mb-md">
              <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80" alt="" className="avatar avatar-lg" />
              <div>
                <strong>Ananya Deshmukh</strong>
                <p className="text-xs text-tertiary">Symbiosis Pune • MBA Student</p>
              </div>
            </div>
            <p className="text-sm text-muted">
              "The digital resident pass and 24/7 security warden features are amazing. My parents were super relieved about the safety!"
            </p>
            <div className="mt-md text-warning">⭐⭐⭐⭐⭐</div>
          </div>

          <div className="card p-xl card-glass">
            <div className="flex items-center gap-md mb-md">
              <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80" alt="" className="avatar avatar-lg" />
              <div>
                <strong>Rohan Gupta</strong>
                <p className="text-xs text-tertiary">IIT Bombay • M.Tech Scholar</p>
              </div>
            </div>
            <p className="text-sm text-muted">
              "100% genuine zero brokerage. Walked 3 minutes to campus every day. The room cleaning service button works like magic."
            </p>
            <div className="mt-md text-warning">⭐⭐⭐⭐⭐</div>
          </div>
        </div>
      </section>
    </div>
  );
}
