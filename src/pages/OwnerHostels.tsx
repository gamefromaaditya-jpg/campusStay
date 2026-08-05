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
  updateRoom,
  deleteRoom,
  type HostelData,
  type RoomData,
} from "../services/hostel";
import { submitOwnerKYC } from "../services/auth";
import { uploadKYCDocument, uploadHostelImage } from "../services/storage";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../config/firebase";
import { onCollegesList, type College } from "../services/college";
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

  const [collegesList, setCollegesList] = useState<College[]>([]);

  useEffect(() => {
    const unsubCol = onCollegesList((list) => {
      setCollegesList(list || []);
    });
    return () => unsubCol();
  }, []);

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
  const [propertyType, setPropertyType] = useState<"hostel" | "apartment">("hostel");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [rent, setRent] = useState("");
  const [deposit, setDeposit] = useState("");
  const [gender, setGender] = useState<"boys" | "girls" | "both">("both");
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
  const [foodIncluded, setFoodIncluded] = useState(false);
  const [electricityIncluded, setElectricityIncluded] = useState(false);
  const [minStay, setMinStay] = useState("1 month");
  const [noticePeriod, setNoticePeriod] = useState("1 month");

  // Hostel image upload
  // Room Management State
  const [managingRoomsHostel, setManagingRoomsHostel] = useState<HostelData | null>(null);
  const [hostelRoomsList, setHostelRoomsList] = useState<RoomData[]>([]);
  const [hostelsRoomMap, setHostelsRoomMap] = useState<Record<string, RoomData[]>>({});
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomType, setRoomType] = useState("double");
  const [roomCapacity, setRoomCapacity] = useState("2");
  const [roomRent, setRoomRent] = useState("");
  const [roomDeposit, setRoomDeposit] = useState("");
  const [roomAmenities, setRoomAmenities] = useState<string[]>(["AC", "Attached Bath", "Study Desk"]);
  const [roomSubmitting, setRoomSubmitting] = useState(false);

  async function openRoomManagement(h: HostelData) {
    setManagingRoomsHostel(h);
    setEditingRoomId(null);
    setShowAddRoomModal(false);
    if (h.id) {
      const rooms = await getRoomsByHostel(h.id);
      setHostelRoomsList(rooms);
      setHostelsRoomMap((prev) => ({ ...prev, [h.id!]: rooms }));
    }
  }

  async function refreshHostelRooms(hostelId: string) {
    try {
      const rms = await getRoomsByHostel(hostelId);
      setHostelsRoomMap((prev) => ({ ...prev, [hostelId]: rms }));
      setHostelRoomsList(rms);
    } catch {}
  }

  function handleEditRoomCategory(r: RoomData) {
    setEditingRoomId(r.id!);
    setRoomType(r.type);
    setRoomCapacity(String(r.capacity));
    setRoomRent(String(r.rent));
    setRoomDeposit(String(r.deposit));
    setRoomAmenities(r.amenities || []);
    setShowAddRoomModal(true);
  }

  async function handleAddRoomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!managingRoomsHostel?.id) return;
    if (!roomRent || !roomDeposit) { alert("Please enter Rent and Deposit."); return; }
    setRoomSubmitting(true);
    try {
      if (editingRoomId) {
        await updateRoom(editingRoomId, {
          type: roomType as RoomData["type"],
          capacity: Number(roomCapacity),
          rent: Number(roomRent),
          deposit: Number(roomDeposit),
          amenities: roomAmenities,
        });
      } else {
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
      }
      setShowAddRoomModal(false);
      setEditingRoomId(null);
      setRoomRent(""); setRoomDeposit(""); setRoomAmenities(["AC", "Attached Bath", "Study Desk"]);
      const updatedRooms = await getRoomsByHostel(managingRoomsHostel.id);
      setHostelRoomsList(updatedRooms);
    } catch (err) {
      alert("Failed to save room category. Please try again.");
    } finally {
      setRoomSubmitting(false);
    }
  }

  async function handleDeleteRoomItem(roomId: string) {
    if (!confirm("Are you sure you want to delete this room category?")) return;
    const targetHostelId = managingRoomsHostel?.id;
    try {
      setHostelRoomsList((prev) => prev.filter((r) => r.id !== roomId));
      if (targetHostelId) {
        setHostelsRoomMap((prev) => ({
          ...prev,
          [targetHostelId]: (prev[targetHostelId] || []).filter((r) => r.id !== roomId),
        }));
      }
      await deleteRoom(roomId);
      if (targetHostelId) {
        const updated = await getRoomsByHostel(targetHostelId);
        setHostelRoomsList(updated);
        setHostelsRoomMap((prev) => ({ ...prev, [targetHostelId]: updated }));
      }
    } catch {
      alert("Failed to delete room category. Please try again.");
    }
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

    // Fetch rooms for all hostels in parallel
    const rMap: Record<string, RoomData[]> = {};
    await Promise.all(
      data.map(async (h) => {
        if (h.id) {
          try {
            const rms = await getRoomsByHostel(h.id);
            rMap[h.id] = rms;
          } catch {}
        }
      })
    );
    setHostelsRoomMap(rMap);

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
    setAmenities([]); setWhatsapp("");
    setInTime("10:00 PM"); setRules(""); setCollegeNearby(""); setDistanceToCollege("");
    setGoogleMapsUrl(""); setLatitude(""); setLongitude("");
    setFoodIncluded(false); setElectricityIncluded(false);
    setMinStay("1 month"); setNoticePeriod("1 month");
    setHostelImages([]); setImageFiles([]);
    setEditId(null); setShowForm(false);
  }

  function handleEdit(h: HostelData) {
    setEditId(h.id!);
    setPropertyType(h.type === "apartment" ? "apartment" : "hostel");
    setTitle(h.title);
    setDescription(h.description);
    setCity(h.city);
    setAddress(h.address);
    setRent(String(h.rent));
    setDeposit(String(h.deposit));
    setGender(h.gender);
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
    setFoodIncluded(h.foodIncluded === true);
    setElectricityIncluded(h.electricityIncluded === true);
    setMinStay(h.minStay || "1 month");
    setNoticePeriod(h.noticePeriod || "1 month");
    setHostelImages(h.images || []);
    setImageFiles([]);
    setShowForm(true);
  }

  async function handleToggleAvailable(h: HostelData) {
    if (!h.id) return;
    const newStatus = !h.available;
    try {
      await updateHostel(h.id, { available: newStatus });
      setHostels((prev) =>
        prev.map((item) => (item.id === h.id ? { ...item, available: newStatus } : item))
      );
    } catch {
      alert("Failed to update status. Please try again.");
    }
  }

  async function handleUpdateRoomOccupied(roomId: string, newOccupied: number, capacity: number) {
    if (!managingRoomsHostel?.id) return;
    const isAvail = newOccupied < capacity;
    try {
      await updateRoom(roomId, { occupied: newOccupied, available: isAvail });
      const updated = await getRoomsByHostel(managingRoomsHostel.id);
      setHostelRoomsList(updated);
    } catch {
      alert("Failed to update room occupancy.");
    }
  }

  async function handleToggleRoomAvailable(roomId: string, currentAvailable: boolean) {
    if (!managingRoomsHostel?.id) return;
    try {
      await updateRoom(roomId, { available: !currentAvailable });
      const updated = await getRoomsByHostel(managingRoomsHostel.id);
      setHostelRoomsList(updated);
    } catch {
      alert("Failed to update room availability.");
    }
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
      totalRooms: 0,
      occupiedRooms: 0,
      foodIncluded,
      electricityIncluded,
      minStay,
      noticePeriod,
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
    if (!confirm("Are you sure you want to permanently delete this hostel listing?")) return;
    try {
      setHostels((prev) => prev.filter((h) => h.id !== id));
      await deleteHostel(id);
      await loadData();
    } catch {
      alert("Failed to delete hostel. Please try again.");
      await loadData();
    }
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

      {/* KYC Banner — Only show for non-admin owners if not verified yet */}
      {role !== "admin" && kycStatus !== "approved" && (
        <div className="card kyc-banner-card mb-xl">
          <div className="kyc-banner-header">
            <div>
              <h3>
                🛡️ Owner Identity Verification:{" "}
                <span className={`badge ${kycStatus === "approved" ? "badge-success" : kycStatus === "pending_verification" ? "badge-warning" : kycStatus === "rejected" ? "badge-error" : "badge-secondary"}`}>
                  {kycStatus === "approved" ? "✅ Verified" : kycStatus === "pending_verification" ? "⏳ Pending Review" : kycStatus === "rejected" ? "✕ Rejected" : "⚠️ Required"}
                </span>
              </h3>
              <p className="text-muted text-sm mt-xs">
                {kycStatus === "approved" ? `Verified as ${businessName || "Owner"}. You can publish hostels.`
                  : kycStatus === "pending_verification" ? "Documents submitted. Awaiting admin approval."
                  : kycStatus === "rejected" ? `Rejected: "${rejectionReason}". Update details on verification page.`
                  : "Submit Govt ID & Bank details on dedicated verification page to get approved."}
              </p>
            </div>
            {kycStatus !== "approved" && kycStatus !== "pending_verification" && (
              <button className="btn btn-primary btn-sm" onClick={() => navigate("/owner-verification")}>
                📝 Complete Verification Page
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
                {(["hostel", "apartment"] as const).map(pt => (
                  <button type="button" key={pt} className={`chip ${propertyType === pt ? "active" : ""}`} onClick={() => setPropertyType(pt)}>
                    {pt === "hostel" ? "🏨 Student Hostel" : "🏢 Student Flat / Apartment"}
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
                <input
                  type="text"
                  className="input"
                  list="colleges-datalist"
                  value={collegeNearby}
                  onChange={(e) => setCollegeNearby(e.target.value)}
                  placeholder="Select or type college name (e.g. SPIT / Symbiosis / IIT Bombay)"
                />
                <datalist id="colleges-datalist">
                  {collegesList.map((c) => (
                    <option key={c.id || c.name} value={c.name}>
                      {c.city ? `${c.name} (${c.city})` : c.name}
                    </option>
                  ))}
                </datalist>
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
            </div>

            <div className="form-row mt-sm">
              <div className="form-group"><label>Minimum Stay Period</label>
                <select className="input" value={minStay} onChange={(e) => setMinStay(e.target.value)}>
                  <option value="1 month">1 Month</option>
                  <option value="3 months">3 Months</option>
                  <option value="6 months">6 Months</option>
                  <option value="11 months">11 Months (Full Year)</option>
                </select>
              </div>
              <div className="form-group"><label>Notice Period for Checkout</label>
                <select className="input" value={noticePeriod} onChange={(e) => setNoticePeriod(e.target.value)}>
                  <option value="15 days">15 Days</option>
                  <option value="1 month">1 Month</option>
                  <option value="2 months">2 Months</option>
                </select>
              </div>
            </div>

            <div className="form-row mt-sm">
              <label className={`amenity-chip ${foodIncluded ? 'selected' : ''}`} style={{ padding: '10px 16px', cursor: 'pointer' }}>
                <input type="checkbox" checked={foodIncluded} onChange={() => setFoodIncluded(!foodIncluded)} /> 🍽️ Food / Meals Included in Rent
              </label>
              <label className={`amenity-chip ${electricityIncluded ? 'selected' : ''}`} style={{ padding: '10px 16px', cursor: 'pointer' }}>
                <input type="checkbox" checked={electricityIncluded} onChange={() => setElectricityIncluded(!electricityIncluded)} /> ⚡ Electricity Included in Rent
              </label>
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
            hostels.map(h => {
              const hostelRooms = h.id ? (hostelsRoomMap[h.id] || []) : [];
              const totalBeds = hostelRooms.reduce((s, r) => s + r.capacity, 0);
              const occupiedBeds = hostelRooms.reduce((s, r) => s + r.occupied, 0);

              return (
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
                      {h.collegeNearby && (
                        <p className="text-xs text-primary font-medium mt-2xs">
                          🎓 Near: {h.collegeNearby} {h.distanceToCollege ? `(${h.distanceToCollege})` : ""}
                        </p>
                      )}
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
                    <div className="hm-stat">
                      <span className="hm-label">Beds & Rooms</span>
                      <strong>{totalBeds > 0 ? `${occupiedBeds}/${totalBeds} Beds` : `${h.occupiedRooms || 0}/${h.totalRooms || 0}`}</strong>
                    </div>
                    <div className="hm-stat"><span className="hm-label">Gender</span><strong>{h.gender === "boys" ? "🧑 Boys" : h.gender === "girls" ? "👩 Girls" : "👫 Co-ed"}</strong></div>
                  </div>
                  {h.amenities?.length > 0 && (
                    <div className="hostel-mgmt-amenities">{h.amenities.map(a => <span key={a} className="chip chip-sm">{a}</span>)}</div>
                  )}
                  <div className="hostel-mgmt-actions mb-sm">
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

                  {/* Room Categories Strip Below Card */}
                  <div className="pt-sm border-t" style={{ borderColor: "var(--cs-border)" }}>
                    <div className="flex-between items-center mb-xs">
                      <span className="text-xs font-semibold text-muted flex items-center gap-xs">
                        🛏️ Room Categories ({hostelRooms.length})
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs text-primary"
                        onClick={() => openRoomManagement(h)}
                      >
                        ⚙️ Manage Categories
                      </button>
                    </div>

                    {hostelRooms.length > 0 ? (
                      <div className="flex flex-wrap gap-xs">
                        {hostelRooms.map((r) => {
                          const roomLabel =
                            r.type === "single"
                              ? "Single"
                              : r.type === "double"
                              ? "Double"
                              : r.type === "triple"
                              ? "Triple"
                              : r.type === "quad"
                              ? "Quad"
                              : r.type;
                          const availBeds = Math.max(0, r.capacity - r.occupied);

                          return (
                            <div
                              key={r.id}
                              className="p-xs card border bg-surface flex items-center gap-xs"
                              style={{ borderRadius: "8px", fontSize: "0.813rem" }}
                            >
                              <strong className="text-primary">{roomLabel} Sharing:</strong>
                              <span>₹{r.rent.toLocaleString("en-IN")}/mo</span>
                              <span className={`badge ${r.available && availBeds > 0 ? "badge-success" : "badge-error"} text-xs p-2xs`}>
                                {r.available && availBeds > 0 ? `🟢 ${availBeds} beds left` : "🔴 Full"}
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs text-error p-none ml-xs"
                                style={{ minWidth: "auto", lineHeight: 1 }}
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  if (!confirm(`Delete ${roomLabel} Sharing room category?`)) return;
                                  if (r.id && h.id) {
                                    try {
                                      setHostelsRoomMap((prev) => ({
                                        ...prev,
                                        [h.id!]: (prev[h.id!] || []).filter((item) => item.id !== r.id),
                                      }));
                                      await deleteRoom(r.id);
                                      const updated = await getRoomsByHostel(h.id);
                                      setHostelsRoomMap((prev) => ({ ...prev, [h.id!]: updated }));
                                    } catch {
                                      alert("Failed to delete room category.");
                                    }
                                  }
                                }}
                                title="Delete Room Category"
                              >
                                🗑️
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex-between items-center p-xs card border bg-surface" style={{ borderRadius: "8px" }}>
                        <span className="text-xs text-muted">
                          No custom room categories added yet. Default Double & Single rooms auto-shown.
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => openRoomManagement(h)}
                        >
                          ➕ Add Rooms
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 🛏️ ROOM TYPES MANAGEMENT MODAL */}
      {managingRoomsHostel && (
        <div
          className="modal-overlay animate-fade-in"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.65)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px"
          }}
          onClick={() => setManagingRoomsHostel(null)}
        >
          <div
            className="modal-content card"
            style={{
              maxWidth: "680px",
              width: "100%",
              maxHeight: "85vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              padding: 0
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex-between items-center" style={{ padding: "16px 20px", borderBottom: "1px solid var(--cs-border)" }}>
              <div>
                <h3 className="flex items-center gap-xs text-xl font-display" style={{ margin: 0 }}>
                  🛏️ Room Categories — {managingRoomsHostel.title}
                </h3>
                <p className="text-xs text-muted mb-none mt-2xs">Define single, double & triple sharing rooms, rent, deposits & amenities</p>
              </div>
              <button className="btn-icon" onClick={() => setManagingRoomsHostel(null)}>✕</button>
            </div>

            {/* Modal Body - Scrollable */}
            <div style={{ overflowY: "auto", padding: "20px", flex: 1 }}>
              {/* Existing Rooms List */}
              <div className="mb-lg">
                <div className="flex-between items-center mb-sm">
                  <h4 className="font-display text-md" style={{ margin: 0 }}>Active Room Categories ({hostelRoomsList.length})</h4>
                  {!showAddRoomModal && (
                    <button className="btn btn-primary btn-sm" onClick={() => setShowAddRoomModal(true)}>
                      ➕ Add Custom Room Category
                    </button>
                  )}
                </div>

                {hostelRoomsList.length === 0 ? (
                  <div className="p-lg card text-center bg-surface border" style={{ borderRadius: "12px" }}>
                    <span className="text-3xl block mb-xs">🛏️</span>
                    <h4 className="font-display text-md mb-xs">No Custom Room Categories Added Yet</h4>
                    <p className="text-xs text-muted max-w-md mx-auto mb-md">
                      Students will see default Double (₹{managingRoomsHostel.rent.toLocaleString('en-IN')}) and Single sharing rooms. Click below to instantly generate custom room categories for this hostel!
                    </p>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={async () => {
                        if (!managingRoomsHostel.id) return;
                        try {
                          await addRoom({
                            hostelId: managingRoomsHostel.id,
                            type: "double",
                            capacity: 2,
                            occupied: 0,
                            rent: managingRoomsHostel.rent || 8500,
                            deposit: managingRoomsHostel.deposit || 15000,
                            amenities: ["WiFi", "AC", "3 Meals/Day", "Laundry", "Study Desk"],
                            images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"],
                            available: true,
                          });
                          await addRoom({
                            hostelId: managingRoomsHostel.id,
                            type: "single",
                            capacity: 1,
                            occupied: 0,
                            rent: Math.round((managingRoomsHostel.rent || 8500) * 1.35),
                            deposit: Math.round((managingRoomsHostel.deposit || 15000) * 1.25),
                            amenities: ["WiFi", "AC", "Attached Bath", "Private Balcony", "3 Meals/Day"],
                            images: ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80"],
                            available: true,
                          });
                          const updated = await getRoomsByHostel(managingRoomsHostel.id);
                          setHostelRoomsList(updated);
                        } catch {
                          alert("Failed to auto-generate rooms. Try adding manually.");
                        }
                      }}
                    >
                      ⚡ Auto-Generate Double & Single Rooms
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-1 gap-sm">
                    {hostelRoomsList.map((r) => {
                      const typeTitle =
                        r.type === "single"
                          ? "Single Occupancy Room"
                          : r.type === "double"
                          ? "Double Sharing Room"
                          : r.type === "triple"
                          ? "Triple Sharing Room"
                          : r.type === "quad"
                          ? "Four Sharing Room"
                          : `${r.type} Sharing Room`;

                      return (
                        <div key={r.id} className="card p-md bg-surface border flex-between items-center" style={{ borderRadius: "10px", flexWrap: "wrap", gap: "12px" }}>
                          <div>
                            <div className="flex items-center gap-xs flex-wrap">
                              <strong className="text-md">{typeTitle}</strong>
                              <span className={`badge ${r.available && (r.capacity - r.occupied > 0) ? 'badge-success' : 'badge-error'} text-xs font-medium`}>
                                {r.available && (r.capacity - r.occupied > 0) ? `🟢 ${r.capacity - r.occupied} Beds Available` : "🔴 Fully Occupied / Closed"}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-primary mt-2xs mb-2xs">
                              ₹{r.rent.toLocaleString("en-IN")} <span className="text-xs text-muted font-normal">/ mo (+ ₹{r.deposit.toLocaleString("en-IN")} deposit)</span>
                            </p>
                            <div className="flex flex-wrap gap-2xs mt-xs">
                              {r.amenities.map((a, i) => (
                                <span key={i} className="chip chip-sm" style={{ fontSize: "0.75rem", padding: "2px 8px" }}>
                                  ✓ {a}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-sm flex-wrap">
                            {/* Bed Counter Controls */}
                            <div className="flex items-center gap-2xs p-xs border bg-background" style={{ borderRadius: "8px" }}>
                              <span className="text-xs text-muted mr-2xs font-medium">Occupied Beds:</span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs p-xs"
                                style={{ minWidth: "24px", height: "24px", padding: 0 }}
                                disabled={r.occupied <= 0}
                                onClick={() => handleUpdateRoomOccupied(r.id!, Math.max(0, r.occupied - 1), r.capacity)}
                                title="Remove Occupied Bed"
                              >
                                ➖
                              </button>
                              <strong className="text-sm px-xs">{r.occupied} / {r.capacity}</strong>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs p-xs"
                                style={{ minWidth: "24px", height: "24px", padding: 0 }}
                                disabled={r.occupied >= r.capacity}
                                onClick={() => handleUpdateRoomOccupied(r.id!, Math.min(r.capacity, r.occupied + 1), r.capacity)}
                                title="Add Occupied Bed"
                              >
                                ➕
                              </button>
                            </div>

                            {/* Availability Toggle Button */}
                            <button
                              type="button"
                              className={`btn ${r.available ? 'btn-secondary' : 'btn-primary'} btn-xs`}
                              onClick={() => handleToggleRoomAvailable(r.id!, r.available)}
                            >
                              {r.available ? "Mark Full" : "Mark Available"}
                            </button>

                            {/* Edit Button */}
                            <button type="button" className="btn btn-secondary btn-xs" onClick={() => handleEditRoomCategory(r)} title="Edit Category">
                              ✏️ Edit
                            </button>

                            {/* Delete Button */}
                            <button type="button" className="btn btn-ghost text-error btn-xs" onClick={() => handleDeleteRoomItem(r.id!)} title="Delete Category">
                              🗑️ Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add/Edit Room Modal Sub-form */}
              {showAddRoomModal && (
                <form onSubmit={handleAddRoomSubmit} className="card p-md border bg-surface mt-md" style={{ borderRadius: "12px" }}>
                  <div className="flex-between items-center mb-md">
                    <h4 className="font-display text-primary" style={{ margin: 0 }}>
                      {editingRoomId ? "✏️ Edit Room Category" : "✨ Add New Room Category"}
                    </h4>
                    <button type="button" className="btn-icon" onClick={() => { setShowAddRoomModal(false); setEditingRoomId(null); }}>✕</button>
                  </div>

                  <div className="grid grid-2 gap-md mb-sm">
                    <div className="form-group">
                      <label className="text-xs font-semibold">Sharing Type *</label>
                      <select className="input" value={roomType} onChange={(e) => setRoomType(e.target.value)}>
                        <option value="single">Single Occupancy</option>
                        <option value="double">Double Sharing</option>
                        <option value="triple">Triple Sharing</option>
                        <option value="quad">Four Sharing</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="text-xs font-semibold">Total Bed Capacity *</label>
                      <input type="number" className="input" value={roomCapacity} onChange={(e) => setRoomCapacity(e.target.value)} required min="1" />
                    </div>
                  </div>

                  <div className="grid grid-2 gap-md mb-sm">
                    <div className="form-group">
                      <label className="text-xs font-semibold">Monthly Rent (₹) *</label>
                      <input type="number" className="input" value={roomRent} onChange={(e) => setRoomRent(e.target.value)} placeholder="e.g. 8500" required />
                    </div>
                    <div className="form-group">
                      <label className="text-xs font-semibold">Security Deposit (₹) *</label>
                      <input type="number" className="input" value={roomDeposit} onChange={(e) => setRoomDeposit(e.target.value)} placeholder="e.g. 15000" required />
                    </div>
                  </div>

                  <div className="form-group mb-md">
                    <label className="text-xs font-semibold">Room Amenities</label>
                    <input
                      type="text"
                      className="input mb-xs"
                      value={roomAmenities.join(", ")}
                      onChange={(e) => setRoomAmenities(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                      placeholder="AC, Attached Bath, Study Desk, Balcony"
                    />
                    <div className="flex flex-wrap gap-2xs mt-2xs">
                      {["AC", "Attached Bath", "Study Desk", "WiFi", "3 Meals/Day", "Balcony", "Private Locker"].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`chip chip-xs ${roomAmenities.includes(opt) ? "chip-primary active" : ""}`}
                          onClick={() => {
                            setRoomAmenities((prev) =>
                              prev.includes(opt) ? prev.filter((a) => a !== opt) : [...prev, opt]
                            );
                          }}
                        >
                          {roomAmenities.includes(opt) ? "✓ " : "+ "}{opt}
                        </button>
                      ))}
                    </div>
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
            </div>

            {/* Footer */}
            <div className="flex justify-end" style={{ padding: "12px 20px", borderTop: "1px solid var(--cs-border)" }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setManagingRoomsHostel(null)}>
                Done & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
