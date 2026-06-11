import { useState, useRef, useEffect } from "react";

// ─── Google Drive Config ──────────────────────────────────────────────────────
// Replace with your actual credentials
const GOOGLE_CLIENT_ID = "YOUR_GOOGLE_CLIENT_ID";
const GOOGLE_API_KEY = "YOUR_GOOGLE_API_KEY";
const DRIVE_FOLDER_ID = "YOUR_DRIVE_FOLDER_ID"; // shared folder for videos

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatSize(bytes) {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  return mb > 1000 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(1)} MB`;
}
function formatDuration(s) {
  if (!s) return "";
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;900&family=Space+Grotesk:wght@500;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #08080E;
    --surface: #111118;
    --surface2: #1C1C28;
    --border: rgba(255,255,255,0.07);
    --accent: #E94560;
    --accent2: #7B5EA7;
    --text: #F0F0F8;
    --muted: #6B6B80;
    --font-display: 'Space Grotesk', sans-serif;
    --font-body: 'Inter', sans-serif;
  }

  body { background: var(--bg); color: var(--text); font-family: var(--font-body); }

  .app { min-height: 100vh; display: flex; flex-direction: column; }

  /* NAV */
  .nav {
    position: sticky; top: 0; z-index: 100;
    background: rgba(8,8,14,0.85); backdrop-filter: blur(20px);
    border-bottom: 1px solid var(--border);
    padding: 0 32px; height: 60px;
    display: flex; align-items: center; justify-content: space-between;
  }
  .nav-logo {
    font-family: var(--font-display); font-size: 22px; font-weight: 700;
    background: linear-gradient(135deg, #E94560, #7B5EA7);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    letter-spacing: -0.5px; cursor: pointer;
  }
  .nav-actions { display: flex; gap: 10px; align-items: center; }
  .btn {
    padding: 8px 18px; border-radius: 8px; font-size: 13px;
    font-weight: 600; cursor: pointer; border: none; transition: all 0.2s;
    font-family: var(--font-body);
  }
  .btn-ghost {
    background: transparent; color: var(--muted); border: 1px solid var(--border);
  }
  .btn-ghost:hover { color: var(--text); border-color: rgba(255,255,255,0.2); }
  .btn-accent { background: var(--accent); color: #fff; }
  .btn-accent:hover { background: #d63a52; transform: translateY(-1px); }
  .btn-surface { background: var(--surface2); color: var(--text); border: 1px solid var(--border); }
  .btn-surface:hover { background: #252532; }

  /* ROLE SELECTOR */
  .role-selector {
    flex: 1; display: flex; align-items: center; justify-content: center;
    flex-direction: column; gap: 48px; padding: 80px 32px;
  }
  .role-header { text-align: center; }
  .role-header h1 {
    font-family: var(--font-display); font-size: clamp(36px, 5vw, 60px);
    font-weight: 700; line-height: 1.1; letter-spacing: -1px;
    margin-bottom: 16px;
  }
  .role-header h1 span {
    background: linear-gradient(135deg, #E94560 0%, #7B5EA7 100%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  .role-header p { color: var(--muted); font-size: 17px; }
  .role-cards { display: flex; gap: 24px; flex-wrap: wrap; justify-content: center; }
  .role-card {
    width: 280px; padding: 36px 28px; border-radius: 20px;
    background: var(--surface); border: 1px solid var(--border);
    cursor: pointer; transition: all 0.25s; text-align: center;
  }
  .role-card:hover { border-color: var(--accent); transform: translateY(-4px);
    box-shadow: 0 20px 60px rgba(233,69,96,0.15); }
  .role-card .icon { font-size: 48px; margin-bottom: 20px; }
  .role-card h2 { font-family: var(--font-display); font-size: 22px; margin-bottom: 10px; }
  .role-card p { color: var(--muted); font-size: 14px; line-height: 1.6; }

  /* CREATOR PANEL */
  .creator-panel { padding: 40px 32px; max-width: 900px; margin: 0 auto; width: 100%; }
  .panel-header { margin-bottom: 36px; }
  .panel-header h2 { font-family: var(--font-display); font-size: 28px; font-weight: 700; margin-bottom: 6px; }
  .panel-header p { color: var(--muted); font-size: 14px; }

  /* UPLOAD ZONE */
  .upload-zone {
    border: 2px dashed var(--border); border-radius: 16px;
    padding: 48px; text-align: center; cursor: pointer;
    transition: all 0.2s; background: var(--surface); margin-bottom: 28px;
  }
  .upload-zone:hover, .upload-zone.drag { border-color: var(--accent); background: rgba(233,69,96,0.04); }
  .upload-zone .uz-icon { font-size: 40px; margin-bottom: 16px; }
  .upload-zone h3 { font-size: 17px; font-weight: 600; margin-bottom: 8px; }
  .upload-zone p { color: var(--muted); font-size: 13px; }
  .upload-zone input { display: none; }

  /* UPLOAD FORM */
  .upload-form { background: var(--surface); border-radius: 16px; padding: 28px; margin-bottom: 28px; border: 1px solid var(--border); }
  .form-row { display: flex; gap: 16px; margin-bottom: 16px; flex-wrap: wrap; }
  .form-group { display: flex; flex-direction: column; gap: 8px; flex: 1; min-width: 200px; }
  .form-group label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: var(--muted); }
  .form-group input, .form-group textarea, .form-group select {
    background: var(--bg); border: 1px solid var(--border); border-radius: 8px;
    padding: 10px 14px; color: var(--text); font-size: 14px; font-family: var(--font-body);
    outline: none; transition: border-color 0.2s; resize: none;
  }
  .form-group input:focus, .form-group textarea:focus, .form-group select:focus { border-color: var(--accent); }
  .form-group textarea { min-height: 80px; }
  .file-preview { display: flex; align-items: center; gap: 12px; padding: 14px; background: var(--bg); border-radius: 10px; border: 1px solid var(--border); margin-bottom: 16px; }
  .file-preview .fp-icon { font-size: 28px; }
  .file-preview .fp-info { flex: 1; }
  .file-preview .fp-name { font-size: 14px; font-weight: 500; margin-bottom: 2px; }
  .file-preview .fp-meta { font-size: 12px; color: var(--muted); }
  .file-preview .fp-remove { cursor: pointer; color: var(--muted); font-size: 18px; padding: 4px; }
  .file-preview .fp-remove:hover { color: var(--accent); }

  /* PROGRESS */
  .progress-bar { height: 6px; background: var(--surface2); border-radius: 3px; overflow: hidden; margin-top: 12px; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, var(--accent), var(--accent2)); border-radius: 3px; transition: width 0.3s; }
  .upload-status { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--muted); margin-top: 10px; }
  .status-dot { width: 8px; height: 8px; border-radius: 50%; }
  .status-dot.uploading { background: var(--accent); animation: pulse 1s infinite; }
  .status-dot.done { background: #4CAF50; }
  .status-dot.error { background: #FF5252; }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }

  /* MY VIDEOS TABLE */
  .videos-table { background: var(--surface); border-radius: 16px; border: 1px solid var(--border); overflow: hidden; }
  .vt-header { padding: 20px 24px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; }
  .vt-header h3 { font-size: 16px; font-weight: 600; }
  .vt-row { display: grid; grid-template-columns: 60px 1fr 100px 100px 80px; gap: 16px; align-items: center; padding: 14px 24px; border-bottom: 1px solid var(--border); transition: background 0.15s; }
  .vt-row:last-child { border-bottom: none; }
  .vt-row:hover { background: rgba(255,255,255,0.02); }
  .vt-thumb { width: 56px; height: 36px; object-fit: cover; border-radius: 4px; background: var(--surface2); }
  .vt-title { font-size: 14px; font-weight: 500; }
  .vt-meta { font-size: 12px; color: var(--muted); }
  .badge { padding: 3px 9px; border-radius: 20px; font-size: 11px; font-weight: 600; }
  .badge-green { background: rgba(76,175,80,0.15); color: #81C784; }
  .badge-blue { background: rgba(100,181,246,0.15); color: #64B5F6; }
  .vt-empty { padding: 48px; text-align: center; color: var(--muted); font-size: 14px; }

  /* VIEWER */
  .viewer-panel { padding: 40px 32px; max-width: 1200px; margin: 0 auto; width: 100%; }
  .search-bar { display: flex; gap: 12px; margin-bottom: 32px; }
  .search-input {
    flex: 1; background: var(--surface); border: 1px solid var(--border);
    border-radius: 10px; padding: 12px 18px; color: var(--text); font-size: 14px;
    font-family: var(--font-body); outline: none; transition: border-color 0.2s;
  }
  .search-input:focus { border-color: var(--accent); }

  /* VIDEO GRID */
  .video-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
  .video-card {
    background: var(--surface); border-radius: 14px; overflow: hidden;
    border: 1px solid var(--border); cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
  }
  .video-card:hover { transform: translateY(-4px); border-color: rgba(233,69,96,0.4);
    box-shadow: 0 16px 48px rgba(0,0,0,0.4); }
  .vc-thumb {
    position: relative; aspect-ratio: 16/9; background: var(--surface2);
    overflow: hidden;
  }
  .vc-thumb img { width: 100%; height: 100%; object-fit: cover; }
  .vc-thumb-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 36px; background: linear-gradient(135deg, #1C1C28, #252532); }
  .vc-play-overlay {
    position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
    background: rgba(0,0,0,0.3); opacity: 0; transition: opacity 0.2s;
  }
  .video-card:hover .vc-play-overlay { opacity: 1; }
  .vc-play-btn {
    width: 52px; height: 52px; border-radius: 50%; background: rgba(233,69,96,0.9);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 0 0 rgba(233,69,96,0.4); animation: playPulse 2s infinite;
  }
  @keyframes playPulse { 0% { box-shadow: 0 0 0 0 rgba(233,69,96,0.4); } 70% { box-shadow: 0 0 0 14px rgba(233,69,96,0); } 100% { box-shadow: 0 0 0 0 rgba(233,69,96,0); } }
  .vc-duration { position: absolute; bottom: 8px; right: 8px; background: rgba(0,0,0,0.75); color: #fff; font-size: 11px; font-weight: 600; padding: 2px 7px; border-radius: 4px; }
  .vc-info { padding: 14px; }
  .vc-title { font-size: 14px; font-weight: 600; margin-bottom: 6px; line-height: 1.4;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .vc-sub { font-size: 12px; color: var(--muted); display: flex; gap: 10px; }

  /* VIDEO PLAYER MODAL */
  .modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.92); z-index: 200;
    display: flex; align-items: center; justify-content: center; padding: 20px;
    backdrop-filter: blur(8px);
  }
  .modal {
    width: 100%; max-width: 860px; background: var(--surface);
    border-radius: 20px; overflow: hidden; border: 1px solid var(--border);
    animation: fadeUp 0.3s ease;
  }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
  .modal-header { display: flex; align-items: center; justify-content: space-between; padding: 18px 24px; border-bottom: 1px solid var(--border); }
  .modal-header h3 { font-size: 16px; font-weight: 600; }
  .modal-close { cursor: pointer; color: var(--muted); font-size: 22px; line-height: 1; padding: 4px; }
  .modal-close:hover { color: var(--text); }
  .modal-player { background: #000; }
  .modal-player video { width: 100%; max-height: 480px; display: block; }
  .modal-player iframe { width: 100%; height: 480px; border: none; display: block; }
  .modal-info { padding: 20px 24px; }
  .modal-info h2 { font-size: 20px; font-weight: 700; margin-bottom: 8px; }
  .modal-info p { color: var(--muted); font-size: 14px; line-height: 1.6; }
  .modal-meta { display: flex; gap: 16px; margin-top: 14px; font-size: 12px; color: var(--muted); }

  /* GDRIVE SETUP BANNER */
  .setup-banner { background: rgba(233,69,96,0.08); border: 1px solid rgba(233,69,96,0.2); border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; font-size: 13px; color: var(--text); display: flex; gap: 12px; align-items: flex-start; }
  .setup-banner .sb-icon { font-size: 20px; flex-shrink: 0; margin-top: 1px; }
  .setup-banner strong { display: block; margin-bottom: 4px; }
  .setup-banner code { background: rgba(255,255,255,0.08); padding: 2px 6px; border-radius: 4px; font-size: 12px; }

  /* CONNECT GDRIVE */
  .gdrive-connect { display: flex; align-items: center; gap: 12px; padding: 14px 20px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; margin-bottom: 24px; }
  .gdrive-status { flex: 1; }
  .gdrive-status strong { font-size: 14px; display: block; margin-bottom: 2px; }
  .gdrive-status span { font-size: 12px; color: var(--muted); }

  .empty-state { text-align: center; padding: 80px 32px; color: var(--muted); }
  .empty-state .es-icon { font-size: 56px; margin-bottom: 16px; }
  .empty-state h3 { font-size: 18px; color: var(--text); margin-bottom: 8px; }
  .empty-state p { font-size: 14px; }

  .tag { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; background: var(--surface2); color: var(--muted); margin-right: 6px; margin-top: 6px; cursor: pointer; border: 1px solid var(--border); }
  .tag:hover, .tag.active { background: rgba(233,69,96,0.15); color: var(--accent); border-color: rgba(233,69,96,0.3); }

  @media (max-width: 600px) {
    .nav { padding: 0 16px; }
    .creator-panel, .viewer-panel { padding: 24px 16px; }
    .vt-row { grid-template-columns: 1fr 80px; }
    .vt-row > *:nth-child(1), .vt-row > *:nth-child(3), .vt-row > *:nth-child(5) { display: none; }
  }
`;

// ─── Mock video data (simulates what's fetched from Drive) ────────────────────
const MOCK_VIDEOS = [
  { id: "1", title: "Big Buck Bunny", description: "A short animated film featuring a big rabbit.", category: "Animation", views: 12400, duration: 596, driveId: "mock-1", src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4" },
  { id: "2", title: "Elephant Dream", description: "The first Blender open movie, a surreal sci-fi short.", category: "Sci-Fi", views: 8900, duration: 654, driveId: "mock-2", src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4" },
  { id: "3", title: "For Bigger Blazes", description: "HTC launches its co-marketing campaign.", category: "Commercial", views: 3200, duration: 15, driveId: "mock-3", src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4" },
  { id: "4", title: "Subaru Outback", description: "Adventure awaits with the Subaru Outback.", category: "Commercial", views: 5500, duration: 15, driveId: "mock-4", src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4" },
];

const CATEGORIES = ["All", "Animation", "Sci-Fi", "Commercial", "Documentary", "Tutorial"];

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [role, setRole] = useState(null); // null | "creator" | "viewer"
  const [gDriveConnected, setGDriveConnected] = useState(false);

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <Nav role={role} setRole={setRole} />
        {!role && <RoleSelector setRole={setRole} />}
        {role === "creator" && <CreatorPanel gDriveConnected={gDriveConnected} setGDriveConnected={setGDriveConnected} />}
        {role === "viewer" && <ViewerPanel />}
      </div>
    </>
  );
}

// ─── Nav ──────────────────────────────────────────────────────────────────────
function Nav({ role, setRole }) {
  return (
    <nav className="nav">
      <div className="nav-logo" onClick={() => setRole(null)}>▶ StreamVault</div>
      <div className="nav-actions">
        {role && (
          <>
            <button className="btn btn-ghost" onClick={() => setRole(role === "creator" ? "viewer" : "creator")}>
              Switch to {role === "creator" ? "Viewer" : "Creator"}
            </button>
            <button className="btn btn-ghost" onClick={() => setRole(null)}>Home</button>
          </>
        )}
        {!role && <button className="btn btn-accent" onClick={() => setRole("viewer")}>Start Watching</button>}
      </div>
    </nav>
  );
}

// ─── Role Selector ────────────────────────────────────────────────────────────
function RoleSelector({ setRole }) {
  return (
    <div className="role-selector">
      <div className="role-header">
        <h1>Your video universe,<br /><span>your rules.</span></h1>
        <p>Upload, manage, and stream videos — powered by Google Drive.</p>
      </div>
      <div className="role-cards">
        <div className="role-card" onClick={() => setRole("creator")}>
          <div className="icon">🎬</div>
          <h2>Creator</h2>
          <p>Upload videos to Google Drive, manage your library, and share content with your audience.</p>
        </div>
        <div className="role-card" onClick={() => setRole("viewer")}>
          <div className="icon">🍿</div>
          <h2>Viewer</h2>
          <p>Browse and watch videos in a beautiful, distraction-free streaming experience.</p>
        </div>
      </div>
    </div>
  );
}

// ─── Creator Panel ────────────────────────────────────────────────────────────
function CreatorPanel({ gDriveConnected, setGDriveConnected }) {
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", category: "Tutorial" });
  const [uploads, setUploads] = useState([]);
  const [uploadState, setUploadState] = useState(null); // null | "uploading" | "done" | "error"
  const [progress, setProgress] = useState(0);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef();

  function handleFile(f) {
    if (!f || !f.type.startsWith("video/")) return;
    setFile(f);
    if (!form.title) setForm(p => ({ ...p, title: f.name.replace(/\.[^.]+$/, "") }));
  }

  function handleDrop(e) {
    e.preventDefault(); setDrag(false);
    handleFile(e.dataTransfer.files[0]);
  }

  async function simulateUpload() {
    if (!file || !form.title) return;
    setUploadState("uploading"); setProgress(0);

    // Simulate chunked upload progress
    for (let i = 0; i <= 100; i += Math.random() * 12 + 3) {
      await new Promise(r => setTimeout(r, 120));
      setProgress(Math.min(Math.round(i), 100));
    }
    setProgress(100);

    // In production: upload to Google Drive using Drive API v3
    // const accessToken = await getGoogleAccessToken();
    // const metadata = { name: form.title, parents: [DRIVE_FOLDER_ID], mimeType: file.type };
    // const formData = new FormData();
    // formData.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
    // formData.append("file", file);
    // await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
    //   method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, body: formData
    // });

    const newVideo = {
      id: Date.now().toString(), title: form.title, description: form.description,
      category: form.category, size: file.size, uploadedAt: new Date().toLocaleDateString(),
      driveId: "drive_" + Date.now(), duration: 0
    };
    setUploads(p => [newVideo, ...p]);
    setUploadState("done");
    setTimeout(() => { setFile(null); setForm({ title: "", description: "", category: "Tutorial" }); setUploadState(null); setProgress(0); }, 2500);
  }

  return (
    <div className="creator-panel">
      <div className="panel-header">
        <h2>Creator Studio</h2>
        <p>Upload videos to Google Drive and manage your content library.</p>
      </div>

      {/* Google Drive Setup Info */}
      <div className="setup-banner">
        <span className="sb-icon">⚙️</span>
        <div>
          <strong>Google Drive Integration Setup</strong>
          To enable real uploads, set your <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_API_KEY</code>, and <code>DRIVE_FOLDER_ID</code> at the top of this file, then initialize the Google Identity Services SDK. This demo simulates the upload flow.
        </div>
      </div>

      {/* Google Drive Connect */}
      <div className="gdrive-connect">
        <span style={{ fontSize: 28 }}>📁</span>
        <div className="gdrive-status">
          <strong>{gDriveConnected ? "✅ Google Drive Connected" : "Connect Google Drive"}</strong>
          <span>{gDriveConnected ? `Uploading to folder: ${DRIVE_FOLDER_ID}` : "Sign in to enable video uploads to your Drive"}</span>
        </div>
        <button className="btn btn-accent" onClick={() => setGDriveConnected(p => !p)}>
          {gDriveConnected ? "Disconnect" : "Connect Drive"}
        </button>
      </div>

      {/* Upload Zone */}
      {!file ? (
        <div className={`upload-zone ${drag ? "drag" : ""}`}
          onClick={() => fileRef.current.click()}
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
        >
          <div className="uz-icon">🎥</div>
          <h3>Drop your video here, or click to browse</h3>
          <p>MP4, MOV, AVI, WebM · Up to 5 GB</p>
          <input ref={fileRef} type="file" accept="video/*" onChange={e => handleFile(e.target.files[0])} />
        </div>
      ) : (
        <div className="upload-form">
          <div className="file-preview">
            <span className="fp-icon">🎬</span>
            <div className="fp-info">
              <div className="fp-name">{file.name}</div>
              <div className="fp-meta">{formatSize(file.size)} · {file.type}</div>
            </div>
            <span className="fp-remove" onClick={() => { setFile(null); setUploadState(null); }}>✕</span>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Video Title *</label>
              <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Give your video a title" />
            </div>
            <div className="form-group" style={{ maxWidth: 180 }}>
              <label>Category</label>
              <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                {CATEGORIES.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label>Description</label>
            <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="What's this video about?" />
          </div>

          {uploadState === "uploading" && (
            <>
              <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
              <div className="upload-status"><span className="status-dot uploading" /> Uploading to Google Drive… {progress}%</div>
            </>
          )}
          {uploadState === "done" && (
            <div className="upload-status"><span className="status-dot done" /> Upload complete! Video saved to Drive.</div>
          )}

          {!uploadState && (
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-accent" onClick={simulateUpload} disabled={!form.title}>
                ↑ Upload to Google Drive
              </button>
              <button className="btn btn-surface" onClick={() => setFile(null)}>Cancel</button>
            </div>
          )}
        </div>
      )}

      {/* My Videos */}
      <div className="videos-table">
        <div className="vt-header">
          <h3>My Videos ({uploads.length})</h3>
        </div>
        {uploads.length === 0 ? (
          <div className="vt-empty">No videos uploaded yet. Upload your first video above.</div>
        ) : (
          uploads.map(v => (
            <div className="vt-row" key={v.id}>
              <div className="vc-thumb-placeholder" style={{ width: 56, height: 36, borderRadius: 4, fontSize: 18, background: "linear-gradient(135deg,#1C1C28,#252532)", display: "flex", alignItems: "center", justifyContent: "center" }}>🎬</div>
              <div>
                <div className="vt-title">{v.title}</div>
                <div className="vt-meta">{v.category} · {v.uploadedAt}</div>
              </div>
              <div><span className="badge badge-green">Live</span></div>
              <div className="vt-meta">{formatSize(v.size)}</div>
              <div><span className="badge badge-blue">Drive ✓</span></div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Viewer Panel ─────────────────────────────────────────────────────────────
function ViewerPanel() {
  const [videos] = useState(MOCK_VIDEOS);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [playing, setPlaying] = useState(null);

  const filtered = videos.filter(v => {
    const matchSearch = v.title.toLowerCase().includes(search.toLowerCase()) || v.description.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "All" || v.category === category;
    return matchSearch && matchCat;
  });

  return (
    <div className="viewer-panel">
      <div className="search-bar">
        <input className="search-input" placeholder="🔍  Search videos…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div style={{ marginBottom: 24 }}>
        {CATEGORIES.map(c => (
          <span key={c} className={`tag ${category === c ? "active" : ""}`} onClick={() => setCategory(c)}>{c}</span>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="es-icon">🎞️</div>
          <h3>No videos found</h3>
          <p>Try a different search or category.</p>
        </div>
      ) : (
        <div className="video-grid">
          {filtered.map(v => (
            <div className="video-card" key={v.id} onClick={() => setPlaying(v)}>
              <div className="vc-thumb">
                <div className="vc-thumb-placeholder">🎬</div>
                <div className="vc-play-overlay">
                  <div className="vc-play-btn">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
                  </div>
                </div>
                {v.duration > 0 && <div className="vc-duration">{formatDuration(v.duration)}</div>}
              </div>
              <div className="vc-info">
                <div className="vc-title">{v.title}</div>
                <div className="vc-sub">
                  <span>👁 {v.views?.toLocaleString()}</span>
                  <span>📂 {v.category}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {playing && <VideoModal video={playing} onClose={() => setPlaying(null)} />}
    </div>
  );
}

// ─── Video Modal ──────────────────────────────────────────────────────────────
function VideoModal({ video, onClose }) {
  const videoRef = useRef();

  useEffect(() => {
    const handleKey = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>Now Playing</h3>
          <span className="modal-close" onClick={onClose}>✕</span>
        </div>
        <div className="modal-player">
          {video.src ? (
            <video ref={videoRef} src={video.src} controls autoPlay style={{ width: "100%", maxHeight: 480, display: "block", background: "#000" }} />
          ) : (
            // In production: use Google Drive embed
            // <iframe src={`https://drive.google.com/file/d/${video.driveId}/preview`} ... />
            <div style={{ height: 320, display: "flex", alignItems: "center", justifyContent: "center", background: "#000", color: "#666", fontSize: 14 }}>
              Video stream not available in demo
            </div>
          )}
        </div>
        <div className="modal-info">
          <h2>{video.title}</h2>
          <p>{video.description}</p>
          <div className="modal-meta">
            <span>📂 {video.category}</span>
            {video.duration > 0 && <span>⏱ {formatDuration(video.duration)}</span>}
            <span>👁 {video.views?.toLocaleString()} views</span>
          </div>
        </div>
      </div>
    </div>
  );
}
