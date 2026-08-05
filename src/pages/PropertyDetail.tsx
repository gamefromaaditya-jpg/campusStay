import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Property, Room } from "../types";
import { getHostel, getRoomsByHostel, type HostelData, type RoomData } from "../services/hostel";
import { addReview, updateReview, deleteReview, onReviewsForHostel, type HostelReview } from "../services/review";
import { toggleFavorite, checkIsFavorite } from "../services/favorites";
import { getOrCreateChat } from "../services/chat";
import { createBooking, type BookingData } from "../services/booking";
import { payWithWallet } from "../services/wallet";
import { createScratchCard, type ScratchCard } from "../services/rewards";
import ScratchCardModal from "../components/ScratchCardModal";
import WhatsAppIcon from "../components/WhatsAppIcon";
import InvoiceModal from "../components/InvoiceModal/InvoiceModal";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../config/firebase";
import EnquiryModal from "../components/EnquiryModal/EnquiryModal";
import "./PropertyDetail.css";

const MOCK_PROPERTY: Property = {
  id: "p1", ownerId: "o1", title: "St. Xavier's Student Residence",
  description: "Premium student hostel right opposite St. Xavier College campus. Includes 3 meals, high-speed WiFi, study rooms, and biometric security.",
  city: "Mumbai", address: "12, Fort Road, Near St. Xavier's College, Mumbai - 400001",
  latitude: 18.9438, longitude: 72.8315, rent: 8500, deposit: 15000, available: true, verified: true,
  gender: "both", amenities: ["WiFi", "AC", "3 Meals/Day", "Laundry", "Gym", "Power Backup", "Study Room", "CCTV", "Hot Water", "Attached Bath"],
  images: [
    "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80",
  ],
  rating: 4.8, totalReviews: 42, createdAt: new Date(), updatedAt: new Date()
};

const MOCK_ROOMS: Room[] = [
  {
    id: "r1",
    propertyId: "p1",
    type: "double",
    capacity: 2,
    occupied: 0,
    rent: 8500,
    deposit: 15000,
    amenities: ["WiFi", "AC", "3 Meals/Day", "Laundry", "Study Table"],
    images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"],
    available: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: "r2",
    propertyId: "p1",
    type: "single",
    capacity: 1,
    occupied: 0,
    rent: 12000,
    deposit: 20000,
    amenities: ["WiFi", "AC", "Attached Bath", "Private Balcony", "3 Meals/Day"],
    images: ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80"],
    available: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
];

export default function PropertyDetail() {
  const { id } = useParams();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property>(MOCK_PROPERTY);
  const [rooms, setRooms] = useState<Room[]>(MOCK_ROOMS);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [detailRoomModal, setDetailRoomModal] = useState<Room | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [earnedScratchCard, setEarnedScratchCard] = useState<ScratchCard | null>(null);

  // Reviews State
  const [reviewsList, setReviewsList] = useState<HostelReview[]>([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Edit Review State
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  // Favorites State
  const [isFav, setIsFav] = useState(false);

  useEffect(() => {
    if (id) {
      if (id !== "p1") {
        loadHostelFromFirestore(id);
      }
      if (user) {
        checkIsFavorite(user.uid, id).then(setIsFav);
      }
      // Subscribe to real-time reviews
      const unsub = onReviewsForHostel(id, (revs) => {
        setReviewsList(revs);
        if (revs.length > 0) {
          const avg = Number((revs.reduce((a, b) => a + b.rating, 0) / revs.length).toFixed(1));
          setProperty((prev) => ({ ...prev, rating: avg, totalReviews: revs.length }));
        }
      });
      return () => unsub();
    }
  }, [id, user]);

  async function loadHostelFromFirestore(hostelId: string) {
    const data = await getHostel(hostelId);
    if (data) {
      const p: Property = {
        id: data.id!,
        ownerId: data.ownerId,
        title: data.title,
        description: data.description,
        city: data.city,
        address: data.address,
        latitude: data.latitude || 0,
        longitude: data.longitude || 0,
        rent: data.rent,
        deposit: data.deposit,
        available: data.available,
        verified: data.verified,
        gender: data.gender,
        amenities: data.amenities || [],
        images: data.images?.length ? data.images : [
          "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80",
        ],
        collegeNearby: data.collegeNearby,
        distanceToCollege: data.distanceToCollege,
        inTime: data.inTime,
        rules: data.rules,
        googleMapsUrl: data.googleMapsUrl,
        foodIncluded: data.foodIncluded,
        electricityIncluded: data.electricityIncluded,
        minStay: data.minStay,
        noticePeriod: data.noticePeriod,
        ownerWhatsApp: data.ownerWhatsApp,
        rating: data.rating || 4.5,
        totalReviews: data.totalReviews || 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setProperty(p);
      setOwnerId(data.ownerId);
      setOwnerPhone(data.ownerPhone || "");
      setOwnerName(data.ownerName || "");

      // If no ownerPhone in hostel doc, try user doc
      if (!data.ownerPhone && data.ownerId) {
        try {
          const ownerSnap = await getDoc(doc(db, "users", data.ownerId));
          if (ownerSnap.exists()) {
            const od = ownerSnap.data();
            setOwnerPhone(od.phone || "");
            setOwnerName(od.displayName || od.businessName || "");
          }
        } catch {}
      }

      const roomDocs = await getRoomsByHostel(hostelId);
      if (roomDocs.length > 0) {
        const formattedRooms: Room[] = roomDocs.map((r: RoomData) => ({
          id: r.id!, propertyId: hostelId, type: r.type, capacity: r.capacity,
          occupied: r.occupied, rent: r.rent, deposit: r.deposit,
          amenities: r.amenities || [],
          images: r.images?.length ? r.images : ["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80"],
          available: r.available, createdAt: new Date(), updatedAt: new Date(),
        }));
        setRooms(formattedRooms);
      }
    }
  }

  const [activeInvoice, setActiveInvoice] = useState<BookingData | null>(null);
  const [paymentMethodSelect, setPaymentMethodSelect] = useState<"wallet" | "upi">("wallet");
  const [processingBooking, setProcessingBooking] = useState(false);
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);

  const handleToggleFav = async () => {
    if (!user || !id) {
      alert("Please sign in to save hostels to your wishlist!");
      return;
    }
    const isNowFav = await toggleFavorite(user.uid, {
      id,
      title: property.title,
      city: property.city,
      rent: property.rent,
      image: property.images[0],
    });
    setIsFav(isNowFav);
  };

  const handleBookNow = (roomId: string) => {
    if (!user) { navigate("/login"); return; }
    setSelectedRoom(roomId);
    setShowBookingModal(true);
  };

  const handleConfirmPay = async () => {
    if (!user || !id) return;
    const targetRoom = rooms.find((r) => r.id === selectedRoom) || rooms[0];
    if (!targetRoom) return;

    setProcessingBooking(true);
    try {
      const platformCommission = Math.round(targetRoom.rent * 0.01);
      const totalAmount = targetRoom.rent + targetRoom.deposit + platformCommission;
      const paymentRef = `TXN-${Date.now()}`;

      // Deduct from wallet if wallet payment selected
      if (paymentMethodSelect === "wallet") {
        await payWithWallet(user.uid, totalAmount, `🏠 Booking Payment for ${property.title}`);
      }

      // Create Booking in Firestore
      const bookingDataObj: Omit<BookingData, "id" | "createdAt"> = {
        studentId: user.uid,
        studentName: user.displayName || "Student User",
        studentEmail: user.email || "",
        studentPhone: user.phoneNumber || "",
        hostelId: id,
        hostelTitle: property.title,
        hostelAddress: property.address,
        hostelCity: property.city,
        roomId: targetRoom.id,
        roomType: targetRoom.type,
        rent: targetRoom.rent,
        deposit: targetRoom.deposit,
        platformCommission,
        totalPaid: totalAmount,
        paymentMethod: paymentMethodSelect,
        paymentRef,
        status: "confirmed",
      };

      const bookingDocId = await createBooking(bookingDataObj);

      // Generate scratch card reward automatically on successful booking payment!
      try {
        const rewardCard = await createScratchCard(user.uid, targetRoom.rent, bookingDocId);
        setEarnedScratchCard(rewardCard);
      } catch (err) {
        console.warn("Scratch card generation error:", err);
      }

      setBookingSuccess(true);
      setTimeout(() => {
        setShowBookingModal(false);
        setBookingSuccess(false);
        setActiveInvoice({ id: bookingDocId, ...bookingDataObj });
      }, 1000);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Booking payment failed. Please check wallet balance.");
    } finally {
      setProcessingBooking(false);
    }
  };

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { navigate("/login"); return; }
    if (!newComment.trim() || !id) return;
    setSubmittingReview(true);
    try {
      await addReview(
        id,
        user.uid,
        user.displayName || "Student User",
        user.photoURL || "",
        newRating,
        newComment.trim()
      );
      setNewComment("");
      setNewRating(5);
    } catch (err) {
      console.warn("Failed to submit review:", err);
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleDeleteReview(reviewId: string) {
    if (!id || !reviewId) return;
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      await deleteReview(reviewId, id);
    } catch (err) {
      console.warn("Failed to delete review:", err);
    }
  }

  async function handleChatWithOwner() {
    if (!user) { navigate("/login"); return; }
    setChatLoading(true);
    try {
      const targetOwnerId = ownerId || property.ownerId || "owner_8999582126";
      const targetOwnerName = ownerName || property.ownerName || "Hostel Owner";
      const chatId = await getOrCreateChat(
        user.uid,
        targetOwnerId,
        user.displayName || "Student User",
        targetOwnerName,
        id,
        property.title
      );
      navigate(`/chat?room=${chatId}`);
    } catch (err) {
      console.warn("Chat creation failed:", err);
    } finally {
      setChatLoading(false);
    }
  }

  const customMapUrl = (property as any).googleMapsUrl || "";
  const mapQuery = property.latitude && property.longitude
    ? `${property.latitude},${property.longitude}`
    : customMapUrl
    ? encodeURIComponent(customMapUrl)
    : encodeURIComponent(`${property.address}, ${property.city}`);

  return (
    <div className="property-detail-page">
      {/* Image Gallery */}
      <section className="gallery-section">
        <div className="gallery-main">
          <img src={property.images[activeImage] || property.images[0]} alt={property.title} className="gallery-hero" />
          <div className="gallery-badges">
            {property.verified ? (
              <span className="badge badge-success">✅ Verified</span>
            ) : (
              <span className="badge badge-warning">⏳ Pending</span>
            )}
            <span className={`badge ${property.gender === 'girls' ? 'badge-accent' : property.gender === 'boys' ? 'badge-primary' : 'badge-warning'}`}>
              {property.gender === 'girls' ? '👧 Girls Only' : property.gender === 'boys' ? '👦 Boys Only' : '👥 Unisex'}
            </span>
          </div>
        </div>
        <div className="gallery-thumbs">
          {property.images.map((img, i) => (
            <button key={i} className={`gallery-thumb ${activeImage === i ? 'active' : ''}`} onClick={() => setActiveImage(i)}>
              <img src={img} alt={`View ${i + 1}`} />
            </button>
          ))}
        </div>
      </section>

      <div className="container detail-layout">
        {/* Left: Details */}
        <div className="detail-main">
          <div className="detail-header flex-between items-center mb-md">
            <div>
              <h1>{property.title}</h1>
              <div className="flex items-center gap-sm mt-xs">
                <p className="detail-address mb-none">📍 {property.address}, {property.city}</p>
                <div className="rating-tag">
                  ⭐ <span>{property.rating > 0 ? property.rating.toFixed(1) : 'New'}</span>
                  {property.totalReviews > 0 && <span className="text-tertiary">({property.totalReviews})</span>}
                </div>
              </div>
              {property.collegeNearby && (
                <div className="mt-xs text-sm text-primary font-medium flex items-center gap-xs">
                  🎓 Near: <strong>{property.collegeNearby}</strong>
                  {property.distanceToCollege && <span className="badge badge-outline ml-xs">🚶 {property.distanceToCollege}</span>}
                </div>
              )}
            </div>
            <div className="flex items-center gap-xs">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const shareUrl = window.location.href;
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
              >
                🔗 Share
              </button>
              <button
                type="button"
                className={`btn btn-secondary btn-sm ${isFav ? "active" : ""}`}
                onClick={handleToggleFav}
              >
                {isFav ? "❤️ Saved" : "🤍 Save"}
              </button>
            </div>
          </div>

          <p className="detail-description">{property.description}</p>

          {/* Owner Contact Info */}
          {(ownerPhone || (property as any).ownerWhatsApp) && (
            <div className="section-block owner-contact-block">
              <h2>👤 Owner Contact</h2>
              <div className="owner-contact-row">
                <div className="owner-info">
                  <span className="avatar-placeholder">{ownerName?.[0] || "O"}</span>
                  <div>
                    <strong>{ownerName || "Hostel Owner"}</strong>
                    <span className="text-muted text-sm">📞 {ownerPhone} {(property as any).ownerWhatsApp ? `• 💬 WhatsApp: ${(property as any).ownerWhatsApp}` : ""}</span>
                  </div>
                </div>
                <div className="owner-contact-actions">
                  {ownerPhone && <a href={`tel:${ownerPhone}`} className="btn btn-secondary btn-sm">📞 Call</a>}
                  <a
                    href={`https://wa.me/${((property as any).ownerWhatsApp || ownerPhone).replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm whatsapp-btn"
                  >
                    <WhatsAppIcon size={16} color="#25D366" /> WhatsApp Direct
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Hostel Rules & Gate In-Time */}
          {((property as any).inTime || (property as any).rules) && (
            <div className="section-block">
              <h2>📜 Hostel Rules & Timings</h2>
              <div className="rules-grid">
                {(property as any).inTime && (
                  <div className="rule-item">
                    <span>⏰ Gate Entry Cutoff / In-Time</span>
                    <strong>{(property as any).inTime}</strong>
                  </div>
                )}
                {(property as any).rules && (
                  <div className="rule-item full-width">
                    <span>📋 Policies & Rules</span>
                    <p className="text-sm text-muted mt-xs">{(property as any).rules}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Amenities Grid */}
          <div className="section-block">
            <h2>🏢 Amenities & Facilities</h2>
            <div className="amenities-detail-grid">
              {property.amenities.map((a, i) => {
                const icon = a.toLowerCase().includes("wifi") ? "📶" : a.toLowerCase().includes("ac") ? "❄️" : a.toLowerCase().includes("laundry") ? "🧺" : a.toLowerCase().includes("mess") || a.toLowerCase().includes("meal") ? "🍱" : "✓";
                return (
                  <div key={i} className="amenity-item"><span className="amenity-check">{icon}</span><span>{a}</span></div>
                );
              })}
            </div>
          </div>

          {/* Google Maps */}
          <div className="section-block">
            <h2>📍 Location on Map</h2>
            <div className="map-embed-container">
              <iframe
                title="Hostel Location"
                width="100%"
                height="300"
                style={{ border: 0, borderRadius: "12px" }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
              />
            </div>
            <a
              href={
                customMapUrl && customMapUrl.startsWith("http")
                  ? customMapUrl
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${property.title}, ${property.address}, ${property.city}`)}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm mt-sm flex items-center gap-xs"
            >
              🗺️ Open in Google Maps
            </a>
          </div>

          {/* Rooms */}
          <div className="section-block">
            <h2>🛏️ Available Rooms</h2>
            {rooms.length === 0 ? (
              <div className="rooms-list">
                <div className="room-card card selected">
                  <div className="room-image-wrapper">
                    <img src={property.images[0]} alt="Standard Room" className="room-image" />
                  </div>
                  <div className="room-info">
                    <div className="room-header">
                      <h3 className="room-type">Standard Student Room</h3>
                      <span className="badge badge-success">Available</span>
                    </div>
                    <div className="room-amenities">
                      {(property.amenities?.length ? property.amenities.slice(0, 4) : ["WiFi", "Water Purifier", "Security"]).map((a, i) => (
                        <span key={i} className="chip">{a}</span>
                      ))}
                    </div>
                    <div className="room-footer">
                      <div className="room-price">
                        <span className="price-amount">₹{(property.rent || 0).toLocaleString("en-IN")}</span>
                        <span className="price-period">/ month</span>
                        <span className="deposit-tag">+ ₹{(property.deposit || 0).toLocaleString("en-IN")} deposit</span>
                      </div>
                      <button className="btn btn-primary btn-sm" onClick={() => setShowBookingModal(true)}>
                        Book Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rooms-list">
                {rooms.map((room) => (
                  <div key={room.id} className={`room-card card ${selectedRoom === room.id ? 'selected' : ''}`} style={{ cursor: "pointer" }} onClick={() => setDetailRoomModal(room)}>
                    <div className="room-image-wrapper">
                      <img src={room.images[0]} alt={`${room.type} room`} className="room-image" />
                    </div>
                    <div className="room-info">
                      <div className="room-header">
                        <h3 className="room-type">{room.type ? room.type.charAt(0).toUpperCase() + room.type.slice(1) : "Standard"} Sharing</h3>
                        <span className={`badge ${room.available ? 'badge-success' : 'badge-error'}`}>
                          {room.available ? `${(room.capacity || 2) - (room.occupied || 0)} beds left` : 'Full'}
                        </span>
                      </div>
                      <div className="room-amenities">{(room.amenities || []).map((a, i) => <span key={i} className="chip">{a}</span>)}</div>
                      <div className="room-footer" onClick={(e) => e.stopPropagation()}>
                        <div className="room-price">
                          <span className="price-amount">₹{(room.rent || 0).toLocaleString('en-IN')}</span>
                          <span className="price-period">/ month</span>
                          <span className="deposit-tag">+ ₹{(room.deposit || 0).toLocaleString('en-IN')} deposit</span>
                        </div>
                        <div className="flex gap-xs">
                          <button className="btn btn-secondary btn-sm" type="button" onClick={() => setDetailRoomModal(room)}>
                            ℹ️ Details
                          </button>
                          <button className="btn btn-primary btn-sm" type="button" onClick={() => handleBookNow(room.id)} disabled={!room.available}>
                            {room.available ? 'Book Now' : 'Unavailable'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reviews */}
          <div className="section-block">
            <div className="flex-between mb-md">
              <h2>💬 Student Reviews ({reviewsList.length})</h2>
              <div className="rating-summary-badge">
                ⭐ <strong>{property.rating > 0 ? property.rating.toFixed(1) : "New"}</strong> ({reviewsList.length} reviews)
              </div>
            </div>

            {/* Write a Review Form */}
            {user ? (
              <div className="card add-review-card mb-lg p-md">
                <h4>✍️ Leave a Review & Rating</h4>
                <form onSubmit={handleReviewSubmit} className="mt-sm">
                  <div className="star-rating-select mb-sm">
                    <span className="text-sm text-muted mr-sm">Your Rating:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`star-btn ${star <= newRating ? "selected" : ""}`}
                        onClick={() => setNewRating(star)}
                      >
                        ⭐
                      </button>
                    ))}
                    <span className="rating-label ml-xs"><strong>{newRating} / 5</strong></span>
                  </div>

                  <div className="form-group">
                    <textarea
                      className="input textarea"
                      placeholder="Share your experience staying at this hostel (e.g. food quality, cleanliness, owner behavior, safety)..."
                      rows={3}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary btn-sm" disabled={!newComment.trim() || submittingReview}>
                    {submittingReview ? "Submitting..." : "Submit Review ⭐"}
                  </button>
                </form>
              </div>
            ) : (
              <div className="card p-md mb-lg text-center">
                <p className="text-muted text-sm">Please <button className="btn-ghost p-none text-primary" onClick={() => navigate("/login")}>Sign In</button> to post a review.</p>
              </div>
            )}

            {/* Reviews List */}
            {reviewsList.length === 0 ? (
              <p className="text-muted text-sm">No student reviews yet. Be the first to leave a review!</p>
            ) : (
              <div className="reviews-list">
                {reviewsList.map((r) => (
                  <div key={r.id} className="review-card card">
                    <div className="review-header">
                      <div className="review-user">
                        {r.studentPhoto ? (
                          <img src={r.studentPhoto} alt="" className="avatar" />
                        ) : (
                          <span className="avatar-placeholder">{r.studentName?.[0] || "S"}</span>
                        )}
                        <div>
                          <strong>{r.studentName}</strong>
                          <span className="text-tertiary text-xs block">Verified Student</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-sm">
                        <div className="review-stars">{"⭐".repeat(r.rating)}</div>
                        {user && (r.studentId === user.uid || role === "admin" || user.email === "yuvrajlaptop2008@gmail.com") && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs text-error ml-xs"
                            onClick={() => r.id && handleDeleteReview(r.id)}
                            title="Delete review"
                          >
                            🗑️ Delete
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="review-comment mt-xs">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Sticky Booking Sidebar */}
        <aside className="detail-sidebar">
          <div className="card booking-sidebar-card">
            {(() => {
              const activeSelectedRoom = rooms.find(r => r.id === selectedRoom);
              const displayRent = activeSelectedRoom ? activeSelectedRoom.rent : property.rent;
              const displayDeposit = activeSelectedRoom ? activeSelectedRoom.deposit : property.deposit;

              return (
                <>
                  <div className="sidebar-price">
                    <span className="price-from">
                      {activeSelectedRoom
                        ? `Selected Room (${activeSelectedRoom.type ? activeSelectedRoom.type.charAt(0).toUpperCase() + activeSelectedRoom.type.slice(1) : "Standard"} Sharing)`
                        : "Starting from"}
                    </span>
                    <span className="price-amount-lg">₹{(displayRent || 0).toLocaleString('en-IN')}</span>
                    <span className="price-period">/ month</span>
                  </div>

                  {rooms.length > 1 && (
                    <div className="mb-md">
                      <span className="text-xs text-muted block mb-2xs font-medium">Select Room Category:</span>
                      <div className="flex flex-wrap gap-xs">
                        {rooms.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            className={`chip chip-sm ${selectedRoom === r.id ? "chip-primary active" : ""}`}
                            style={selectedRoom === r.id ? { background: "#6c5ce7", color: "#fff" } : {}}
                            onClick={() => setSelectedRoom(r.id)}
                          >
                            {r.type ? r.type.charAt(0).toUpperCase() + r.type.slice(1) : "Room"} (₹{r.rent.toLocaleString('en-IN')})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="sidebar-highlights">
                    <div className="highlight-row"><span>🏠 Type</span><strong>Student Hostel</strong></div>
                    <div className="highlight-row">
                      <span>🛏️ Rooms</span>
                      <strong>
                        {activeSelectedRoom
                          ? `${(activeSelectedRoom.capacity || 2) - (activeSelectedRoom.occupied || 0)} beds available`
                          : rooms.length > 0
                          ? `${rooms.filter(r => r.available).length} of ${rooms.length} Available`
                          : property.totalRooms
                          ? `${Math.max(0, property.totalRooms - (property.occupiedRooms || 0))} of ${property.totalRooms} Available`
                          : property.available
                          ? "Available"
                          : "Fully Booked"}
                      </strong>
                    </div>
                    <div className="highlight-row"><span>👤 Gender</span><strong>{property.gender === 'both' ? 'Unisex' : property.gender === 'boys' ? 'Boys Only' : 'Girls Only'}</strong></div>
                    <div className="highlight-row"><span>📋 Deposit</span><strong>₹{(displayDeposit || 0).toLocaleString('en-IN')}</strong></div>
                    {property.foodIncluded && (
                      <div className="highlight-row"><span>🍱 Food / Mess</span><strong className="text-success">✅ Included in Rent</strong></div>
                    )}
                    {property.electricityIncluded && (
                      <div className="highlight-row"><span>⚡ Electricity</span><strong className="text-success">✅ Included in Rent</strong></div>
                    )}
                    {property.minStay && <div className="highlight-row"><span>📅 Min Stay</span><strong>{property.minStay}</strong></div>}
                    {property.noticePeriod && <div className="highlight-row"><span>📢 Notice Period</span><strong>{property.noticePeriod}</strong></div>}
                    {ownerPhone && <div className="highlight-row"><span>📞 Phone</span><strong>{ownerPhone}</strong></div>}
                  </div>

                  <button className="btn btn-primary btn-lg w-full" onClick={() => handleBookNow(selectedRoom || rooms[0]?.id || "r1")}>
                    ⚡ Book {activeSelectedRoom ? activeSelectedRoom.type : ""} Room Now
                  </button>
                </>
              );
            })()}

            {/* Contact Actions */}
            <div className="sidebar-contact-actions">
              <button className="btn btn-primary btn-lg w-full" onClick={() => setShowEnquiryModal(true)}>
                📩 Send Quick Enquiry
              </button>
              <a
                href={`https://wa.me/${(ownerPhone || "8999582126").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi! I am interested in ${property.title}. Want to chat regarding room availability!`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-lg w-full flex items-center justify-center gap-xs"
              >
                <WhatsAppIcon size={18} color="#fff" /> Chat with Owner on WhatsApp
              </a>
              {ownerPhone && (
                <a href={`tel:${ownerPhone}`} className="btn btn-ghost btn-lg w-full">📞 Call Owner</a>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Enquiry Modal */}
      <EnquiryModal
        property={property}
        isOpen={showEnquiryModal}
        onClose={() => setShowEnquiryModal(false)}
      />

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="modal-overlay" onClick={() => setShowBookingModal(false)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Confirm Your Booking</h2>
              <button className="btn-icon" onClick={() => setShowBookingModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {bookingSuccess ? (
                <div className="alert alert-success text-center">
                  <h3>🎉 Booking Request Sent!</h3>
                  <p>Redirecting to your Bookings dashboard...</p>
                </div>
              ) : (
                <div className="booking-summary">
                  <h3>{property.title}</h3>
                  <p className="text-muted">{property.address}</p>
                  {selectedRoom && (() => {
                    const room = rooms.find(r => r.id === selectedRoom) || rooms[0];
                    if (!room) return null;
                    const rRent = room.rent || 0;
                    const rDep = room.deposit || 0;
                    const comm = Math.round(rRent * 0.01);
                    const totalDue = rRent + rDep + comm;
                    return (
                      <div className="booking-details">
                        <div className="highlight-row"><span>Room Type</span><strong>{room.type} Sharing</strong></div>
                        <div className="highlight-row"><span>Monthly Rent</span><strong>₹{rRent.toLocaleString('en-IN')}</strong></div>
                        <div className="highlight-row"><span>Security Deposit</span><strong>₹{rDep.toLocaleString('en-IN')}</strong></div>
                        <div className="highlight-row text-xs text-muted"><span>Platform Service Fee (1% Commission on Rent)</span><strong>+ ₹{comm.toLocaleString('en-IN')}</strong></div>
                        <div className="highlight-row total"><span>Total Due Now</span><strong>₹{totalDue.toLocaleString('en-IN')}</strong></div>
                      </div>
                    );
                  })()}

                  <div className="form-group mt-md">
                    <label>Select Payment Method</label>
                    <select
                      className="input"
                      value={paymentMethodSelect}
                      onChange={(e) => setPaymentMethodSelect(e.target.value as any)}
                    >
                      <option value="wallet">💳 CampusStay Wallet (Instant 1-Click Pay)</option>
                      <option value="upi">📲 UPI (GPay / PhonePe / Paytm)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
            {!bookingSuccess && (
              <div className="modal-footer">
                <button className="btn btn-ghost" onClick={() => setShowBookingModal(false)}>Cancel</button>
                <button className="btn btn-primary btn-lg" onClick={handleConfirmPay} disabled={processingBooking}>
                  {processingBooking ? "Processing..." : "💳 Pay & Confirm Booking"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invoice Receipt Modal */}
      {activeInvoice && (
        <InvoiceModal booking={activeInvoice} onClose={() => setActiveInvoice(null)} />
      )}

      {/* Room Detailed Specs Modal */}
      {detailRoomModal && (() => {
        const roomTypeLabel =
          detailRoomModal.type === "single"
            ? "Single Occupancy"
            : detailRoomModal.type === "double"
            ? "Double Sharing"
            : detailRoomModal.type === "triple"
            ? "Triple Sharing"
            : detailRoomModal.type === "four"
            ? "Four Sharing"
            : `${detailRoomModal.type ? detailRoomModal.type.charAt(0).toUpperCase() + detailRoomModal.type.slice(1) : "Standard"} Sharing`;

        return (
          <div className="modal-overlay" onClick={() => setDetailRoomModal(null)} style={{ zIndex: 9999 }}>
            <div
              className="modal-content card"
              style={{
                maxWidth: "600px",
                width: "90%",
                maxHeight: "85vh",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                padding: 0
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header flex-between items-center" style={{ padding: "16px 20px", borderBottom: "1px solid var(--cs-border)" }}>
                <div>
                  <h2 style={{ fontSize: "1.25rem", margin: 0 }}>🛏️ {roomTypeLabel} Details</h2>
                  <p className="text-xs text-muted mb-none">Complete room specifications & included amenities</p>
                </div>
                <button className="btn-icon" onClick={() => setDetailRoomModal(null)}>✕</button>
              </div>

              <div className="modal-body" style={{ overflowY: "auto", padding: "20px", flex: 1 }}>
                {detailRoomModal.images?.[0] && (
                  <div style={{ borderRadius: "12px", overflow: "hidden", marginBottom: "16px" }}>
                    <img src={detailRoomModal.images[0]} alt={roomTypeLabel} style={{ width: "100%", height: "220px", objectFit: "cover" }} />
                  </div>
                )}

                <div className="grid grid-2 gap-sm mb-md">
                  <div className="p-sm card border bg-surface">
                    <span className="text-xs text-muted block mb-2xs">Bed Availability</span>
                    <strong className="text-primary text-md">
                      {detailRoomModal.available ? `🟢 ${(detailRoomModal.capacity || 1) - (detailRoomModal.occupied || 0)} Beds Left` : "🔴 Fully Booked"}
                    </strong>
                  </div>
                  <div className="p-sm card border bg-surface">
                    <span className="text-xs text-muted block mb-2xs">Room Sharing Category</span>
                    <strong className="text-md">{roomTypeLabel} ({detailRoomModal.capacity} Beds Total)</strong>
                  </div>
                </div>

                <div className="mb-md">
                  <h4 className="font-display mb-xs" style={{ fontSize: "1rem" }}>🏢 Included Room Amenities</h4>
                  <div className="flex flex-wrap gap-xs">
                    {(detailRoomModal.amenities?.length ? detailRoomModal.amenities : ["WiFi", "AC", "Study Desk", "3 Meals/Day", "Attached Bath"]).map((a, i) => (
                      <span key={i} className="chip p-xs" style={{ background: "rgba(108, 92, 231, 0.1)", color: "#6c5ce7", border: "1px solid rgba(108, 92, 231, 0.3)", borderRadius: "8px" }}>✓ {a}</span>
                    ))}
                  </div>
                </div>

                <div className="card p-md bg-surface border mb-md">
                  <h4 className="font-display mb-xs" style={{ fontSize: "1rem" }}>💰 Rent & Deposit Breakdown</h4>
                  <div className="highlight-row"><span>Monthly Rent</span><strong>₹{(detailRoomModal.rent || 0).toLocaleString('en-IN')} / month</strong></div>
                  <div className="highlight-row"><span>Security Deposit (Refundable)</span><strong>₹{(detailRoomModal.deposit || 0).toLocaleString('en-IN')}</strong></div>
                  <div className="highlight-row text-xs text-muted"><span>Platform Booking Service Fee (1%)</span><strong>+ ₹{Math.round((detailRoomModal.rent || 0) * 0.01).toLocaleString('en-IN')}</strong></div>
                </div>
              </div>

              <div className="modal-footer flex-between items-center" style={{ padding: "16px 20px", borderTop: "1px solid var(--cs-border)" }}>
                <button className="btn btn-ghost" onClick={() => setDetailRoomModal(null)}>Close</button>
                <button
                  className="btn btn-primary btn-lg"
                  disabled={!detailRoomModal.available}
                  onClick={() => {
                    const rId = detailRoomModal.id;
                    setDetailRoomModal(null);
                    handleBookNow(rId);
                  }}
                >
                  ⚡ Book This Room Now
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 🪙 CampusCoins Gamified Scratch Card Modal on Booking Success */}
      {earnedScratchCard && user && (
        <ScratchCardModal
          card={earnedScratchCard}
          userId={user.uid}
          onClose={() => setEarnedScratchCard(null)}
        />
      )}
    </div>
  );
}
