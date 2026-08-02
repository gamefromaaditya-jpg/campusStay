import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  getOrCreateSupportChat,
  onMessages,
  sendMessage,
  type ChatMessage,
} from "../../services/chat";
import "./SupportSection.css";

export default function SupportSection() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    async function initChat() {
      if (!user) return;
      setLoading(true);
      try {
        const id = await getOrCreateSupportChat(user.uid, user.displayName || "Student");
        setChatId(id);
      } catch (err) {
        console.warn("Support chat init error:", err);
      }
      setLoading(false);
    }
    initChat();
  }, [user]);

  useEffect(() => {
    if (!chatId) return;
    const unsub = onMessages(chatId, (msgs) => {
      setMessages(msgs);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    });
    return () => unsub();
  }, [chatId]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !user || !chatId) return;
    const msg = text.trim();
    setText("");
    await sendMessage(chatId, user.uid, user.displayName || "User", msg);
  }

  return (
    <section className="support-section card">
      <div className="support-section-header">
        <div>
          <h2>🎧 24/7 Student & Owner Support</h2>
          <p className="text-muted text-sm">Need immediate help? Call us directly or message Admin live below.</p>
        </div>
      </div>

      {/* Call & WhatsApp Quick Contact Grid */}
      <div className="support-channels-grid">
        <a href="tel:+918999582126" className="channel-card phone-channel">
          <span className="channel-icon">📞</span>
          <div className="channel-info">
            <span className="channel-title">Direct Call Support</span>
            <strong className="channel-detail">8999582126</strong>
          </div>
          <span className="btn btn-primary btn-sm channel-btn">Call Now</span>
        </a>

        <a href="https://wa.me/918999582126" target="_blank" rel="noopener noreferrer" className="channel-card whatsapp-channel">
          <span className="channel-icon">💬</span>
          <div className="channel-info">
            <span className="channel-title">WhatsApp Support</span>
            <strong className="channel-detail">+91 8999582126</strong>
          </div>
          <span className="btn btn-sm channel-btn whatsapp-btn">Open WhatsApp</span>
        </a>
      </div>

      {/* Live Admin Chat Section */}
      <div className="support-live-chat-box">
        <div className="live-chat-header">
          <strong>💬 Live Admin Chat</strong>
          <span className="text-muted text-xs">🟢 Admin Active</span>
        </div>

        {!user ? (
          <div className="login-prompt-box">
            <p className="text-muted text-sm">Please sign in to chat live with Admin Support.</p>
            <button className="btn btn-primary btn-sm mt-xs" onClick={() => navigate("/login")}>
              Sign In to Chat
            </button>
          </div>
        ) : (
          <div className="support-chat-container">
            <div className="support-messages-list">
              {loading ? (
                <div className="text-muted text-center p-md text-sm">Connecting to Admin...</div>
              ) : messages.length === 0 ? (
                <div className="text-muted text-center p-md text-sm">
                  👋 Type your message below to chat directly with Admin.
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderId === user.uid;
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

            <form className="support-input-row" onSubmit={handleSend}>
              <input
                type="text"
                className="input"
                placeholder="Type your message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={!text.trim() || loading}>
                Send 📩
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
