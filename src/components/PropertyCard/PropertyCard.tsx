import { Link } from "react-router-dom";
import type { Property } from "../../types";
import "./PropertyCard.css";

interface PropertyCardProps {
  property: Property;
  onFavoriteToggle?: (id: string) => void;
  isFavorite?: boolean;
  onCompareToggle?: (property: Property) => void;
  isCompared?: boolean;
  hideViewRoomsButton?: boolean;
}

export default function PropertyCard({ property, onFavoriteToggle, isFavorite, onCompareToggle, isCompared, hideViewRoomsButton }: PropertyCardProps) {
  return (
    <div className={`card property-card uiverse-hover-card ${isCompared ? 'compared-card' : ''}`}>
      <div className="card-image-wrapper">
        <img
          src={property.images[0] || "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"}
          alt={property.title}
          className="card-image"
          loading="lazy"
        />
        <div className="card-badges">
          <span className={`badge ${property.gender === 'girls' ? 'badge-accent' : property.gender === 'boys' ? 'badge-primary' : 'badge-warning'}`}>
            {property.gender === 'girls' ? '👧 Girls Only' : property.gender === 'boys' ? '👦 Boys Only' : '👥 Unisex'}
          </span>
          {!property.available && <span className="badge badge-error">🔴 Closed</span>}
        </div>
        
        <div className="card-top-actions flex items-center gap-xs">
          <button
            type="button"
            className="compare-btn-badge"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const shareUrl = `${window.location.origin}/property/${property.id}`;
              if (navigator.share) {
                navigator.share({
                  title: property.title,
                  text: `Check out ${property.title} in ${property.city} on CampusStay!`,
                  url: shareUrl,
                }).catch(() => {});
              } else {
                navigator.clipboard.writeText(shareUrl);
                alert("🔗 Hostel link copied to clipboard!");
              }
            }}
            title="Share Hostel Link"
          >
            🔗 Share
          </button>
          {onCompareToggle && (
            <button
              type="button"
              className={`compare-btn-badge ${isCompared ? 'active' : ''}`}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onCompareToggle(property); }}
              title="Add to side-by-side comparison"
            >
              {isCompared ? '⚖️ Comparing' : '⚖️ Compare'}
            </button>
          )}
          {onFavoriteToggle && (
            <button
              className={`favorite-btn ${isFavorite ? 'active' : ''}`}
              onClick={() => onFavoriteToggle(property.id)}
              aria-label="Wishlist"
            >
              {isFavorite ? '❤️' : '🤍'}
            </button>
          )}
        </div>
      </div>

      <div className="card-body">
        <div className="flex-between gap-sm mb-xs">
          <span className="location-tag">📍 {property.city}</span>
          <div className="rating-tag">
            ⭐ <span>{property.rating > 0 ? property.rating.toFixed(1) : 'New'}</span>
            {property.totalReviews > 0 && <span className="text-tertiary">({property.totalReviews})</span>}
          </div>
        </div>

        <h3 className="card-title">{property.title}</h3>
        <p className="card-address">{property.address}</p>

        <div className="amenities-list">
          {property.amenities.slice(0, 4).map((a: string, i: number) => (
            <span key={i} className="chip">{a}</span>
          ))}
          {property.amenities.length > 4 && (
            <span className="chip">+{property.amenities.length - 4} more</span>
          )}
        </div>

        <div className="card-footer">
          <div className="price-tag">
            <span className="price-amount">₹{(property.rent || 8500).toLocaleString('en-IN')}</span>
            <span className="price-period">/ month</span>
          </div>
          {!hideViewRoomsButton && (
            <Link to={`/property/${property.id}`} className="btn btn-primary btn-sm">
              View Rooms
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
