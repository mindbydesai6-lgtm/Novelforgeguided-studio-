import { useState } from "react";
import { ArcBeat, Novel } from "../types";
import { Plus, Trash2, Sparkles, Wand2, Info, Check, CornerDownRight } from "lucide-react";

interface ArcVisualizerProps {
  novel: Novel;
  onUpdateNovel: (updatedNovel: Novel) => void;
}

export default function ArcVisualizer({ novel, onUpdateNovel }: ArcVisualizerProps) {
  const [selectedBeatId, setSelectedBeatId] = useState<string | null>(novel.arcs[0]?.id || null);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newTension, setNewTension] = useState(50);
  
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiSynopsis, setAiSynopsis] = useState(novel.synopsis);
  const [aiError, setAiError] = useState<string | null>(null);

  const selectedBeat = novel.arcs.find(b => b.id === selectedBeatId) || novel.arcs[0];

  const handleSelectBeat = (id: string) => {
    setSelectedBeatId(id);
  };

  const handleUpdateBeatTension = (id: string, tension: number) => {
    const updatedArcs = novel.arcs.map(beat => 
      beat.id === id ? { ...beat, tension: Math.max(0, Math.min(100, tension)) } : beat
    );
    onUpdateNovel({ ...novel, arcs: updatedArcs });
  };

  const handleAddBeat = () => {
    if (!newTitle.trim()) return;
    
    // Sort beats by offset to find insertion point or append
    const nextOffset = novel.arcs.length > 0 
      ? Math.min(95, Math.ceil(novel.arcs[novel.arcs.length - 1].offsetPercent + 15))
      : 20;

    const newBeat: ArcBeat = {
      id: `beat-${Date.now()}`,
      title: newTitle,
      description: newDesc || "No detailed outline provided yet.",
      tension: newTension,
      offsetPercent: nextOffset
    };

    const updatedArcs = [...novel.arcs, newBeat].sort((a, b) => a.offsetPercent - b.offsetPercent);
    onUpdateNovel({ ...novel, arcs: updatedArcs });
    setSelectedBeatId(newBeat.id);
    
    setNewTitle("");
    setNewDesc("");
    setNewTension(50);
  };

  const handleDeleteBeat = (id: string) => {
    if (novel.arcs.length <= 1) return; // Keep at least one
    const updatedArcs = novel.arcs.filter(b => b.id !== id);
    onUpdateNovel({ ...novel, arcs: updatedArcs });
    if (selectedBeatId === id) {
      setSelectedBeatId(updatedArcs[0]?.id || null);
    }
  };

  // call Express API to generate a tension-mapped narrative arc
  const handleAiGenerateArcs = async () => {
    setIsAiGenerating(true);
    setAiError(null);
    try {
      const res = await fetch("/api/storyboards/arc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: novel.title,
          genre: novel.genre,
          synopsis: aiSynopsis || novel.synopsis,
          arcBeatsCount: 5
        })
      });

      const data = await res.json();
      if (data.success && data.beats) {
        onUpdateNovel({
          ...novel,
          arcs: data.beats,
          synopsis: aiSynopsis || novel.synopsis
        });
        setSelectedBeatId(data.beats[0]?.id || null);
      } else {
        setAiError(data.error || "Failed to generate story arc beats.");
      }
    } catch (err: any) {
      setAiError("Networking error occurred while generating arcs.");
    } finally {
      setIsAiGenerating(false);
    }
  };

  // Sort beats by offset for SVG coordinates
  const sortedBeats = [...novel.arcs].sort((a, b) => a.offsetPercent - b.offsetPercent);

  // SVG Dimension Constants
  const width = 800;
  const height = 240;
  const paddingY = 30;

  // Convert tension level (0-100) to SVG Y coordinate
  const getY = (tension: number) => {
    return height - paddingY - (tension / 100) * (height - 2 * paddingY);
  };

  // Convert offsetPercent (0-100) to SVG X coordinate
  const getX = (offset: number) => {
    const minX = 60;
    const maxX = width - 60;
    return minX + (offset / 100) * (maxX - minX);
  };

  // Build SVG Path drawing a rounded bezier-like line between nodes
  let linePath = "";
  if (sortedBeats.length > 0) {
    linePath = `M ${getX(sortedBeats[0].offsetPercent)} ${getY(sortedBeats[0].tension)}`;
    for (let i = 1; i < sortedBeats.length; i++) {
      const prevX = getX(sortedBeats[i - 1].offsetPercent);
      const prevY = getY(sortedBeats[i - 1].tension);
      const currX = getX(sortedBeats[i].offsetPercent);
      const currY = getY(sortedBeats[i].tension);
      
      // Control points for smooth bezier cubic interpolation
      const cpX1 = prevX + (currX - prevX) / 2;
      const cpY1 = prevY;
      const cpX2 = prevX + (currX - prevX) / 2;
      const cpY2 = currY;
      
      linePath += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${currX} ${currY}`;
    }
  }

  // Build Gradient fill path under the line
  let fillPath = "";
  if (sortedBeats.length > 0) {
    fillPath = linePath;
    const lastX = getX(sortedBeats[sortedBeats.length - 1].offsetPercent);
    const firstX = getX(sortedBeats[0].offsetPercent);
    const bottomY = height - paddingY;
    fillPath += ` L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="arc-visualizer-section">
      {/* Narrative Arc Plot Board */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 flex gap-2">
            <span className="text-xs bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded border border-indigo-500/20 font-mono">
              Arc Beats: {novel.arcs.length}
            </span>
          </div>
          
          <div className="mb-4">
            <h3 className="text-md font-medium text-slate-100 flex items-center gap-2">
              <TrendingUpIcon /> Dramatic Tension Map
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Plot structure mapped as a tension curve. Drag the nodes or adjust values below to model pacing spikes.
            </p>
          </div>

          {/* SVG Tension Map */}
          <div className="relative overflow-x-auto select-none py-2 bg-slate-950/60 rounded-lg p-2 border border-slate-900">
            <svg 
              viewBox={`0 0 ${width} ${height}`} 
              className="w-full min-w-[640px] h-60 overflow-visible"
            >
              {/* Grid Lines */}
              <line x1="40" y1={getY(0)} x2={width - 40} y2={getY(0)} stroke="#1e293b" strokeWidth="1.5" />
              <line x1="40" y1={getY(25)} x2={width - 40} y2={getY(25)} stroke="#0f172a" strokeDasharray="3,3" />
              <line x1="40" y1={getY(50)} x2={width - 40} y2={getY(50)} stroke="#1e293b" strokeWidth="1" strokeDasharray="5,5" />
              <line x1="40" y1={getY(75)} x2={width - 40} y2={getY(75)} stroke="#0f172a" strokeDasharray="3,3" />
              <line x1="40" y1={getY(100)} x2={width - 40} y2={getY(100)} stroke="#ef4444" strokeWidth="1" strokeOpacity="0.3" />

              {/* Y Axis Labels */}
              <text x="35" y={getY(0) + 4} fill="#64748b" className="text-[10px] font-mono" textAnchor="end">Climax</text>
              <text x="35" y={getY(50) + 4} fill="#64748b" className="text-[10px] font-mono" textAnchor="end">Midway</text>
              <text x="35" y={getY(100) + 4} fill="#64748b" className="text-[10px] font-mono" textAnchor="end">Intro</text>

              {/* Gradient Definition */}
              <defs>
                <linearGradient id="glowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                </linearGradient>
                <filter id="shadowGlow" x="-10%" y="-10%" width="120%" height="120%">
                  <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#6366f1" floodOpacity="0.4" />
                </filter>
              </defs>

              {/* Area Gradient Fill */}
              {fillPath && (
                <path d={fillPath} fill="url(#glowGrad)" />
              )}

              {/* Line Curve */}
              {linePath && (
                <path 
                  d={linePath} 
                  fill="none" 
                  stroke="#6366f1" 
                  strokeWidth="3.5" 
                  strokeLinecap="round"
                />
              )}

              {/* SVG Curve Nodes */}
              {sortedBeats.map((beat, idx) => {
                const cx = getX(beat.offsetPercent);
                const cy = getY(beat.tension);
                const isActive = selectedBeatId === beat.id;

                return (
                  <g 
                    key={beat.id} 
                    className="cursor-pointer group"
                    onClick={() => handleSelectBeat(beat.id)}
                  >
                    {/* Shadow highlight under active node */}
                    {isActive && (
                      <circle cx={cx} cy={cy} r="14" fill="#6366f1" fillOpacity="0.15" filter="url(#shadowGlow)" />
                    )}
                    
                    {/* Outer node circle */}
                    <circle 
                      cx={cx} 
                      cy={cy} 
                      r={isActive ? "9" : "6"} 
                      className={`transition-all duration-200 ${
                        isActive 
                        ? "fill-indigo-500 stroke-slate-100 stroke-[2.5]" 
                        : "fill-slate-950 stroke-indigo-400 stroke-2 group-hover:fill-indigo-500/20 group-hover:r-[8px]"
                      }`}
                    />

                    {/* Node Index text */}
                    <text 
                      cx={cx} 
                      y={cy - 12} 
                      x={cx} 
                      textAnchor="middle" 
                      fill={isActive ? "#d9f99d" : "#94a3b8"} 
                      className="text-[9px] font-mono font-semibold select-none transition-colors"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono px-2 mt-2">
            <span>START OF NOVEL</span>
            <span>CLIMACTIC ACCELERATION</span>
            <span>RESOLUTION</span>
          </div>
        </div>

        {/* Selected Beat Settings Card */}
        {selectedBeat ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-mono text-indigo-400 font-bold bg-indigo-500/10 border border-indigo-500/20 rounded px-1.5 py-0.5 uppercase tracking-wider">
                  Beat Sequence Node
                </span>
                <h4 className="text-md font-semibold text-slate-100 mt-1">
                  {selectedBeat.title}
                </h4>
              </div>
              <button 
                onClick={() => handleDeleteBeat(selectedBeat.id)}
                disabled={novel.arcs.length <= 1}
                className="text-xs text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1 disabled:opacity-40"
              >
                <Trash2 size={13} /> Remove Node
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <label className="block text-xs text-slate-400 font-medium">Beats Tension Intensity: <span className="text-indigo-400 font-mono text-xs font-bold">{selectedBeat.tension}%</span></label>
                <div className="flex gap-3 items-center">
                  <span className="text-xs text-slate-500">Chill</span>
                  <input 
                    type="range"
                    min="0"
                    max="100"
                    value={selectedBeat.tension}
                    onChange={(e) => handleUpdateBeatTension(selectedBeat.id, parseInt(e.target.value))}
                    className="w-full h-2 rounded bg-slate-950 accent-indigo-500 accent-hover:accent-indigo-400 cursor-pointer"
                  />
                  <span className="text-xs text-rose-500">Max Intensity</span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded text-[11px] text-slate-400 italic font-mono border border-slate-900 flex gap-2">
                  <Info size={14} className="text-indigo-400 shrink-0 mt-0.5" />
                  <span>
                    {selectedBeat.tension > 80 
                      ? "High conflict pinnacle. Best used for clashes, plot twists, reveals, and devastating setbacks." 
                      : selectedBeat.tension > 45 
                      ? "Escalating tempo. Ideal for travel obstacles, training sequences, minor betrayals, and clue-hunting." 
                      : "Reflective aftermath. Recommended for character introspection, team planning, recovery, and quiet bonds."}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 font-medium mb-1">Plot Summary & Clues Associated</label>
                <textarea 
                  rows={3}
                  value={selectedBeat.description}
                  onChange={(e) => {
                    const updatedArcs = novel.arcs.map(b => b.id === selectedBeat.id ? { ...b, description: e.target.value } : b);
                    onUpdateNovel({ ...novel, arcs: updatedArcs });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            {/* Narrative Offsets */}
            <div className="pt-2 border-t border-slate-800/50 flex flex-wrap gap-4 items-center justify-between text-xs text-slate-400">
              <div className="flex gap-2 items-center">
                <span>Story Timeline Position:</span>
                <input 
                  type="number" 
                  min="1" 
                  max="100"
                  value={selectedBeat.offsetPercent}
                  onChange={(e) => {
                    const offsetVal = Math.max(1, Math.min(100, parseInt(e.target.value) || 0));
                    const updatedArcs = novel.arcs.map(b => b.id === selectedBeat.id ? { ...b, offsetPercent: offsetVal } : b);
                    onUpdateNovel({ ...novel, arcs: updatedArcs });
                  }}
                  className="w-14 bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-xs text-slate-300 text-center font-mono focus:outline-none focus:border-indigo-500"
                />
                <span>%</span>
              </div>
              <span className="text-slate-500 text-[11px] italic">Nodes automatically re-sort from left to right.</span>
            </div>
          </div>
        ) : null}
      </div>

      {/* Narrative Architects Toolkit Panel */}
      <div className="space-y-6">
        {/* ADD MANUAL NODE */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
            <Plus size={16} className="text-indigo-400" /> Forge New Plot Beat
          </h3>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Construct localized focal points manually to insert anywhere across your novel timeline.
          </p>

          <div className="space-y-2 pt-1.5">
            <div>
              <label className="text-[11px] text-slate-400 block mb-0.5 font-medium">Plot Node Title*</label>
              <input 
                type="text" 
                placeholder="e.g., Uncovering the Sabotage"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-0.5 font-medium">Dramatic Tension Level <span className="text-indigo-400 font-mono font-bold">({newTension}%)</span></label>
              <input 
                type="range"
                min="0"
                max="100"
                value={newTension}
                onChange={(e) => setNewTension(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-950 rounded cursor-pointer accent-indigo-500"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-0.5 font-medium">Brief Progression Description</label>
              <textarea 
                rows={2}
                placeholder="Details of what shifts in this scene..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition"
              />
            </div>

            <button 
              onClick={handleAddBeat}
              disabled={!newTitle.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-slate-100 py-1.5 rounded text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition disabled:opacity-40 disabled:cursor-not-allowed mt-2"
            >
              <Plus size={14} /> Append Storyboard Beat
            </button>
          </div>
        </div>

        {/* AI ARC WRITER ORCHESTRATION */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-1">
            <Sparkles size={13} className="text-yellow-400/50" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Wand2 size={13} className="text-indigo-400 animate-pulse" /> Brainstorm Story Board
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Command Gemini to craft a 5-beat storyboard sequence using your active character rosters and world presets automatically.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Story Synopsis for Generation Focus</label>
              <textarea 
                rows={4}
                value={aiSynopsis}
                onChange={(e) => setAiSynopsis(e.target.value)}
                placeholder="Write a brief overview of your novel, or click generate to rely strictly on current title context!"
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition-colors leading-relaxed"
              />
            </div>

            {aiError && (
              <div className="text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2 rounded">
                {aiError}
              </div>
            )}

            <button 
              onClick={handleAiGenerateArcs}
              disabled={isAiGenerating}
              className="w-full bg-slate-950 hover:bg-slate-900 border border-indigo-500/30 hover:border-indigo-500 bg-gradient-to-r from-indigo-950/20 to-slate-950 text-indigo-400 hover:text-indigo-300 py-2 rounded text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-50"
            >
              {isAiGenerating ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                  <span>Drafting Story Arc beats...</span>
                </>
              ) : (
                <>
                  <Sparkles size={13} className="text-yellow-400 animate-bounce" />
                  <span>Generate AI Arc Storyboards</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-indigo-950/10 border border-indigo-950/40 p-3 rounded-lg flex gap-2 pt-2.5">
            <CornerDownRight size={14} className="text-indigo-400 shrink-0 mt-0.5" />
            <p className="text-[10px] text-slate-400 leading-relaxed">
              <strong>Interactive AI Integration:</strong> Generating arcs directly overwrites your current plot beats, providing fully calculated tension-maps styled right into your SVG.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrendingUpIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline>
      <polyline points="16 7 22 7 22 13"></polyline>
    </svg>
  );
}
