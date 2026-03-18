import { useState, useEffect } from "react";

const dark = {
  bg: "#0d1117",
  surface: "#161b22",
  surface2: "#21262d",
  border: "#30363d",
  borderMid: "#21262d",
  text: "#c9d1d9",
  textBright: "#e6edf3",
  textMuted: "#8b949e",
  textFaint: "#6e7681",
  accent: "#388bfd",
  accentSoft: "#79c0ff",
  green: "#56d364",
  yellow: "#e3b341",
  orange: "#ffa657",
  red: "#f78166",
  purple: "#d2a8ff",
  codeBg: "#161b22",
  codeText: "#e6edf3",
};

const light = {
  bg: "#ffffff",
  surface: "#f6f8fa",
  surface2: "#eaeef2",
  border: "#d0d7de",
  borderMid: "#e1e4e8",
  text: "#24292f",
  textBright: "#1f2328",
  textMuted: "#57606a",
  textFaint: "#8c959f",
  accent: "#0969da",
  accentSoft: "#0550ae",
  green: "#1a7f37",
  yellow: "#9a6700",
  orange: "#bc4c00",
  red: "#cf222e",
  purple: "#8250df",
  codeBg: "#f6f8fa",
  codeText: "#1f2328",
};

type Colors = typeof dark;

interface Channel {
  id: string;
  name: string;
  shortName: string;
  emoji: string;
  color: string;
  type: "tech" | "cert";
  certCode?: string;
  description: string;
}

const ALL_CHANNELS: Channel[] = [
  { id: "javascript", name: "JavaScript", shortName: "JS", emoji: "⚡", color: "#f7df1e", type: "tech", description: "Core JS concepts, async, closures, prototype chain" },
  { id: "react", name: "React", shortName: "React", emoji: "⚛️", color: "#61dafb", type: "tech", description: "Hooks, state management, reconciliation, performance" },
  { id: "algorithms", name: "Algorithms", shortName: "Algo", emoji: "🔢", color: "#a371f7", type: "tech", description: "Big-O, sorting, dynamic programming, trees & graphs" },
  { id: "devops", name: "DevOps", shortName: "DevOps", emoji: "🔧", color: "#ffa657", type: "tech", description: "Docker, CI/CD pipelines, Linux fundamentals" },
  { id: "kubernetes", name: "Kubernetes", shortName: "K8s", emoji: "☸️", color: "#326ce5", type: "tech", description: "Container orchestration, deployments, services" },
  { id: "networking", name: "Networking", shortName: "Net", emoji: "📡", color: "#3fb950", type: "tech", description: "HTTP, REST, DNS, TCP/IP, network protocols" },
  { id: "system-design", name: "System Design", shortName: "SysD", emoji: "🏗️", color: "#bc8cff", type: "tech", description: "Distributed systems, CAP theorem, scalability" },
  { id: "aws-saa", name: "AWS Solutions Architect", shortName: "AWS SAA", emoji: "☁️", color: "#ff9900", type: "cert", certCode: "SAA-C03", description: "Design resilient, high-performing, secure AWS architectures" },
  { id: "aws-dev", name: "AWS Developer", shortName: "AWS Dev", emoji: "🛠️", color: "#ff9900", type: "cert", certCode: "DVA-C02", description: "Develop and deploy cloud-native applications on AWS" },
  { id: "cka", name: "Certified Kubernetes Admin", shortName: "CKA", emoji: "🎓", color: "#326ce5", type: "cert", certCode: "CKA", description: "Administer Kubernetes clusters in production environments" },
  { id: "terraform", name: "HashiCorp Terraform", shortName: "Terraform", emoji: "🏔️", color: "#7b42bc", type: "cert", certCode: "TA-002-P", description: "Infrastructure as Code with HashiCorp Terraform" },
];

const TECH_CHANNELS = ALL_CHANNELS.filter(c => c.type === "tech");
const CERT_CHANNELS = ALL_CHANNELS.filter(c => c.type === "cert");

function OctocatLogo({ size = 24, color }: { size?: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill={color}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function CheckIcon({ size = 14, color }: { size?: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="2,8 6,12 14,4" />
    </svg>
  );
}

function ChannelCard({
  channel,
  selected,
  onToggle,
  c,
}: {
  channel: Channel;
  selected: boolean;
  onToggle: () => void;
  c: Colors;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onToggle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: "12px 14px",
        borderRadius: 8,
        border: `1.5px solid ${selected ? channel.color + "66" : hovered ? c.border : c.borderMid}`,
        background: selected
          ? channel.color + "12"
          : hovered
          ? c.surface2
          : c.surface,
        cursor: "pointer",
        textAlign: "left",
        width: "100%",
        transition: "all 0.15s ease",
        position: "relative",
        boxShadow: selected ? `0 0 0 1px ${channel.color}33` : "none",
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          background: channel.color + "22",
          border: `1px solid ${channel.color}44`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 20,
          flexShrink: 0,
        }}
      >
        {channel.emoji}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: selected ? c.textBright : c.text }}>
            {channel.name}
          </span>
          {channel.certCode && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: channel.color,
                background: channel.color + "20",
                border: `1px solid ${channel.color}44`,
                padding: "1px 6px",
                borderRadius: 99,
                letterSpacing: "0.03em",
              }}
            >
              {channel.certCode}
            </span>
          )}
        </div>
        <p
          style={{
            fontSize: 11,
            color: c.textMuted,
            margin: 0,
            lineHeight: 1.4,
            overflow: "hidden",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {channel.description}
        </p>
      </div>
      <div
        style={{
          width: 18,
          height: 18,
          borderRadius: 5,
          border: `1.5px solid ${selected ? channel.color : c.border}`,
          background: selected ? channel.color : "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          transition: "all 0.15s ease",
        }}
      >
        {selected && <CheckIcon color="#fff" />}
      </div>
    </button>
  );
}

function ActiveChannelPill({
  channel,
  onRemove,
  c,
}: {
  channel: Channel;
  onRemove: () => void;
  c: Colors;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px 4px 8px",
        borderRadius: 99,
        background: channel.color + "18",
        border: `1.5px solid ${channel.color}55`,
        fontSize: 12,
        fontWeight: 600,
        color: c.textBright,
        cursor: "default",
        transition: "all 0.15s ease",
      }}
    >
      <span style={{ fontSize: 14 }}>{channel.emoji}</span>
      <span>{channel.shortName}</span>
      <button
        onClick={onRemove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          width: 14,
          height: 14,
          borderRadius: 99,
          border: "none",
          background: hovered ? channel.color + "55" : "transparent",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 0,
          transition: "all 0.1s ease",
          color: c.textMuted,
          fontSize: 14,
          lineHeight: 1,
        }}
      >
        ×
      </button>
    </div>
  );
}

function ChannelTabBar({
  selected,
  c,
  onTabClick,
  activeId,
}: {
  selected: Channel[];
  c: Colors;
  onTabClick: (id: string) => void;
  activeId: string;
}) {
  const techChannels = selected.filter(ch => ch.type === "tech");
  const certChannels = selected.filter(ch => ch.type === "cert");

  if (selected.length === 0) {
    return (
      <div
        style={{
          padding: "0 16px",
          height: 44,
          display: "flex",
          alignItems: "center",
          gap: 8,
          borderBottom: `1px solid ${c.border}`,
          background: "#010409",
        }}
      >
        <span style={{ fontSize: 12, color: c.textFaint, fontStyle: "italic" }}>
          No channels selected — choose your tracks below
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: "0 16px",
        height: 44,
        display: "flex",
        alignItems: "center",
        gap: 2,
        borderBottom: `1px solid ${c.border}`,
        background: "#010409",
        overflowX: "auto",
      }}
    >
      {techChannels.length > 0 && (
        <>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: c.textFaint,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              paddingRight: 6,
              whiteSpace: "nowrap",
            }}
          >
            TECH
          </span>
          {techChannels.map(ch => (
            <button
              key={ch.id}
              onClick={() => onTabClick(ch.id)}
              style={{
                padding: "0 10px",
                height: 44,
                background: "transparent",
                border: "none",
                borderBottom: `2px solid ${activeId === ch.id ? ch.color : "transparent"}`,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontSize: 13,
                fontWeight: activeId === ch.id ? 600 : 400,
                color: activeId === ch.id ? c.textBright : c.textMuted,
                transition: "all 0.15s ease",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              <span>{ch.emoji}</span>
              <span>{ch.shortName}</span>
            </button>
          ))}
        </>
      )}
      {techChannels.length > 0 && certChannels.length > 0 && (
        <div
          style={{
            width: 1,
            height: 20,
            background: c.border,
            margin: "0 8px",
            flexShrink: 0,
          }}
        />
      )}
      {certChannels.length > 0 && (
        <>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: c.textFaint,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              paddingRight: 6,
              whiteSpace: "nowrap",
            }}
          >
            CERTS
          </span>
          {certChannels.map(ch => (
            <button
              key={ch.id}
              onClick={() => onTabClick(ch.id)}
              style={{
                padding: "0 10px",
                height: 44,
                background: "transparent",
                border: "none",
                borderBottom: `2px solid ${activeId === ch.id ? ch.color : "transparent"}`,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontSize: 13,
                fontWeight: activeId === ch.id ? 600 : 400,
                color: activeId === ch.id ? c.textBright : c.textMuted,
                transition: "all 0.15s ease",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              <span>{ch.emoji}</span>
              <span>{ch.shortName}</span>
              {ch.certCode && (
                <span
                  style={{
                    fontSize: 9,
                    background: ch.color + "25",
                    color: ch.color,
                    padding: "1px 5px",
                    borderRadius: 99,
                    border: `1px solid ${ch.color}44`,
                    fontWeight: 700,
                    letterSpacing: "0.03em",
                  }}
                >
                  {ch.certCode}
                </span>
              )}
            </button>
          ))}
        </>
      )}
    </div>
  );
}

function SelectionModal({
  selected,
  onToggle,
  onClose,
  c,
}: {
  selected: Set<string>;
  onToggle: (id: string) => void;
  onClose: () => void;
  c: Colors;
}) {
  const techSelected = TECH_CHANNELS.filter(ch => selected.has(ch.id)).length;
  const certSelected = CERT_CHANNELS.filter(ch => selected.has(ch.id)).length;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(1,4,9,0.85)",
        backdropFilter: "blur(4px)",
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 640,
          maxHeight: "85vh",
          background: c.surface,
          border: `1px solid ${c.border}`,
          borderRadius: 12,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 24px 48px rgba(0,0,0,0.6)",
        }}
      >
        <div
          style={{
            padding: "18px 20px 16px",
            borderBottom: `1px solid ${c.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: c.surface2,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: c.textBright }}>
              Customize Your Tracks
            </h2>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: c.textMuted }}>
              {selected.size === 0
                ? "Select at least one channel to get started"
                : `${selected.size} channel${selected.size === 1 ? "" : "s"} selected${techSelected > 0 ? ` · ${techSelected} tech` : ""}${certSelected > 0 ? ` · ${certSelected} cert` : ""}`}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: c.surface,
              border: `1px solid ${c.border}`,
              borderRadius: 6,
              color: c.textMuted,
              cursor: "pointer",
              padding: "4px 10px",
              fontSize: 13,
              fontWeight: 600,
              transition: "all 0.15s ease",
            }}
          >
            Done
          </button>
        </div>

        <div style={{ overflowY: "auto", flex: 1 }}>
          <div style={{ padding: "16px 20px 8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: c.textFaint, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Tech Topics
              </span>
              {techSelected > 0 && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: c.accent,
                    background: c.accent + "20",
                    padding: "1px 6px",
                    borderRadius: 99,
                  }}
                >
                  {techSelected} selected
                </span>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {TECH_CHANNELS.map(ch => (
                <ChannelCard
                  key={ch.id}
                  channel={ch}
                  selected={selected.has(ch.id)}
                  onToggle={() => onToggle(ch.id)}
                  c={c}
                />
              ))}
            </div>
          </div>

          <div style={{ padding: "12px 20px 20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: c.textFaint, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Certifications
              </span>
              {certSelected > 0 && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: c.yellow,
                    background: c.yellow + "20",
                    padding: "1px 6px",
                    borderRadius: 99,
                  }}
                >
                  {certSelected} selected
                </span>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {CERT_CHANNELS.map(ch => (
                <ChannelCard
                  key={ch.id}
                  channel={ch}
                  selected={selected.has(ch.id)}
                  onToggle={() => onToggle(ch.id)}
                  c={c}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ContentArea({ channel, c }: { channel: Channel; c: Colors }) {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 40,
        gap: 16,
      }}
    >
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: 18,
          background: channel.color + "18",
          border: `2px solid ${channel.color}44`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 36,
        }}
      >
        {channel.emoji}
      </div>
      <div style={{ textAlign: "center" }}>
        <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 700, color: c.textBright }}>
          {channel.name}
        </h2>
        {channel.certCode && (
          <div style={{ marginBottom: 8 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: channel.color,
                background: channel.color + "20",
                border: `1px solid ${channel.color}44`,
                padding: "3px 10px",
                borderRadius: 99,
                letterSpacing: "0.04em",
              }}
            >
              {channel.certCode}
            </span>
          </div>
        )}
        <p style={{ margin: 0, fontSize: 14, color: c.textMuted, maxWidth: 380, lineHeight: 1.6 }}>
          {channel.description}
        </p>
      </div>
      <div
        style={{
          display: "flex",
          gap: 10,
          marginTop: 8,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {["Q&A", "Flashcards", "Mock Exam", "Voice Practice"].map(section => (
          <div
            key={section}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              background: c.surface2,
              border: `1px solid ${c.border}`,
              fontSize: 12,
              color: c.textMuted,
              fontWeight: 500,
            }}
          >
            {section === "Q&A" ? "📖" : section === "Flashcards" ? "🃏" : section === "Mock Exam" ? "📝" : "🎤"} {section}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChannelSelector() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const c = theme === "dark" ? dark : light;
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(["javascript", "react", "aws-saa"])
  );
  const [activeChannelId, setActiveChannelId] = useState("javascript");
  const [showModal, setShowModal] = useState(false);
  const [sunHovered, setSunHovered] = useState(false);
  const [editHovered, setEditHovered] = useState(false);

  const selectedChannels = ALL_CHANNELS.filter(ch => selectedIds.has(ch.id));
  const activeChannel = selectedChannels.find(ch => ch.id === activeChannelId);

  useEffect(() => {
    if (!selectedIds.has(activeChannelId) && selectedChannels.length > 0) {
      setActiveChannelId(selectedChannels[0].id);
    }
  }, [selectedIds, activeChannelId, selectedChannels]);

  const toggleChannel = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const removeChannel = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: c.bg,
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif",
        color: c.text,
      }}
    >
      {/* Header */}
      <div
        style={{
          height: 52,
          flexShrink: 0,
          background: theme === "dark" ? "#010409" : "#f6f8fa",
          borderBottom: `1px solid ${c.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <OctocatLogo color={c.textBright} />
          <span style={{ fontSize: 16, fontWeight: 700, color: c.textBright }}>DevPrep</span>
          <span style={{ color: c.border, fontSize: 20, fontWeight: 300, margin: "0 2px" }}>/</span>
          {activeChannel ? (
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 14, color: c.textBright }}>
                {activeChannel.emoji} {activeChannel.name}
              </span>
              {activeChannel.certCode && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: activeChannel.color,
                    background: activeChannel.color + "20",
                    border: `1px solid ${activeChannel.color}44`,
                    padding: "1px 7px",
                    borderRadius: 99,
                    letterSpacing: "0.04em",
                  }}
                >
                  {activeChannel.certCode}
                </span>
              )}
            </div>
          ) : (
            <span style={{ fontSize: 13, color: c.textMuted, fontStyle: "italic" }}>No channel selected</span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            onClick={() => setTheme(t => (t === "dark" ? "light" : "dark"))}
            onMouseEnter={() => setSunHovered(true)}
            onMouseLeave={() => setSunHovered(false)}
            style={{
              width: 32,
              height: 32,
              borderRadius: 6,
              background: sunHovered ? c.surface2 : "transparent",
              border: `1px solid ${sunHovered ? c.border : "transparent"}`,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: c.textMuted,
              transition: "all 0.15s ease",
              fontSize: 16,
            }}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </div>

      {/* Channel Tab Bar */}
      <ChannelTabBar
        selected={selectedChannels}
        c={c}
        onTabClick={setActiveChannelId}
        activeId={activeChannelId}
      />

      {/* Selected chips + Edit button */}
      {selectedChannels.length > 0 && (
        <div
          style={{
            flexShrink: 0,
            padding: "8px 16px",
            borderBottom: `1px solid ${c.borderMid}`,
            background: c.surface,
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
          }}
        >
          <span style={{ fontSize: 11, color: c.textFaint, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", marginRight: 2 }}>
            Active:
          </span>
          {selectedChannels.map(ch => (
            <ActiveChannelPill
              key={ch.id}
              channel={ch}
              onRemove={() => removeChannel(ch.id)}
              c={c}
            />
          ))}
          <button
            onClick={() => setShowModal(true)}
            onMouseEnter={() => setEditHovered(true)}
            onMouseLeave={() => setEditHovered(false)}
            style={{
              padding: "4px 10px",
              borderRadius: 99,
              background: editHovered ? c.surface2 : "transparent",
              border: `1.5px dashed ${c.border}`,
              cursor: "pointer",
              fontSize: 11,
              fontWeight: 600,
              color: c.accent,
              transition: "all 0.15s ease",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            + Edit tracks
          </button>
        </div>
      )}

      {/* Content area */}
      <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {selectedChannels.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              padding: 40,
            }}
          >
            <div style={{ fontSize: 48 }}>🎯</div>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700, color: c.textBright }}>
                Choose your learning tracks
              </h2>
              <p style={{ margin: "0 0 20px", fontSize: 14, color: c.textMuted, maxWidth: 340, lineHeight: 1.6 }}>
                Select the tech topics and certifications you want to prep for. Only what you choose will appear.
              </p>
              <button
                onClick={() => setShowModal(true)}
                style={{
                  padding: "10px 22px",
                  borderRadius: 8,
                  background: c.accent,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#fff",
                  transition: "opacity 0.15s ease",
                }}
              >
                Customize Tracks →
              </button>
            </div>
          </div>
        ) : activeChannel ? (
          <ContentArea channel={activeChannel} c={c} />
        ) : null}
      </div>

      {/* Floating customize button (only shown when channels are selected) */}
      {selectedChannels.length > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: 24,
            right: 24,
            zIndex: 10,
          }}
        >
          <button
            onClick={() => setShowModal(true)}
            onMouseEnter={() => setEditHovered(true)}
            onMouseLeave={() => setEditHovered(false)}
            style={{
              padding: "10px 18px",
              borderRadius: 10,
              background: c.surface2,
              border: `1.5px solid ${c.border}`,
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
              color: c.textBright,
              display: "flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
              transition: "all 0.15s ease",
            }}
          >
            <span>⚙️</span>
            <span>Customize Tracks</span>
            <span
              style={{
                padding: "1px 6px",
                borderRadius: 99,
                background: c.accent + "25",
                color: c.accent,
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {selectedIds.size}
            </span>
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <SelectionModal
          selected={selectedIds}
          onToggle={toggleChannel}
          onClose={() => setShowModal(false)}
          c={c}
        />
      )}
    </div>
  );
}
