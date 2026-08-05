import { useState, useRef, useEffect } from "react";
import { type ScratchCard, revealAndClaimScratchCard } from "../services/rewards";

interface ScratchCardModalProps {
  card: ScratchCard;
  userId: string;
  onClose: () => void;
  onClaimed?: () => void;
}

export default function ScratchCardModal({
  card,
  userId,
  onClose,
  onClaimed,
}: ScratchCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isScratched, setIsScratched] = useState(card.scratched);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(card.scratched);
  const [showConfetti, setShowConfetti] = useState(false);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    if (card.scratched) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Get exact container dimensions for 100% coverage
    const rect = container.getBoundingClientRect();
    const width = rect.width || 340;
    const height = rect.height || 200;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    ctx.scale(dpr, dpr);

    // Premium Metallic Gold Gradient Foil covering 100% area
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#ffd700");
    grad.addColorStop(0.25, "#f39c12");
    grad.addColorStop(0.65, "#e67e22");
    grad.addColorStop(1, "#f1c40f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Metallic sparkles overlay
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    for (let i = 0; i < 40; i++) {
      const rx = Math.random() * width;
      const ry = Math.random() * height;
      ctx.beginPath();
      ctx.arc(rx, ry, Math.random() * 3 + 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Centered foil title text
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 8;
    ctx.font = "900 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🪙 SCRATCH TO REVEAL 🪙", width / 2, height / 2 - 8);
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText("CampusCoins Reward Card", width / 2, height / 2 + 16);
  }, [card.scratched]);

  function checkScratchPercentage() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let cleared = 0;
    for (let i = 3; i < imgData.data.length; i += 4) {
      if (imgData.data[i] === 0) cleared++;
    }
    const percent = (cleared / (imgData.data.length / 4)) * 100;
    if (percent > 35 && !isScratched) {
      handleCompleteScratch();
    }
  }

  function scratch(x: number, y: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x * dpr, y * dpr, 24 * dpr, 0, Math.PI * 2);
    ctx.fill();
    checkScratchPercentage();
  }

  function getPos(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      const touch = e.touches[0];
      return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
    }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  async function handleCompleteScratch() {
    if (isScratched || claiming) return;
    setIsScratched(true);
    setShowConfetti(true);
    setClaiming(true);
    try {
      if (card.id) {
        await revealAndClaimScratchCard(userId, card.id);
      }
      setClaimed(true);
      if (onClaimed) onClaimed();
    } catch (err) {
      console.warn("Claim error:", err);
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div
      className="modal-overlay animate-fade-in"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1100,
        background: "rgba(0,0,0,0.8)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onClick={onClose}
    >
      <div
        className="modal-content card p-xl text-center relative overflow-hidden"
        style={{
          maxWidth: "420px",
          width: "90%",
          borderRadius: "24px",
          background: "var(--cs-bg-card)",
          border: "2px solid var(--cs-primary)",
          boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Celebration Particles Header */}
        {showConfetti && (
          <div className="absolute inset-0 pointer-events-none flex justify-center items-start pt-md" style={{ zIndex: 10 }}>
            <span style={{ fontSize: "2rem" }} className="animate-bounce mr-2xs">🎉</span>
            <span style={{ fontSize: "2rem" }} className="animate-bounce delay-100 mr-2xs">✨</span>
            <span style={{ fontSize: "2rem" }} className="animate-bounce delay-200">🪙</span>
          </div>
        )}

        <div className="flex-between items-center mb-md">
          <span className="badge badge-primary text-xs font-semibold">🪙 CampusCoins Rewards</span>
          <button type="button" className="btn-icon text-lg" onClick={onClose}>✕</button>
        </div>

        <h3 className="font-display text-primary mb-2xs">
          🎉 You won {card.coinsEarned.toLocaleString("en-IN")} CampusCoins!
        </h3>
        <p className="text-muted text-xs mb-md">
          Earned on Rent Payment of ₹{card.rentAmount.toLocaleString("en-IN")}
        </p>

        {/* Scratch Card Outer Wrapper */}
        <div
          ref={containerRef}
          className="relative mx-auto mb-md flex justify-center items-center w-full"
          style={{
            maxWidth: "340px",
            height: "200px",
            borderRadius: "16px",
            overflow: "hidden",
            background: "linear-gradient(135deg, #181726 0%, #2e2b4f 100%)",
            boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          {/* Revealed Underlying Reward */}
          <div className="absolute inset-0 flex flex-column items-center justify-center p-md text-center">
            <span style={{ fontSize: "3rem" }}>⭐</span>
            <span className="text-xs text-muted font-bold uppercase tracking-wider mt-2xs">You Earned</span>
            <strong className="text-3xl text-primary font-display mt-2xs">
              {card.coinsEarned.toLocaleString("en-IN")} CampusCoins
            </strong>
            <span className="badge badge-success text-xs mt-xs font-semibold">
              Worth ₹{card.inrCreditValue.toLocaleString("en-IN")} CampusStay Credit
            </span>
          </div>

          {/* Overlay Canvas Foil */}
          {!isScratched && (
            <canvas
              ref={canvasRef}
              style={{
                position: "absolute",
                inset: 0,
                cursor: "grab",
                touchAction: "none",
              }}
              onMouseDown={(e) => {
                isDrawingRef.current = true;
                const pos = getPos(e);
                scratch(pos.x, pos.y);
              }}
              onMouseMove={(e) => {
                if (isDrawingRef.current) {
                  const pos = getPos(e);
                  scratch(pos.x, pos.y);
                }
              }}
              onMouseUp={() => {
                isDrawingRef.current = false;
              }}
              onTouchStart={(e) => {
                isDrawingRef.current = true;
                const pos = getPos(e);
                scratch(pos.x, pos.y);
              }}
              onTouchMove={(e) => {
                if (isDrawingRef.current) {
                  const pos = getPos(e);
                  scratch(pos.x, pos.y);
                }
              }}
              onTouchEnd={() => {
                isDrawingRef.current = false;
              }}
            />
          )}
        </div>

        {!isScratched ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm w-full"
            onClick={handleCompleteScratch}
          >
            ⚡ Instant Scratch & Reveal
          </button>
        ) : (
          <div className="animate-scale-in">
            <p className="text-xs text-success font-semibold mb-sm">
              {claimed ? "✅ Credited directly to your CampusStay Wallet balance!" : "Crediting..."}
            </p>
            <button type="button" className="btn btn-primary btn-md w-full" onClick={onClose}>
              🎉 Claimed / Done
            </button>
          </div>
        )}

        <div className="mt-md pt-sm border-t text-left" style={{ borderColor: "var(--cs-border)", fontSize: "0.78rem" }}>
          <div className="flex-between text-muted">
            <span>Redemption Rate:</span>
            <strong className="text-primary">100 CampusCoins = ₹1 Credit</strong>
          </div>
          <div className="flex-between text-muted mt-2xs">
            <span>Escrow Protection:</span>
            <strong className="text-success">Non-transferable Escrow</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
