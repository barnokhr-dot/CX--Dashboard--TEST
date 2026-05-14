import { useState, useEffect } from "react";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// ─── 🔧 PASTE YOUR KEYS HERE (Step 2 of setup guide) ───────────────────────
const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
// ────────────────────────────────────────────────────────────────────────────

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const PRIORITY_CONFIG = {
  Critical: { color: "#ff4444", bg: "rgba(255,68,68,0.12)" },
  High:     { color: "#ff8c00", bg: "rgba(255,140,0,0.12)" },
  Medium:   { color: "#00bcd4", bg: "rgba(0,188,212,0.12)" },
  Low:      { color: "#4caf50", bg: "rgba(76,175,80,0.12)" },
};
const STATUS_CONFIG = {
  Raised:        { color: "#ff6b35", bg: "rgba(255,107,53,0.15)", icon: "⚡" },
  "In Progress": { color: "#00bcd4", bg: "rgba(0,188,212,0.15)", icon: "⚙" },
  Fixed:         { color: "#4caf50", bg: "rgba(76,175,80,0.15)",  icon: "✓" },
};
const AGENTS = ["Sarah Lim", "Amir Hadi", "Nurul Ain", "James Ong", "Priya Dev"];

// ── Tiny helpers ─────────────────────────────────────────────────────────────
function Avatar({ name, size = 28 }) {
  const initials = name ? name.split(" ").map(n => n[0]).join("").slice(0, 2) : "?";
  const palette = ["#00bcd4","#ff6b35","#7c3aed","#4caf50","#ff8c00","#e91e63"];
  const c = palette[name ? name.charCodeAt(0) % palette.length : 0];
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:`linear-gradient(135deg,${c}88,${c})`,
      display:"flex", alignItems:"center", justifyContent:"center",
      fontSize:size*0.35, fontWeight:700, color:"#fff", fontFamily:"'DM Mono',monospace",
      flexShrink:0, border:"1.5px solid rgba(255,255,255,0.1)" }}>{initials}</div>
  );
}
function Badge({ label, config }) {
  return (
    <span style={{ background:config.bg, color:config.color, border:`1px solid ${config.color}44`,
      borderRadius:6, padding:"2px 8px", fontSize:11, fontWeight:700,
      letterSpacing:0.5, fontFamily:"'DM Mono',monospace", whiteSpace:"nowrap" }}>{label}</span>
  );
}
function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{ background:"linear-gradient(135deg,#161b27,#1a2035)",
      border:`1px solid ${accent}33`, borderRadius:14, padding:"18px 22px",
      position:"relative", overflow:"hidden", flex:1, minWidth:130 }}>
      <div style={{ position:"absolute", top:-20, right:-20, width:80, height:80, borderRadius:"50%",
        background:`radial-gradient(circle,${accent}22 0%,transparent 70%)` }} />
      <div style={{ fontSize:10, color:"#667", fontFamily:"'DM Mono',monospace",
        letterSpacing:1, textTransform:"uppercase", marginBottom:6 }}>{label}</div>
      <div style={{ fontSize:34, fontWeight:800, color:accent, fontFamily:"'Syne',sans-serif", lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:10, color:"#556", marginTop:5, fontFamily:"'DM Mono',monospace" }}>{sub}</div>}
    </div>
  );
}

// ── Slack-paste AI parser panel ───────────────────────────────────────────────
function SlackParser({ onImport }) {
  const [text, setText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const parse = async () => {
    if (!text.trim()) return;
    setParsing(true); setError(""); setResult(null);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: `You are a CX issue parser. Given a Slack message, extract issue details and return ONLY valid JSON with these fields:
{
  "title": "short issue title",
  "description": "full description",
  "priority": "Critical|High|Medium|Low",
  "raisedBy": "person name or Unknown",
  "slackChannel": "#channel-name or #cx-general",
  "eta": "YYYY-MM-DD or empty string",
  "deadline": "YYYY-MM-DD or empty string"
}
Return ONLY the JSON object, no markdown, no explanation.`,
          messages: [{ role: "user", content: `Parse this Slack message into a CX issue:\n\n${text}` }],
        }),
      });
      const data = await res.json();
      const raw = data.content?.[0]?.text || "{}";
      const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
      setResult(parsed);
    } catch (e) {
      setError("Couldn't parse — try rephrasing or fill manually.");
    }
    setParsing(false);
  };

  const confirmImport = () => {
    if (!result) return;
    onImport({
      ...result,
      status: "Raised",
      followedBy: "",
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setText(""); setResult(null);
  };

  const inputBase = {
    background:"#0d1018", border:"1px solid #1e2535", borderRadius:8,
    color:"#ccd", fontFamily:"'DM Mono',monospace", fontSize:12, outline:"none"
  };

  return (
    <div style={{ background:"linear-gradient(160deg,#0f1420,#131824)",
      border:"1px solid #1e2535", borderRadius:16, padding:22, marginBottom:24 }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
        <div style={{ width:32, height:32, borderRadius:8,
          background:"linear-gradient(135deg,#4a154b,#611f69)",
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>𝕊</div>
        <div>
          <div style={{ fontWeight:700, fontFamily:"'Syne',sans-serif", color:"#dde", fontSize:13 }}>
            Slack → Issue Parser
          </div>
          <div style={{ fontSize:10, color:"#445", letterSpacing:0.5 }}>
            PASTE ANY SLACK MESSAGE · AI EXTRACTS THE ISSUE
          </div>
        </div>
      </div>

      <textarea value={text} onChange={e => setText(e.target.value)}
        placeholder={`Paste a Slack message here, e.g.\n\n"@team heads up — the refund bot is looping again on order queries, been happening since 9am. Super urgent, customers complaining. — Sarah"`}
        rows={4} style={{ ...inputBase, width:"100%", padding:"10px 14px", resize:"vertical",
          lineHeight:1.6, boxSizing:"border-box", marginBottom:12 }} />

      {error && <div style={{ color:"#ff6b35", fontSize:11, marginBottom:10, fontFamily:"'DM Mono',monospace" }}>⚠ {error}</div>}

      {result && (
        <div style={{ background:"#0a0d14", border:"1px solid #00bcd433", borderRadius:12,
          padding:16, marginBottom:14 }}>
          <div style={{ fontSize:10, color:"#00bcd4", letterSpacing:1, marginBottom:12,
            fontFamily:"'DM Mono',monospace" }}>✓ AI PARSED — REVIEW BEFORE IMPORTING</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            {[
              ["Title", "title"], ["Description", "description"],
              ["Priority", "priority"], ["Raised By", "raisedBy"],
              ["Channel", "slackChannel"], ["ETA", "eta"], ["Deadline", "deadline"]
            ].map(([label, key]) => (
              <div key={key} style={{ gridColumn: key === "description" ? "1/-1" : undefined }}>
                <div style={{ fontSize:9, color:"#445", letterSpacing:1, marginBottom:4,
                  textTransform:"uppercase", fontFamily:"'DM Mono',monospace" }}>{label}</div>
                <input value={result[key] || ""} onChange={e => setResult(r => ({ ...r, [key]: e.target.value }))}
                  style={{ ...inputBase, width:"100%", padding:"6px 10px", boxSizing:"border-box" }} />
              </div>
            ))}
          </div>
          <button onClick={confirmImport} style={{
            marginTop:14, width:"100%", padding:"10px",
            background:"linear-gradient(135deg,#00bcd4,#0084ff)",
            border:"none", borderRadius:8, color:"#fff",
            fontWeight:800, fontSize:12, fontFamily:"'Syne',sans-serif",
            cursor:"pointer", letterSpacing:0.5 }}>
            ✓ Add to Dashboard
          </button>
        </div>
      )}

      {!result && (
        <button onClick={parse} disabled={parsing || !text.trim()} style={{
          padding:"9px 20px", background: parsing ? "#1a2030" : "linear-gradient(135deg,#4a154b,#7c3aed)",
          border:"none", borderRadius:8, color: parsing ? "#445" : "#fff",
          fontWeight:700, fontSize:12, fontFamily:"'Syne',sans-serif",
          cursor: parsing ? "not-allowed" : "pointer", letterSpacing:0.5 }}>
          {parsing ? "⚙ Parsing with AI..." : "⚡ Parse with AI"}
        </button>
      )}
    </div>
  );
}

// ── Issue card ────────────────────────────────────────────────────────────────
function IssueCard({ issue, onClick }) {
  const pc = PRIORITY_CONFIG[issue.priority] || PRIORITY_CONFIG.Medium;
  const isOverdue = issue.deadline && new Date(issue.deadline) < new Date() && issue.status !== "Fixed";
  return (
    <div onClick={() => onClick(issue)}
      style={{ background:"linear-gradient(160deg,#161b27,#131824)",
        border:`1px solid ${isOverdue ? "#ff444444" : "#ffffff0d"}`,
        borderLeft:`3px solid ${pc.color}`, borderRadius:12, padding:"14px 16px",
        cursor:"pointer", marginBottom:10, transition:"all 0.2s" }}
      onMouseEnter={e => { e.currentTarget.style.transform="translateY(-2px)"; e.currentTarget.style.boxShadow="0 8px 24px rgba(0,0,0,0.3)"; }}
      onMouseLeave={e => { e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow=""; }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
        <span style={{ fontSize:10, color:"#445", fontFamily:"'DM Mono',monospace" }}>{issue.id || "NEW"}</span>
        <Badge label={issue.priority} config={pc} />
      </div>
      <div style={{ fontSize:13, fontWeight:700, color:"#dde",
        fontFamily:"'Syne',sans-serif", marginBottom:5, lineHeight:1.4 }}>{issue.title}</div>
      <div style={{ fontSize:11, color:"#556", fontFamily:"'DM Mono',monospace",
        marginBottom:10, lineHeight:1.5 }}>{(issue.description||"").slice(0,80)}...</div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          <Avatar name={issue.raisedBy} size={22} />
          {issue.followedBy && <><span style={{ color:"#334",fontSize:10 }}>→</span><Avatar name={issue.followedBy} size={22} /></>}
        </div>
        <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:2 }}>
          {issue.eta && <span style={{ fontSize:10, color:"#445", fontFamily:"'DM Mono',monospace" }}>ETA {issue.eta}</span>}
          {isOverdue && <span style={{ fontSize:10, color:"#ff4444", fontWeight:700, fontFamily:"'DM Mono',monospace" }}>⚠ OVERDUE</span>}
        </div>
      </div>
      {issue.slackChannel && (
        <div style={{ marginTop:8, fontSize:10, color:"#4caf5099", fontFamily:"'DM Mono',monospace" }}>
          𝕊 {issue.slackChannel}
        </div>
      )}
    </div>
  );
}

// ── Edit modal ────────────────────────────────────────────────────────────────
function Modal({ issue, onClose, onSave, onDelete }) {
  const [form, setForm] = useState({ ...issue });
  const pc = PRIORITY_CONFIG[form.priority] || PRIORITY_CONFIG.Medium;
  const inputStyle = { width:"100%", background:"#0d1018", border:"1px solid #1e2535",
    borderRadius:8, color:"#ccd", padding:"8px 12px", fontSize:13,
    fontFamily:"'DM Mono',monospace", boxSizing:"border-box", outline:"none" };
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(5,8,15,0.88)",
      backdropFilter:"blur(6px)", zIndex:1000, display:"flex",
      alignItems:"center", justifyContent:"center", padding:20 }} onClick={onClose}>
      <div style={{ background:"linear-gradient(160deg,#161b27,#111520)",
        border:`1px solid ${pc.color}33`, borderRadius:18, padding:28,
        width:"100%", maxWidth:540, maxHeight:"90vh", overflowY:"auto",
        boxShadow:`0 24px 64px rgba(0,0,0,0.6)` }} onClick={e => e.stopPropagation()}>
        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:20 }}>
          <span style={{ fontSize:11, color:"#445", fontFamily:"'DM Mono',monospace" }}>{form.id || "NEW ISSUE"}</span>
          <button onClick={onClose} style={{ background:"none", border:"none", color:"#556", cursor:"pointer", fontSize:20 }}>✕</button>
        </div>
        {[["Issue Title","title","text"],["Description","description","textarea"],
          ["Slack Channel","slackChannel","text"],["ETA","eta","date"],["Deadline","deadline","date"]
        ].map(([label, key, type]) => (
          <div key={key} style={{ marginBottom:14 }}>
            <div style={{ fontSize:10, color:"#445", fontFamily:"'DM Mono',monospace",
              letterSpacing:1, marginBottom:5, textTransform:"uppercase" }}>{label}</div>
            {type === "textarea"
              ? <textarea value={form[key]||""} onChange={e => setForm(f=>({...f,[key]:e.target.value}))}
                  rows={3} style={{ ...inputStyle, resize:"vertical" }} />
              : <input type={type} value={form[key]||""} onChange={e => setForm(f=>({...f,[key]:e.target.value}))}
                  style={inputStyle} />
            }
          </div>
        ))}
        {[["Status","status",["Raised","In Progress","Fixed"]],
          ["Priority","priority",["Critical","High","Medium","Low"]],
          ["Raised By","raisedBy",AGENTS],
          ["Followed Up By","followedBy",["", ...AGENTS]]
        ].map(([label, key, options]) => (
          <div key={key} style={{ marginBottom:14 }}>
            <div style={{ fontSize:10, color:"#445", fontFamily:"'DM Mono',monospace",
              letterSpacing:1, marginBottom:5, textTransform:"uppercase" }}>{label}</div>
            <select value={form[key]||""} onChange={e => setForm(f=>({...f,[key]:e.target.value}))}
              style={inputStyle}>
              {options.map(o => <option key={o} value={o}>{o || "— Unassigned —"}</option>)}
            </select>
          </div>
        ))}
        <div style={{ display:"flex", gap:10, marginTop:8 }}>
          <button onClick={() => onSave(form)} style={{
            flex:1, padding:"11px", background:`linear-gradient(135deg,${pc.color}cc,${pc.color})`,
            border:"none", borderRadius:10, color:"#fff", fontWeight:800,
            fontSize:13, fontFamily:"'Syne',sans-serif", cursor:"pointer" }}>Save Changes</button>
          {onDelete && <button onClick={() => onDelete(form.id)} style={{
            padding:"11px 16px", background:"rgba(255,68,68,0.12)",
            border:"1px solid #ff444444", borderRadius:10, color:"#ff6666",
            fontWeight:700, fontSize:12, fontFamily:"'DM Mono',monospace", cursor:"pointer" }}>Delete</button>}
        </div>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("kanban");
  const [selected, setSelected] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [search, setSearch] = useState("");
  const [filterPriority, setFilterPriority] = useState("All");
  const [showParser, setShowParser] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const isDemo = SUPABASE_URL === "YOUR_SUPABASE_URL";

  // Demo data for before Supabase is connected
  const DEMO = [
    { id:"CX-001", title:"AI bot looping on refund queries", description:"Multiple customers report the bot loops endlessly on refund intent.", status:"Raised", priority:"Critical", raisedBy:"Sarah Lim", followedBy:"James Ong", eta:"2025-05-15", deadline:"2025-05-16", slackChannel:"#cx-escalations", createdAt:"2025-05-13" },
    { id:"CX-002", title:"Order tracking link returning 404", description:"Tracking URL broken for all orders from May 10 onwards.", status:"In Progress", priority:"High", raisedBy:"Amir Hadi", followedBy:"Sarah Lim", eta:"2025-05-14", deadline:"2025-05-15", slackChannel:"#cx-bugs", createdAt:"2025-05-12" },
    { id:"CX-003", title:"BM queries routed to English queue", description:"Language detection failing for Bahasa Malaysia inputs.", status:"In Progress", priority:"High", raisedBy:"Nurul Ain", followedBy:"Amir Hadi", eta:"2025-05-16", deadline:"2025-05-18", slackChannel:"#cx-ai-ops", createdAt:"2025-05-11" },
    { id:"CX-004", title:"CSAT survey not triggering post-chat", description:"Survey automation disabled after last deployment.", status:"Fixed", priority:"Medium", raisedBy:"James Ong", followedBy:"Nurul Ain", eta:"2025-05-13", deadline:"2025-05-13", slackChannel:"#cx-general", createdAt:"2025-05-10" },
  ];

  useEffect(() => {
    if (isDemo) { setIssues(DEMO); setLoading(false); return; }
    fetchIssues();
    // Real-time subscription
    const sub = supabase.channel("issues").on("postgres_changes",
      { event:"*", schema:"public", table:"issues" }, () => fetchIssues()
    ).subscribe();
    return () => supabase.removeChannel(sub);
  }, []);

  const fetchIssues = async () => {
    const { data, error } = await supabase.from("issues").select("*").order("created_at", { ascending: false });
    if (!error) setIssues(data || []);
    setLoading(false);
  };

  const saveIssue = async (form) => {
    if (isDemo) {
      if (selected) {
        setIssues(prev => prev.map(i => i.id === form.id ? form : i));
      } else {
        setIssues(prev => [{ ...form, id: `CX-${String(prev.length+1).padStart(3,"0")}` }, ...prev]);
      }
      setSelected(null); setShowNew(false);
      showToast("✓ Issue saved (demo mode)");
      return;
    }
    if (form.id && !form.id.startsWith("NEW")) {
      await supabase.from("issues").update(form).eq("id", form.id);
    } else {
      const { id, ...rest } = form;
      await supabase.from("issues").insert([rest]);
    }
    await fetchIssues();
    setSelected(null); setShowNew(false);
    showToast("✓ Issue saved");
  };

  const deleteIssue = async (id) => {
    if (isDemo) { setIssues(prev => prev.filter(i => i.id !== id)); setSelected(null); return; }
    await supabase.from("issues").delete().eq("id", id);
    await fetchIssues();
    setSelected(null);
    showToast("Issue deleted");
  };

  const handleSlackImport = (parsed) => {
    const newIssue = { ...parsed, id: `CX-${String(issues.length+1).padStart(3,"0")}` };
    saveIssue(newIssue);
    setShowParser(false);
    showToast("⚡ Slack issue imported!");
  };

  const filtered = issues.filter(i => {
    const mp = filterPriority === "All" || i.priority === filterPriority;
    const ms = !search || [i.title,i.id,i.raisedBy].some(f => (f||"").toLowerCase().includes(search.toLowerCase()));
    return mp && ms;
  });

  const byStatus = s => filtered.filter(i => i.status === s);
  const leaderboard = [...new Set(issues.flatMap(i => [i.raisedBy, i.followedBy].filter(Boolean)))].map(name => ({
    name,
    raised: issues.filter(i => i.raisedBy === name).length,
    followedUp: issues.filter(i => i.followedBy === name).length,
    fixed: issues.filter(i => i.followedBy === name && i.status === "Fixed").length,
  })).sort((a,b) => (b.raised+b.followedUp)-(a.raised+a.followedUp));

  const inputStyle = { background:"#0d1018", border:"1px solid #1e2535", borderRadius:8,
    color:"#aab", padding:"8px 14px", fontSize:12, fontFamily:"'DM Mono',monospace", outline:"none" };

  return (
    <div style={{ minHeight:"100vh", background:"#0a0d14", fontFamily:"'DM Mono',monospace", color:"#ccd",
      backgroundImage:"radial-gradient(ellipse at 20% 0%,#00bcd41a 0%,transparent 50%),radial-gradient(ellipse at 80% 100%,#7c3aed1a 0%,transparent 50%)" }}>
      <link href="https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />

      {/* Toast */}
      {toast && (
        <div style={{ position:"fixed", bottom:24, right:24, zIndex:9999,
          background:"linear-gradient(135deg,#161b27,#1e2535)",
          border:"1px solid #00bcd444", borderRadius:12, padding:"12px 20px",
          color:"#00bcd4", fontSize:12, fontFamily:"'DM Mono',monospace",
          boxShadow:"0 8px 32px rgba(0,0,0,0.5)", animation:"fadeIn 0.3s ease" }}>{toast}</div>
      )}

      {/* Demo banner */}
      {isDemo && (
        <div style={{ background:"linear-gradient(90deg,#4a154b44,#611f6944)",
          borderBottom:"1px solid #7c3aed44", padding:"8px 28px",
          display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:11, color:"#a78bfa", fontFamily:"'DM Mono',monospace" }}>
            𝕊 <strong>DEMO MODE</strong> — Connect Supabase to save data permanently. See setup guide below.
          </span>
        </div>
      )}

      {/* Header */}
      <div style={{ borderBottom:"1px solid #1a2030", padding:"14px 28px",
        display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:12 }}>
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
          <div style={{ width:36, height:36, borderRadius:10,
            background:"linear-gradient(135deg,#00bcd4,#0084ff)",
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>⚡</div>
          <div>
            <div style={{ fontSize:16, fontWeight:800, fontFamily:"'Syne',sans-serif", color:"#eef" }}>CX AI OPS</div>
            <div style={{ fontSize:10, color:"#445", letterSpacing:1.5 }}>ISSUE TRACKER · COMMAND CENTER</div>
          </div>
        </div>
        <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
          <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, width:180 }} />
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} style={inputStyle}>
            {["All","Critical","High","Medium","Low"].map(p => <option key={p}>{p}</option>)}
          </select>
          <button onClick={() => setShowParser(p => !p)} style={{
            padding:"8px 14px", background: showParser ? "rgba(74,21,75,0.4)" : "rgba(74,21,75,0.2)",
            border:`1px solid ${showParser ? "#7c3aed88" : "#4a154b88"}`,
            borderRadius:8, color: showParser ? "#c084fc" : "#7c3aed",
            fontWeight:700, fontSize:12, fontFamily:"'DM Mono',monospace", cursor:"pointer" }}>
            𝕊 Slack Import
          </button>
          <button onClick={() => setShowNew(true)} style={{
            background:"linear-gradient(135deg,#00bcd4,#0084ff)", border:"none",
            borderRadius:8, color:"#fff", padding:"8px 16px",
            fontWeight:700, fontSize:12, fontFamily:"'Syne',sans-serif", cursor:"pointer" }}>+ New Issue</button>
        </div>
      </div>

      <div style={{ padding:"20px 28px" }}>
        {/* Slack Parser Panel */}
        {showParser && <SlackParser onImport={handleSlackImport} />}

        {/* Stats */}
        <div style={{ display:"flex", gap:12, marginBottom:24, flexWrap:"wrap" }}>
          <StatCard label="Total" value={issues.length} sub="All issues" accent="#00bcd4" />
          <StatCard label="Raised" value={issues.filter(i=>i.status==="Raised").length} sub="Open" accent="#ff6b35" />
          <StatCard label="In Progress" value={issues.filter(i=>i.status==="In Progress").length} sub="Active" accent="#00bcd4" />
          <StatCard label="Fixed" value={issues.filter(i=>i.status==="Fixed").length} sub="Resolved" accent="#4caf50" />
          <StatCard label="Critical" value={issues.filter(i=>i.priority==="Critical").length} sub="Urgent" accent="#ff4444" />
        </div>

        {/* View tabs */}
        <div style={{ display:"flex", gap:4, marginBottom:20, background:"#0d1018",
          borderRadius:10, padding:4, width:"fit-content", border:"1px solid #1a2030" }}>
          {[["kanban","⊞ Kanban"],["table","≡ Table"],["leaderboard","◈ Leaderboard"]].map(([v,l]) => (
            <button key={v} onClick={() => setView(v)} style={{
              background: view===v ? "linear-gradient(135deg,#1a2540,#1e2a45)" : "none",
              border: view===v ? "1px solid #2a3555" : "1px solid transparent",
              color: view===v ? "#00bcd4" : "#445",
              borderRadius:7, padding:"7px 16px", fontSize:11, fontWeight:700,
              fontFamily:"'DM Mono',monospace", cursor:"pointer" }}>{l}</button>
          ))}
        </div>

        {loading && <div style={{ textAlign:"center", color:"#445", padding:"60px 0", fontSize:13 }}>Loading issues...</div>}

        {/* Kanban */}
        {!loading && view === "kanban" && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
            {["Raised","In Progress","Fixed"].map(status => {
              const sc = STATUS_CONFIG[status];
              const cols = byStatus(status);
              return (
                <div key={status} style={{ background:"#0d1018", borderRadius:14, border:"1px solid #1a2030", overflow:"hidden" }}>
                  <div style={{ padding:"13px 16px", borderBottom:"1px solid #1a2030",
                    display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <span>{sc.icon}</span>
                      <span style={{ fontSize:12, fontWeight:700, color:sc.color, fontFamily:"'Syne',sans-serif" }}>{status.toUpperCase()}</span>
                    </div>
                    <span style={{ background:`${sc.color}22`, color:sc.color, borderRadius:20,
                      padding:"2px 10px", fontSize:11, fontWeight:700 }}>{cols.length}</span>
                  </div>
                  <div style={{ padding:"12px 12px 4px" }}>
                    {cols.length === 0
                      ? <div style={{ textAlign:"center", color:"#2a3040", fontSize:12, padding:"20px 0" }}>No issues</div>
                      : cols.map(issue => <IssueCard key={issue.id} issue={issue} onClick={setSelected} />)
                    }
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table */}
        {!loading && view === "table" && (
          <div style={{ background:"#0d1018", borderRadius:14, border:"1px solid #1a2030", overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
              <thead>
                <tr style={{ borderBottom:"1px solid #1a2030" }}>
                  {["ID","Title","Status","Priority","Raised By","Follow-Up","ETA","Deadline","Channel"].map(h => (
                    <th key={h} style={{ padding:"12px 14px", textAlign:"left", color:"#445",
                      fontSize:10, textTransform:"uppercase", letterSpacing:1, whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((issue,i) => {
                  const pc = PRIORITY_CONFIG[issue.priority]||PRIORITY_CONFIG.Medium;
                  const sc = STATUS_CONFIG[issue.status]||STATUS_CONFIG.Raised;
                  const isOverdue = issue.deadline && new Date(issue.deadline) < new Date() && issue.status !== "Fixed";
                  return (
                    <tr key={issue.id} onClick={() => setSelected(issue)}
                      style={{ borderBottom:"1px solid #12181f", cursor:"pointer",
                        background: i%2===0 ? "transparent" : "#0a0f18" }}
                      onMouseEnter={e => e.currentTarget.style.background="#141c2a"}
                      onMouseLeave={e => e.currentTarget.style.background=i%2===0?"transparent":"#0a0f18"}>
                      <td style={{ padding:"10px 14px", color:"#445" }}>{issue.id}</td>
                      <td style={{ padding:"10px 14px", color:"#ccd", maxWidth:200 }}>
                        <div style={{ fontWeight:700, fontFamily:"'Syne',sans-serif" }}>{issue.title}</div>
                      </td>
                      <td style={{ padding:"10px 14px" }}><Badge label={issue.status} config={sc} /></td>
                      <td style={{ padding:"10px 14px" }}><Badge label={issue.priority} config={pc} /></td>
                      <td style={{ padding:"10px 14px" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                          <Avatar name={issue.raisedBy} size={22} />
                          <span style={{ color:"#aab", fontSize:11 }}>{issue.raisedBy}</span>
                        </div>
                      </td>
                      <td style={{ padding:"10px 14px" }}>
                        {issue.followedBy
                          ? <div style={{ display:"flex", alignItems:"center", gap:6 }}><Avatar name={issue.followedBy} size={22} /><span style={{ color:"#aab",fontSize:11 }}>{issue.followedBy}</span></div>
                          : <span style={{ color:"#334" }}>—</span>}
                      </td>
                      <td style={{ padding:"10px 14px", color:"#556", whiteSpace:"nowrap" }}>{issue.eta||"—"}</td>
                      <td style={{ padding:"10px 14px", whiteSpace:"nowrap" }}>
                        <span style={{ color:isOverdue?"#ff4444":"#556", fontWeight:isOverdue?700:400 }}>
                          {issue.deadline||"—"}{isOverdue?" ⚠":""}
                        </span>
                      </td>
                      <td style={{ padding:"10px 14px", color:"#4caf5099", fontSize:11 }}>{issue.slackChannel}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Leaderboard */}
        {!loading && view === "leaderboard" && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:14 }}>
            {leaderboard.map((agent,i) => {
              const total = agent.raised + agent.followedUp;
              const max = leaderboard[0] ? leaderboard[0].raised+leaderboard[0].followedUp : 1;
              const medals = ["🥇","🥈","🥉"];
              return (
                <div key={agent.name} style={{
                  background:"linear-gradient(160deg,#161b27,#131824)",
                  border: i===0 ? "1px solid #ffd70033" : "1px solid #1a2030",
                  borderRadius:14, padding:"20px 22px" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
                    <div style={{ position:"relative" }}>
                      <Avatar name={agent.name} size={44} />
                      {medals[i] && <span style={{ position:"absolute", bottom:-4, right:-4, fontSize:16 }}>{medals[i]}</span>}
                    </div>
                    <div>
                      <div style={{ fontWeight:700, fontFamily:"'Syne',sans-serif", color:"#dde", fontSize:14 }}>{agent.name}</div>
                      <div style={{ fontSize:10, color:"#445", letterSpacing:1 }}>RANK #{i+1}</div>
                    </div>
                  </div>
                  <div style={{ marginBottom:14 }}>
                    <div style={{ height:5, background:"#1a2030", borderRadius:10, overflow:"hidden" }}>
                      <div style={{ height:"100%", width:`${Math.round((total/max)*100)}%`,
                        background:"linear-gradient(90deg,#00bcd4,#0084ff)", borderRadius:10 }} />
                    </div>
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
                    {[["Raised",agent.raised,"#ff6b35"],["Follow-Ups",agent.followedUp,"#00bcd4"],["Fixed",agent.fixed,"#4caf50"]].map(([l,v,c]) => (
                      <div key={l} style={{ textAlign:"center", background:"#0a0d14", borderRadius:8, padding:"8px 4px" }}>
                        <div style={{ fontSize:20, fontWeight:800, color:c, fontFamily:"'Syne',sans-serif" }}>{v}</div>
                        <div style={{ fontSize:9, color:"#334", letterSpacing:0.5, marginTop:2 }}>{l}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selected && <Modal issue={selected} onClose={() => setSelected(null)} onSave={saveIssue} onDelete={deleteIssue} />}
      {showNew && <Modal issue={{ title:"",description:"",status:"Raised",priority:"Medium",raisedBy:AGENTS[0],followedBy:"",eta:"",deadline:"",slackChannel:"#cx-general",createdAt:new Date().toISOString().slice(0,10) }}
        onClose={() => setShowNew(false)} onSave={saveIssue} />}
    </div>
  );
}
