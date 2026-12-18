import React, { useEffect, useMemo, useState } from "react";
import {
  Aperture, Film, Clapperboard, Library, Settings, Plus, Search, Bell,
  Play, MoreHorizontal, Sparkles, FolderPlus, Clock3, ChevronRight,
  Video, BookOpen, WandSparkles, Upload, Trash2, X, Save, ArrowLeft,
  CircleHelp, ShieldCheck, MonitorPlay, Layers3, FileText
} from "lucide-react";
import { getProjects, saveProject, deleteProject, getMedia, saveMedia, deleteMedia, getSetting, saveSetting } from "./db";

const starter = [
  { id: "welcome-project", title: "Your first production", genre: "Drama", status: "In development", synopsis: "This is your private creative workspace. Start shaping a story, then divide it into seasons, episodes and scenes.", seasons: [{ id: "s1", title: "Season 1", episodes: [{ id: "e1", title: "Episode 1", description: "The beginning of your story.", status: "Outline" }] }], characters: [], locations: [], updatedAt: Date.now() }
];
const navItems = [
  ["Overview", "overview", Aperture],
  ["My productions", "productions", Clapperboard],
  ["Story workshop", "workshop", BookOpen],
  ["Media library", "library", Library]
];

function uid() { return Math.random().toString(36).slice(2, 10); }
function dateLabel(ts) { return new Date(ts || Date.now()).toLocaleDateString(undefined, { month: "short", day: "numeric" }); }

export default function App() {
  const [page, setPage] = useState("overview");
  const [projects, setProjects] = useState([]);
  const [media, setMedia] = useState([]);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [toast, setToast] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [aiConfig, setAiConfig] = useState({ endpoint: "", accessCode: "" });

  useEffect(() => {
    (async () => {
      let p = await getProjects();
      if (!p.length) {
        p = starter;
        for (const item of p) await saveProject(item);
      }
      setProjects(p.sort((a,b) => b.updatedAt - a.updatedAt));
      setMedia(await getMedia());
      setAiConfig((await getSetting("aiConfig")) || { endpoint: "", accessCode: "" });
    })();
  }, []);

  const active = projects.find(p => p.id === activeId) || null;
  const filtered = useMemo(() => projects.filter(p => `${p.title} ${p.genre} ${p.synopsis}`.toLowerCase().includes(query.toLowerCase())), [projects, query]);

  async function persist(project) {
    const updated = { ...project, updatedAt: Date.now() };
    await saveProject(updated);
    const all = (await getProjects()).sort((a,b) => b.updatedAt - a.updatedAt);
    setProjects(all);
    setActiveId(updated.id);
    setToast("Saved to your private library");
    setTimeout(() => setToast(""), 2600);
  }

  async function saveAIConfig(config) {
    const clean = { endpoint: config.endpoint.trim().replace(/\/$/, ""), accessCode: config.accessCode.trim() };
    await saveSetting("aiConfig", clean);
    setAiConfig(clean);
    setToast("AI connection settings saved on this device"); setTimeout(() => setToast(""), 2600);
  }

  async function createDirectorProject(data) {
    const isSeries = data.format === "Series";
    const seasonTotal = isSeries ? Number(data.seasons) : 1;
    const episodeTotal = isSeries ? Number(data.episodes) : 1;
    const cast = [data.protagonist.trim(),...data.characters.split("\n").map(x=>x.trim()).filter(Boolean)].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i);
    const places = data.locations.split("\n").map(x=>x.trim()).filter(Boolean);
    const beats = [
      { title: "Opening image", purpose: "Establish the world, tone and central character.", action: `Introduce the world of ${data.title}. Show the central character in a moment that reveals the story's atmosphere and their current situation.` },
      { title: "Inciting discovery", purpose: "Disrupt the ordinary world and create a question the audience needs answered.", action: `A discovery, encounter or event connected to this premise changes the direction of the story: ${data.premise}` },
      { title: "Turning point", purpose: "End on a decision, revelation or complication that propels the next chapter.", action: "Raise the stakes and leave the audience with a compelling reason to continue." }
    ];
    const seasons = Array.from({length:seasonTotal},(_,si)=>({id:uid(),title:`Season ${si+1}`,episodes:Array.from({length:episodeTotal},(_,ei)=>({
      id:uid(),title: isSeries ? (episodeTotal===1 ? "The Beginning" : ["The Beginning","The First Secret","A Dangerous Choice","The Turning Point","The Truth Emerges","The Cost of Silence","Into the Dark","No Way Back","The Reckoning","Aftermath"][ei%10]) : data.format==="Feature film" ? "Feature Film" : "Short Film",
      description: `Chapter ${ei+1} of ${data.title}. ${data.premise} Story movement: ${["Establish the characters and the central conflict.","Complicate the conflict and reveal new information.","Force a consequential choice and deliver a turning point.","Bring the central threads together and set up the next chapter."][ei%4]} Tone: ${data.tone}.`,
      status:"Outline",arc: `Episode arc: move the central conflict forward while revealing character and world details.`,cliffhanger: ei<episodeTotal-1 ? "End with a new question, reveal or complication that leads into the next episode." : "Deliver a satisfying emotional payoff while leaving room for future stories."
    }))}));
    const scenes = seasons.flatMap(season=>season.episodes.flatMap((ep,ei)=>beats.map((beat,bi)=>({
      id:uid(),title:beat.title,episode:ep.id,location:places[0]||"",characters:cast.slice(0,2),purpose:beat.purpose,
      action:beat.action,dialogue:"",visualPrompt:`Cinematic ${data.genre.toLowerCase()} scene, ${data.tone.toLowerCase()} atmosphere. Maintain consistent character appearance and setting. Premise context: ${data.premise}`,
      duration:"1–3 min",status:"Outline"
    }))));
    const project = {
      id:uid(),title:data.title.trim(),genre:data.genre,status:"In development",synopsis:data.premise,
      format:data.format,tone:data.tone,seasons,characters:cast.map(name=>({id:uid(),name,details:"Add appearance, personality, voice, history and continuity details."})),
      locations:places.map(name=>({id:uid(),name,details:"Add visual description, atmosphere, layout and recurring details."})),
      scenes,directorBrief:{format:data.format,tone:data.tone,premise:data.premise,protagonist:data.protagonist,createdLocally:true},
      updatedAt:Date.now()
    };
    await persist(project);
    setPage("project");
    setModal("");
    setToast("Director blueprint created. Review and refine your outline.");
    setTimeout(()=>setToast(""),3500);
  }

  async function createProject(data) {
    const project = {
      id: uid(), title: data.title.trim(), genre: data.genre, status: "In development",
      synopsis: data.synopsis, seasons: [{ id: uid(), title: "Season 1", episodes: [] }],
      characters: [], locations: [], updatedAt: Date.now()
    };
    await persist(project);
    setPage("project");
    setModal("");
  }

  async function removeProject(id) {
    await deleteProject(id);
    setProjects(await getProjects());
    setActiveId(null);
    setPage("productions");
  }

  async function exportBackup() {
    setBackupBusy(true);
    try {
      const payload = { format: "cineforge-backup", version: 1, exportedAt: new Date().toISOString(), projects: await getProjects(), media: await getMedia() };
      const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = `cineforge-backup-${new Date().toISOString().slice(0,10)}.json`; a.click();
      URL.revokeObjectURL(url);
      setToast("Backup exported"); setTimeout(() => setToast(""), 2600);
    } catch (error) { setToast("Could not export backup"); setTimeout(() => setToast(""), 2600); }
    finally { setBackupBusy(false); }
  }

  async function importBackup(event) {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.format !== "cineforge-backup" || !Array.isArray(data.projects) || !Array.isArray(data.media)) throw new Error("Invalid backup");
      for (const project of data.projects) if (project?.id && project?.title) await saveProject(project);
      for (const item of data.media) if (item?.id && item?.dataUrl) await saveMedia(item);
      setProjects((await getProjects()).sort((a,b) => b.updatedAt - a.updatedAt)); setMedia(await getMedia());
      setToast("Backup restored into this browser"); setTimeout(() => setToast(""), 3000);
    } catch (error) { setToast("That backup file could not be read"); setTimeout(() => setToast(""), 3000); }
    event.target.value = "";
  }

  async function importMedia(event) {
    const files = Array.from(event.target.files || []);
    for (const file of files) {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      await saveMedia({ id: uid(), name: file.name, type: file.type, size: file.size, dataUrl, addedAt: Date.now() });
    }
    setMedia(await getMedia());
    setToast(`${files.length} file${files.length === 1 ? "" : "s"} added to your library`);
    setTimeout(() => setToast(""), 2600);
    event.target.value = "";
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => { setPage("overview"); setActiveId(null); }}>
        <span className="brand-mark"><Aperture size={22}/></span>
        <span><strong>CINEFORGE</strong><small>YOUR PRIVATE STUDIO</small></span>
      </button>
      <div className="side-label">WORKSPACE</div>
      <nav>
        {navItems.map(([label, key, Icon]) => <button key={key} className={`nav-item ${page === key || (key === "productions" && page === "project") ? "active" : ""}`} onClick={() => { setPage(key); setActiveId(null); }}>
          <Icon size={18}/><span>{label}</span>
        </button>)}
      </nav>
      <div className="side-divider"/>
      <div className="side-label">YOUR SPACE</div>
      <button className="nav-item" onClick={() => setModal("new")}><FolderPlus size={18}/><span>New production</span><Plus size={15} className="nav-plus"/></button>
      <div className="sidebar-bottom">
        <div className="privacy-card"><ShieldCheck size={17}/><div><b>Private by design</b><span>Your projects stay in this browser.</span></div></div>
        <button className="nav-item settings-link" onClick={() => setShowSettings(true)}><Settings size={18}/><span>Settings</span></button>
        <div className="version">CINEFORGE · EARLY ACCESS</div>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div className="mobile-brand"><Aperture size={19}/> CINEFORGE</div>
        <div className="breadcrumb"><span>Studio</span><ChevronRight size={14}/><b>{page === "project" ? active?.title || "Production" : pageTitle(page)}</b></div>
        <div className="top-actions">
          <div className="searchbox"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your studio"/></div>
          <button className="icon-button" title="Notifications"><Bell size={18}/></button>
          <div className="avatar">CF</div>
        </div>
      </header>

      <div className="content">
        {page === "overview" && <Overview projects={projects} media={media} onNew={() => setModal("new")} onOpen={(id) => { setActiveId(id); setPage("project"); }} onPage={setPage}/>}
        {page === "productions" && <Productions projects={filtered} onNew={() => setModal("new")} onOpen={(id) => { setActiveId(id); setPage("project"); }} onDelete={removeProject}/>}
        {page === "project" && (active ? <ProjectEditor project={active} aiConfig={aiConfig} onSave={persist} onBack={() => setPage("productions")} onDelete={() => removeProject(active.id)}/> : <EmptyState title="Choose a production" body="Select a production from your library or create a new one." action="Create production" onAction={() => setModal("new")}/>)}
        {page === "workshop" && <Workshop projects={projects} onCreate={() => setModal("new")} onCreateDirector={() => setModal("director")} onOpen={(id) => { setActiveId(id); setPage("project"); }}/>}
        {page === "library" && <MediaLibrary media={media} onImport={importMedia} onDelete={async id => { await deleteMedia(id); setMedia(await getMedia()); }}/>}
      </div>
    </main>

    {modal === "new" && <NewProjectModal onClose={() => setModal("")} onCreate={createProject}/>}
    {modal === "director" && <DirectorModal onClose={() => setModal("")} onCreate={createDirectorProject}/>}
    {showSettings && <SettingsModal onClose={() => setShowSettings(false)} onExport={exportBackup} onImport={importBackup} backupBusy={backupBusy} aiConfig={aiConfig} onSaveAI={saveAIConfig}/> }
    {toast && <div className="toast"><ShieldCheck size={16}/>{toast}</div>}
  </div>;
}

function pageTitle(page) { return ({ overview: "Overview", productions: "My productions", workshop: "Story workshop", library: "Media library" })[page] || "Studio"; }

function Overview({ projects, media, onNew, onOpen, onPage }) {
  const recent = projects.slice(0, 3);
  const episodes = projects.reduce((n,p) => n + p.seasons.reduce((s,season) => s + season.episodes.length, 0), 0);
  return <div className="page-wrap">
    <div className="welcome-row"><div><div className="eyebrow">YOUR CREATIVE SPACE</div><h1>Bring your stories<br/><em>to life.</em></h1><p className="subheading">A private studio for building films, series and worlds from your imagination.</p></div><button className="primary-button" onClick={onNew}><Plus size={17}/> New production</button></div>
    <div className="hero-panel">
      <div className="hero-copy"><div className="eyebrow light">THE CINEFORGE WORKFLOW</div><h2>From first idea<br/>to final frame.</h2><p>Shape your story, develop your cast, plan episodes and bring every scene together in one place.</p><button className="text-button" onClick={() => onPage("workshop")}>Explore story workshop <ChevronRight size={16}/></button></div>
      <div className="hero-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-center"><Clapperboard size={52} strokeWidth={1}/></div><span className="art-caption">YOUR NEXT STORY STARTS HERE</span></div>
    </div>
    <div className="section-heading"><div><div className="eyebrow">AT A GLANCE</div><h2>Your studio</h2></div></div>
    <div className="stat-grid">
      <Stat icon={Clapperboard} label="Productions" value={projects.length} note="Stories in your workspace"/>
      <Stat icon={Layers3} label="Episodes" value={episodes} note="Across all productions"/>
      <Stat icon={Library} label="Media assets" value={media.length} note="Saved in your library"/>
    </div>
    <div className="section-heading recent-heading"><div><div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div><h2>Recent productions</h2></div><button className="quiet-button" onClick={() => onPage("productions")}>View all <ChevronRight size={15}/></button></div>
    {recent.length ? <div className="production-grid">{recent.map(p => <ProductionCard key={p.id} project={p} onClick={() => onOpen(p.id)}/>)}</div> : <EmptyState title="Your studio is waiting" body="Create your first production to start building a story." action="Create production" onAction={onNew}/>}
    <div className="build-note"><Sparkles size={18}/><div><b>AI creation tools are the next layer.</b><span>The story and production workspace is being built first. Video generation will connect to a compatible provider once you choose one.</span></div></div>
  </div>;
}
function Stat({icon:Icon,label,value,note}) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><Icon size={17}/></div><strong>{value}</strong><small>{note}</small></div>; }

function Productions({ projects, onNew, onOpen, onDelete }) {
  return <div className="page-wrap"><div className="page-heading"><div><div className="eyebrow">YOUR PROJECTS</div><h1>My productions</h1><p className="subheading">Every film, series and standalone idea in one private place.</p></div><button className="primary-button" onClick={onNew}><Plus size={17}/> New production</button></div>
    {projects.length ? <div className="production-grid">{projects.map(p => <ProductionCard key={p.id} project={p} onClick={() => onOpen(p.id)} onDelete={() => onDelete(p.id)}/>)}</div> : <EmptyState title="Nothing here yet" body="Start with a series, a feature film or a standalone short." action="Create production" onAction={onNew}/>}
  </div>;
}
function ProductionCard({project,onClick,onDelete}) {
  const count = project.seasons.reduce((n,s) => n+s.episodes.length,0);
  return <article className="production-card">
    <button className="poster" onClick={onClick}><div className="poster-glow"/><Film size={35}/><span>{project.genre || "UNTITLED PROJECT"}</span><b>{project.title}</b><small>CINEFORGE ORIGINAL</small></button>
    <div className="card-details"><button className="card-title" onClick={onClick}>{project.title}</button><div className="card-meta">{project.genre} <i/> {project.seasons.length} season{project.seasons.length===1?"":"s"} <i/> {count} episodes</div><div className="card-footer"><span><span className="status-dot"/> {project.status}</span><span>Edited {dateLabel(project.updatedAt)}</span>{onDelete && <button className="mini-icon" title="Delete production" onClick={onDelete}><Trash2 size={14}/></button>}</div></div>
  </article>;
}
function ProjectEditor({project,aiConfig,onSave,onBack,onDelete}) {
  const [draft,setDraft] = useState(structuredClone(project));
  const [tab,setTab] = useState("overview");
  useEffect(() => setDraft(structuredClone(project)),[project.id]);
  const update = (key,value) => setDraft(d => ({...d,[key]:value}));
  const seasonCount = draft.seasons.length;
  const episodeCount = draft.seasons.reduce((n,s)=>n+s.episodes.length,0);
  function addSeason() { update("seasons",[...draft.seasons,{id:uid(),title:`Season ${seasonCount+1}`,episodes:[]}]); }
  function addEpisode(seasonId) { update("seasons",draft.seasons.map(s=>s.id===seasonId?{...s,episodes:[...s.episodes,{id:uid(),title:`Episode ${s.episodes.length+1}`,description:"",status:"Outline"}]}:s)); }
  function editSeason(id,key,value) { update("seasons",draft.seasons.map(s=>s.id===id?{...s,[key]:value}:s)); }
  function editEpisode(seasonId,episodeId,key,value) { update("seasons",draft.seasons.map(s=>s.id===seasonId?{...s,episodes:s.episodes.map(e=>e.id===episodeId?{...e,[key]:value}:e)}:s)); }
  function removeEpisode(seasonId,episodeId) { update("seasons",draft.seasons.map(s=>s.id===seasonId?{...s,episodes:s.episodes.filter(e=>e.id!==episodeId)}:s)); }
  const tabs = [["overview","Overview"],["episodes","Seasons & episodes"],["scenes","Scenes & scripts"],["aiwriter","AI Writer"],["characters","Characters"],["locations","Locations"]];
  return <div className="page-wrap editor-wrap">
    <button className="back-link" onClick={onBack}><ArrowLeft size={15}/> All productions</button>
    <div className="editor-header"><div><div className="eyebrow">PRODUCTION WORKSPACE</div><h1>{draft.title}</h1><p className="subheading">{draft.genre} · {seasonCount} seasons · {episodeCount} episodes</p></div><div className="header-buttons"><button className="outline-button" onClick={onDelete}><Trash2 size={15}/> Delete</button><button className="primary-button" onClick={()=>onSave(draft)}><Save size={16}/> Save changes</button></div></div>
    <div className="tabs">{tabs.map(([key,label])=><button key={key} className={tab===key?"selected":""} onClick={()=>setTab(key)}>{label}</button>)}</div>
    {tab==="overview" && <div className="editor-panel"><div className="panel-title"><div><div className="eyebrow">STORY FOUNDATION</div><h2>Production details</h2></div><FileText size={20}/></div>
      <label className="field-label">Production title<input value={draft.title} onChange={e=>update("title",e.target.value)}/></label>
      <label className="field-label">Genre<input value={draft.genre} onChange={e=>update("genre",e.target.value)} placeholder="e.g. Gothic horror, thriller, romance"/></label>
      <label className="field-label">Synopsis<textarea rows="5" value={draft.synopsis} onChange={e=>update("synopsis",e.target.value)} placeholder="What is this story about?"/></label>
      <label className="field-label">Production status<select value={draft.status} onChange={e=>update("status",e.target.value)}><option>In development</option><option>Writing</option><option>In production</option><option>Completed</option><option>On hold</option></select></label>
    </div>}
    {tab==="episodes" && <div className="episode-area"><div className="section-heading"><div><div className="eyebrow">STRUCTURE YOUR STORY</div><h2>Seasons & episodes</h2></div><button className="outline-button" onClick={addSeason}><Plus size={15}/> Add season</button></div>
      {draft.seasons.map((season,index)=><div className="season-panel" key={season.id}><div className="season-head"><input value={season.title} onChange={e=>editSeason(season.id,"title",e.target.value)}/><span>{season.episodes.length} episodes</span></div>
        {season.episodes.map((ep,i)=><div className="episode-row" key={ep.id}><div className="episode-number">{String(i+1).padStart(2,"0")}</div><div className="episode-fields"><input value={ep.title} onChange={e=>editEpisode(season.id,ep.id,"title",e.target.value)} placeholder="Episode title"/><textarea rows="2" value={ep.description} onChange={e=>editEpisode(season.id,ep.id,"description",e.target.value)} placeholder="Episode summary, key events or cliffhanger..."/></div><select value={ep.status} onChange={e=>editEpisode(season.id,ep.id,"status",e.target.value)}><option>Outline</option><option>Writing</option><option>Ready to produce</option><option>Produced</option></select><button className="mini-icon" onClick={()=>removeEpisode(season.id,ep.id)} title="Remove episode"><X size={15}/></button></div>)}
        <button className="add-episode" onClick={()=>addEpisode(season.id)}><Plus size={15}/> Add episode</button>
      </div>)}
    </div>}
    {tab==="scenes" && <SceneEditor scenes={draft.scenes||[]} seasons={draft.seasons} characters={draft.characters||[]} locations={draft.locations||[]} onChange={v=>update("scenes",v)}/>}
    {tab==="aiwriter" && <AIWriter project={draft} aiConfig={aiConfig} onSaveMemory={value=>update("aiMemory",value)} onApply={(target,value)=>{ if(target==="synopsis") update("synopsis",value); else if(target.startsWith("episode:")) { const id=target.slice(8); update("seasons",draft.seasons.map(s=>({...s,episodes:s.episodes.map(e=>e.id===id?{...e,description:value}:e)}))); } else if(target.startsWith("scene-action:")||target.startsWith("scene-dialogue:")) { const [field,id]=target.split(":"); update("scenes",(draft.scenes||[]).map(s=>s.id===id?{...s,[field==="scene-action"?"action":"dialogue"]:value}:s)); } else if(target.startsWith("character:")) { const id=target.slice(10); update("characters",(draft.characters||[]).map(x=>x.id===id?{...x,details:value}:x)); } }} /> }
    {tab==="characters" && <EntityEditor title="Character bible" subtitle="Keep recurring characters consistent across every episode." items={draft.characters||[]} onChange={v=>update("characters",v)} namePlaceholder="Character name" detailPlaceholder="Appearance, personality, history, voice, relationships and continuity notes..."/>}
    {tab==="locations" && <EntityEditor title="Location bible" subtitle="Track the places your stories return to." items={draft.locations||[]} onChange={v=>update("locations",v)} namePlaceholder="Location name" detailPlaceholder="Visual description, atmosphere, layout, recurring details and continuity notes..."/>}
    <div className="save-reminder"><ShieldCheck size={16}/> Changes are saved to this browser when you select Save changes.</div>
  </div>;
}

function SceneEditor({scenes,seasons,characters,locations,onChange}) {
  const addScene = () => onChange([...scenes,{id:uid(),title:`Scene ${scenes.length+1}`,episode:"",location:"",characters:[],purpose:"",action:"",dialogue:"",visualPrompt:"",duration:"",status:"Outline"}]);
  const updateScene = (id,key,value) => onChange(scenes.map(s=>s.id===id?{...s,[key]:value}:s));
  const removeScene = id => onChange(scenes.filter(s=>s.id!==id));
  return <div className="scene-workspace">
    <div className="section-heading"><div><div className="eyebrow">FROM SCRIPT TO SCREEN</div><h2>Scenes & scripts</h2><p className="subheading">Build scenes with dialogue, action, continuity references and visual direction.</p></div><button className="outline-button" onClick={addScene}><Plus size={15}/> Add scene</button></div>
    {scenes.length===0 ? <EmptyState title="Your screenplay starts here" body="Add your first scene. You can connect it to an episode, assign characters and a location, then write the action and dialogue." action="Add first scene" onAction={addScene}/> :
      scenes.map((scene,index)=><section className="scene-card" key={scene.id}>
        <div className="scene-card-head"><div><span className="scene-number">SCENE {String(index+1).padStart(2,"0")}</span><h3>{scene.title||"Untitled scene"}</h3></div><div className="scene-head-actions"><select aria-label="Scene status" value={scene.status||"Outline"} onChange={e=>updateScene(scene.id,"status",e.target.value)}><option>Outline</option><option>Scripted</option><option>Ready to shoot</option><option>Generated</option><option>Edited</option></select><button className="mini-icon" title="Delete scene" onClick={()=>removeScene(scene.id)}><Trash2 size={15}/></button></div></div>
        <div className="scene-fields">
          <label className="field-label">Scene title<input value={scene.title||""} onChange={e=>updateScene(scene.id,"title",e.target.value)} placeholder="e.g. The arrival"/></label>
          <label className="field-label">Episode<select value={scene.episode||""} onChange={e=>updateScene(scene.id,"episode",e.target.value)}><option value="">Not assigned</option>{seasons.flatMap((s,si)=>s.episodes.map((ep,ei)=><option key={ep.id} value={ep.id}>{s.title} · {ep.title||`Episode ${ei+1}`}</option>))}</select></label>
          <label className="field-label">Location<select value={scene.location||""} onChange={e=>updateScene(scene.id,"location",e.target.value)}><option value="">Choose later</option>{locations.map(l=><option key={l.id} value={l.id}>{l.name||"Unnamed location"}</option>)}</select></label>
          <label className="field-label">Estimated duration<input value={scene.duration||""} onChange={e=>updateScene(scene.id,"duration",e.target.value)} placeholder="e.g. 2 min 30 sec"/></label>
        </div>
        <label className="field-label">Characters in this scene<select multiple value={scene.characters||[]} onChange={e=>updateScene(scene.id,"characters",Array.from(e.target.selectedOptions,o=>o.value))}>{characters.map(ch=><option key={ch.id} value={ch.id}>{ch.name||"Unnamed character"}</option>)}</select><small className="field-hint">Hold Ctrl on Windows or Command on Mac to select more than one.</small></label>
        <label className="field-label">Scene purpose<textarea rows="2" value={scene.purpose||""} onChange={e=>updateScene(scene.id,"purpose",e.target.value)} placeholder="What changes in the story during this scene?"/></label>
        <label className="field-label">Action & direction<textarea rows="4" value={scene.action||""} onChange={e=>updateScene(scene.id,"action",e.target.value)} placeholder="Describe what happens, character movement, atmosphere and important visual beats..."/></label>
        <label className="field-label">Dialogue<textarea rows="5" value={scene.dialogue||""} onChange={e=>updateScene(scene.id,"dialogue",e.target.value)} placeholder="CHARACTER: Dialogue goes here..."/></label>
        <label className="field-label">Visual / video generation prompt<textarea rows="3" value={scene.visualPrompt||""} onChange={e=>updateScene(scene.id,"visualPrompt",e.target.value)} placeholder="Camera framing, lens, lighting, movement, visual style, character appearance and continuity details..."/></label>
      </section>)}
  </div>;
}

function EntityEditor({title,subtitle,items,onChange,namePlaceholder,detailPlaceholder}) {
  return <div className="editor-panel"><div className="panel-title"><div><div className="eyebrow">CONTINUITY GUIDE</div><h2>{title}</h2><p className="subheading">{subtitle}</p></div><BookOpen size={20}/></div>
    {items.map(item=><div className="entity-row" key={item.id}><input value={item.name} onChange={e=>onChange(items.map(x=>x.id===item.id?{...x,name:e.target.value}:x))}/><textarea rows="3" value={item.details} onChange={e=>onChange(items.map(x=>x.id===item.id?{...x,details:e.target.value}:x))} placeholder={detailPlaceholder}/><button className="mini-icon" onClick={()=>onChange(items.filter(x=>x.id!==item.id))}><Trash2 size={15}/></button></div>)}
    <button className="outline-button" onClick={()=>onChange([...items,{id:uid(),name:"",details:""}])}><Plus size={15}/> Add {title.toLowerCase().includes("character")?"character":"location"}</button>
  </div>;
}
function Workshop({projects,onCreate,onOpen,onCreateDirector}) {
  return <div className="page-wrap"><div className="page-heading"><div><div className="eyebrow">IDEA TO SCREEN</div><h1>Story workshop</h1><p className="subheading">Build the foundation of a story before turning it into scenes and episodes.</p></div><button className="primary-button" onClick={onCreate}><Plus size={17}/> Start a story</button></div>
    <div className="director-launch"><div><div className="eyebrow">YOUR AI DIRECTOR WORKFLOW</div><h2>Start with an idea. Build a production plan.</h2><p>Turn your premise into a structured starting blueprint with seasons, episodes, scene beats and continuity notes.</p><small>Blueprint generation currently runs locally. Live AI writing and generation will require a secure provider connection.</small></div><button className="primary-button" onClick={()=>onCreateDirector()}><WandSparkles size={16}/> Open Story Director</button></div>
    <div className="workshop-grid">
      <div className="workshop-card featured"><div className="workshop-icon"><WandSparkles size={21}/></div><div className="eyebrow">STORY DEVELOPMENT</div><h2>Build your story world</h2><p>Capture the premise, genre, characters, locations and the rules that keep your fictional world consistent.</p><span className="coming-tag">FOUNDATION AVAILABLE</span></div>
      <div className="workshop-card"><div className="workshop-icon"><Layers3 size={21}/></div><div className="eyebrow">EPISODIC STRUCTURE</div><h2>Plan seasons & episodes</h2><p>Break a larger narrative into seasons, episode summaries, arcs and cliffhangers.</p><span className="coming-tag">BASIC TOOLS AVAILABLE</span></div>
      <div className="workshop-card"><div className="workshop-icon"><Video size={21}/></div><div className="eyebrow">SCENE PRODUCTION</div><h2>Prepare scenes for video</h2><p>Scene breakdowns, dialogue drafting, shot lists and generation prompts are planned for the next build stage.</p><span className="coming-tag muted">NEXT BUILD STAGE</span></div>
      <div className="workshop-card"><div className="workshop-icon"><MonitorPlay size={21}/></div><div className="eyebrow">AI DIRECTOR</div><h2>Turn a script into a production</h2><p>The future director workflow will organize references, scenes, clips and episode assembly.</p><span className="coming-tag muted">PROVIDER CONNECTION REQUIRED</span></div>
    </div>
    <div className="section-heading recent-heading"><div><div className="eyebrow">YOUR CURRENT STORIES</div><h2>Continue developing</h2></div></div>
    {projects.length ? <div className="compact-projects">{projects.slice(0,4).map(p=><button key={p.id} onClick={()=>onOpen(p.id)}><span className="compact-icon"><Film size={18}/></span><span><b>{p.title}</b><small>{p.genre} · Edited {dateLabel(p.updatedAt)}</small></span><ChevronRight size={16}/></button>)}</div>:<p className="muted-copy">Your productions will appear here.</p>}
  </div>;
}
function MediaLibrary({media,onImport,onDelete}) {
  return <div className="page-wrap"><div className="page-heading"><div><div className="eyebrow">YOUR PRIVATE ASSETS</div><h1>Media library</h1><p className="subheading">Keep source videos, reference images and finished exports together.</p></div><label className="primary-button upload-button"><Upload size={17}/> Import files<input type="file" accept="image/*,video/*,audio/*" multiple onChange={onImport}/></label></div>
    <div className="storage-note"><ShieldCheck size={17}/><span>Imported files are stored in this browser's local database. They are not uploaded to a cloud service.</span></div>
    {media.length ? <div className="media-grid">{media.map(item=><div className="media-card" key={item.id}>{item.type.startsWith("image/")?<img src={item.dataUrl} alt={item.name}/>:item.type.startsWith("video/")?<video src={item.dataUrl} controls/>:<div className="media-placeholder"><Film size={28}/></div>}<div><b title={item.name}>{item.name}</b><small>{(item.size/1024/1024).toFixed(1)} MB</small></div><button className="mini-icon" onClick={()=>onDelete(item.id)}><Trash2 size={15}/></button></div>)}</div>:<EmptyState title="Your media library is empty" body="Import reference images, footage, audio or finished videos to keep them in your private workspace." action="Import files" onAction={()=>document.getElementById("media-import")?.click()}/>}
    <input id="media-import" type="file" accept="image/*,video/*,audio/*" multiple onChange={onImport} hidden/>
  </div>;
}
function EmptyState({title,body,action,onAction}) { return <div className="empty-state"><div className="empty-icon"><Clapperboard size={25}/></div><h3>{title}</h3><p>{body}</p>{action&&<button className="outline-button" onClick={onAction}><Plus size={15}/>{action}</button>}</div>; }
function NewProjectModal({onClose,onCreate}) {
  const [title,setTitle]=useState(""); const [genre,setGenre]=useState("Drama"); const [synopsis,setSynopsis]=useState("");
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal"><div className="modal-head"><div><div className="eyebrow">NEW CINEFORGE PROJECT</div><h2>Create a production</h2></div><button className="mini-icon" onClick={onClose}><X size={19}/></button></div><p className="modal-copy">Start a series, feature film or standalone short. You can expand it whenever you're ready.</p>
    <form onSubmit={e=>{e.preventDefault();if(title.trim())onCreate({title,genre,synopsis});}}><label className="field-label">Production title<input autoFocus required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Give your story a name"/></label><label className="field-label">Primary genre<select value={genre} onChange={e=>setGenre(e.target.value)}>{["Drama","Fantasy","Horror","Psychological horror","Thriller","Romance","Science fiction","Mystery","Action","Comedy","Other"].map(x=><option key={x}>{x}</option>)}</select></label><label className="field-label">Short synopsis<textarea rows="3" value={synopsis} onChange={e=>setSynopsis(e.target.value)} placeholder="A few sentences about the story..."/></label><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit"><Plus size={16}/> Create production</button></div></form>
  </div></div>;
}

function DirectorModal({onClose,onCreate}) {
  const [form,setForm]=useState({title:"",format:"Series",genre:"Fantasy",tone:"Dark and cinematic",premise:"",protagonist:"",characters:"",locations:"",seasons:1,episodes:6});
  const set=(key,value)=>setForm(f=>({...f,[key]:value}));
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal director-modal">
    <div className="modal-head"><div><div className="eyebrow">CINEFORGE STORY DIRECTOR</div><h2>Build your production blueprint</h2></div><button className="mini-icon" onClick={onClose}><X size={19}/></button></div>
    <p className="modal-copy">Give the Director the foundation. It will prepare an editable production structure you can develop further.</p>
    <form onSubmit={e=>{e.preventDefault();if(form.title.trim()&&form.premise.trim())onCreate(form);}}>
      <div className="director-grid">
        <label className="field-label">Production title<input required value={form.title} onChange={e=>set("title",e.target.value)} placeholder="Your story title"/></label>
        <label className="field-label">Format<select value={form.format} onChange={e=>set("format",e.target.value)}>{["Series","Feature film","Short film"].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="field-label">Genre<select value={form.genre} onChange={e=>set("genre",e.target.value)}>{["Fantasy","Gothic horror","Horror","Psychological thriller","Thriller","Romance","Dark romance","Science fiction","Mystery","Action","Drama","Comedy"].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="field-label">Tone<select value={form.tone} onChange={e=>set("tone",e.target.value)}>{["Dark and cinematic","Grounded and realistic","Atmospheric and suspenseful","Emotional and intimate","Fast-paced and action-driven","Light and humorous","Epic and fantastical"].map(x=><option key={x}>{x}</option>)}</select></label>
        {form.format==="Series"&&<><label className="field-label">Seasons<input type="number" min="1" max="8" value={form.seasons} onChange={e=>set("seasons",Math.max(1,Math.min(8,Number(e.target.value)||1)))}/></label><label className="field-label">Episodes per season<input type="number" min="1" max="20" value={form.episodes} onChange={e=>set("episodes",Math.max(1,Math.min(20,Number(e.target.value)||1)))}/></label></>}
      </div>
      <label className="field-label">Story premise<textarea required rows="4" value={form.premise} onChange={e=>set("premise",e.target.value)} placeholder="Describe the story, central conflict, world and what makes it compelling..."/></label>
      <label className="field-label">Main character / protagonist<input value={form.protagonist} onChange={e=>set("protagonist",e.target.value)} placeholder="Name and a brief description"/></label>
      <label className="field-label">Other characters <small className="field-hint">One name per line. You can expand each character later.</small><textarea rows="3" value={form.characters} onChange={e=>set("characters",e.target.value)} placeholder={"Seraphina\nMorgana"}/></label>
      <label className="field-label">Key locations <small className="field-hint">One location per line.</small><textarea rows="2" value={form.locations} onChange={e=>set("locations",e.target.value)} placeholder={"The old city\nThe manor"}/></label>
      <div className="director-notice"><ShieldCheck size={16}/><span>This first blueprint builder works locally and does not send your story to an AI service. It creates an editable outline scaffold; live AI story writing will be added after a secure provider is chosen.</span></div>
      <div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><WandSparkles size={16}/> Create blueprint</button></div>
    </form>
  </div></div>;
}

function AIWriter({project,aiConfig,onApply,onSaveMemory}) {
  const [task,setTask]=useState("Develop the story premise into a compelling narrative");
  const [extra,setExtra]=useState("");
  const [target,setTarget]=useState("synopsis");
  const [result,setResult]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [status,setStatus]=useState("");
  const [model,setModel]=useState("qwen3.8:27b");
  const [length,setLength]=useState("standard");
  const [elapsed,setElapsed]=useState(0);
  const abortRef=React.useRef(null);
  useEffect(()=>{if(!busy)return;const started=Date.now();const timer=setInterval(()=>setElapsed(Math.floor((Date.now()-started)/1000)),1000);return()=>clearInterval(timer);},[busy]);
  const tasks=[
    "Develop the story premise into a compelling narrative",
    "Create a season arc with escalating stakes and a satisfying finale",
    "Write a detailed episode outline with A, B and C storylines",
    "Write a cinematic screenplay scene with action and dialogue",
    "Write natural, character-specific dialogue for a scene",
    "Develop a detailed character profile and emotional arc",
    "Check continuity, contradictions and unresolved story threads",
    "Create a shot-by-shot visual direction and camera plan"
  ];
  const selectedScene=project.scenes?.find(s=>target==="scene-action:"+s.id||target==="scene-dialogue:"+s.id);
  const context={title:project.title,format:project.format,genre:project.genre,tone:project.tone,synopsis:project.synopsis,seasons:project.seasons,characters:project.characters,locations:project.locations,scenes:project.scenes};
  async function generate(){
    setError("");setStatus("Preparing your project context…");setBusy(true);setResult("");setElapsed(0);
    const controller=new AbortController();abortRef.current=controller;
    try{
      if(!aiConfig?.endpoint||!aiConfig?.accessCode) throw new Error("Add your AI gateway URL and private access code in Settings first.");
      const prompt=`You are CineForge's professional story editor, screenwriter and continuity supervisor. Help develop original, coherent, emotionally compelling screen stories. Respect the project's established canon. Do not silently overwrite existing facts. If information is missing, make clearly labeled creative assumptions. Return polished, directly usable prose without markdown fences. Complete the requested sections and finish with a complete sentence. Prioritize a complete, usable answer over unnecessary explanation.\n\nTASK: ${task}\n\nPROJECT CANON (JSON):\n${JSON.stringify(context)}\n\nSAVED PROJECT CONTINUITY NOTES:\n${project.aiMemory||"No additional saved continuity notes yet."}\n\nADDITIONAL DIRECTION:\n${extra||"Use your best creative judgment while preserving the established tone and continuity."}`;
      const maxTokens={short:1000,standard:2400,long:4800}[length];
      setStatus("Writing with "+model+"… This may take several minutes.");
      const response=await fetch(aiConfig.endpoint,{method:"POST",headers:{"Content-Type":"application/json","x-cineforge-access":aiConfig.accessCode},body:JSON.stringify({prompt,task,model,maxTokens}),signal:controller.signal});
      const data=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(data.error||`AI gateway returned ${response.status}`);
      if(!data.text) throw new Error("The AI gateway returned an empty response.");
      setResult(data.text);setStatus("Draft generated with "+(data.model||model)+". Review it before saving.");
    }catch(e){if(e.name==="AbortError"){setStatus("Generation stopped.");}else{setError(e.message||"Could not reach the AI service.");}}
    finally{abortRef.current=null;setBusy(false);}
  }
  const targets=[
    ["synopsis","Replace production synopsis"],
    ...(project.seasons||[]).flatMap(s=>s.episodes.map(ep=>[`episode:${ep.id}`,`Episode summary — ${s.title}: ${ep.title}`])),
    ...(project.scenes||[]).flatMap(s=>[[`scene-action:${s.id}`,`Scene action — ${s.title}`],[`scene-dialogue:${s.id}`,`Scene dialogue — ${s.title}`]]),
    ...(project.characters||[]).map(ch=>[`character:${ch.id}`,`Character notes — ${ch.name}`])
  ];
  return <div className="ai-writer">
    <div className="director-launch"><div><div className="eyebrow">CINEFORGE AI STORY DIRECTOR</div><h2>Write with your story's canon in context.</h2><p>The Director sends your current production bible to your connected AI and returns an editable draft. With the local bridge, the model runs on your Windows PC.</p><small>Review every result before applying it. AI output can invent details or make continuity mistakes.</small></div><WandSparkles size={30}/></div>
    <div className="editor-panel">
      <div className="ai-control-grid"><label className="field-label">AI model<select value={model} onChange={e=>setModel(e.target.value)}><option value="qwen3.8:27b">Qwen 27B (installed)</option><option value="qwen3:8b">Qwen 8B (installed)</option></select></label><label className="field-label">Draft length<select value={length} onChange={e=>setLength(e.target.value)}><option value="short">Short</option><option value="standard">Standard</option><option value="long">Long</option></select></label></div>
      <label className="field-label">What should the Director do?<select value={task} onChange={e=>setTask(e.target.value)}>{tasks.map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="field-label">Saved project continuity notes<textarea rows="4" value={project.aiMemory||""} onChange={e=>onSaveMemory(e.target.value)} placeholder="Character secrets, relationship history, timeline rules, worldbuilding and decisions the AI must preserve…"/></label>
      <small className="field-hint">These notes are saved with the production when you select Save changes and included in every AI request.</small>
      <label className="field-label">Additional direction<textarea rows="4" value={extra} onChange={e=>setExtra(e.target.value)} placeholder="Specific beats, character dynamics, pacing, point of view, length, themes or constraints..."/></label>
      <label className="field-label">Save the result to<select value={target} onChange={e=>setTarget(e.target.value)}>{targets.map(([v,label])=><option value={v} key={v}>{label}</option>)}</select></label>
      <div className="ai-generation-actions"><button className="primary-button" onClick={generate} disabled={busy||!aiConfig?.endpoint||!aiConfig?.accessCode}><WandSparkles size={16}/>{busy?"Writing…":"Generate draft"}</button>{busy?<button className="outline-button" onClick={()=>abortRef.current?.abort()}>Stop generation</button>:null}</div>
      {!aiConfig?.endpoint||!aiConfig?.accessCode?<p className="field-hint">Connect the gateway in Settings to enable AI writing.</p>:null}
      {error&&<div className="ai-error">{error}</div>}
      {status&&<div className="ai-status">{status}{busy?" · "+Math.floor(elapsed/60)+"m "+(elapsed%60)+"s elapsed":""}</div>}
      {result&&<><label className="field-label">Generated draft<textarea className="ai-result" rows="18" value={result} onChange={e=>setResult(e.target.value)}/></label><div className="modal-actions"><button className="outline-button" onClick={()=>navigator.clipboard?.writeText(result)}>Copy draft</button><button className="primary-button" onClick={()=>{onApply(target,result);setStatus("Applied to your production draft. Select Save changes to keep it.");}}>Apply to production</button></div></>}
    </div>
  </div>;
}

function SettingsModal({onClose,onExport,onImport,backupBusy,aiConfig,onSaveAI}) {
  const [aiDraft,setAiDraft] = useState(aiConfig);
  useEffect(()=>setAiDraft(aiConfig),[aiConfig]);
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal"><div className="modal-head"><div><div className="eyebrow">STUDIO PREFERENCES</div><h2>Settings</h2></div><button className="mini-icon" onClick={onClose}><X size={19}/></button></div><div className="settings-block"><ShieldCheck size={20}/><div><b>Local-first privacy</b><p>Your productions and imported media are saved in this browser on this device. They are not sent to a cloud service.</p></div></div><div className="settings-block"><Save size={20}/><div><b>Backup & restore</b><p>Export a backup file to keep a copy of your projects, episode plans, continuity notes and imported media. Restore it on this browser later.</p><div className="backup-actions"><button className="outline-button" onClick={onExport} disabled={backupBusy}><Save size={14}/> {backupBusy ? "Preparing…" : "Export backup"}</button><label className="outline-button backup-import">Import backup<input type="file" accept="application/json,.json" onChange={onImport}/></label></div></div></div><div className="settings-block ai-settings"><Sparkles size={20}/><div><b>AI Story Director connection</b><p>Connect CineForge to your private AI. For local Ollama on this PC, use http://127.0.0.1:8788/generate and the one-time access code printed by npm run ai:local. The address and code are stored only in this browser.</p><label className="field-label">AI gateway URL<input value={aiDraft.endpoint} onChange={e=>setAiDraft(x=>({...x,endpoint:e.target.value}))} placeholder="http://127.0.0.1:8788/generate"/></label><label className="field-label">Private access code<input type="password" value={aiDraft.accessCode} onChange={e=>setAiDraft(x=>({...x,accessCode:e.target.value}))} placeholder="Local AI access code"/></label><small className="field-hint">For local AI, keep the bridge terminal open while writing. Never publish or share your private access code.</small></div></div><div className="settings-block"><CircleHelp size={20}/><div><b>Early access build</b><p>Current tools include production management, episode planning, character and location notes, local media storage, and backup/restore.</p></div></div><div className="modal-actions"><button className="outline-button" onClick={()=>setAiDraft(aiConfig)}>Reset AI settings</button><button className="primary-button" onClick={()=>onSaveAI(aiDraft)}>Save AI settings</button><button className="primary-button" onClick={onClose}>Done</button></div></div></div>;
}
