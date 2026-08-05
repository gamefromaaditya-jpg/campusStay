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
      {/* HERO SECTION */}
      <section className="hero-section">
        <div className="hero-backdrop" />
        <div className="container hero-content text-center py-2xl">
          <span className="hero-badge badge badge-primary mb-md">
            ✨ India's #1 Zero Brokerage Student Accommodation Network
          </span>
          <h1 className="hero-title font-display text-4xl mb-md">
            Find & Book Your Ideal Student <br />
            <span className="hero-highlight text-primary">Hostel & PG Near Campus</span>
          </h1>
          <p className="hero-subtitle text-muted max-w-2xl mx-auto mb-xl">
            Verified student residences opposite top universities in Mumbai, Pune, Delhi, Bangalore & Kota. 
            Zero brokerage, verified owners, biometric security & 3 meals included.
          </p>

          {/* QUICK SEARCH BAR */}
          <div className="hero-search-container card card-glass p-lg max-w-4xl mx-auto">
            <form onSubmit={handleSearchSubmit} className="grid grid-4 gap-md items-end">
              <div className="search-field text-left">
                <label className="text-xs font-bold text-muted block mb-xs">📍 Select City</label>
                <select value={searchCity} onChange={(e) => setSearchCity(e.target.value)} className="input w-full">
                  <option value="Mumbai">Mumbai</option>
                  <option value="Pune">Pune</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Bangalore">Bangalore</option>
                  <option value="Kota">Kota</option>
                  <option value="Hyderabad">Hyderabad</option>
                </select>
              </div>

              <div className="search-field text-left">
                <label className="text-xs font-bold text-muted block mb-xs">🎓 Near College Campus</label>
                <input
                  type="text"
                  placeholder="e.g. St. Xavier's / SPIT / Symbiosis"
                  value={selectedCollege}
                  onChange={(e) => setSelectedCollege(e.target.value)}
                  className="input w-full"
                  list="home-college-list"
                />
                <datalist id="home-college-list">
                  {colleges.map((c) => (
                    <option key={c.id || c.name} value={c.name}>
                      {c.city ? `${c.name} (${c.city})` : c.name}
                    </option>
                  ))}
                </datalist>
              </div>

              <div className="search-field text-left">
                <label className="text-xs font-bold text-muted block mb-xs">👫 Occupancy</label>
                <select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)} className="input w-full">
                  <option value="all">Any / Both</option>
                  <option value="boys">🧑 Boys Only</option>
                  <option value="girls">👩 Girls Only</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary btn-lg w-full">
                🔍 Find Hostels
              </button>
            </form>
          </div>

          {/* QUICK POPULAR COLLEGES BADGES */}
          <div className="popular-colleges-row mt-lg flex items-center justify-center gap-xs flex-wrap">
            <span className="text-xs text-muted">Popular Campuses:</span>
            {["St. Xavier's Mumbai", "SPIT Mumbai", "Symbiosis Pune", "DU North Campus", "IIT Bombay", "Christ Bangalore"].map((cName) => (
              <button
                key={cName}
                type="button"
                className="chip chip-hover text-xs"
                onClick={() => navigate(`/explore?search=${encodeURIComponent(cName)}`)}
              >
                🎓 {cName}
              </button>
            ))}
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

      {/* FEATURED HOSTELS & PGS */}
      <section className="container py-2xl">
        <div className="flex-between mb-xl">
          <div>
            <span className="badge badge-success mb-xs">🔥 HANDPICKED STAY DEALS</span>
            <h2>Top Verified Student Residences</h2>
            <p className="text-muted text-sm">Explore top-rated student hostels near prime college campuses.</p>
          </div>
          <Link to="/explore" className="btn btn-secondary btn-sm">
            View All Hostels →
          </Link>
        </div>

        <div className="grid grid-3 gap-xl">
          {featuredHostels.map((hostel) => (
            <PropertyCard key={hostel.id} property={hostel} />
          ))}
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

      {/* CALL TO ACTION STRIP */}
      <section className="cta-banner py-2xl text-center">
        <div className="container max-w-2xl card card-glass p-2xl mx-auto">
          <span className="icon-large mb-md block">🏢</span>
          <h2>Are You a Hostel / PG Owner?</h2>
          <p className="text-muted text-sm mb-lg">
            List your hostel on CampusStay and connect directly with thousands of verified college students without paying brokerage commissions.
          </p>
          <div className="flex justify-center gap-md flex-wrap">
            <Link to="/login" className="btn btn-primary btn-lg">
              ➕ List Your Hostel Now
            </Link>
            <Link to="/explore" className="btn btn-secondary btn-lg">
              🔍 Explore All Hostels
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
