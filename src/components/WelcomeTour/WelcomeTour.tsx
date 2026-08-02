import { useState, useEffect } from "react";
import "./WelcomeTour.css";

interface WelcomeTourProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const TOUR_STEPS = [
  {
    step: 1,
    title: "🎓 Find Hostels Near Your College",
    emoji: "🔎",
    description: "Search for hostels, PGs, and student rooms by your exact College Campus Name, City, or Street Address.",
    pointer: "Use the Search Bar or College Filter on the Explore page to find accommodations within walking distance.",
  },
  {
    step: 2,
    title: "⚖️ Side-by-Side Hostel Comparison",
    emoji: "⚖️",
    description: "Cannot decide between two hostels? Compare up to 4 hostels side-by-side in real time.",
    pointer: "Click the '⚖️ Compare' button on any hostel card to compare monthly rent, deposit, curfew timings, and amenities matrix.",
  },
  {
    step: 3,
    title: "📞 Direct Call & WhatsApp Owner",
    emoji: "💬",
    description: "No brokers, no hidden fees! Talk directly with hostel owners.",
    pointer: "Click '📞 Call' or '💬 WhatsApp Direct' on any hostel page to ask questions or schedule a visit.",
  },
  {
    step: 4,
    title: "🔒 Verified Owners & Instant Booking",
    emoji: "🛡️",
    description: "All hostel owners pass compulsory Govt ID KYC verification.",
    pointer: "Browse verified single, double, or shared rooms and book securely online in under 2 minutes.",
  },
  {
    step: 5,
    title: "🎧 24/7 Admin & Call Support",
    emoji: "📞",
    description: "Have questions about bookings, KYC, or payments? Admin support is always active.",
    pointer: "Call Admin directly at 8999582126 or chat live anytime from the 24/7 Support section.",
  },
];

export default function WelcomeTour({ isOpen: externalOpen, onClose: externalClose }: WelcomeTourProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    // Automatically open welcome tour on first visit if not dismissed
    const hasSeenTour = localStorage.getItem("campusstay_seen_tour");
    if (!hasSeenTour && externalOpen === undefined) {
      setInternalOpen(true);
    }
  }, [externalOpen]);

  const isOpen = externalOpen !== undefined ? externalOpen : internalOpen;

  const handleClose = () => {
    localStorage.setItem("campusstay_seen_tour", "true");
    if (externalClose) {
      externalClose();
    } else {
      setInternalOpen(false);
    }
  };

  const nextStep = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleClose();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  if (!isOpen) return null;

  const activeData = TOUR_STEPS[currentStep];

  return (
    <div className="tour-modal-overlay" onClick={handleClose}>
      <div className="tour-modal-card card card-glass" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="tour-modal-header">
          <div className="tour-title-group">
            <span className="tour-badge">Step {activeData.step} of {TOUR_STEPS.length}</span>
            <h2>👋 Welcome to CampusStay!</h2>
          </div>
          <button className="btn-icon" onClick={handleClose}>✕</button>
        </div>

        {/* Step Progress Indicator Dots */}
        <div className="tour-dots-row">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.step}
              className={`tour-dot ${idx === currentStep ? "active" : ""}`}
              onClick={() => setCurrentStep(idx)}
              title={s.title}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="tour-step-body animate-fade-in-up">
          <span className="tour-emoji">{activeData.emoji}</span>
          <h3>{activeData.title}</h3>
          <p className="tour-desc">{activeData.description}</p>

          <div className="tour-pointer-box">
            <span className="pointer-icon">👉</span>
            <p className="pointer-text"><strong>Pro Tip:</strong> {activeData.pointer}</p>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="tour-modal-footer">
          <button className="btn btn-ghost btn-sm" onClick={prevStep} disabled={currentStep === 0}>
            ← Back
          </button>
          <div className="flex-between gap-sm">
            <button className="btn btn-ghost btn-sm" onClick={handleClose}>
              Skip Tour
            </button>
            <button className="btn btn-primary" onClick={nextStep}>
              {currentStep === TOUR_STEPS.length - 1 ? "🎉 Got It, Let's Explore!" : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
