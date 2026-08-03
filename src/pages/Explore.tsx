import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import PropertyCard from "../components/PropertyCard/PropertyCard";
import CompareModal from "../components/CompareModal/CompareModal";
import type { Property } from "../types";
import { getVerifiedHostelsForStudents, type HostelData } from "../services/hostel";
import { getAllColleges, type College } from "../services/college";
import "./Explore.css";

const MOCK_EXPLORE_PROPERTIES: Property[] = [
  {
    id: "p1", ownerId: "o1", title: "St. Xavier's Student Residence",
    description: "Premium hostel near Fort campus", city: "Mumbai", address: "Fort, Mumbai",
    latitude: 18.9438, longitude: 72.8315, rent: 8500, deposit: 15000, available: true, verified: true,
    gender: "both", amenities: ["WiFi", "AC", "3 Meals", "Laundry"], images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"],
    rating: 4.8, totalReviews: 42, createdAt: new Date(), updatedAt: new Date()
  },
  {
    id: "p2", ownerId: "o2", title: "Royal Girls Luxury PG",
    description: "Safe girls hostel with 24/7 security", city: "Pune", address: "Viman Nagar, Pune",
    latitude: 18.5679, longitude: 73.9143, rent: 7200, deposit: 10000, available: true, verified: true,
    gender: "girls", amenities: ["WiFi", "Attached Bath", "Security", "Veg Meals"], images: ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80"],
    rating: 4.9, totalReviews: 68, createdAt: new Date(), updatedAt: new Date()
  },
  {
    id: "p3", ownerId: "o3", title: "Campus Elite Boys Hostel",
    description: "Modern boys hostel near Christ University", city: "Bangalore", address: "Koramangala, Bangalore",
    latitude: 12.9352, longitude: 77.6245, rent: 9000, deposit: 18000, available: true, verified: true,
    gender: "boys", amenities: ["WiFi", "AC", "Gaming Room", "Laundry"], images: ["https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80"],
    rating: 4.7, totalReviews: 35, createdAt: new Date(), updatedAt: new Date()
  },
  {
    id: "p4", ownerId: "o4", title: "Greenwood Student Housing",
    description: "Budget friendly student room sharing", city: "Delhi", address: "North Campus, Delhi",
    latitude: 28.6890, longitude: 77.2100, rent: 5500, deposit: 8000, available: true, verified: true,
    gender: "both", amenities: ["WiFi", "Library", "Mess"], images: ["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80"],
    rating: 4.4, totalReviews: 19, createdAt: new Date(), updatedAt: new Date()
  }
];

export default function Explore() {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const initialCity = searchParams.get("city") || "All";

  const [properties, setProperties] = useState<Property[]>(MOCK_EXPLORE_PROPERTIES);
  const [collegesList, setCollegesList] = useState<College[]>([]);
  const [search, setSearch] = useState(initialSearch);
  const [city, setCity] = useState(initialCity);
  const [collegeFilter, setCollegeFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [maxPrice, setMaxPrice] = useState(25000);
  const [selectedAmenity, setSelectedAmenity] = useState<string[]>([]);
  const [visibleCount, setVisibleCount] = useState(20);
  const [loading, setLoading] = useState(false);

  // Side-by-side Hostel Comparison State
  const [comparedProperties, setComparedProperties] = useState<Property[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  useEffect(() => {
    loadLiveHostels();
  }, []);

  async function loadLiveHostels(forceRefresh = false) {
    setLoading(true);
    const [liveDocs, cols] = await Promise.all([
      getVerifiedHostelsForStudents(forceRefresh),
      getAllColleges(),
    ]);
    setCollegesList(cols || []);
    if (liveDocs.length > 0) {
      const formatted: Property[] = liveDocs.map((h: HostelData) => ({
        id: h.id!,
        ownerId: h.ownerId,
        ownerName: h.ownerName,
        ownerPhone: h.ownerPhone,
        ownerWhatsApp: h.ownerWhatsApp,
        collegeNearby: h.collegeNearby,
        distanceToCollege: h.distanceToCollege,
        type: h.type,
        inTime: h.inTime,
        rules: h.rules,
        title: h.title,
        description: h.description,
        city: h.city,
        address: h.address,
        latitude: h.latitude || 0,
        longitude: h.longitude || 0,
        rent: h.rent,
        deposit: h.deposit,
        available: h.available,
        verified: h.verified,
        gender: h.gender,
        amenities: h.amenities || [],
        images: h.images?.length ? h.images : ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"],
        rating: h.rating || 4.5,
        totalReviews: h.totalReviews || 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      setProperties([...formatted, ...MOCK_EXPLORE_PROPERTIES]);
    }
    setLoading(false);
  }

  const toggleAmenity = (a: string) => {
    setSelectedAmenity(prev =>
      prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]
    );
  };

  const handleCompareToggle = (p: Property) => {
    setComparedProperties((prev) => {
      const exists = prev.find((x) => x.id === p.id);
      if (exists) {
        return prev.filter((x) => x.id !== p.id);
      }
      if (prev.length >= 4) {
        alert("You can compare up to 4 hostels at a time.");
        return prev;
      }
      return [...prev, p];
    });
  };

  const filtered = properties.filter(p => {
    if (city !== "All" && p.city.toLowerCase() !== city.toLowerCase()) return false;
    if (genderFilter !== "all" && p.gender !== genderFilter && p.gender !== "both") return false;
    if (p.rent > maxPrice) return false;
    
    // College Filter
    if (collegeFilter !== "all") {
      const q = collegeFilter.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchAddr = p.address.toLowerCase().includes(q);
      const matchCol = (p as any).collegeNearby?.toLowerCase().includes(q);
      if (!matchTitle && !matchAddr && !matchCol) return false;
    }

    // Search Keyword Bar (Matches College, City, Address, Title)
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchCity = p.city.toLowerCase().includes(q);
      const matchAddr = p.address.toLowerCase().includes(q);
      const matchCol = (p as any).collegeNearby?.toLowerCase().includes(q);
      if (!matchTitle && !matchCity && !matchAddr && !matchCol) return false;
    }

    if (selectedAmenity.length > 0 && !selectedAmenity.every(a => p.amenities.includes(a))) return false;
    return true;
  });

  // ⚡ 20-Item Lazy Loading Slice (Prevents memory bloat & saves Firestore reads)
  const displayedProperties = filtered.slice(0, visibleCount);

  const [showFilters, setShowFilters] = useState(false);

  const resetFilters = () => {
    setSearch("");
    setCity("All");
    setCollegeFilter("all");
    setGenderFilter("all");
    setMaxPrice(25000);
    setSelectedAmenity([]);
  };

  const activeFilterCount =
    (genderFilter !== "all" ? 1 : 0) +
    (maxPrice < 25000 ? 1 : 0) +
    selectedAmenity.length;

  return (
    <div className="explore-page container">
      {/* Top Header */}
      <div className="explore-header mb-md">
        <h1>Find Hostels & PGs Near Campus</h1>
        <p className="text-muted">Showing {filtered.length} verified accommodations live for students</p>
      </div>

      {/* 🔍 STANDALONE TOP SEARCH BAR (Separate from Filters) */}
      <div className="card search-bar-standalone card-glass p-md mb-lg">
        <div className="standalone-search-grid">
          {/* Keyword & College Search (Uiverse.io Modern Gradient Search Bar) */}
          <div className="InputContainer search-input-wrapper">
            <input
              placeholder="Search by College Name, Street or Hostel..."
              id="input"
              className="input"
              name="text"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* City Selection Dropdown */}
          <div className="search-select-wrapper">
            <span className="select-icon-prefix">📍</span>
            <select className="input search-select" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="All">All Cities</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Pune">Pune</option>
              <option value="Bangalore">Bangalore</option>
              <option value="Delhi">Delhi</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Kota">Kota</option>
            </select>
          </div>

          {/* College Quick Dropdown */}
          <div className="search-select-wrapper">
            <span className="select-icon-prefix">🏫</span>
            <select className="input search-select" value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)}>
              <option value="all">All College Campuses</option>
              {collegesList.map((c) => (
                <option key={c.id || c.name} value={c.name}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>

          {/* Toggle Collapsible Filters Button */}
          <button
            type="button"
            className={`btn ${showFilters ? "btn-primary" : "btn-secondary"} toggle-filters-btn`}
            onClick={() => setShowFilters(!showFilters)}
          >
            🎛️ Filters {activeFilterCount > 0 && <span className="filter-count-badge">{activeFilterCount}</span>}
          </button>

          {/* 🧹 Clear All Filters Option */}
          {(search || city !== "All" || collegeFilter !== "all" || genderFilter !== "all" || maxPrice < 25000 || selectedAmenity.length > 0) && (
            <button
              type="button"
              className="btn btn-ghost text-error clear-filters-top-btn"
              onClick={resetFilters}
              title="Clear all search keywords, city selections, and filters"
            >
              🧹 Clear
            </button>
          )}
        </div>
      </div>

      {/* 🎛️ COLLAPSIBLE FILTERS PANEL (Shows when clicked, hides on Apply/Close) */}
      {showFilters && (
        <div className="card filters-collapsible-drawer card-glass p-lg mb-xl animate-fade-in-up">
          <div className="flex-between mb-md border-b pb-sm">
            <div className="flex items-center gap-xs">
              <h3>🎛️ Advanced Accommodation Filters</h3>
              <span className="text-xs text-muted">(Gender, Price & Amenities)</span>
            </div>
            <button className="btn-icon" onClick={() => setShowFilters(false)}>✕</button>
          </div>

          <div className="grid grid-3 gap-lg">
            {/* Gender Filter */}
            <div className="filter-group">
              <label>Gender Preference</label>
              <div className="gender-chips mt-xs">
                {["all", "boys", "girls"].map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`chip ${genderFilter === g ? "active" : ""}`}
                    onClick={() => setGenderFilter(g)}
                  >
                    {g === "all" ? "👫 All" : g === "boys" ? "🧑 Boys Only" : "👩 Girls Only"}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Filter */}
            <div className="filter-group">
              <div className="flex-between">
                <label>Max Rent Budget</label>
                <strong>₹{maxPrice.toLocaleString("en-IN")}/mo</strong>
              </div>
              <input
                type="range"
                className="range-input mt-xs"
                min={3000}
                max={30000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
              />
            </div>

            {/* Amenities Grid */}
            <div className="filter-group col-span-1">
              <label>Required Amenities</label>
              <div className="amenity-checkboxes-grid mt-xs">
                {["WiFi", "AC", "3 Meals/Day", "Laundry", "Power Backup", "Study Room", "CCTV"].map((a) => (
                  <button
                    key={a}
                    type="button"
                    className={`chip chip-sm ${selectedAmenity.includes(a) ? "active" : ""}`}
                    onClick={() => toggleAmenity(a)}
                  >
                    {selectedAmenity.includes(a) ? "✓ " : ""}{a}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Drawer Actions */}
          <div className="flex-between border-t pt-md mt-lg">
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              🔄 Reset All Filters
            </button>

            <div className="flex gap-sm">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowFilters(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setShowFilters(false)}>
                Apply Filters ✓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Listings Main Grid */}
      <main className="explore-main-full">
        {loading ? (
          <div className="text-center p-2xl">
            <span className="location-marker-loader mb-md" />
            <p className="text-muted text-sm mt-md">Finding best verified hostels near campus...</p>
          </div>
        ) : filtered.length === 0 ? (
            <div className="no-results card p-xl text-center">
              <span className="no-results-icon">🔎</span>
              <h3>No Hostels Found Matching Filters</h3>
              <p className="text-muted text-sm">Try searching another college or clearing your budget/gender filters.</p>
              <button type="button" className="btn btn-primary mt-md" onClick={resetFilters}>
                🔄 Clear All Filters & Show All Hostels
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-2">
                {displayedProperties.map(p => (
                  <PropertyCard
                    key={p.id}
                    property={p}
                    onCompareToggle={handleCompareToggle}
                    isCompared={comparedProperties.some(c => c.id === p.id)}
                  />
                ))}
              </div>

              {/* ⚡ 20-Item Paginated Lazy Loading Action */}
              {visibleCount < filtered.length && (
                <div className="lazy-load-banner text-center my-xl p-lg card card-glass">
                  <p className="text-muted text-sm mb-sm">
                    Showing <strong>{displayedProperties.length}</strong> of <strong>{filtered.length}</strong> verified accommodations
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary px-xl"
                    onClick={() => setVisibleCount((prev) => prev + 20)}
                  >
                    ⚡ Load 20 More Hostels ({filtered.length - displayedProperties.length} Remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </main>

      {/* Floating Compare Drawer Bar */}
      {comparedProperties.length > 0 && (
        <div className="compare-drawer-bar animate-fade-in-up">
          <div className="compare-drawer-thumbs">
            {comparedProperties.map((cp) => (
              <img key={cp.id} src={cp.images[0]} alt="" className="compare-drawer-thumb" title={cp.title} />
            ))}
          </div>
          <span><strong>{comparedProperties.length}</strong> Hostel{comparedProperties.length > 1 ? "s" : ""} selected</span>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCompareModal(true)}>
            ⚖️ Compare Side-by-Side
          </button>
          <button className="btn-icon text-xs text-muted" onClick={() => setComparedProperties([])}>✕</button>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      <CompareModal
        isOpen={showCompareModal}
        onClose={() => setShowCompareModal(false)}
        properties={comparedProperties}
        onRemove={(id) => setComparedProperties(prev => prev.filter(x => x.id !== id))}
        onClear={() => setComparedProperties([])}
      />
    </div>
  );
}
