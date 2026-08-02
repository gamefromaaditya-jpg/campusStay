import { Link } from "react-router-dom";
import type { Property } from "../../types";
import "./CompareModal.css";

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  properties: Property[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

const ALL_AMENITIES = [
  "WiFi",
  "AC",
  "3 Meals",
  "Veg Meals",
  "Laundry",
  "Attached Bath",
  "Security",
  "Power Backup",
  "Gaming Room",
  "Gym",
  "Library",
  "CCTV",
];

export default function CompareModal({
  isOpen,
  onClose,
  properties,
  onRemove,
  onClear,
}: CompareModalProps) {
  if (!isOpen) return null;

  return (
    <div className="compare-modal-overlay" onClick={onClose}>
      <div className="compare-modal-content card card-glass" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="compare-modal-header">
          <div>
            <h2>⚖️ Side-by-Side Hostel Comparison ({properties.length}/4)</h2>
            <p className="text-muted text-sm">Compare features, pricing, distance to college, amenities, and owner contact</p>
          </div>
          <div className="compare-header-actions">
            {properties.length > 0 && (
              <button className="btn btn-secondary btn-sm" onClick={onClear}>
                🗑️ Clear All
              </button>
            )}
            <button className="btn-icon" onClick={onClose}>✕</button>
          </div>
        </div>

        {properties.length === 0 ? (
          <div className="compare-empty-state">
            <span className="empty-emoji">⚖️</span>
            <h3>No Hostels Selected for Comparison</h3>
            <p className="text-muted text-sm">
              Click the <strong>"⚖️ Compare"</strong> button on any hostel card to add up to 4 hostels here.
            </p>
          </div>
        ) : (
          <div className="compare-table-wrapper">
            <table className="compare-table">
              <thead>
                <tr>
                  <th className="feature-col">Feature</th>
                  {properties.map((p) => (
                    <th key={p.id} className="property-col">
                      <div className="compare-card-header">
                        <button className="remove-compare-btn" onClick={() => onRemove(p.id)} title="Remove from comparison">
                          ✕
                        </button>
                        <img src={p.images[0] || "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"} alt={p.title} className="compare-thumb" />
                        <h4 className="compare-title">{p.title}</h4>
                        <span className="location-tag">📍 {p.city}</span>
                        <div className="price-tag mt-xs">
                          <strong className="text-lg">₹{p.rent.toLocaleString('en-IN')}</strong>
                          <span className="text-xs text-muted">/ mo</span>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="feature-label">👫 Gender Preference</td>
                  {properties.map((p) => (
                    <td key={p.id}>
                      <span className={`badge ${p.gender === 'girls' ? 'badge-accent' : p.gender === 'boys' ? 'badge-primary' : 'badge-warning'}`}>
                        {p.gender === 'girls' ? '👧 Girls Only' : p.gender === 'boys' ? '👦 Boys Only' : '👥 Unisex'}
                      </span>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="feature-label">💰 Security Deposit</td>
                  {properties.map((p) => (
                    <td key={p.id}>₹{p.deposit?.toLocaleString('en-IN') || "N/A"}</td>
                  ))}
                </tr>

                <tr>
                  <td className="feature-label">📍 College Distance / Location</td>
                  {properties.map((p) => (
                    <td key={p.id}>
                      <strong>{p.collegeNearby || p.city}</strong>
                      <div className="text-xs text-muted mt-xs">{p.distanceToCollege || p.address}</div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="feature-label">⏰ Gate Curfew / In-Time</td>
                  {properties.map((p) => (
                    <td key={p.id}>{(p as any).inTime || "10:00 PM"}</td>
                  ))}
                </tr>

                <tr>
                  <td className="feature-label">⭐ Rating & Reviews</td>
                  {properties.map((p) => (
                    <td key={p.id}>
                      ⭐ <strong>{p.rating > 0 ? p.rating.toFixed(1) : 'New'}</strong> ({p.totalReviews} reviews)
                    </td>
                  ))}
                </tr>

                {/* Amenities Matrix */}
                <tr className="section-header-row">
                  <td colSpan={properties.length + 1}>🏢 Amenities Matrix</td>
                </tr>

                {ALL_AMENITIES.map((a) => (
                  <tr key={a}>
                    <td className="feature-label">{a}</td>
                    {properties.map((p) => {
                      const hasAmenity = p.amenities.includes(a);
                      return (
                        <td key={p.id} className={hasAmenity ? "amenity-yes" : "amenity-no"}>
                          {hasAmenity ? "✅ Included" : "❌ No"}
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Direct Action Row */}
                <tr>
                  <td className="feature-label">📞 Direct Action</td>
                  {properties.map((p) => (
                    <td key={p.id}>
                      <div className="flex-column gap-xs">
                        <Link to={`/property/${p.id}`} className="btn btn-primary btn-sm w-full text-center" onClick={onClose}>
                          View Rooms & Book
                        </Link>
                        {p.ownerPhone && (
                          <a href={`tel:${p.ownerPhone}`} className="btn btn-secondary btn-sm w-full text-center">
                            📞 Call Owner
                          </a>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
