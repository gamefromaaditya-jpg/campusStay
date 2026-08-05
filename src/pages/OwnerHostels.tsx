import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  addHostel,
  getHostelsByOwner,
  updateHostel,
  deleteHostel,
  addRoom,
  getRoomsByHostel,
  deleteRoom,
  type HostelData,
  type RoomData,
} from "../services/hostel";
import { submitOwnerKYC } from "../services/auth";
import { uploadKYCDocument, uploadHostelImage } from "../services/storage";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../config/firebase";
import { onOwnerEnquiries, updateEnquiryStatus, type EnquiryData } from "../services/enquiry";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "./OwnerHostels.css";

const AMENITY_OPTIONS = [
  "WiFi", "AC", "3 Meals/Day", "Geyser", "Laundry", "Mess",
  "Study Room", "CCTV Security", "Power Backup", "Parking",
  "Water Purifier", "Attached Bathroom", "Balcony", "Gaming Room",
  "Daily Housekeeping", "Biometric Entry", "Refrigerator", "Microwave",
];

const CITY_OPTIONS = [
  "Mumbai", "Pune", "Delhi", "Bangalore", "Hyderabad",
  "Chennai", "Kolkata", "Jaipur", "Ahmedabad", "Lucknow",
];

const MAX_HOSTEL_IMAGES = 5;

export default function OwnerHostels() {
  const { user, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [hostels, setHostels] = useState<HostelData[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showKYCForm, setShowKYCForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [enquiries, setEnquiries] = useState<EnquiryData[]>([]);

  useEffect(() => {
    if (!user) return;
    const unsub = onOwnerEnquiries(user.uid, (list) => {
      setEnquiries(list);
    });
    return () => unsub();
  }, [user]);

  // Compulsory Owner KYC state
  const [kycStatus, setKycStatus] = useState<string>("unverified");
  const [govtIdType, setGovtIdType] = useState("Aadhaar");
  const [govtIdNumber, setGovtIdNumber] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [upiId, setUpiId] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");

  // Govt ID Proof file upload
  const [govtIdFile, setGovtIdFile] = useState<File | null>(null);
  const [govtIdProofURL, setGovtIdProofURL] = useState<string>("");
  const [govtIdProofFileName, setGovtIdProofFileName] = useState<string>("");
  const [uploadProgress, setUploadProgress] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Owner verification status from Admin
  const [isOwnerApproved, setIsOwnerApproved] = useState<boolean>(role === "admin");
  const [businessName, setBusinessName] = useState<string>("");

  // Hostel form state
  const [propertyType, setPropertyType] = useState<"hostel" | "pg" | "apartment">("hostel");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [rent, setRent] = useState("");
  const [deposit, setDeposit] = useState("");
  const [gender, setGender] = useState<"boys" | "girls" | "both">("both");
  const [totalRooms, setTotalRooms] = useState("");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [inTime, setInTime] = useState("10:00 PM");
  const [rules, setRules] = useState("");
  const [collegeNearby, setCollegeNearby] = useState("");
  const [distanceToCollege, setDistanceToCollege] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");

  // Hostel image upload
  // Room Management State
  const [managingRoomsHostel, setManagingRoomsHostel] = useState<HostelData | null>(null);
  const [hostelRoomsList, setHostelRoomsList] = useState<RoomData[]>([]);
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [roomType, setRoomType] = useState("double");
  const [roomCapacity, setRoomCapacity] = useState("2");
  const [roomRent, setRoomRent] = useState("");
  const [roomDeposit, setRoomDeposit] = useState("");
  const [roomAmenities, setRoomAmenities] = useState<string[]>(["AC", "Attached Bath", "Study Desk"]);
  const [roomSubmitting, setRoomSubmitting] = useState(false);

  async function openRoomManagement(h: HostelData) {
    setManagingRoomsHostel(h);
    const rooms = await getRoomsByHostel(h.id!);
    setHostelRoomsList(rooms);
  }

  async function handleAddRoomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!managingRoomsHostel?.id) return;
    if (!roomRent || !roomDeposit) { alert("Please enter Rent and Deposit."); return; }
    setRoomSubmitting(true);
    try {
      await addRoom({
        hostelId: managingRoomsHostel.id,
        type: roomType as RoomData["type"],
        capacity: Number(roomCapacity),
        occupied: 0,
        rent: Number(roomRent),
        deposit: Number(roomDeposit),
        amenities: roomAmenities,
        images: ["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80"],
        available: true,
      });
      setShowAddRoomModal(false);
      setRoomRent(""); setRoomDeposit("");
      const updatedRooms = await getRoomsByHostel(managingRoomsHostel.id);
      setHostelRoomsList(updatedRooms);
    } catch (err) {
      alert("Failed to add room type. Please try again.");
    } finally {
      setRoomSubmitting(false);
    }
  }

  async function handleDeleteRoomItem(roomId: string) {
    if (!confirm("Are you sure you want to delete this room type?")) return;
    if (!managingRoomsHostel?.id) return;
    await deleteRoom(roomId);
    const updated = await getRoomsByHostel(managingRoomsHostel.id);
    setHostelRoomsList(updated);
  }

  // Hostel image upload
  const [hostelImages, setHostelImages] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imageUploading, setImageUploading] = useState(false);
  const hostelImageRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (authLoading) return;
    const isAllowed = role === "owner" || role === "admin" || (user?.email && user.email.toLowerCase() === "yuvrajlaptop2008@gmail.com");
    if (!isAllowed) {
      navigate("/");
      return;
    }
    loadData();
  }, [role, user, authLoading]);

  async function loadData() {
    if (!user) return;
    setLoading(true);
    const data = await getHostelsByOwner(user.uid);
    setHostels(data);

    if (role === "admin") {
      setIsOwnerApproved(true);
      setKycStatus("approved");
      setLoading(false);
      return;
    }

    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const d = snap.data();
        const approved = d.verified === true || d.verificationStatus === "approved";
        setIsOwnerApproved(approved);
        setKycStatus(d.verificationStatus || (approved ? "approved" : "unverified"));
        setBusinessName(d.businessName || "");
        setGovtIdType(d.govtIdType || "Aadhaar");
        setGovtIdNumber(d.govtIdNumber || "");
        setLicenseNumber(d.licenseNumber || "");
        setBankAccount(d.bankAccount || "");
        setIfscCode(d.ifscCode || "");
        setUpiId(d.upiId || "");
        setRejectionReason(d.rejectionReason || "");
        setGovtIdProofURL(d.govtIdProofURL || "");
        setGovtIdProofFileName(d.govtIdProofFileName || "");
        setPhone(d.phone || "");
      }
    } catch {}
    setLoading(false);
  }

  function resetForm() {
    setPropertyType("hostel"); setTitle(""); setDescription(""); setCity(""); setAddress("");
    setRent(""); setDeposit(""); setGender("both");
    setTotalRooms(""); setAmenities([]); setPhone(""); setWhatsapp("");
    setInTime("10:00 PM"); setRules(""); setCollegeNearby(""); setDistanceToCollege("");
    setGoogleMapsUrl(""); setLatitude(""); setLongitude("");
    setHostelImages([]); setImageFiles([]);
    setEditId(null); setShowForm(false);
  }

  function handleEdit(h: HostelData) {
    setEditId(h.id!);
    setPropertyType(h.type || "hostel");
    setTitle(h.title);
    setDescription(h.description);
    setCity(h.city);
    setAddress(h.address);
    setRent(String(h.rent));
    setDeposit(String(h.deposit));
    setGender(h.gender);
    setTotalRooms(String(h.totalRooms));
    setAmenities(h.amenities);
    setPhone(h.ownerPhone || "");
    setWhatsapp(h.ownerWhatsApp || h.ownerPhone || "");
    setInTime(h.inTime || "10:00 PM");
    setRules(h.rules || "");
    setCollegeNearby(h.collegeNearby || "");
    setDistanceToCollege(h.distanceToCollege || "");
    setGoogleMapsUrl(h.googleMapsUrl || "");
    setLatitude(h.latitude ? String(h.latitude) : "");
    setLongitude(h.longitude ? String(h.longitude) : "");
    setHostelImages(h.images || []);
    setImageFiles([]);
    setShowForm(true);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) {
      alert("Invalid file type. Please upload a JPEG, PNG, WebP image or PDF document.");
      return;
    }
    if (file.size > 400 * 1024) {
      alert("File too large. Maximum size is 400 KB.");
      return;
    }
    setGovtIdFile(file);
  }

  function handleHostelImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const remaining = MAX_HOSTEL_IMAGES - hostelImages.length - imageFiles.length;
    if (remaining <= 0) {
      alert(`Maximum ${MAX_HOSTEL_IMAGES} images allowed.`);
      return;
    }
    const valid = files.slice(0, remaining).filter(f => {
      if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return false;
      if (f.size > 400 * 1024) {
        alert(`"${f.name}" exceeds 400 KB limit.`);
        return false;
      }
      return true;
    });
    setImageFiles(prev => [...prev, ...valid]);
  }

  function removeExistingImage(idx: number) {
    setHostelImages(prev => prev.filter((_, i) => i !== idx));
  }

  function removeNewImage(idx: number) {
    setImageFiles(prev => prev.filter((_, i) => i !== idx));
  }

  async function handleKYCSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!govtIdNumber.trim()) { alert("Govt ID Number is required."); return; }
    if (!bankAccount.trim() || !ifscCode.trim()) { alert("Bank Account and IFSC Code are required."); return; }
    if (!upiId.trim()) { alert("Compulsory UPI ID / UPI Number is required."); return; }

    setLoading(true);
    setUploadProgress("");

    let proofURL = govtIdProofURL;
    let proofFileName = govtIdProofFileName;

    if (govtIdFile) {
      try {
        setUploadProgress("Uploading Govt ID proof document...");
        proofURL = await uploadKYCDocument(user.uid, govtIdFile);
        proofFileName = govtIdFile.name;
        setGovtIdProofURL(proofURL);
        setGovtIdProofFileName(proofFileName);
        setUploadProgress("✅ Document uploaded!");
      } catch {
        setUploadProgress("❌ Upload failed. Please try again.");
        setLoading(false);
        return;
      }
    }

    await submitOwnerKYC(user.uid, {
      govtIdType, govtIdNumber, licenseNumber, bankAccount, ifscCode, upiId,
      govtIdProofURL: proofURL, govtIdProofFileName: proofFileName,
    });

    setSuccess("KYC submitted! Admin will verify shortly.");
    setShowKYCForm(false);
    setGovtIdFile(null);
    setUploadProgress("");
    await loadData();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !isOwnerApproved) return;
    setLoading(true);
    setSuccess("");
    setImageUploading(true);

    // Upload new images
    const uploadedURLs: string[] = [];
    for (const file of imageFiles) {
      try {
        const url = await uploadHostelImage(editId || "new_" + Date.now(), file);
        uploadedURLs.push(url);
      } catch (err) {
        console.warn("Image upload failed:", err);
      }
    }

    const allImages = [...hostelImages, ...uploadedURLs];
    setImageUploading(false);

    const data = {
      ownerId: user.uid,
      ownerName: user.displayName || businessName || "",
      ownerPhone: phone,
      ownerWhatsApp: whatsapp || phone,
      type: propertyType,
      inTime,
      rules,
      collegeNearby,
      distanceToCollege,
      title, description, city, address,
      googleMapsUrl: googleMapsUrl.trim(),
      latitude: Number(latitude) || 0,
      longitude: Number(longitude) || 0,
      rent: Number(rent),
      deposit: Number(deposit),
      gender,
      amenities,
      images: allImages,
      available: true,
      totalRooms: Number(totalRooms),
      occupiedRooms: 0,
    };

    if (editId) {
      await updateHostel(editId, data);
      setSuccess("Hostel updated!");
    } else {
      await addHostel(data);
      setSuccess("Hostel added! Admin will verify before it goes live.");
    }

    resetForm();
    await loadData();
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this hostel?")) return;
    await deleteHostel(id);
    await loadData();
  }

  async function handleToggleAvailable(h: HostelData) {
    if (!h.id) return;
    await updateHostel(h.id, { available: !h.available });
    await loadData();
  }

  function toggleAmenity(a: string) {
    setAmenities(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);
  }

  const totalImgCount = hostelImages.length + imageFiles.length;

  return (
    <div className="owner-hostels-page container">
      <div className="owner-header">
        <div>
          <h1>🏨 My Hostels & Business Hub</h1>
          <p className="text-muted">Manage your hostel listings, photos, and availability</p>
        </div>
        {!showForm && (
          <button
            className={`btn ${isOwnerApproved ? "btn-primary" : "btn-secondary"}`}
            onClick={() => {
              if (!isOwnerApproved) { setShowKYCForm(true); return; }
              setShowForm(true);
            }}
            disabled={!isOwnerApproved}
          >
            {isOwnerApproved ? "➕ Add New Hostel" : "🔒 Add Hostel (KYC Required)"}
          </button>
        )}
      </div>

      {/* Student Enquiries Quick Banner */}
      {enquiries.length > 0 && (
        <div className="card p-lg mb-xl card-glass">
          <div className="flex-between mb-sm">
            <h3 className="flex items-center gap-xs">
              📩 Student Room Enquiries ({enquiries.filter(e => e.status === "pending").length} Pending)
            </h3>
            <button className="btn btn-secondary btn-xs" onClick={() => navigate("/dashboard")}>
              📊 View All on Dashboard
            </button>
          </div>
          <div className="grid grid-3 gap-md mt-sm">
            {enquiries.slice(0, 3).map((enq) => (
              <div key={enq.id} className="card p-sm bg-surface border">
                <div className="flex-between">
                  <strong>{enq.studentName}</strong>
                  <span className={`badge ${enq.status === "pending" ? "badge-warning" : "badge-success"}`}>
                    {enq.status.toUpperCase()}
                  </span>
                </div>
                <span className="text-xs text-muted block mt-2xs">🏡 {enq.hostelTitle} • {enq.sharingType}</span>
                <p className="text-xs text-muted mt-xs line-clamp-2">"{enq.message}"</p>
                <div className="flex gap-xs mt-sm">
                  <a
                    href={`https://wa.me/${enq.studentPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi ${enq.studentName}! Regarding your enquiry for ${enq.hostelTitle}:`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-whatsapp btn-xs flex-1 justify-center"
                    onClick={() => enq.id && updateEnquiryStatus(enq.id, "replied")}
                  >
                    <WhatsAppIcon size={12} color="#fff" /> Reply WA
                  </a>
                  <a href={`tel:${enq.studentPhone}`} className="btn btn-secondary btn-xs">
                    📞 Call
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KYC Banner — Only show if not verified yet */}
      {kycStatus !== "approved" && (
        <div className="card kyc-banner-card mb-xl">
        <div className="kyc-banner-header">
          <div>
            <h3>
              🛡️ Owner Identity Verification:{" "}
              <span className={`badge ${kycStatus === "approved" ? "badge-success" : kycStatus === "pending_verification" ? "badge-warning" : kycStatus === "rejected" ? "badge-error" : "badge-secondary"}`}>
                {kycStatus === "approved" ? "✅ Verified" : kycStatus === "pending_verification" ? "⏳ Pending" : kycStatus === "rejected" ? "✕ Rejected" : "⚠️ Required"}
              </span>
            </h3>
            <p className="text-muted text-sm mt-xs">
              {kycStatus === "approved" ? `Verified as ${businessName || "Owner"}. You can publish hostels.`
                : kycStatus === "pending_verification" ? "Documents submitted. Awaiting admin approval."
                : kycStatus === "rejected" ? `Rejected: "${rejectionReason}". Update below.`
                : "Submit Govt ID & Bank details to get approved."}
            </p>
          </div>
          {kycStatus !== "approved" && (
            <button className="btn btn-secondary btn-sm" onClick={() => setShowKYCForm(!showKYCForm)}>
              {showKYCForm ? "✕ Hide" : "📝 Fill KYC Form"}
            </button>
          )}
        </div>

        {govtIdProofURL && (
          <div className="kyc-uploaded-proof mt-md">
            <span className="text-sm text-muted">📎 Uploaded Proof:</span>
            <a href={govtIdProofURL} target="_blank" rel="noopener noreferrer" className="proof-link">
              📄 {govtIdProofFileName || "View Document"}
            </a>
          </div>
        )}

        {(showKYCForm || kycStatus === "unverified" || kycStatus === "rejected") && kycStatus !== "approved" && kycStatus !== "pending_verification" && (
          <form onSubmit={handleKYCSubmit} className="kyc-form mt-md">
            <h4 className="mb-sm">Owner Documents & Bank Details</h4>
            <div className="form-row">
              <div className="form-group">
                <label>Govt ID Type *</label>
                <select className="input" value={govtIdType} onChange={(e) => setGovtIdType(e.target.value)}>
                  <option value="Aadhaar">Aadhaar Card</option>
                  <option value="PAN">PAN Card</option>
                  <option value="Passport">Passport</option>
                  <option value="Voter ID">Voter ID</option>
                  <option value="Driving License">Driving License</option>
                </select>
              </div>
              <div className="form-group">
                <label>Govt ID Number *</label>
                <input type="text" className="input" placeholder="e.g. XXXX XXXX 1234" value={govtIdNumber} onChange={(e) => setGovtIdNumber(e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label>📎 Upload Govt ID Proof (PDF or Image) *</label>
              <div className="file-upload-zone" onClick={() => fileInputRef.current?.click()}>
                <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleFileSelect} className="file-input-hidden" />
                {govtIdFile ? (
                  <div className="file-selected">
                    <span className="file-icon">{govtIdFile.type === "application/pdf" ? "📄" : "🖼️"}</span>
                    <div><strong>{govtIdFile.name}</strong> <span className="text-muted text-sm">({(govtIdFile.size / 1024).toFixed(0)} KB)</span></div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); setGovtIdFile(null); }}>✕</button>
                  </div>
                ) : govtIdProofURL ? (
                  <div className="file-selected"><span className="file-icon">✅</span><div><strong>{govtIdProofFileName || "Uploaded"}</strong> <span className="text-muted text-sm">— Click to replace</span></div></div>
                ) : (
                  <div className="file-placeholder"><span className="upload-icon">📤</span><span>Click to upload {govtIdType} copy</span><span className="text-muted text-sm">PDF, JPEG, PNG, WebP (Max 400 KB)</span></div>
                )}
              </div>
              {uploadProgress && <p className="text-sm mt-xs">{uploadProgress}</p>}
            </div>
            <div className="form-group">
              <label>Property License / Reg. No. (Optional)</label>
              <input type="text" className="input" placeholder="e.g. MH/PUN/2026/9821" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Bank Account Number *</label>
                <input type="text" className="input" placeholder="Account Number" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Bank IFSC Code *</label>
                <input type="text" className="input" placeholder="e.g. SBIN0001234" value={ifscCode} onChange={(e) => setIfscCode(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>UPI ID / UPI Phone Number (Compulsory) *</label>
                <input type="text" className="input" placeholder="e.g. 9876543210@upi or owner@okicici" value={upiId} onChange={(e) => setUpiId(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Submitting..." : "📩 Submit KYC"}
            </button>
          </form>
        )}
      </div>
      )}

      {/* Stats */}
      <div className="grid grid-4 mb-xl">
        <div className="card stat-card-mini"><span className="stat-mini-icon">🏨</span><span className="stat-mini-value">{hostels.length}</span><span className="stat-mini-label">Total</span></div>
        <div className="card stat-card-mini"><span className="stat-mini-icon">✅</span><span className="stat-mini-value">{hostels.filter(h => h.verified).length}</span><span className="stat-mini-label">Live</span></div>
        <div className="card stat-card-mini"><span className="stat-mini-icon">🟢</span><span className="stat-mini-value">{hostels.filter(h => h.available).length}</span><span className="stat-mini-label">Available</span></div>
        <div className="card stat-card-mini"><span className="stat-mini-icon">🛏️</span><span className="stat-mini-value">{hostels.reduce((s, h) => s + (h.totalRooms || 0), 0)}</span><span className="stat-mini-label">Rooms</span></div>
      </div>

      {success && <div className="alert alert-success">{success}</div>}

      {/* Add/Edit Hostel Form */}
      {showForm && (
        <div className="card add-hostel-form mb-xl">
          <div className="form-header">
            <h2>{editId ? "✏️ Edit Hostel" : "➕ Add New Hostel"}</h2>
            <button className="btn btn-ghost btn-sm" onClick={resetForm}>✕ Cancel</button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group mb-md">
              <label>🏠 Property Category / Accommodation Type *</label>
              <div className="role-selector">
                {(["hostel", "pg", "apartment"] as const).map(pt => (
                  <button type="button" key={pt} className={`chip ${propertyType === pt ? "active" : ""}`} onClick={() => setPropertyType(pt)}>
                    {pt === "hostel" ? "🏨 Student Hostel" : pt === "pg" ? "🏡 Paying Guest (PG)" : "🏢 Luxury Student Flat / Apartment"}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group"><label>Hostel / PG Name *</label><input type="text" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Royal Student Hostel / PG" required /></div>
              <div className="form-group"><label>City *</label><select className="input" value={city} onChange={(e) => setCity(e.target.value)} required><option value="">Select City</option>{CITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
            </div>
            <div className="form-group"><label>Full Address *</label><input type="text" className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="42, MG Road, Near XYZ College" required /></div>
            
            <div className="form-row">
              <div className="form-group">
                <label>🎓 Nearby College / University Campus</label>
                <input type="text" className="input" value={collegeNearby} onChange={(e) => setCollegeNearby(e.target.value)} placeholder="e.g. St. Xavier's College / Symbiosis / IIT Bombay" />
              </div>
              <div className="form-group">
                <label>🚶 Walking Distance / Time to College</label>
                <input type="text" className="input" value={distanceToCollege} onChange={(e) => setDistanceToCollege(e.target.value)} placeholder="e.g. 200m (3 min walk)" />
              </div>
            </div>
            
            <div className="form-group">
              <label>🗺️ Google Maps Share Link / Location Search Query (Optional)</label>
              <input
                type="text"
                className="input"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="Paste Google Maps URL or search term (e.g. Fort, Mumbai)"
              />
              <span className="text-muted text-sm mt-xs">
                💡 Paste a Google Maps share link or location query. Students will see this map location directly on your hostel page.
              </span>
            </div>

            <div className="form-group"><label>Description</label><textarea className="input textarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your hostel..." rows={3} /></div>

            <div className="form-row">
              <div className="form-group"><label>Monthly Rent (₹) *</label><input type="number" className="input" value={rent} onChange={(e) => setRent(e.target.value)} placeholder="5000" required /></div>
              <div className="form-group"><label>Security Deposit (₹) *</label><input type="number" className="input" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="10000" required /></div>
              <div className="form-group"><label>Total Rooms *</label><input type="number" className="input" value={totalRooms} onChange={(e) => setTotalRooms(e.target.value)} placeholder="20" required /></div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Owner Contact Phone *</label>
                <input type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" required />
              </div>
              <div className="form-group">
                <label>💬 Owner WhatsApp Number</label>
                <input type="tel" className="input" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+91 98765 43210" />
                <span className="text-muted text-xs mt-xs">Students will use this for instant WhatsApp inquiries.</span>
              </div>
              <div className="form-group">
                <label>⏰ Gate In-Time / Curfew (Optional)</label>
                <input type="text" className="input" value={inTime} onChange={(e) => setInTime(e.target.value)} placeholder="e.g. 10:00 PM or No Curfew" />
              </div>
            </div>

            <div className="form-group">
              <label>📜 Hostel Rules & Policies (Optional)</label>
              <textarea className="input textarea" value={rules} onChange={(e) => setRules(e.target.value)} placeholder="e.g. No smoking inside rooms. Visitors allowed till 8 PM with pre-permission." rows={2} />
            </div>

            <div className="form-group"><label>Gender Preference</label>
              <div className="role-selector">
                {(["boys", "girls", "both"] as const).map(g => (
                  <button type="button" key={g} className={`chip ${gender === g ? "active" : ""}`} onClick={() => setGender(g)}>
                    {g === "boys" ? "🧑 Boys" : g === "girls" ? "👩 Girls" : "👫 Co-ed"}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group"><label>Amenities</label>
              <div className="amenity-grid">
                {AMENITY_OPTIONS.map(a => (
                  <label key={a} className={`amenity-chip ${amenities.includes(a) ? "selected" : ""}`}>
                    <input type="checkbox" checked={amenities.includes(a)} onChange={() => toggleAmenity(a)} />{a}
                  </label>
                ))}
              </div>
            </div>

            {/* Hostel Image Upload */}
            <div className="form-group">
              <label>📷 Hostel Photos (up to {MAX_HOSTEL_IMAGES}, max 400 KB each)</label>

              {/* Existing + New image previews */}
              {(hostelImages.length > 0 || imageFiles.length > 0) && (
                <div className="hostel-image-previews">
                  {hostelImages.map((url, i) => (
                    <div key={`existing-${i}`} className="img-preview-item">
                      <img src={url} alt={`Hostel ${i + 1}`} />
                      <button type="button" className="img-remove-btn" onClick={() => removeExistingImage(i)}>✕</button>
                    </div>
                  ))}
                  {imageFiles.map((file, i) => (
                    <div key={`new-${i}`} className="img-preview-item">
                      <img src={URL.createObjectURL(file)} alt={file.name} />
                      <button type="button" className="img-remove-btn" onClick={() => removeNewImage(i)}>✕</button>
                      <span className="img-new-badge">NEW</span>
                    </div>
                  ))}
                </div>
              )}

              {totalImgCount < MAX_HOSTEL_IMAGES && (
                <div className="file-upload-zone mt-sm" onClick={() => hostelImageRef.current?.click()}>
                  <input ref={hostelImageRef} type="file" accept=".jpg,.jpeg,.png,.webp" multiple onChange={handleHostelImageSelect} className="file-input-hidden" />
                  <div className="file-placeholder">
                    <span className="upload-icon">📷</span>
                    <span>Click to add hostel photos ({totalImgCount}/{MAX_HOSTEL_IMAGES})</span>
                    <span className="text-muted text-sm">JPEG, PNG, WebP (Max 400 KB each)</span>
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading || imageUploading || !isOwnerApproved}>
              {imageUploading ? "Uploading images..." : loading ? "Saving..." : editId ? "💾 Update Hostel" : "➕ Add Hostel"}
            </button>
          </form>
        </div>
      )}

      {/* Hostel List */}
      {!showForm && (
        <div className="hostel-grid">
          {hostels.length === 0 ? (
            <div className="card no-results">
              <span className="no-results-icon">🏨</span>
              <h3>No Hostels Yet</h3>
              <p className="text-muted">{isOwnerApproved ? "Add your first hostel listing" : "Submit KYC and get approved first"}</p>
              {isOwnerApproved && <button className="btn btn-primary mt-md" onClick={() => setShowForm(true)}>➕ Add Hostel</button>}
            </div>
          ) : (
            hostels.map(h => (
              <div key={h.id} className="card hostel-mgmt-card">
                {/* Image preview strip */}
                {h.images?.length > 0 && (
                  <div className="hostel-card-images">
                    {h.images.slice(0, 3).map((url, i) => (
                      <img key={i} src={url} alt={`${h.title} ${i + 1}`} className="hostel-card-thumb" />
                    ))}
                    {h.images.length > 3 && <span className="more-images-badge">+{h.images.length - 3}</span>}
                  </div>
                )}
                <div className="hostel-mgmt-header">
                  <div>
                    <h3>{h.title}</h3>
                    <p className="text-muted">📍 {h.address}, {h.city}</p>
                    {h.ownerPhone && <p className="text-muted text-sm">📞 {h.ownerPhone}</p>}
                  </div>
                  <div className="hostel-badges">
                    <span className={`badge ${h.verified ? "badge-success" : "badge-warning"}`}>
                      {h.verified ? "🚀 Live" : "⏳ Pending"}
                    </span>
                    <span className={`badge ${h.available ? "badge-primary" : "badge-error"}`}>
                      {h.available ? "Open" : "Closed"}
                    </span>
                  </div>
                </div>
                <div className="hostel-mgmt-stats">
                  <div className="hm-stat"><span className="hm-label">Rent</span><strong>₹{h.rent?.toLocaleString("en-IN")}/mo</strong></div>
                  <div className="hm-stat"><span className="hm-label">Deposit</span><strong>₹{h.deposit?.toLocaleString("en-IN")}</strong></div>
                  <div className="hm-stat"><span className="hm-label">Rooms</span><strong>{h.occupiedRooms || 0}/{h.totalRooms}</strong></div>
                  <div className="hm-stat"><span className="hm-label">Gender</span><strong>{h.gender === "boys" ? "🧑 Boys" : h.gender === "girls" ? "👩 Girls" : "👫 Co-ed"}</strong></div>
                </div>
                {h.amenities?.length > 0 && (
                  <div className="hostel-mgmt-amenities">{h.amenities.map(a => <span key={a} className="chip chip-sm">{a}</span>)}</div>
                )}
                <div className="hostel-mgmt-actions">
                  <button
                    className={`btn ${h.available ? "btn-ghost" : "btn-primary"} btn-sm`}
                    onClick={() => handleToggleAvailable(h)}
                  >
                    {h.available ? "🔴 Mark Closed" : "🟢 Mark Available"}
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => openRoomManagement(h)}>
                    🛏️ Manage Rooms
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(h)}>✏️ Edit</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(h.id!)}>🗑️ Delete</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 🛏️ ROOM TYPES MANAGEMENT MODAL */}
      {managingRoomsHostel && (
        <div className="modal-backdrop animate-fade-in" style={{ zIndex: 1100 }}>
          <div className="modal-card p-xl card card-glass" style={{ maxWidth: '650px', width: '90%' }}>
            <div className="flex-between border-b pb-md mb-md">
              <div>
                <h3 className="flex items-center gap-xs text-xl">
                  🛏️ Manage Room Types — {managingRoomsHostel.title}
                </h3>
                <p className="text-xs text-muted mt-2xs">Add single, double, triple sharing rooms, rent, deposits & amenities</p>
              </div>
              <button className="btn-icon" onClick={() => setManagingRoomsHostel(null)}>✕</button>
            </div>

            {/* Existing Rooms List */}
            <div className="mb-lg">
              <div className="flex-between items-center mb-sm">
                <h4 className="font-display">Active Room Categories ({hostelRoomsList.length})</h4>
                <button className="btn btn-primary btn-sm" onClick={() => setShowAddRoomModal(true)}>
                  ➕ Add New Room Type
                </button>
              </div>

              {hostelRoomsList.length === 0 ? (
                <div className="p-lg card text-center bg-surface border">
                  <span className="text-2xl block mb-xs">🛏️</span>
                  <p className="text-xs text-muted">No custom room types added yet. Default single & double sharing are auto-displayed for students!</p>
                </div>
              ) : (
                <div className="grid grid-1 gap-sm">
                  {hostelRoomsList.map((r) => (
                    <div key={r.id} className="card p-md bg-surface border flex-between items-center">
                      <div>
                        <div className="flex items-center gap-xs">
                          <strong className="text-md capitalize">{r.type} Sharing Room</strong>
                          <span className="badge badge-success text-xs">{r.capacity - r.occupied} beds left</span>
                        </div>
                        <p className="text-sm font-semibold text-primary mt-2xs">
                          ₹{r.rent.toLocaleString("en-IN")}/mo <span className="text-xs text-muted font-normal">+ ₹{r.deposit.toLocaleString("en-IN")} deposit</span>
                        </p>
                        <div className="flex gap-2xs mt-xs">
                          {r.amenities.map((a, i) => (
                            <span key={i} className="chip chip-sm">{a}</span>
                          ))}
                        </div>
                      </div>
                      <button className="btn btn-ghost text-error btn-sm" onClick={() => handleDeleteRoomItem(r.id!)}>
                        🗑️ Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Room Modal Sub-form */}
            {showAddRoomModal && (
              <form onSubmit={handleAddRoomSubmit} className="card p-lg border bg-surface mt-md">
                <h4 className="mb-md font-display text-primary">✨ Add Room Category</h4>

                <div className="grid grid-2 gap-md mb-sm">
                  <div className="form-group">
                    <label>Sharing Type *</label>
                    <select className="input" value={roomType} onChange={(e) => setRoomType(e.target.value)}>
                      <option value="single">Single Sharing</option>
                      <option value="double">Double Sharing</option>
                      <option value="triple">Triple Sharing</option>
                      <option value="four">Four Sharing</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Bed Capacity *</label>
                    <input type="number" className="input" value={roomCapacity} onChange={(e) => setRoomCapacity(e.target.value)} required min="1" />
                  </div>
                </div>

                <div className="grid grid-2 gap-md mb-sm">
                  <div className="form-group">
                    <label>Monthly Rent (₹) *</label>
                    <input type="number" className="input" value={roomRent} onChange={(e) => setRoomRent(e.target.value)} placeholder="e.g. 8500" required />
                  </div>
                  <div className="form-group">
                    <label>Security Deposit (₹) *</label>
                    <input type="number" className="input" value={roomDeposit} onChange={(e) => setRoomDeposit(e.target.value)} placeholder="e.g. 15000" required />
                  </div>
                </div>

                <div className="form-group mb-md">
                  <label>Room Amenities (comma separated)</label>
                  <input
                    type="text"
                    className="input"
                    value={roomAmenities.join(", ")}
                    onChange={(e) => setRoomAmenities(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                    placeholder="AC, Attached Bath, Study Desk, Balcony"
                  />
                </div>

                <div className="flex justify-end gap-sm">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowAddRoomModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={roomSubmitting}>
                    {roomSubmitting ? "Adding..." : "💾 Save Room Category"}
                  </button>
                </div>
              </form>
            )}

            <div className="flex justify-end mt-lg">
              <button className="btn btn-secondary" onClick={() => setManagingRoomsHostel(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
