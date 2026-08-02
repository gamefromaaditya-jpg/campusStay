import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { onUserFavorites, toggleFavorite, type FavoriteItem } from "../services/favorites";
import "./Favorites.css";

export default function Favorites() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    const unsub = onUserFavorites(user.uid, (items) => {
      setFavorites(items);
      setLoading(false);
    });
    return () => unsub();
  }, [user, authLoading]);

  async function handleRemove(fav: FavoriteItem) {
    if (!user || !fav.hostelId) return;
    await toggleFavorite(user.uid, {
      id: fav.hostelId,
      title: fav.hostelTitle || "",
      city: fav.hostelCity || "",
      rent: fav.hostelRent || 0,
    });
  }

  if (loading) {
    return <div className="container p-xl text-center text-muted">Loading your saved hostels...</div>;
  }

  return (
    <div className="favorites-page container">
      <div className="favorites-header">
        <div>
          <h1>❤️ Your Wishlist & Saved Hostels ({favorites.length})</h1>
          <p className="text-muted">Keep your favorite hostels saved in one place for easy access and quick booking.</p>
        </div>
        <Link to="/explore" className="btn btn-secondary btn-sm">
          🔍 Explore More Hostels
        </Link>
      </div>

      {favorites.length === 0 ? (
        <div className="card favorites-empty card-glass">
          <span className="empty-emoji">❤️</span>
          <h3>Your Wishlist is Empty</h3>
          <p className="text-muted text-sm">
            You haven't saved any hostels yet. Click the <strong>❤️ Wishlist</strong> button on any hostel card to save it here!
          </p>
          <Link to="/explore" className="btn btn-primary mt-md">
            Find Hostels Now
          </Link>
        </div>
      ) : (
        <div className="grid grid-3 gap-md">
          {favorites.map((f) => (
            <div key={f.id || f.hostelId} className="card favorite-card card-glass">
              <div className="fav-image-wrapper">
                <img
                  src={f.hostelImage || "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"}
                  alt={f.hostelTitle}
                  className="fav-image"
                />
                <button
                  className="remove-fav-btn"
                  onClick={() => handleRemove(f)}
                  title="Remove from wishlist"
                >
                  ❤️ Saved
                </button>
              </div>

              <div className="fav-body">
                <span className="location-tag">📍 {f.hostelCity || "City"}</span>
                <h3 className="fav-title">{f.hostelTitle || "Hostel Listing"}</h3>
                
                <div className="fav-footer mt-md">
                  <div className="price-tag">
                    <span className="price-amount">₹{f.hostelRent?.toLocaleString('en-IN') || "0"}</span>
                    <span className="price-period">/ month</span>
                  </div>
                  <Link to={`/property/${f.hostelId}`} className="btn btn-primary btn-sm">
                    View Rooms
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
