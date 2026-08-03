import { useState } from "react";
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
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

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
      <div className="grid grid-2 gap-lg mb-2xl max-w-4xl mx-auto">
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
      </div>

      {/* Interactive FAQ Accordion */}
      <div className="support-faq-section max-w-3xl mx-auto mt-xl">
        <div className="text-center mb-lg">
          <h2 className="mb-xs">❓ Frequently Asked Questions</h2>
          <p className="text-muted text-sm">Quick answers to common questions about bookings, refunds, and room safety.</p>
        </div>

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
    </div>
  );
}
