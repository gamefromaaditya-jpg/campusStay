import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { submitOwnerKYC } from "../services/auth";
import { uploadKYCDocument } from "../services/storage";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../config/firebase";

export default function OwnerVerificationPage() {
  const { user, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [kycStatus, setKycStatus] = useState<"unverified" | "pending_verification" | "approved" | "rejected">("unverified");
  const [businessName, setBusinessName] = useState("");
  const [govtIdType, setGovtIdType] = useState("Aadhaar");
  const [govtIdNumber, setGovtIdNumber] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [upiId, setUpiId] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [govtIdFile, setGovtIdFile] = useState<File | null>(null);
  const [govtIdProofURL, setGovtIdProofURL] = useState("");
  const [govtIdProofFileName, setGovtIdProofFileName] = useState("");
  const [uploadProgress, setUploadProgress] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    if (role === "admin" || (user.email && user.email.toLowerCase() === "yuvrajlaptop2008@gmail.com")) {
      navigate("/admin");
      return;
    }
    loadKYC();
  }, [user, role, authLoading, navigate]);

  async function loadKYC() {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const d = snap.data();
        const approved = d.verified === true || d.verificationStatus === "approved";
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
      }
    } catch {}
    setLoading(false);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400 * 1024) {
      alert("File size exceeds 400 KB limit.");
      return;
    }
    setGovtIdFile(file);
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

    setSuccess("KYC submitted successfully! Admin will verify your documents shortly.");
    setKycStatus("pending_verification");
    setGovtIdFile(null);
    setUploadProgress("");
    setLoading(false);
  }

  return (
    <div className="container page-enter py-xl" style={{ maxWidth: 800 }}>
      <div className="flex-between items-center mb-lg">
        <div>
          <h2>🛡️ Owner Verification & KYC Hub</h2>
          <p className="text-muted text-sm">Submit your verified government ID proof and payout bank account details.</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate("/my-hostels")}>
          ← Back to My Hostels
        </button>
      </div>

      {success && <div className="alert alert-success mb-md">{success}</div>}

      <div className="card card-glass p-xl">
        <div className="flex-between items-center mb-md border-b pb-md">
          <div>
            <h3>Verification Status</h3>
            <p className="text-muted text-xs">
              {kycStatus === "approved" ? `Verified business account: ${businessName || user?.displayName}`
                : kycStatus === "pending_verification" ? "Your documents are currently under review by CampusStay admins."
                : kycStatus === "rejected" ? `Verification declined: "${rejectionReason}". Please re-submit valid documents below.`
                : "Completion required to list hostels and collect student payments."}
            </p>
          </div>
          <span className={`badge ${kycStatus === "approved" ? "badge-success" : kycStatus === "pending_verification" ? "badge-warning" : kycStatus === "rejected" ? "badge-error" : "badge-secondary"}`} style={{ fontSize: "0.9rem", padding: "6px 12px" }}>
            {kycStatus === "approved" ? "✅ Verified" : kycStatus === "pending_verification" ? "⏳ Pending Review" : kycStatus === "rejected" ? "✕ Rejected" : "⚠️ Unverified"}
          </span>
        </div>

        {govtIdProofURL && (
          <div className="card p-md border mb-lg flex-between items-center">
            <div>
              <span className="text-xs text-muted block">COMPLETED GOVT PROOF</span>
              <strong>📄 {govtIdProofFileName || "Government ID Proof"}</strong>
            </div>
            <a href={govtIdProofURL} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-xs">
              👁️ View Uploaded Document
            </a>
          </div>
        )}

        {kycStatus !== "approved" && kycStatus !== "pending_verification" ? (
          <form onSubmit={handleKYCSubmit} className="kyc-form">
            <h4 className="mb-sm">Fill Owner Documents & Bank Details</h4>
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
              <div className="file-upload-zone" onClick={() => fileInputRef.current?.click()} style={{ border: "2px dashed var(--border-color)", padding: "20px", borderRadius: "12px", textAlign: "center", cursor: "pointer" }}>
                <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleFileSelect} className="file-input-hidden" style={{ display: "none" }} />
                {govtIdFile ? (
                  <div className="file-selected">
                    <span className="file-icon">{govtIdFile.type === "application/pdf" ? "📄" : "🖼️"}</span>
                    <div><strong>{govtIdFile.name}</strong> <span className="text-muted text-sm">({(govtIdFile.size / 1024).toFixed(0)} KB)</span></div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); setGovtIdFile(null); }}>✕</button>
                  </div>
                ) : govtIdProofURL ? (
                  <div className="file-selected"><span className="file-icon">✅</span><div><strong>{govtIdProofFileName || "Uploaded"}</strong> <span className="text-muted text-sm">— Click to replace</span></div></div>
                ) : (
                  <div className="file-placeholder"><span className="upload-icon text-2xl block mb-xs">📤</span><span>Click to upload {govtIdType} copy</span><span className="text-muted text-sm block mt-2xs">PDF, JPEG, PNG, WebP (Max 400 KB)</span></div>
                )}
              </div>
              {uploadProgress && <p className="text-sm mt-xs text-primary">{uploadProgress}</p>}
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
            <button type="submit" className="btn btn-primary btn-lg mt-md w-full" disabled={loading}>
              {loading ? "Submitting Documents..." : "📩 Submit Verification Documents"}
            </button>
          </form>
        ) : (
          <div className="p-lg text-center bg-secondary rounded-lg">
            <span className="text-3xl block mb-xs">{kycStatus === "approved" ? "🎉" : "⏳"}</span>
            <h4>{kycStatus === "approved" ? "KYC Verification Completed!" : "KYC Submission Pending Review"}</h4>
            <p className="text-muted text-xs mt-xs">
              {kycStatus === "approved"
                ? "Your owner profile is active and verified. You can now add and manage student accommodation listings."
                : "Thank you for submitting your identity proof and bank account details. Our admin team will verify it shortly."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
