import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import "./App.css";
import {
  Sparkles,
  ArrowRight,
  Moon,
  Sun,
  SquarePen,
  MessageSquare,
  Plus,
  PanelLeft,
  User,
  Search,
  X,
  Zap,
  Code,
  PenLine,
  Lightbulb,
  Trash2,
  Paperclip,
  Image as ImageIcon,
} from "lucide-react";
const BAD_WORDS = [
  "fuck", "shit", "bitch", "asshole", "bastard", "damn", "crap",
  "dick", "piss", "cunt", "whore", "slut", "fag", "retard",
];

const badWordsRegex = new RegExp(`\\b(${BAD_WORDS.join("|")})\\b`, "gi");

const filter = {
  clean: (text) => text.replace(badWordsRegex, (match) => "*".repeat(match.length)),
};

const initialWelcomeMessage = [
  { sender: "bot", text: "Hello - I'm your assistant. What are you working on today?" },
];

const suggestions = [
  { icon: Zap, title: "Brainstorm ideas", desc: "Generate creative concepts for your next project" },
  { icon: Code, title: "Explain code", desc: "Break down complex code into simple terms" },
  { icon: PenLine, title: "Write content", desc: "Draft emails, blog posts, or social copy" },
  { icon: Lightbulb, title: "Get advice", desc: "Strategic guidance for your startup or product" },
];

function App() {
  const [chats, setChats] = useState(() => {
    const saved = localStorage.getItem("ambot_chat_history");
    return saved ? JSON.parse(saved) : [];
  });

  const [activeChatId, setActiveChatId] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [dark, setDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const endRef = useRef(null);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("ambot_chat_history", JSON.stringify(chats));
  }, [chats]);

  const currentChat = chats.find((c) => c.id === activeChatId);
  const messages = currentChat ? currentChat.messages : initialWelcomeMessage;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleNewChat = () => {
    setActiveChatId(null);
    setInput("");
    setSearchQuery("");
    handleRemoveAttachments();
    if (window.innerWidth <= 768) setSidebarOpen(false);
  };

  const handleDeleteChat = (e, chatId) => {
    e.stopPropagation();
    setChats((prev) => prev.filter((c) => c.id !== chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage({
          name: file.name,
          url: reader.result,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile({
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
      });
    }
  };

  const handleRemoveAttachments = () => {
    setSelectedImage(null);
    setSelectedFile(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSend = async (e, overrideText) => {
    if (e) e.preventDefault();
    const text = overrideText || input;
    if ((!text.trim() && !selectedImage && !selectedFile) || loading) return;

    const userText = text.trim();
    const messagePayload = {
      sender: "user",
      text: userText,
      image: selectedImage ? selectedImage.url : null,
      file: selectedFile ? selectedFile : null,
    };

    setInput("");
    const currentAttachedImage = selectedImage;
    const currentAttachedFile = selectedFile;
    handleRemoveAttachments();

    let targetChatId = activeChatId;
    if (!targetChatId) {
      const newChat = {
        id: Date.now().toString(),
        title: userText
          ? userText.length > 22
            ? userText.slice(0, 22) + "..."
            : userText
          : currentAttachedImage
          ? `[Image] ${currentAttachedImage.name}`
          : `[File] ${currentAttachedFile.name}`,
        messages: [...initialWelcomeMessage, messagePayload],
      };
      setChats((prev) => [newChat, ...prev]);
      targetChatId = newChat.id;
      setActiveChatId(targetChatId);
    } else {
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === targetChatId
            ? { ...chat, messages: [...chat.messages, messagePayload] }
            : chat
        )
      );
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          image: currentAttachedImage ? currentAttachedImage.url : null,
          file: currentAttachedFile ? currentAttachedFile : null,
        }),
      });

      const data = await response.json();
      const botReply = data.reply || data.error || "No response received from backend.";

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === targetChatId
            ? { ...chat, messages: [...chat.messages, { sender: "bot", text: botReply }] }
            : chat
        )
      );
    } catch (error) {
      console.error(error);
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === targetChatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  { sender: "bot", text: "Error: Unable to connect to backend server." },
                ],
              }
            : chat
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredHistory = chats.filter((chat) =>
    chat.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const hasOnlyWelcome = !activeChatId && messages.length === 1 && messages[0].sender === "bot";

  return (
    <div className={`chat-app${dark ? " dark" : ""}`}>
      <div className="app-layout">
        {/* Sidebar */}
        <aside className={`sidebar${sidebarOpen ? " open" : " closed"}`}>
          <div className="sidebar-header">
            <div className="brand-mark">
              <Sparkles size={16} />
            </div>
            <h2>Ambot AI</h2>
          </div>

          <button
            className="sidebar-btn primary"
            onClick={handleNewChat}
            style={{
              backgroundColor: "#2563eb",
              color: "#ffffff",
              border: "none",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 16px",
              borderRadius: "8px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            <Plus size={16} color="#ffffff" />
            <span style={{ color: "#ffffff" }}>New Chat</span>
          </button>

          <div className="sidebar-search">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Search history..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                className="search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                <X size={10} />
              </button>
            )}
          </div>

          <div className="sidebar-section">
            <span className="section-label">Recent</span>
            {filteredHistory.map((chat) => (
              <div
                key={chat.id}
                className={`chat-history-item${activeChatId === chat.id ? " active" : ""}`}
                onClick={() => {
                  setActiveChatId(chat.id);
                  if (window.innerWidth <= 768) setSidebarOpen(false);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden" }}>
                  <MessageSquare size={14} />
                  <span className="history-title">{chat.title}</span>
                </div>
                <button
                  onClick={(e) => handleDeleteChat(e, chat.id)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "inherit",
                    cursor: "pointer",
                    opacity: 0.6,
                    padding: "2px",
                  }}
                  title="Delete chat"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}

            {filteredHistory.length === 0 && (
              <div className="sidebar-search-empty" style={{ padding: "8px", fontSize: "12px", color: "#94a3b8" }}>
                {searchQuery ? "No chats found" : "No recent chats"}
              </div>
            )}
          </div>

          <div className="sidebar-footer">
            <div className="user-pill">
              <div className="user-avatar">
                <User size={13} />
              </div>
              <span>Guest User</span>
            </div>
          </div>
        </aside>

        {sidebarOpen && (
          <div className="sidebar-overlay open" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Main Chat */}
        <div className="main-area">
          <header className="chat-header">
            <div className="header-left">
              <button
                className="sidebar-toggle icon-btn"
                onClick={() => setSidebarOpen((s) => !s)}
                aria-label="Toggle sidebar"
              >
                <PanelLeft size={15} />
              </button>
            </div>

            <div className="header-center">
              <h1>Ambot AI</h1>
            </div>

            <div className="header-right">
              <button className="icon-btn" onClick={handleNewChat} aria-label="Start new chat" title="New chat">
                <SquarePen size={15} />
              </button>

              <div className="tooltip-wrapper">
                <button
                  className="icon-btn"
                  onClick={() => setDark((d) => !d)}
                  aria-label="Toggle dark mode"
                  title={dark ? "Switch to Light mode" : "Switch to Dark mode"}
                >
                  {dark ? <Sun size={15} /> : <Moon size={15} />}
                </button>
                <span className="tooltip-text">
                  {dark ? "Light mode" : "Dark mode"}
                </span>
              </div>
            </div>
          </header>

          {hasOnlyWelcome ? (
            <div className="empty-state">
              <div className="empty-state-logo">
                <Sparkles size={28} />
              </div>
              <h2>How can I help you today?</h2>
              <p>Choose a suggestion or type your own message below</p>
              <div className="suggestion-grid">
                {suggestions.map((s, i) => (
                  <button key={i} className="suggestion-card" onClick={() => handleSend(null, s.title)}>
                    <div className="suggestion-icon">
                      <s.icon size={16} />
                    </div>
                    <h4>{s.title}</h4>
                    <span>{s.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="chat-box">
              {messages.map((msg, index) => (
                <div key={index} className={`chat-message ${msg.sender}`}>
                  {msg.sender === "bot" && (
                    <div className="avatar">
                      <Sparkles size={13} />
                    </div>
                  )}
                  {msg.sender === "user" && (
                    <div className="avatar">
                      <User size={13} />
                    </div>
                  )}
                  <div className="message-group">
                    <span className="sender-label">
                      {msg.sender === "bot" ? "Ambot AI" : "you"}
                    </span>
                    <div className="message-content">
                      {msg.text && (
                        msg.sender === "bot" ? (
                          <div className="markdown-content">
                            <ReactMarkdown>{msg.text}</ReactMarkdown>
                          </div>
                        ) : (
                          <p>{filter.clean(msg.text)}</p>
                        )
                      )}
                      {msg.image && (
                        <img
                          src={msg.image}
                          alt="Uploaded attachment"
                          style={{
                            maxWidth: "240px",
                            maxHeight: "240px",
                            borderRadius: "8px",
                            marginTop: msg.text ? "8px" : "0",
                            display: "block",
                          }}
                        />
                      )}
                      {msg.file && (
                        <div className="attachment-badge">
                          <Paperclip size={14} />
                          <span>
                            {msg.file.name} ({msg.file.size})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="chat-message bot">
                  <div className="avatar">
                    <Sparkles size={13} />
                  </div>
                  <div className="message-group">
                    <span className="sender-label">Ambot AI</span>
                    <div className="message-content loading-content">
                      <span className="dot" />
                      <span className="dot" />
                      <span className="dot" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={endRef}></div>
            </div>
          )}

          <form className="chat-input-form" onSubmit={handleSend}>
            {(selectedImage || selectedFile) && (
              <div
                className="file-preview-bar"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "8px 12px",
                  marginBottom: "8px",
                  borderRadius: "8px",
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border)",
                  width: "fit-content",
                }}
              >
                {selectedImage && (
                  <>
                    <img
                      src={selectedImage.url}
                      alt="Preview"
                      style={{ width: "36px", height: "36px", objectFit: "cover", borderRadius: "4px" }}
                    />
                    <span style={{ fontSize: "13px" }}>{selectedImage.name}</span>
                  </>
                )}
                {selectedFile && (
                  <>
                    <Paperclip size={16} />
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <span style={{ fontSize: "13px", fontWeight: "500" }}>{selectedFile.name}</span>
                      <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{selectedFile.size}</span>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleRemoveAttachments}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--text-muted)",
                    display: "flex",
                    alignItems: "center",
                  }}
                  title="Remove attachment"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="input-wrapper">
              <div className="tooltip-wrapper">
                <button
                  type="button"
                  className="attach-btn"
                  onClick={() => imageInputRef.current?.click()}
                  title="Attach image"
                  disabled={loading}
                >
                  <ImageIcon size={18} />
                </button>
                <span className="tooltip-text">Attach image</span>
              </div>

              <div className="tooltip-wrapper">
                <button
                  type="button"
                  className="attach-btn"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach file"
                  disabled={loading}
                >
                  <Paperclip size={18} />
                </button>
                <span className="tooltip-text">Attach file</span>
              </div>

              <input
                type="file"
                ref={imageInputRef}
                accept="image/*"
                onChange={handleImageSelect}
                style={{ display: "none" }}
              />
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                style={{ display: "none" }}
              />

              <input
                type="text"
                placeholder="Message Ambot AI..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />

              <button
                type="submit"
                className="send-btn"
                disabled={loading || (!input.trim() && !selectedImage && !selectedFile)}
                aria-label="Send message"
                style={{
                  backgroundColor: "#2563eb",
                  border: "none",
                  borderRadius: "50%",
                  width: "36px",
                  height: "36px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: loading || (!input.trim() && !selectedImage && !selectedFile) ? "not-allowed" : "pointer",
                  opacity: loading || (!input.trim() && !selectedImage && !selectedFile) ? 0.6 : 1,
                }}
              >
                <ArrowRight size={18} color="#ffffff" style={{ stroke: "#ffffff" }} />
              </button>
            </div>
          </form>
          <div className="input-hint">Ambot AI can make mistakes. Consider checking important information.</div>
        </div>
      </div>
    </div>
  );
}

export default App;