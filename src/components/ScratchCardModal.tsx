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
  const [isScratched, setIsScratched] = useState(card.scratched);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(card.scratched);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    if (card.scratched) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fill scratch foil pattern
    canvas.width = 300;
    canvas.height = 180;

    const grad = ctx.createLinearGradient(0, 0, 300, 180);
    grad.addColorStop(0, "#f1c40f");
    grad.addColorStop(0.5, "#e67e22");
    grad.addColorStop(1, "#f39c12");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 300, 180);

    // Pattern text
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✨ Scratch Here to Reveal! ✨", 150, 90);
    ctx.font = "12px sans-serif";
    ctx.fillText("CampusCoins Rewards", 150, 115);
  }, [card.scratched]);

  function checkScratchPercentage() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let cleared = 0;
    for (let i = 3; i < imgData.data.length; i += 4) {
      if (imgData.data[i] === 0) cleared++;
    }
    const percent = (cleared / (imgData.data.length / 4)) * 100;
    if (percent > 40 && !isScratched) {
      handleCompleteScratch();
    }
  }

  function scratch(x: number, y: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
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
    <div className="modal-overlay animate-fade-in" style={{ position: "fixed", inset: 0, zIndex: 1100, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div className="modal-content card p-xl text-center" style={{ maxWidth: "420px", width: "90%", borderRadius: "20px", background: "var(--cs-bg-card)", border: "2px solid var(--cs-primary)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex-between items-center mb-md">
          <span className="badge badge-primary text-xs font-semibold">🪙 CampusCoins Loyalty Scratch Card</span>
          <button type="button" className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <h3 className="font-display text-primary mb-2xs">
          🎉 You won {card.coinsEarned.toLocaleString("en-IN")} CampusCoins!
        </h3>
        <p className="text-muted text-xs mb-md">Earned on Rent Payment of ₹{card.rentAmount.toLocaleString("en-IN")}</p>

        {/* Scratch Area */}
        <div className="relative mx-auto mb-md flex justify-center items-center" style={{ width: "300px", height: "180px", borderRadius: "14px", overflow: "hidden", background: "linear-gradient(135deg, #1e1e2f 0%, #2d2b55 100%)", boxShadow: "0 10px 25px rgba(0,0,0,0.3)" }}>
          {/* Revealed Underlying Reward */}
          <div className="absolute inset-0 flex flex-column items-center justify-center p-md text-center">
            <span style={{ fontSize: "2.8rem" }}>⭐</span>
            <span className="text-xs text-muted font-medium uppercase tracking-wide">You Earned</span>
            <strong className="text-2xl text-primary font-display mt-2xs">
              {card.coinsEarned.toLocaleString("en-IN")} CampusCoins
            </strong>
            <span className="badge badge-success text-xs mt-xs">
              Worth ₹{card.inrCreditValue.toLocaleString("en-IN")} CampusStay Credit
            </span>
          </div>

          {/* Overlay Foil Canvas */}
          {!isScratched && (
            <canvas
              ref={canvasRef}
              style={{ position: "absolute", inset: 0, cursor: "grab", touchAction: "none" }}
              onMouseDown={(e) => { isDrawingRef.current = true; const pos = getPos(e); scratch(pos.x, pos.y); }}
              onMouseMove={(e) => { if (isDrawingRef.current) { const pos = getPos(e); scratch(pos.x, pos.y); } }}
              onMouseUp={() => { isDrawingRef.current = false; }}
              onTouchStart={(e) => { isDrawingRef.current = true; const pos = getPos(e); scratch(pos.x, pos.y); }}
              onTouchMove={(e) => { if (isDrawingRef.current) { const pos = getPos(e); scratch(pos.x, pos.y); } }}
              onTouchEnd={() => { isDrawingRef.current = false; }}
            />
          )}
        </div>

        {!isScratched ? (
          <button type="button" className="btn btn-secondary btn-sm w-full" onClick={handleCompleteScratch}>
            ⚡ Instant Scratch & Reveal
          </button>
        ) : (
          <div className="animate-scale-in">
            <p className="text-xs text-success font-semibold mb-sm">
              {claimed ? "✅ Credited directly to your CampusStay Wallet balance!" : "Crediting..."}
            </p>
            <button type="button" className="btn btn-primary btn-md w-full" onClick={onClose}>
              🎉 Done / Claimed
            </button>
          </div>
        )}

        <div className="mt-md pt-sm border-t text-left" style={{ borderColor: "var(--cs-border)", fontSize: "0.75rem" }}>
          <div className="flex-between text-muted">
            <span>Redemption Rate:</span>
            <strong>100 CampusCoins = ₹1 Credit</strong>
          </div>
          <div className="flex-between text-muted mt-2xs">
            <span>Escrow Security:</span>
            <strong>Non-transferable • Escrow Protected</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
