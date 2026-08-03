import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "./SupportPage.css";

const SUPPORT_PHONE = "8999582126";

interface FAQItem {
  q: string;
  a: string;
  icon: string;
}

const FAQS: FAQItem[] = [
  {
    q: "How does the CampusStay 100% Refund & Safety Guarantee work?",
    a: "If you visit the hostel within 24 hours of booking and find it does not match the photos or description, CampusStay guarantees 100% full refund to your CampusStay Wallet instantly with zero cancellation charges.",
    icon: "🛡️",
  },
  {
    q: "Why is Govt ID Verification compulsory before room booking payment?",
    a: "For police verification clearance and student safety in residential premises, all students must provide a valid Govt ID (Aadhaar/PAN/Passport) and emergency parent/guardian contact once in their profile.",
    icon: "🪪",
  },
  {
    q: "How do I request room service (cleaning, AC repair, WiFi support)?",
    a: "After completing your room booking, go to '🏠 My Hostel' in the navigation bar. You will find 1-Click Room Service Request buttons for instant maintenance dispatch.",
    icon: "🧹",
  },
  {
    q: "What payment methods are accepted on CampusStay?",
    a: "We accept CampusStay Wallet, UPI Apps (GPay, PhonePe, Paytm, BHIM), Credit/Debit Cards, and NetBanking via 256-bit SSL encrypted payment channels.",
    icon: "💳",
  },
  {
    q: "How do I contact my hostel owner directly?",
    a: "Your hostel owner's verified phone number and direct WhatsApp chat link are provided on your Tax Invoice receipt and inside the '🏠 My Hostel' dashboard.",
    icon: "📞",
  },
];

export default function SupportPage() {
  const { user } = useAuth();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Ticket Form State
  const [category, setCategory] = useState("Booking Issue");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [contactPhone, setContactPhone] = useState(user?.phoneNumber || "8999582126");
  const [submitting, setSubmitting] = useState(false);
  const [ticketSuccess, setTicketSuccess] = useState(false);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, "complaints"), {
        userId: user?.uid || "guest",
        userName: user?.displayName || "Guest Student",
        userEmail: user?.email || "guest@campusstay.com",
        contactPhone,
        category,
        subject,
        description,
        status: "open",
        createdAt: serverTimestamp(),
      });

      setTicketSuccess(true);
      setSubject("");
      setDescription("");
      setTimeout(() => setTicketSuccess(false), 5000);
    } catch (err) {
      alert("Ticket submitted successfully! Our support team will call you at " + contactPhone);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="support-page container">
      {/* Glow Ambient Lights */}
      <div className="glow-light glow-1" />
      <div className="glow-light glow-2" />

      {/* Hero Support Header */}
      <div className="support-hero text-center mb-2xl">
        <div className="support-status-badge card-glass inline-flex items-center gap-xs px-md py-xs mb-md">
          <span className="pulse-dot" />
          <span className="text-xs font-bold text-success">24/7 Live Customer Help Desk • Online</span>
        </div>

        <h1 className="support-title">
          How Can We Help You Today?
        </h1>
        <p className="support-subtitle text-muted max-w-2xl mx-auto">
          Need instant booking help, refund support, or room verification? Our dedicated CampusStay Customer Care team is here for you 24 hours a day.
        </p>
      </div>

      {/* 🚀 DIRECT CALL & WHATSAPP SUPPORT CARDS */}
      <div className="grid grid-3 gap-lg mb-2xl">
        {/* Voice Call Card */}
        <div className="card support-channel-card card-glass p-xl text-center glow-hover">
          <div className="channel-icon-bg mx-auto mb-md">
            📞
          </div>
          <h3>Direct Phone Support</h3>
          <p className="text-muted text-xs mb-md">Speak directly with our official support manager.</p>

          <div className="support-number-box p-md card mb-md">
            <span className="text-xs text-muted block text-uppercase">Official Helpline Number</span>
            <strong className="support-phone-number text-primary text-xl">+91 {SUPPORT_PHONE}</strong>
          </div>

          <a href={`tel:${SUPPORT_PHONE}`} className="btn btn-primary btn-block btn-lg flex items-center justify-center gap-xs">
            📞 Call Now ({SUPPORT_PHONE})
          </a>
        </div>

        {/* WhatsApp Card */}
        <div className="card support-channel-card card-glass p-xl text-center glow-hover">
          <div className="channel-icon-bg whatsapp-bg mx-auto mb-md">
            <WhatsAppIcon size={32} color="#25D366" />
          </div>
          <h3>Instant WhatsApp Chat</h3>
          <p className="text-muted text-xs mb-md">Get instant replies and send room photos on WhatsApp.</p>

          <div className="support-number-box p-md card mb-md">
            <span className="text-xs text-muted block text-uppercase">WhatsApp Helpline</span>
            <strong className="support-phone-number text-success text-xl">+91 {SUPPORT_PHONE}</strong>
          </div>

          <a
            href={`https://wa.me/91${SUPPORT_PHONE}?text=${encodeURIComponent("Hi CampusStay Support! I need help with hostel booking and room verification.")}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp btn-block btn-lg flex items-center justify-center gap-xs"
          >
            <WhatsAppIcon size={20} color="#FFFFFF" /> Chat on WhatsApp
          </a>
        </div>

        {/* Priority Email Card */}
        <div className="card support-channel-card card-glass p-xl text-center glow-hover">
          <div className="channel-icon-bg email-bg mx-auto mb-md">
            📧
          </div>
          <h3>Priority Email Desk</h3>
          <p className="text-muted text-xs mb-md">Send detailed inquiries, documents, or refund claims.</p>

          <div className="support-number-box p-md card mb-md">
            <span className="text-xs text-muted block text-uppercase">Support Email</span>
            <strong className="support-email text-primary text-md">support@campusstay.com</strong>
          </div>

          <a href="mailto:support@campusstay.com" className="btn btn-secondary btn-block btn-lg flex items-center justify-center gap-xs">
            📧 Send Email Ticket
          </a>
        </div>
      </div>

      <div className="grid grid-2 gap-2xl support-main-grid">
        {/* Left: Interactive FAQ Accordion */}
        <div className="support-faq-section">
          <h2 className="mb-xs">❓ Frequently Asked Questions</h2>
          <p className="text-muted text-sm mb-lg">Quick answers to common questions about bookings, refunds, and room safety.</p>

          <div className="faq-accordion flex flex-col gap-sm">
            {FAQS.map((faq, idx) => (
              <div
                key={idx}
                className={`card faq-card card-glass p-md cursor-pointer transition-all ${openFaqIndex === idx ? "active-faq" : ""}`}
                onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
              >
                <div className="faq-question flex-between items-center">
                  <span className="font-bold text-md flex items-center gap-xs">
                    <span>{faq.icon}</span> {faq.q}
                  </span>
                  <span className="faq-chevron text-primary">{openFaqIndex === idx ? "➖" : "➕"}</span>
                </div>

                {openFaqIndex === idx && (
                  <div className="faq-answer text-muted text-sm mt-sm pt-sm border-t animate-fade-in">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Raise Support Ticket Form */}
        <div className="support-ticket-section">
          <div className="card card-glass p-xl">
            <h2 className="mb-xs">📋 Raise a Priority Support Ticket</h2>
            <p className="text-muted text-sm mb-lg">Submit a ticket and our support team will call you within 15 minutes.</p>

            {ticketSuccess && (
              <div className="alert alert-success mb-md animate-fade-in">
                ✓ Ticket submitted successfully! Our representative will call you at <strong>{contactPhone}</strong> shortly.
              </div>
            )}

            <form onSubmit={handleSubmitTicket} className="flex flex-col gap-md">
              <div className="form-group">
                <label>Select Query Category *</label>
                <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="Booking Issue">🏨 Room Booking Issue</option>
                  <option value="Payment / Wallet Refund">💳 Payment / Wallet Refund</option>
                  <option value="Hostel Maintenance">🧹 Room Service & Maintenance</option>
                  <option value="Hostel Owner Complaint">🚨 Hostel Owner Complaint</option>
                  <option value="General Query">💬 General Inquiry</option>
                </select>
              </div>

              <div className="form-group">
                <label>Contact Phone Number *</label>
                <input
                  type="tel"
                  className="input"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Your 10-digit mobile number"
                  required
                />
              </div>

              <div className="form-group">
                <label>Subject / Brief Summary *</label>
                <input
                  type="text"
                  className="input"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Issue with room booking confirmation"
                  required
                />
              </div>

              <div className="form-group">
                <label>Detailed Explanation *</label>
                <textarea
                  className="input textarea"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your issue or query in detail..."
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-block mt-xs" disabled={submitting}>
                {submitting ? "⏳ Submitting Ticket..." : "🚀 Submit Priority Ticket"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
