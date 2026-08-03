import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  onChatRooms,
  onMessages,
  sendMessage,
  type ChatRoom,
  type ChatMessage,
} from "../services/chat";
import WhatsAppIcon from "../components/WhatsAppIcon";
import "./Chat.css";

export default function Chat() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialRoom = searchParams.get("room") || "";

  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string>(initialRoom);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Subscribe to chat rooms for current user
  useEffect(() => {
    if (!user) return;
    const unsub = onChatRooms(user.uid, (r) => {
      setRooms(r);
      if (!activeRoomId && r.length > 0) {
        setActiveRoomId(r[0].id);
      }
    });
    return () => unsub();
  }, [user]);

  // Handle URL param room switch
  useEffect(() => {
    if (initialRoom) {
      setActiveRoomId(initialRoom);
    }
  }, [initialRoom]);

  // Subscribe to messages in active room
  useEffect(() => {
    if (!activeRoomId) return;
    const unsub = onMessages(activeRoomId, (msgs) => {
      setMessages(msgs);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    });
    return () => unsub();
  }, [activeRoomId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !activeRoomId) return;
    const textToSend = newMessage.trim();
    setNewMessage("");
    await sendMessage(
      activeRoomId,
      user.uid,
      user.displayName || "User",
      textToSend
    );
  };

  const activeRoomData = rooms.find((r) => r.id === activeRoomId);

  // Helper for contact name
  function getOtherPartyName(room: ChatRoom) {
    if (!user) return "Chat";
    const names = room.participantNames || {};
    const otherUid = room.participants.find((p) => p !== user.uid);
    if (otherUid && names[otherUid]) {
      return names[otherUid];
    }
    return room.hostelTitle || "Hostel Inquiry";
  }

  return (
    <div className="chat-page container">
      <div className="chat-layout card">
        {/* Sidebar */}
        <div className="chat-sidebar">
          <div className="chat-sidebar-header">
            <h2>💬 Messages</h2>
          </div>
          <div className="chat-room-list">
            {rooms.length === 0 ? (
              <div className="p-md text-muted text-center text-sm">
                No chat conversations yet. Visit a hostel detail page to chat with the owner!
              </div>
            ) : (
              rooms.map((room) => {
                const name = getOtherPartyName(room);
                const isActive = room.id === activeRoomId;
                return (
                  <button
                    key={room.id}
                    className={`chat-room-item ${isActive ? "active" : ""}`}
                    onClick={() => setActiveRoomId(room.id)}
                  >
                    <div className="chat-avatar-wrapper">
                      <span className="avatar-placeholder">{name[0] || "💬"}</span>
                    </div>
                    <div className="chat-room-info">
                      <div className="chat-room-top">
                        <strong>{name}</strong>
                      </div>
                      <div className="chat-room-bottom">
                        <span className="chat-preview">
                          {room.lastMessage || room.hostelTitle || "New Chat"}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="chat-main">
          {activeRoomData ? (
            <>
              {/* Chat Header */}
              <div className="chat-main-header flex-between items-center">
                <div className="flex items-center gap-xs">
                  <div className="chat-avatar-wrapper">
                    <span className="avatar-placeholder">
                      {getOtherPartyName(activeRoomData)[0] || "💬"}
                    </span>
                  </div>
                  <div>
                    <strong>{getOtherPartyName(activeRoomData)}</strong>
                    {activeRoomData.hostelTitle && (
                      <div className="text-tertiary text-xs">
                        📍 {activeRoomData.hostelTitle} • 🟢 Active
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-xs">
                  <a href="tel:8999582126" className="btn btn-secondary btn-xs" title="Call Owner Directly">
                    📞 Call Owner (8999582126)
                  </a>
                  <a href="https://wa.me/918999582126" target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-xs">
                    <WhatsAppIcon size={14} color="#fff" /> WhatsApp
                  </a>
                </div>
              </div>

              {/* Messages */}
              <div className="chat-messages">
                {messages.length === 0 ? (
                  <div className="text-center text-muted mt-xl p-md">
                    👋 Start your conversation with the hostel owner! Click a quick reply below or type your message.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId === user?.uid;
                    return (
                      <div
                        key={msg.id}
                        className={`message ${isMe ? "message-sent" : "message-received"}`}
                      >
                        <div className="message-bubble">
                          <p>{msg.text}</p>
                          <span className="message-time">
                            {msg.senderName || (isMe ? "You" : "Owner")}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* ⚡ Quick Smart Reply Chips */}
              <div className="quick-replies-bar flex gap-xs p-xs border-t bg-surface overflow-x-auto text-xs">
                <button
                  type="button"
                  className="chip chip-sm cursor-pointer"
                  onClick={() => setNewMessage("Is room available for immediate physical visit today?")}
                >
                  💬 Room Visit Today?
                </button>
                <button
                  type="button"
                  className="chip chip-sm cursor-pointer"
                  onClick={() => setNewMessage("What is the security deposit & rent payment terms?")}
                >
                  📋 Security Deposit Terms?
                </button>
                <button
                  type="button"
                  className="chip chip-sm cursor-pointer"
                  onClick={() => setNewMessage("Can you share the daily mess food menu & night curfew timings?")}
                >
                  🍱 Mess Menu & Timings?
                </button>
              </div>

              {/* Input */}
              <form className="chat-input-bar" onSubmit={handleSend}>
                <input
                  type="text"
                  className="input chat-input"
                  placeholder="Type your message to owner..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={!newMessage.trim()}>
                  Send 📩
                </button>
              </form>
            </>
          ) : (
            <div className="chat-empty-state">
              <span className="empty-icon">💬</span>
              <h3>Select a Conversation</h3>
              <p className="text-muted">
                Choose a chat room from the sidebar or click "Chat with Owner" on any hostel page.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
