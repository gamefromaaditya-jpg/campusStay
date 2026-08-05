import { useState } from "react";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "./SupportPage.css";

const SUPPORT_PHONE = "8999582126";

interface FAQItem {
  q: string;
  a: string;
  category: "booking" | "payment" | "safety" | "owner";
  icon: string;
}

const FAQS: FAQItem[] = [
  {
    category: "safety",
    q: "How does the CampusStay 100% Refund & Safety Guarantee work?",
    a: "If you visit the hostel within 24 hours of booking and find it does not match the photos or description, CampusStay guarantees a 100% full refund to your CampusStay Wallet instantly with zero cancellation charges.",
    icon: "🛡️",
  },
  {
    category: "safety",
    q: "Why is Govt ID Verification compulsory before room booking payment?",
    a: "For police verification clearance and student safety in residential premises, all students must provide a valid Govt ID (Aadhaar/PAN/Passport) and emergency parent/guardian contact details in their profile.",
    icon: "🪪",
  },
  {
    category: "booking",
    q: "How do I request room maintenance (cleaning, AC repair, WiFi support)?",
    a: "After completing your room booking, go to '🏠 My Hostel' in your account. You will find 1-Click Maintenance Request buttons for instant service dispatch.",
    icon: "🧹",
  },
  {
    category: "payment",
    q: "What payment methods are accepted on CampusStay?",
    a: "We accept CampusStay Wallet, UPI Apps (GPay, PhonePe, Paytm, BHIM), Credit/Debit Cards, and NetBanking via 256-bit SSL encrypted payment channels.",
    icon: "💳",
  },
  {
    category: "owner",
    q: "How do I contact my hostel owner directly?",
    a: "Your hostel owner's verified phone number and direct WhatsApp chat button are provided on your Official Invoice receipt and inside your '🏠 My Hostel' dashboard.",
    icon: "📞",
  },
];

export default function SupportPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [faqCategory, setFaqCategory] = useState<string>("all");

  // Quick Ticket Submission Form state
  const [ticketName, setTicketName] = useState("");
  const [ticketEmail, setTicketEmail] = useState("");
  const [ticketSubject, setTicketSubject] = useState("booking");
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketSubmitted, setTicketSubmitted] = useState(false);

  const filteredFaqs = faqCategory === "all" ? FAQS : FAQS.filter(f => f.category === faqCategory);

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketName || !ticketMessage) return;
    setTicketSubmitted(true);
    setTimeout(() => {
      setTicketSubmitted(false);
      setTicketName("");
      setTicketEmail("");
      setTicketMessage("");
    }, 4000);
  };

  return (
    <div className="support-page container">
      {/* Ambient Glow Lights */}
      <div className="glow-light glow-1" />
      <div className="glow-light glow-2" />

      {/* Hero Support Header */}
      <div className="support-hero text-center mb-2xl">
        <div className="support-status-badge card-glass inline-flex items-center gap-xs px-md py-xs mb-md border border-border">
          <span className="pulse-dot" />
          <span className="text-xs font-bold text-success">24/7 Live Customer Help Desk • Active</span>
        </div>

        <h1 className="support-title font-display text-4xl mb-sm">
          CampusStay Help & Support Center
        </h1>
        <p className="support-subtitle text-muted max-w-2xl mx-auto text-md">
          Need instant room booking assistance, refund resolution, or owner coordination? 
          Our dedicated Customer Support team is online to assist you.
        </p>
      </div>

      {/* 🚀 DIRECT HELPLINE CARDS */}
      <div className="grid grid-2 gap-xl mb-2xl max-w-4xl mx-auto">
        {/* Phone Call Helpline */}
        <div className="card support-channel-card card-glass p-xl text-center glow-hover border border-border">
          <div className="channel-icon-bg mx-auto mb-md">
            📞
          </div>
          <h3 className="mb-xs">Direct Voice Support</h3>
          <p className="text-muted text-xs mb-md">Speak directly with our official support manager.</p>

          <div className="support-number-box p-md card mb-md rounded-lg">
            <span className="text-xs text-muted block uppercase tracking-wider mb-2xs">Official Helpline Number</span>
            <strong className="support-phone-number text-primary text-xl">+91 {SUPPORT_PHONE}</strong>
          </div>

          <a href={`tel:${SUPPORT_PHONE}`} className="btn btn-primary btn-block btn-lg flex items-center justify-center gap-xs shadow-md">
            📞 Call Support Hotline
          </a>
        </div>

        {/* WhatsApp Helpline */}
        <div className="card support-channel-card card-glass p-xl text-center glow-hover border border-border">
          <div className="channel-icon-bg whatsapp-bg mx-auto mb-md">
            <WhatsAppIcon size={32} color="#25D366" />
          </div>
          <h3 className="mb-xs">Instant WhatsApp Support</h3>
          <p className="text-muted text-xs mb-md">Instant replies & photo sharing on WhatsApp.</p>

          <div className="support-number-box p-md card mb-md rounded-lg">
            <span className="text-xs text-muted block uppercase tracking-wider mb-2xs">WhatsApp Live Desk</span>
            <strong className="support-phone-number text-success text-xl">+91 {SUPPORT_PHONE}</strong>
          </div>

          <a
            href={`https://wa.me/91${SUPPORT_PHONE}?text=${encodeURIComponent("Hi CampusStay Support! I need assistance with hostel booking and room verification.")}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp btn-block btn-lg flex items-center justify-center gap-xs shadow-md"
          >
            <WhatsAppIcon size={20} color="#FFFFFF" /> Chat on WhatsApp
          </a>
        </div>
      </div>

      {/* 📩 SUBMIT A SUPPORT TICKET FORM */}
      <div className="support-ticket-container card card-glass p-2xl max-w-4xl mx-auto mb-2xl border border-border">
        <div className="text-center max-w-xl mx-auto mb-xl">
          <span className="badge badge-primary mb-xs">📩 DIRECT ASSISTANCE</span>
          <h2>Submit a Support Request</h2>
          <p className="text-muted text-sm">Send a direct message to our support staff and receive an email/call response within 30 minutes.</p>
        </div>

        {ticketSubmitted ? (
          <div className="alert alert-success text-center p-xl rounded-lg animate-scale-up">
            <span className="text-3xl block mb-sm">🎉</span>
            <h3 className="mb-xs">Support Ticket Received!</h3>
            <p className="text-sm">Thank you {ticketName}. Support Ticket ID <strong>#CS-{Math.floor(100000 + Math.random() * 900000)}</strong> has been opened. Our manager will call you shortly on <strong>+91 {SUPPORT_PHONE}</strong>.</p>
          </div>
        ) : (
          <form onSubmit={handleTicketSubmit} className="grid grid-2 gap-md">
            <div className="form-group">
              <label className="text-xs font-bold text-muted block mb-xs">Your Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Aaditya Sharma"
                value={ticketName}
                onChange={(e) => setTicketName(e.target.value)}
                className="input w-full"
              />
            </div>

            <div className="form-group">
              <label className="text-xs font-bold text-muted block mb-xs">Email / Phone Number</label>
              <input
                type="text"
                placeholder="e.g. student@gmail.com / 9876543210"
                value={ticketEmail}
                onChange={(e) => setTicketEmail(e.target.value)}
                className="input w-full"
              />
            </div>

            <div className="form-group grid-full">
              <label className="text-xs font-bold text-muted block mb-xs">Issue Category</label>
              <select
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                className="input w-full"
              >
                <option value="booking">🏠 Room Booking & Visit Inquiry</option>
                <option value="refund">💳 Payment & Refund Support</option>
                <option value="owner">🛡️ Owner Verification & KYC</option>
                <option value="maintenance">🧹 Room Maintenance / Housekeeping</option>
                <option value="other">❓ General Query</option>
              </select>
            </div>

            <div className="form-group grid-full">
              <label className="text-xs font-bold text-muted block mb-xs">Detailed Description *</label>
              <textarea
                required
                rows={4}
                placeholder="Describe your issue or question in detail..."
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                className="input w-full"
              />
            </div>

            <div className="form-group grid-full text-right">
              <button type="submit" className="btn btn-primary btn-lg shadow-md">
                📤 Submit Support Ticket
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ❓ FREQUENTLY ASKED QUESTIONS */}
      <div className="support-faq-section max-w-4xl mx-auto">
        <div className="text-center mb-lg">
          <span className="badge badge-success mb-xs">❓ KNOWLEDGE BASE</span>
          <h2 className="mb-xs">Frequently Asked Questions</h2>
          <p className="text-muted text-sm mb-md">Filter FAQs by topic to find quick answers.</p>

          {/* FAQ Category Filters */}
          <div className="flex justify-center gap-xs flex-wrap mb-lg">
            {[
              { id: "all", label: "All Questions" },
              { id: "safety", label: "🛡️ Safety & Refund" },
              { id: "booking", label: "🏠 Room Maintenance" },
              { id: "payment", label: "💳 Payments & Billing" },
              { id: "owner", label: "📞 Owner Contact" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`chip chip-hover text-xs ${faqCategory === cat.id ? "chip-active bg-primary text-white" : ""}`}
                onClick={() => setFaqCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="faq-accordion flex flex-col gap-sm">
          {filteredFaqs.map((faq, idx) => (
            <div
              key={idx}
              className={`card faq-card card-glass p-md cursor-pointer transition-all border border-border ${openFaqIndex === idx ? "active-faq border-primary" : ""}`}
              onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
            >
              <div className="faq-question flex-between items-center">
                <span className="font-bold text-md flex items-center gap-xs">
                  <span>{faq.icon}</span> {faq.q}
                </span>
                <span className="faq-chevron text-primary font-bold">{openFaqIndex === idx ? "➖" : "➕"}</span>
              </div>

              {openFaqIndex === idx && (
                <div className="faq-answer text-muted text-sm mt-sm pt-sm border-t animate-fade-in leading-relaxed">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

