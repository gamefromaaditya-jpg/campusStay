import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  getOrCreateSupportChat,
  onMessages,
  sendMessage,
  type ChatMessage,
} from "../../services/chat";
import WhatsAppIcon from "../WhatsAppIcon";
import "./SupportWidget.css";

export default function SupportWidget() {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  async function handleOpenWidget() {
    if (!user) {
      navigate("/login");
      return;
    }
    setIsOpen(!isOpen);
    if (!isOpen && !chatId) {
      setLoading(true);
      try {
        const id = await getOrCreateSupportChat(user.uid, user.displayName || "Student");
        setChatId(id);
      } catch (err) {
        console.warn("Support chat init error:", err);
      }
      setLoading(false);
    }
  }

  // Subscribe to support chat messages in real time
  useEffect(() => {
    if (!chatId || !isOpen) return;
    const unsub = onMessages(chatId, (msgs) => {
      setMessages(msgs);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    });
    return () => unsub();
  }, [chatId, isOpen]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !user || !chatId) return;
    const msg = text.trim();
    setText("");
    await sendMessage(chatId, user.uid, user.displayName || "Student", msg);
  }

  // Don't render floating support widget for admin to avoid clutter
  if (role === "admin") return null;

  return (
    <div className="support-widget-container">
      {/* Floating Trigger Button */}
      <button
        className={`support-floating-btn ${isOpen ? "open" : ""}`}
        onClick={handleOpenWidget}
        title="24/7 Student Support Chat with Admin"
      >
        {isOpen ? "✕ Close Support" : "🎧 Student Support"}
      </button>

      {/* Floating Support Chat Window */}
      {isOpen && (
        <div className="support-chat-window card">
          {/* Header */}
          <div className="support-window-header flex-between items-center">
            <div className="support-agent-info flex items-center gap-xs">
              <span className="support-avatar">🎧</span>
              <div>
                <strong>CampusStay Support Desk</strong>
                <span className="support-status text-xs block">🟢 Online • Helpline: 8999582126</span>
              </div>
            </div>
            <div className="flex items-center gap-xs">
              <a href="tel:8999582126" className="btn btn-secondary btn-xs" title="Call Support 8999582126">
                📞 Call
              </a>
              <a href="https://wa.me/918999582126" target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-xs" title="WhatsApp 8999582126">
                <WhatsAppIcon size={12} color="#fff" /> WA
              </a>
              <button className="btn-icon" onClick={() => setIsOpen(false)}>✕</button>
            </div>
          </div>

          {/* Chat Body */}
          <div className="support-window-body">
            {loading ? (
              <div className="text-center text-muted p-md">Connecting to Admin Support...</div>
            ) : messages.length === 0 ? (
              <div className="support-welcome-box">
                <span className="welcome-emoji">👋</span>
                <h4>Welcome to Student Support!</h4>
                <p className="text-muted text-xs">
                  Have questions about hostel bookings, KYC verification, payments, or owner contact? Type your message below to talk directly with Admin.
                </p>
              </div>
            ) : (
              messages.map((m) => {
                const isMe = m.senderId === user?.uid;
                return (
                  <div key={m.id} className={`support-msg ${isMe ? "sent" : "received"}`}>
                    <div className="support-msg-bubble">
                      <p>{m.text}</p>
                      <span className="support-msg-author">{isMe ? "You" : m.senderName || "Admin"}</span>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <form className="support-window-footer" onSubmit={handleSend}>
            <input
              type="text"
              className="input support-input"
              placeholder="Ask Admin anything..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={!text.trim() || loading}>
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
