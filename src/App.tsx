import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  BookOpen, 
  Sparkles, 
  ChevronRight, 
  ChevronLeft, 
  Settings, 
  Wand2, 
  CheckCircle2, 
  Edit3, 
  Download, 
  RefreshCw, 
  X, 
  Globe, 
  Users, 
  Trash2,
  BookMarked,
  Check,
  Languages,
  ArrowRight,
  BookOpenCheck,
  AlertCircle,
  Save,
  Heart,
  Layers,
  Zap,
  Maximize2,
  Minimize2,
  MessageSquare,
  History,
  Lock,
  Unlock,
  Shield,
  Plus
} from "lucide-react";
import { LovableCompanion } from "./components/LovableCompanion";

import { 
  ThemeTemplate,
  MangaPanel,
  THEME_TEMPLATES,
  LOCALIZATION,
  StoryOption,
  Character,
  StoryArc,
  LocationItem,
  TimelineEvent,
  CulturalDetail,
  ArtifactItem,
  WorldBuildingData,
  StoryBlueprint,
  GuidedManuscript
} from "./data/templates";


export default function App() {
  // Global Setup & Config
  const [lang, setLang] = useState<"English" | "Hindi">("English");
  const [activeStep, setActiveStep] = useState<number>(0);
  const [ideaInput, setIdeaInput] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string>("");
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);

  // Story options & blueprints
  const [options, setOptions] = useState<StoryOption[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string>("");
  const [blueprint, setBlueprint] = useState<StoryBlueprint | null>(null);
  const [step3Tab, setStep3Tab] = useState<"world" | "chars" | "arcs" | "world_building" | "manga">("world");

  // Manga Storyboard Module States
  const [mangaPanels, setMangaPanels] = useState<MangaPanel[]>([]);
  const [selectedPanelId, setSelectedPanelId] = useState<string | null>(null);
  const [mangaDrawingProgress, setMangaDrawingProgress] = useState<string>("");
  const [mangaLayoutFilter, setMangaLayoutFilter] = useState<"all" | "splash" | "wide" | "actionFocus" | "closeUp" | "twoGrid">("all");
  const [isGeneratingManga, setIsGeneratingManga] = useState<boolean>(false);

  // Full Page Reader States
  const [isChapterFullScreen, setIsChapterFullScreen] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<"sm" | "base" | "lg" | "xl">("lg");
  const [readerTheme, setReaderTheme] = useState<"parchment" | "sepia" | "light" | "dark">("parchment");
  const [currentSelectedVolume, setCurrentSelectedVolume] = useState<number>(1);

  // Audio Storytelling / TTS State Engine
  const [audioNarrationActive, setAudioNarrationActive] = useState<boolean>(false);
  const [currentNarratingParaIdx, setCurrentNarratingParaIdx] = useState<number>(-1);
  const [narratorCurrentSpeaking, setNarratorCurrentSpeaking] = useState<string>("Narrator");

  // World Building module interactive state management
  const [wbCategory, setWbCategory] = useState<"locations" | "timeline" | "culture" | "artifacts">("locations");
  const [isWbModalOpen, setIsWbModalOpen] = useState<boolean>(false);
  const [wbEditingId, setWbEditingId] = useState<string | null>(null); // null means adding a new item

  // Form states for locations
  const [formLocName, setFormLocName] = useState<string>("");
  const [formLocDesc, setFormLocDesc] = useState<string>("");
  const [formLocClimate, setFormLocClimate] = useState<string>("");
  const [formLocSensory, setFormLocSensory] = useState<string>("");
  const [formLocFaction, setFormLocFaction] = useState<string>("");

  // Form states for timeline
  const [formTimeYear, setFormTimeYear] = useState<string>("");
  const [formTimeEvent, setFormTimeEvent] = useState<string>("");
  const [formTimeFigures, setFormTimeFigures] = useState<string>("");
  const [formTimeDesc, setFormTimeDesc] = useState<string>("");

  // Form states for cultural details
  const [formCultTradition, setFormCultTradition] = useState<string>("");
  const [formCultDialect, setFormCultDialect] = useState<string>("");
  const [formCultCustoms, setFormCultCustoms] = useState<string>("");

  // Form states for artifacts
  const [formArtName, setFormArtName] = useState<string>("");
  const [formArtDesc, setFormArtDesc] = useState<string>("");
  const [formArtSignificance, setFormArtSignificance] = useState<string>("");
  const [formArtOwner, setFormArtOwner] = useState<string>("");

  // Character Codex Avatar interactive states
  const [activeAvatarCharId, setActiveAvatarCharId] = useState<string | null>(null);
  const [avatarFormUrl, setAvatarFormUrl] = useState<string>("");
  const [avatarFormPrompt, setAvatarFormPrompt] = useState<string>("");
  const [avatarFormPreset, setAvatarFormPreset] = useState<string>("");
  const [isSynthesizingAvatar, setIsSynthesizingAvatar] = useState<boolean>(false);
  const [isSynthesizingStoryboard, setIsSynthesizingStoryboard] = useState<boolean>(false);

  // Custom side-character interactive states
  const [sideCharName, setSideCharName] = useState<string>("");
  const [sideCharRole, setSideCharRole] = useState<string>("Side Character");
  const [sideCharPrompt, setSideCharPrompt] = useState<string>("");
  const [isGeneratingSideChar, setIsGeneratingSideChar] = useState<boolean>(false);

  // Auto-save mechanism states
  const [isAutosaving, setIsAutosaving] = useState<boolean>(false);
  const [lastSavedTime, setLastSavedTime] = useState<string>("");

  // Chapter state
  const [chaptersCount, setChaptersCount] = useState<number>(5);
  const [activeChapterNum, setActiveChapterNum] = useState<number>(1);
  const [chapterPrompt, setChapterPrompt] = useState<string>("");
  const [chaptersContent, setChaptersContent] = useState<{ [key: number]: string }>({});

  // AI Literary Masterclass Workshop states
  const [workshopDraftInput, setWorkshopDraftInput] = useState<string>("");
  const [workshopMode, setWorkshopMode] = useState<string>("showDontTell");
  const [workshopResult, setWorkshopResult] = useState<string>("");
  const [workshopFeedback, setWorkshopFeedback] = useState<string>("");
  const [isRefiningText, setIsRefiningText] = useState<boolean>(false);

  // Chapter-wise, Page-by-Page Colorful Manga Studio state
  const [chapterMangaPanels, setChapterMangaPanels] = useState<{ [key: number]: MangaPanel[] }>(() => {
    const saved = localStorage.getItem("novelforge_chapter_manga_panels");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Local storage chapter manga panels parse error:", e);
      }
    }
    return {};
  });
  const [isGeneratingChapterManga, setIsGeneratingChapterManga] = useState<boolean>(false);
  const [chapterMangaColorStyle, setChapterMangaColorStyle] = useState<string>("Vibrant Anime Color");
  const [chapterMangaActiveTab, setChapterMangaActiveTab] = useState<"prose" | "manga">("prose");
  const [selectedChapterPanelId, setSelectedChapterPanelId] = useState<string>("");
  const [chapterMangaProgressStep, setChapterMangaProgressStep] = useState<string>("");
  
  // Custom Manga Drawing Studio states for exact perfection and detailed backgrounds
  const [selectedMangaStudioBg, setSelectedMangaStudioBg] = useState<string>("manga_desk");
  const [mangaDetailOutline, setMangaDetailOutline] = useState<boolean>(true);
  const [mangaDetailLighting, setMangaDetailLighting] = useState<boolean>(true);
  const [mangaDetailDepth, setMangaDetailDepth] = useState<boolean>(true);

  // Progressive Web App (PWA) installation and custom portable studio app states
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [isDownloadAppModalOpen, setIsDownloadAppModalOpen] = useState<boolean>(false);
  const [appUrlCopied, setAppUrlCopied] = useState<boolean>(false);

  // High-Fidelity Voice Narration Customizable States
  const [voicesList, setVoicesList] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedNarratorVoiceName, setSelectedNarratorVoiceName] = useState<string>("");
  const [selectedFemaleVoiceName, setSelectedFemaleVoiceName] = useState<string>("");
  const [selectedMaleVoiceName, setSelectedMaleVoiceName] = useState<string>("");
  const [narrationRate, setNarrationRate] = useState<number>(1.0);
  const [narrationPitch, setNarrationPitch] = useState<number>(1.0);

  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setVoicesList(voices);
      };
      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }, []);

  // Saved manuscripts for user navigation/history
  const [savedManuscripts, setSavedManuscripts] = useState<GuidedManuscript[]>(() => {
    const saved = localStorage.getItem("novelforge_guided_manuscripts");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Local storage parse error:", e);
      }
    }
    return [];
  });
  
  const [activeManuscriptId, setActiveManuscriptId] = useState<string | null>(null);
  const [selectedThemeId, setSelectedThemeId] = useState<string>("mmorpg");

  // --- IN-APP SECURE CO-AUTHORING WEBSOCKET CLIENT CONFIGURATION ---
  const [collabMode, setCollabMode] = useState<boolean>(true);
  const [collabUsername, setCollabUsername] = useState<string>(() => {
    const saved = localStorage.getItem("novelforge_collab_username");
    if (saved) return saved;
    const sampleNames = ["Lead_Dreamer", "Ink_Philosopher", "Tactical_Plotter", "Steampunk_Smith", "Varanasi_Bard", "Noir_Detective"];
    return sampleNames[Math.floor(Math.random() * sampleNames.length)] + "_" + Math.floor(Math.random() * 900 + 100);
  });
  
  const [collabColor, setCollabColor] = useState<string>(() => {
    const colors = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4"];
    return colors[Math.floor(Math.random() * colors.length)];
  });
  const [collabUserRole, setCollabUserRole] = useState<"Owner" | "Editor" | "Viewer">("Owner");
  const [socketId, setSocketId] = useState<string>("");
  const [activeCollaborators, setActiveCollaborators] = useState<any[]>([]);
  const [collabComments, setCollabComments] = useState<any[]>([]);
  const [collabRevisions, setCollabRevisions] = useState<any[]>([]);
  const [liveSyncedText, setLiveSyncedText] = useState<string>("");
  const [commentText, setCommentText] = useState<string>("");
  const [selectedParagraphIndex, setSelectedParagraphIndex] = useState<number | null>(null);
  const [revisionSnapshotSummary, setRevisionSnapshotSummary] = useState<string>("");
  const [activeTabSidePane, setActiveTabSidePane] = useState<"comments" | "revisions" | "users">("comments");
  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [collaboratorNotifications, setCollaboratorNotifications] = useState<any[]>([]);
  const [simulatedSockets, setSimulatedSockets] = useState<any[]>([]);

  const addCollabNotification = (text: string) => {
    const notifyId = Math.random().toString(36).substring(2, 9);
    setCollaboratorNotifications(prev => [...prev.slice(-4), { id: notifyId, text }]);
    setTimeout(() => {
      setCollaboratorNotifications(prev => prev.filter(n => n.id !== notifyId));
    }, 4500);
  };

  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!collabMode) return;

    localStorage.setItem("novelforge_collab_username", collabUsername);

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}`;
    
    console.log("Connecting real-time socket:", wsUrl);
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      setSocketConnected(true);
      // Join the chapter room on the backend
      ws.send(JSON.stringify({
        type: "join",
        chapterNum: activeChapterNum,
        username: collabUsername,
        color: collabColor,
        permission: collabUserRole,
        defaultText: chaptersContent[activeChapterNum] || ""
      }));
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        switch (message.type) {
          case "init_state": {
            if (message.chapterNum === activeChapterNum) {
              setSocketId(message.socketId);
              setLiveSyncedText(message.text || "");
              setCollabComments(message.comments || []);
              setCollabRevisions(message.revisions || []);
              setActiveCollaborators(message.collaborators || []);
              
              // Authoritative sync
              setChaptersContent(prev => ({
                ...prev,
                [message.chapterNum]: message.text || ""
              }));

              const meOnServer = message.collaborators.find((c: any) => c.username === collabUsername);
              if (meOnServer) {
                setCollabUserRole(meOnServer.permission);
              }
            }
            break;
          }

          case "text_sync": {
            if (message.chapterNum === activeChapterNum) {
              setLiveSyncedText(message.text);
              setChaptersContent(prev => ({
                ...prev,
                [activeChapterNum]: message.text
              }));
              addCollabNotification(`✏️ ${message.editedBy} refined the active draft text.`);
            }
            break;
          }

          case "presence": {
            if (message.chapterNum === activeChapterNum) {
              setActiveCollaborators(message.collaborators || []);
              const meOnServer = message.collaborators.find((c: any) => c.username === collabUsername);
              if (meOnServer) {
                setCollabUserRole(meOnServer.permission);
              }
            }
            break;
          }

          case "comments_sync": {
            if (message.chapterNum === activeChapterNum) {
              setCollabComments(message.comments || []);
              addCollabNotification(`💬 Comments thread updated.`);
            }
            break;
          }

          case "revisions_sync": {
            if (message.chapterNum === activeChapterNum) {
              setCollabRevisions(message.revisions || []);
              addCollabNotification(`🕒 Safe revisions snapshots synchronised.`);
            }
            break;
          }

          case "error": {
            addCollabNotification(`⚠️ ${message.message}`);
            break;
          }
        }
      } catch (err) {
        console.error("WS notification parse error:", err);
      }
    };

    ws.onclose = () => {
      setSocketConnected(false);
    };

    return () => {
      ws.close();
    };
  }, [activeChapterNum, collabUsername, collabColor, collabMode]);

  // Clean-up any simulated co-writers sockets on unmount
  useEffect(() => {
    return () => {
      simulatedSockets.forEach(s => {
        if (s.readyState === WebSocket.OPEN || s.readyState === WebSocket.CONNECTING) {
          s.close();
        }
      });
    };
  }, [simulatedSockets]);

  const handleLocalTextChange = (updatedText: string) => {
    setLiveSyncedText(updatedText);
    setChaptersContent(prev => ({
      ...prev,
      [activeChapterNum]: updatedText
    }));

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "edit_text",
        chapterNum: activeChapterNum,
        text: updatedText,
        username: collabUsername
      }));
    }
  };

  const handleCreateManualRevision = (summaryText: string) => {
    const msg = summaryText.trim() || `Author Checkpoint Snapshot`;
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "create_revision",
        chapterNum: activeChapterNum,
        text: chaptersContent[activeChapterNum] || liveSyncedText || "",
        editedBy: collabUsername,
        summary: msg
      }));
      setRevisionSnapshotSummary("");
      addCollabNotification(`Snapshot "${msg}" created!`);
    }
  };

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "add_comment",
        chapterNum: activeChapterNum,
        text: commentText.trim(),
        sectionIndex: selectedParagraphIndex !== null ? selectedParagraphIndex : undefined,
        authorName: collabUsername,
        authorColor: collabColor
      }));
      setCommentText("");
      setSelectedParagraphIndex(null);
    }
  };

  const handleResolveComment = (commentId: string) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "resolve_comment",
        chapterNum: activeChapterNum,
        commentId
      }));
    }
  };

  const handleUpdateUserPermission = (targetUsername: string, permission: "Owner" | "Editor" | "Viewer") => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "update_user_permission",
        chapterNum: activeChapterNum,
        targetUsername,
        permission
      }));
      addCollabNotification(`🛡️ Updated permission for user ${targetUsername} to ${permission}.`);
    }
  };

  const handleRestoreRevision = (rev: any) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "restore_revision",
        chapterNum: activeChapterNum,
        text: rev.text,
        editedBy: collabUsername,
        summary: `Restored to Snapshot: ${rev.summary}`
      }));
      setLiveSyncedText(rev.text);
      setChaptersContent(prev => ({
        ...prev,
        [activeChapterNum]: rev.text
      }));
      addCollabNotification(`🕒 Restored active manuscript draft to historic snapshot.`);
    }
  };

  const handleTriggerSimulatedCoWriter = () => {
    const names = ["Rohan (Co-Writer)", "Devika (Editor)", "Sneha (Critic)", "Karan (Co-Author)"];
    const colors = ["#ef4444", "#10b981", "#8b5cf6", "#ecc489"];
    
    const idx = Math.floor(Math.random() * names.length);
    const coName = names[idx];
    const coColor = colors[idx];

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}`;
    
    console.log("Simulating background WebSocket co-author:", coName);
    const simWs = new WebSocket(wsUrl);

    simWs.onopen = () => {
      simWs.send(JSON.stringify({
        type: "join",
        chapterNum: activeChapterNum,
        username: coName,
        color: coColor,
        permission: "Editor",
        defaultText: chaptersContent[activeChapterNum] || ""
      }));

      // Simulate comment
      setTimeout(() => {
        if (simWs.readyState === WebSocket.OPEN) {
          const sentences = [
            "We should describe the hum of the brass engines here to set a Steampunk vibe.",
            "Can we add deep psychological introspection between Dev and Clara here?",
            "Make sure the tactical escape rules of this heist are emphasized in this section.",
            "This pacing reads wonderfully! The slow-burn tension of Money Heist is perfect."
          ];
          const randomSentence = sentences[Math.floor(Math.random() * sentences.length)];
          
          simWs.send(JSON.stringify({
            type: "add_comment",
            chapterNum: activeChapterNum,
            text: `[Live Note] ${randomSentence}`,
            sectionIndex: Math.floor(Math.random() * 4),
            authorName: coName,
            authorColor: coColor
          }));
        }
      }, 3500);

      // Simulate light typing edit
      setTimeout(() => {
        if (simWs.readyState === WebSocket.OPEN) {
          let currentText = chaptersContent[activeChapterNum] || liveSyncedText || "";
          if (currentText) {
            const addedLine = `\n\n[Co-Write Addition] ${coName} added: "The ancient brass pendulum swung with slow, heavy ticks, each oscillation sealing their fate."`;
            simWs.send(JSON.stringify({
              type: "edit_text",
              chapterNum: activeChapterNum,
              text: currentText + addedLine,
              username: coName
            }));
          }
        }
      }, 7500);

      // Simulate exit
      setTimeout(() => {
        simWs.close();
      }, 15000);
    };

    setSimulatedSockets(prev => [...prev, simWs]);
  };

  // Elite Global AI Writer parameters
  const [writerStylePreset, setWriterStylePreset] = useState<string>("Masterclass Blend");
  const [dialectFlavor, setDialectFlavor] = useState<string>("Classic Literary Prose");
  const [chaosMeter, setChaosMeter] = useState<number>(0.85);
  const [activeTheme, setActiveTheme] = useState<string>("mystic-indigo");

  // Premium Presentation Controllers (Lovable & Replit Feel)
  const [writerSpeed, setWriterSpeed] = useState<"turbo" | "lightspeed">("turbo");
  const [sparkleSystem, setSparkleSystem] = useState<boolean>(true);
  const [activeHeaderGlow, setActiveHeaderGlow] = useState<boolean>(true);

  // Get active localization file
  const ui = useMemo(() => LOCALIZATION[lang], [lang]);

  // Dynamic design palette dictionary based on selected activeTheme
  const themeStyles = useMemo(() => {
    switch (activeTheme) {
      case "sakura-blossom":
        return {
          wrapperBg: "bg-[#0c0612]",
          headerBg: "bg-[#110619] border-pink-950/40",
          cardBg: "bg-[#110619]/90 border-pink-950/30",
          accentBg: "bg-pink-600 hover:bg-pink-500 border-pink-500/20 text-white shadow-pink-500/10",
          accentText: "text-pink-450 text-pink-400",
          accentBorder: "border-pink-950/60 focus:border-pink-500/50",
          badgeBg: "bg-pink-500/10 text-pink-400 border-pink-500/20",
          glowBorder: "border-pink-500/30",
          glowRing: "ring-pink-500/10",
          accentRaw: "pink-500",
          accentBtn: "bg-pink-600 border-pink-500 hover:bg-pink-500 shadow-pink-500/10"
        };
      case "cyber-ocean":
        return {
          wrapperBg: "bg-[#030811]",
          headerBg: "bg-[#040f1f] border-cyan-950/40",
          cardBg: "bg-[#040f1f]/90 border-cyan-950/30",
          accentBg: "bg-cyan-600 hover:bg-cyan-500 border-cyan-500/20 text-white shadow-cyan-500/10",
          accentText: "text-cyan-400",
          accentBorder: "border-cyan-950/60 focus:border-cyan-500/50",
          badgeBg: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
          glowBorder: "border-cyan-500/30",
          glowRing: "ring-cyan-500/10",
          accentRaw: "cyan-400",
          accentBtn: "bg-cyan-600 border-cyan-500 hover:bg-cyan-505 shadow-cyan-505/10"
        };
      default: // mystic-indigo (default)
        return {
          wrapperBg: "bg-[#060a16]",
          headerBg: "bg-[#080d1e] border-[#161a35]",
          cardBg: "bg-[#080d1e]/90 border-[#141830]",
          accentBg: "bg-indigo-600 hover:bg-indigo-500 border-indigo-505/20 text-white shadow-indigo-550/10",
          accentText: "text-indigo-400",
          accentBorder: "border-indigo-950/60 focus:border-indigo-500/50",
          badgeBg: "bg-indigo-500/10 text-indigo-400 border-indigo-505/20",
          glowBorder: "border-indigo-500/30",
          glowRing: "ring-indigo-500/15",
          accentRaw: "indigo-500",
          accentBtn: "bg-indigo-600 border-indigo-500 hover:bg-indigo-500 shadow-indigo-500/10"
        };
    }
  }, [activeTheme]);

  // Autosave references and hook triggers for 30 seconds interval
  const autoSaveRef = useRef({
    blueprint,
    chaptersContent,
    activeManuscriptId,
    ideaInput,
    selectedOptionId,
    chaptersCount,
    lang,
    options
  });

  useEffect(() => {
    autoSaveRef.current = {
      blueprint,
      chaptersContent,
      activeManuscriptId,
      ideaInput,
      selectedOptionId,
      chaptersCount,
      lang,
      options
    };
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const {
        blueprint: currentBlueprint,
        chaptersContent: currentChaptersContent,
        activeManuscriptId: currentActiveManuscriptId,
        ideaInput: currentIdeaInput,
        selectedOptionId: currentSelectedOptionId,
        chaptersCount: currentChaptersCount,
        lang: currentLang,
        options: currentOptions
      } = autoSaveRef.current;

      // Only auto-save if we have at least a story premise or blueprint loaded
      if (!currentIdeaInput.trim() && !currentBlueprint) return;

      setIsAutosaving(true);

      setSavedManuscripts(prev => {
        let updatedList = [...prev];
        const selected = currentOptions.find(o => o.id === currentSelectedOptionId);
        
        // If there is an active manuscript ID being worked on
        if (currentActiveManuscriptId) {
          const index = updatedList.findIndex(m => m.id === currentActiveManuscriptId);
          if (index !== -1) {
            updatedList[index] = {
              ...updatedList[index],
              premise: currentIdeaInput,
              selectedOption: selected || null,
              blueprint: currentBlueprint || updatedList[index].blueprint,
              chaptersCount: currentChaptersCount,
              chaptersContent: currentChaptersContent,
              language: currentLang,
              lastUpdated: new Date().toISOString()
            };
          } else {
            const newManuscript: GuidedManuscript = {
              id: currentActiveManuscriptId,
              premise: currentIdeaInput,
              selectedOption: selected || null,
              blueprint: currentBlueprint as StoryBlueprint,
              chaptersCount: currentChaptersCount,
              chaptersContent: currentChaptersContent,
              language: currentLang,
              lastUpdated: new Date().toISOString()
            };
            updatedList = [newManuscript, ...updatedList];
          }
        } else {
          // If no active manuscript ID exists, let's spin one up so we preserve workspace progress!
          const newId = "ms-" + Date.now();
          setActiveManuscriptId(newId);
          
          const newManuscript: GuidedManuscript = {
            id: newId,
            premise: currentIdeaInput,
            selectedOption: selected || null,
            blueprint: currentBlueprint as StoryBlueprint,
            chaptersCount: currentChaptersCount,
            chaptersContent: currentChaptersContent,
            language: currentLang,
            lastUpdated: new Date().toISOString()
          };
          updatedList = [newManuscript, ...updatedList];
        }
        return updatedList;
      });

      setTimeout(() => {
        setIsAutosaving(false);
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastSavedTime(timeStr);
      }, 700);

    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, []);

  // Listen for Progressive Web App (PWA) beforeinstallprompt trigger event
  useEffect(() => {
    const handleBeforePrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handleBeforePrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforePrompt);
    };
  }, []);

  // Pre-fill ideaInput with the default chosen theme's idea if it starts empty
  useEffect(() => {
    if (!ideaInput) {
      const defaultTmpl = THEME_TEMPLATES.find(t => t.id === "mmorpg");
      if (defaultTmpl) {
        setIdeaInput(lang === "English" ? defaultTmpl.ideaEn : defaultTmpl.ideaHi);
      }
    }
  }, [lang]);

  // Fetch API client status to show beautiful indicators
  useEffect(() => {
    const checkConfig = async () => {
      try {
        const res = await fetch("/api/config");
        const data = await res.json();
        setHasApiKey(!!data.hasApiKey);
      } catch (e) {
        console.error("Failed to query configurations:", e);
      }
    };
    checkConfig();
  }, []);

  // Keyboard event listener for fullscreen reader mode
  useEffect(() => {
    if (!isChapterFullScreen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsChapterFullScreen(false);
      } else if (e.key === "ArrowRight") {
        if (activeChapterNum < chaptersCount) {
          setActiveChapterNum(prev => prev + 1);
        }
      } else if (e.key === "ArrowLeft") {
        if (activeChapterNum > 1) {
          setActiveChapterNum(prev => prev - 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isChapterFullScreen, activeChapterNum, chaptersCount]);

  // Sync volume selection when active chapter updates
  useEffect(() => {
    const calculatedVolume = Math.ceil(activeChapterNum / 21);
    if (calculatedVolume !== currentSelectedVolume) {
      setCurrentSelectedVolume(calculatedVolume);
    }
  }, [activeChapterNum, currentSelectedVolume]);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem("novelforge_guided_manuscripts", JSON.stringify(savedManuscripts));
  }, [savedManuscripts]);

  useEffect(() => {
    localStorage.setItem("novelforge_chapter_manga_panels", JSON.stringify(chapterMangaPanels));
  }, [chapterMangaPanels]);

  // Clear current workspace to create a fresh story
  const handleStartAgain = () => {
    setActiveStep(0);
    setIdeaInput("");
    setOptions([]);
    setSelectedOptionId("");
    setBlueprint(null);
    setChaptersContent({});
    setActiveChapterNum(1);
    setChapterPrompt("");
    setActiveManuscriptId(null);
    setErrorText("");
  };

  // Safe updater for World Building sub-entities in the persistent database
  const updateBlueprintWorldBuilding = (updater: (wb: WorldBuildingData) => WorldBuildingData) => {
    if (!blueprint) return;

    const currentWb: WorldBuildingData = blueprint.world_building || {
      locations: [],
      timeline: [],
      culture: [],
      artifacts: []
    };

    const newWb = updater(currentWb);
    const updatedBlueprint: StoryBlueprint = {
      ...blueprint,
      world_building: newWb
    };

    setBlueprint(updatedBlueprint);

    if (activeManuscriptId) {
      setSavedManuscripts(prev => prev.map(m => {
        if (m.id === activeManuscriptId) {
          return {
            ...m,
            blueprint: updatedBlueprint,
            lastUpdated: new Date().toISOString()
          };
        }
        return m;
      }));
    } else {
      const manuscriptId = "ms-" + Date.now();
      setActiveManuscriptId(manuscriptId);
      const selected = options.find(o => o.id === selectedOptionId);
      const newManuscript: GuidedManuscript = {
        id: manuscriptId,
        premise: ideaInput,
        selectedOption: selected || null,
        blueprint: updatedBlueprint,
        chaptersCount,
        chaptersContent,
        language: lang,
        lastUpdated: new Date().toISOString()
      };
      setSavedManuscripts(prev => [newManuscript, ...prev]);
    }
  };

  // Safe updater to associate generated / AI profile images with characters
  const updateCharacterAvatar = (characterId: string, avatarUrl: string) => {
    if (!blueprint) return;

    const updatedCharacters = blueprint.characters.map(char => {
      // Compare both string ID or index fallback safely
      if (char.id === characterId) {
        return { ...char, avatarUrl };
      }
      return char;
    });

    const updatedBlueprint: StoryBlueprint = {
      ...blueprint,
      characters: updatedCharacters
    };

    setBlueprint(updatedBlueprint);

    if (activeManuscriptId) {
      setSavedManuscripts(prev => prev.map(m => {
        if (m.id === activeManuscriptId) {
          return {
            ...m,
            blueprint: updatedBlueprint,
            lastUpdated: new Date().toISOString()
          };
        }
        return m;
      }));
    } else {
      const manuscriptId = "ms-" + Date.now();
      setActiveManuscriptId(manuscriptId);
      const selected = options.find(o => o.id === selectedOptionId);
      const newManuscript: GuidedManuscript = {
        id: manuscriptId,
        premise: ideaInput,
        selectedOption: selected || null,
        blueprint: updatedBlueprint,
        chaptersCount,
        chaptersContent,
        language: lang,
        lastUpdated: new Date().toISOString()
      };
      setSavedManuscripts(prev => [newManuscript, ...prev]);
    }
  };

  // Safe updater to change specific text fields (e.g. Tone, Personality) of characters
  const updateCharacterField = (characterId: string, field: keyof Character, value: string) => {
    if (!blueprint) return;

    const updatedCharacters = blueprint.characters.map(char => {
      if (char.id === characterId) {
        return { ...char, [field]: value };
      }
      return char;
    });

    const updatedBlueprint: StoryBlueprint = {
      ...blueprint,
      characters: updatedCharacters
    };

    setBlueprint(updatedBlueprint);

    if (activeManuscriptId) {
      setSavedManuscripts(prev => prev.map(m => {
        if (m.id === activeManuscriptId) {
          return {
            ...m,
            blueprint: updatedBlueprint,
            lastUpdated: new Date().toISOString()
          };
        }
        return m;
      }));
    } else {
      const manuscriptId = "ms-" + Date.now();
      setActiveManuscriptId(manuscriptId);
      const selected = options.find(o => o.id === selectedOptionId);
      const newManuscript: GuidedManuscript = {
        id: manuscriptId,
        premise: ideaInput,
        selectedOption: selected || null,
        blueprint: updatedBlueprint,
        chaptersCount,
        chaptersContent,
        language: lang,
        lastUpdated: new Date().toISOString()
      };
      setSavedManuscripts(prev => [newManuscript, ...prev]);
    }
  };

  // Select optimal voice based on character cast gender & system list
  const getTtsVoice = (gender: "male" | "female" | "narrator", language: "English" | "Hindi") => {
    if (typeof window === "undefined" || !window.speechSynthesis) return null;
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    
    // Check user chosen specific high-quality voices first
    if (gender === "narrator" && selectedNarratorVoiceName) {
      const v = voices.find(val => val.name === selectedNarratorVoiceName);
      if (v) return v;
    }
    if (gender === "female" && selectedFemaleVoiceName) {
      const v = voices.find(val => val.name === selectedFemaleVoiceName);
      if (v) return v;
    }
    if (gender === "male" && selectedMaleVoiceName) {
      const v = voices.find(val => val.name === selectedMaleVoiceName);
      if (v) return v;
    }

    const isHindi = language === "Hindi";
    const langCode = isHindi ? "hi" : "en";

    // Filter by language first
    let langVoices = voices.filter(v => v.lang.startsWith(langCode) || v.lang.toLowerCase().includes(langCode));
    if (langVoices.length === 0) {
      langVoices = voices; // fallback
    }

    if (gender === "narrator") {
      // Narrator defaults to first matching clear language voice
      return langVoices[0] || null;
    }

    // Custom gender characteristics names
    const femaleKeywords = ["female", "zira", "hazel", "susan", "heera", "kalpana", "premium female", "google uk english female", "sangeeta", "priya"];
    const maleKeywords = ["male", "david", "george", "ravi", "madan", "premium male", "google uk english male", "harsh", "hemant"];

    if (gender === "female") {
      const femaleChoice = langVoices.find(v => {
        const name = v.name.toLowerCase();
        return femaleKeywords.some(kw => name.includes(kw));
      });
      return femaleChoice || langVoices[0] || null;
    } else {
      const maleChoice = langVoices.find(v => {
        const name = v.name.toLowerCase();
        return maleKeywords.some(kw => name.includes(kw));
      });
      return maleChoice || langVoices[1] || langVoices[0] || null;
    }
  };

  // Prevent background narration spill on page/chapter changes
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setAudioNarrationActive(false);
      setCurrentNarratingParaIdx(-1);
    }
  }, [activeChapterNum, activeManuscriptId]);

  // Master controller to begin or pause storytelling recitation
  const handleToggleNarrator = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      alert(lang === "English" ? "Speech synthesis is not supported on this device/browser." : "इस डिवाइस/ब्राउज़र में कहानी वाचन समर्थित नहीं है।");
      return;
    }

    const synth = window.speechSynthesis;

    if (audioNarrationActive) {
      synth.cancel();
      setAudioNarrationActive(false);
      setCurrentNarratingParaIdx(-1);
      setNarratorCurrentSpeaking("Narrator");
    } else {
      const text = chaptersContent[activeChapterNum];
      if (!text) {
        alert(lang === "English" ? "Configure and generate this chapter first!" : "कृपया पहले इस अध्याय का लेखन पूर्ण करें!");
        return;
      }

      const paragraphs = text.split("\n\n").filter(p => p.trim().length > 0);
      if (paragraphs.length === 0) return;

      setAudioNarrationActive(true);
      playNarratorSegment(paragraphs, 0);
    }
  };

  // Recursive sequential speech queue
  const playNarratorSegment = (paragraphs: string[], index: number) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;

    if (index >= paragraphs.length) {
      setAudioNarrationActive(false);
      setCurrentNarratingParaIdx(-1);
      setNarratorCurrentSpeaking("Narrator");
      return;
    }

    setCurrentNarratingParaIdx(index);
    const paraText = paragraphs[index];

    // Detect actor cast in current line paragraph
    let speakerName = lang === "English" ? "Narrator" : "कथावाचक (Narrator)";
    let speakerGender: "male" | "female" | "narrator" = "narrator";

    if (blueprint?.characters) {
      for (const char of blueprint.characters) {
        const matchesName = paraText.toLowerCase().includes(`${char.name.toLowerCase()}:`) ||
          paraText.toLowerCase().includes(`${char.name.toLowerCase()} :`) ||
          ((paraText.includes('"') || paraText.includes('“') || paraText.includes('\'')) && paraText.toLowerCase().includes(char.name.toLowerCase()));
        
        if (matchesName) {
          speakerName = char.name;
          speakerGender = (char.gender === "female" ? "female" : "male");
          break;
        }
      }
    }

    setNarratorCurrentSpeaking(speakerName);
    synth.cancel(); // Clears any queue

    const cleanText = paraText.replace(/[*#_\[\]]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Choose voice actor
    const voice = getTtsVoice(speakerGender, lang);
    if (voice) {
      utterance.voice = voice;
    }
    
    utterance.rate = narrationRate;
    utterance.pitch = speakerGender === "female" ? (narrationPitch * 1.15) : narrationPitch;

    utterance.onend = () => {
      // 600ms dramatic pause before reciting next scene paragraph
      setTimeout(() => {
        playNarratorSegment(paragraphs, index + 1);
      }, 600);
    };

    utterance.onerror = (err) => {
      console.warn("Speech Synthesis warning:", err);
      // Fallback transition on interrupted queue
      if (err.error !== "interrupted") {
        playNarratorSegment(paragraphs, index + 1);
      }
    };

    synth.speak(utterance);
  };

  // Generate or manually create an emotionally rich side character
  const handleGenerateSideCharacter = async (isManual: boolean = false) => {
    if (!blueprint) return;
    
    let newChar: Character;
    
    if (isManual) {
      if (!sideCharName.trim()) return;
      newChar = {
        id: "char-sc-" + Date.now(),
        name: sideCharName.trim(),
        role: sideCharRole || "Side Character",
        description: lang === "English" 
          ? "A custom supporting individual with their own intricate goals." 
          : "एक सहायक पात्र जिसके स्वयं के कुछ अनूठे उद्देश्य और रहस्य हैं।",
        personality: lang === "English" ? "Indifferent yet observant." : "उदासीन किन्तु गहरी समझ से युक्त व्यक्ति।",
        backstory: lang === "English" ? "A local seeker of truths." : "सत्य की खोज में निरत एक स्थानीय नागरिक।",
        tone: lang === "English" ? "Speaks concisely." : "संक्षिप्त वाक्यों में बात करता है।"
      };
    } else {
      setIsGeneratingSideChar(true);
      setErrorText("");
      try {
        const response = await fetch("/api/wizard/side-character", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            worldName: blueprint.world.name,
            genre: options[0]?.genre || "Fantasy/Sci-Fi",
            tone: options[0]?.tone || "Melancholic",
            prompt: sideCharPrompt,
            language: lang
          })
        });
        const data = await response.json();
        if (data.success && data.character) {
          newChar = {
            ...data.character
          };
        } else {
          setErrorText(data.error || "Failed to generate AI side character.");
          setIsGeneratingSideChar(false);
          return;
        }
      } catch (err: any) {
        console.error("Side character generation error:", err);
        setErrorText("Connection error generating side character.");
        setIsGeneratingSideChar(false);
        return;
      }
    }
    
    // Append the newly created supporting character, maintaining list safety
    const updatedCharacters = [...blueprint.characters, newChar];
    const updatedBlueprint: StoryBlueprint = {
      ...blueprint,
      characters: updatedCharacters
    };
    
    setBlueprint(updatedBlueprint);
    
    // Save manuscript updates
    if (activeManuscriptId) {
      setSavedManuscripts(prev => prev.map(m => {
        if (m.id === activeManuscriptId) {
          return {
            ...m,
            blueprint: updatedBlueprint,
            lastUpdated: new Date().toISOString()
          };
        }
        return m;
      }));
    } else {
      const manuscriptId = "ms-" + Date.now();
      setActiveManuscriptId(manuscriptId);
      const selected = options.find(o => o.id === selectedOptionId);
      const newManuscript: GuidedManuscript = {
        id: manuscriptId,
        premise: ideaInput,
        selectedOption: selected || null,
        blueprint: updatedBlueprint,
        chaptersCount,
        chaptersContent,
        language: lang,
        lastUpdated: new Date().toISOString()
      };
      setSavedManuscripts(prev => [newManuscript, ...prev]);
    }
    
    // Clear inputs
    setSideCharName("");
    setSideCharPrompt("");
    setIsGeneratingSideChar(false);
  };

  // Generate a customized 5-beat storyboard sequence using masterclass styles
  const handleGenerateMasterclassStoryboard = async () => {
    if (!blueprint) return;
    setIsSynthesizingStoryboard(true);
    setErrorText("");

    try {
      const selected = options.find(o => o.id === selectedOptionId);
      const res = await fetch("/api/wizard/masterclass-storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: selected ? selected.title : blueprint.world.name,
          genre: selected ? selected.genre : "",
          tone: selected ? selected.tone : "",
          theme: selected ? selected.theme : "",
          logline: selected ? selected.logline : "",
          worldDescription: selected ? selected.worldDescription : "",
          characters: blueprint.characters,
          world: blueprint.world,
          language: lang
        })
      });
      const data = await res.json();
      if (data.success && data.storyArcs) {
        const updatedBlueprint: StoryBlueprint = {
          ...blueprint,
          storyArcs: data.storyArcs
        };
        setBlueprint(updatedBlueprint);

        if (activeManuscriptId) {
          setSavedManuscripts(prev => prev.map(m => {
            if (m.id === activeManuscriptId) {
              return {
                ...m,
                blueprint: updatedBlueprint,
                lastUpdated: new Date().toISOString()
              };
            }
            return m;
          }));
        } else {
          const manuscriptId = "ms-" + Date.now();
          setActiveManuscriptId(manuscriptId);
          const newManuscript: GuidedManuscript = {
            id: manuscriptId,
            premise: ideaInput,
            selectedOption: selected || null,
            blueprint: updatedBlueprint,
            chaptersCount,
            chaptersContent,
            language: lang,
            lastUpdated: new Date().toISOString()
          };
          setSavedManuscripts(prev => [newManuscript, ...prev]);
        }
      } else {
        setErrorText(data.error || "Failed to generate masterclass storyboard.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorText("Connection error generating masterclass storyboard.");
    } finally {
      setIsSynthesizingStoryboard(false);
    }
  };

  // Pre-load a saved manuscript from the history tab
  const loadManuscript = (ms: GuidedManuscript) => {
    setActiveManuscriptId(ms.id);
    setIdeaInput(ms.premise);
    setLang(ms.language);
    setChaptersCount(ms.chaptersCount);
    
    if (ms.selectedOption) {
      setOptions([ms.selectedOption]);
      setSelectedOptionId(ms.selectedOption.id);
    } else {
      setOptions([]);
      setSelectedOptionId("");
    }
    
    setBlueprint(ms.blueprint);
    setChaptersContent(ms.chaptersContent);
    setActiveChapterNum(1);
    
    // Determine step based on completeness
    if (ms.chaptersContent[1]) {
      setActiveStep(3);
    } else if (ms.blueprint) {
      setActiveStep(2);
    } else if (ms.selectedOption) {
      setActiveStep(1);
    } else {
      setActiveStep(0);
    }
    setErrorText("");
  };

  // Delete a saved manuscript
  const deleteManuscript = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(ui.deleteConfirmation)) {
      const filtered = savedManuscripts.filter(m => m.id !== id);
      setSavedManuscripts(filtered);
      if (activeManuscriptId === id) {
        handleStartAgain();
      }
    }
  };

  // Explicit Manual Save option for the user
  const handleManualSave = () => {
    setIsAutosaving(true);
    setSavedManuscripts(prev => {
      let updatedList = [...prev];
      const selected = options.find(o => o.id === selectedOptionId);
      const targetId = activeManuscriptId || "ms-" + Date.now();
      if (!activeManuscriptId) {
        setActiveManuscriptId(targetId);
      }
      const index = updatedList.findIndex(m => m.id === targetId);
      const newManuscript: GuidedManuscript = {
        id: targetId,
        premise: ideaInput || "My Story Premise",
        selectedOption: selected || null,
        blueprint: blueprint as StoryBlueprint,
        chaptersCount,
        chaptersContent,
        language: lang,
        lastUpdated: new Date().toISOString()
      };
      if (index !== -1) {
        updatedList[index] = newManuscript;
      } else {
        updatedList = [newManuscript, ...updatedList];
      }
      return updatedList;
    });

    setTimeout(() => {
      setIsAutosaving(false);
      const now = new Date();
      setLastSavedTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 550);
  };

  // Support for Lovable AI Companion Aki-kun inspirations
  const handleInspirationFromCompanion = (sparkText: string) => {
    if (activeStep < 3) {
      setIdeaInput(prev => {
        const clean = prev.trim();
        if (!clean) return sparkText;
        return clean + "\n\n" + (lang === "English" ? `[Manga Idea Hint]: ${sparkText}` : `[मंगा विचार सुझाव]: ${sparkText}`);
      });
    } else {
      setChapterPrompt(prev => {
        const clean = prev.trim();
        if (!clean) return sparkText;
        return clean + " & " + sparkText;
      });
    }
  };

  // Trigger step 1 -> Consult Gemini to generate 3 creative layout options
  const handleGenerateOptions = async () => {
    if (!ideaInput.trim()) {
      setErrorText(ui.promptError);
      return;
    }
    setErrorText("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/wizard/ideate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea: ideaInput, language: lang })
      });
      const data = await response.json();
      if (data.success) {
        setOptions(data.options);
        if (data.options.length > 0) {
          setSelectedOptionId(data.options[0].id);
        }
        setActiveStep(1);
      } else {
        setErrorText(data.error || "Generation error. Please retry.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorText("API Error. Connection failed.");
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger step 2 -> Pick selected option and generate beautiful lore + character codex folder blueprints
  const handleGenerateBlueprint = async () => {
    const selected = options.find(o => o.id === selectedOptionId);
    if (!selected) return;

    setIsLoading(true);
    setErrorText("");

    try {
      const response = await fetch("/api/wizard/blueprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: selected.title,
          genre: selected.genre,
          tone: selected.tone,
          logline: selected.logline,
          worldDescription: selected.worldDescription,
          theme: selected.theme,
          language: lang
        })
      });
      
      const data = await response.json();
      if (data.success) {
        // Creatively seed initial custom World Building items based on the genre & concept
        const isHindi = lang === "Hindi";
        const initialLocations: LocationItem[] = [
          {
            id: "loc-1",
            name: selected.genre.includes("Fantasy") 
              ? (isHindi ? "देवगढ़ दुर्ग (Aethelgard)" : "Aethelgard Citadel") 
              : (isHindi ? "निचला सेक्टर 7 (Low Sector 7)" : "The Low-Quarters Sector 7"),
            description: selected.genre.includes("Fantasy")
              ? (isHindi ? "सूर्य राजाओं का भव्य संगमरमर सिंहासन शहर, जो गरीब जातियों के लिए बंद है।" : "The high marble throne city of the Sun Kings, sealed from the poor undercastes.")
              : (isHindi ? "एक बारिश से भीगा हुआ नियॉन औद्योगिक क्षेत्र जहां साइबरनेटिक्स और अवैध तकनीक का व्यापार होता है।" : "A rain-slicked neon industrial district where cybernetics and illicit tech are traded."),
            climate: isHindi ? "हमेशा कोहरे और पीतल जैसे बादलों से घिरा हुआ" : "Misty, perpetual overcast with a golden bronze sky tint.",
            sensory: isHindi ? "तांबे की तीखी गंध, गर्म तेल और धुंध" : "Scent of pressurized hydraulic grease, damp copper sheeting, and ozone.",
            faction: isHindi ? "केंद्रीय परिषद (Assembly Council)" : "The Assembly Council"
          }
        ];

        const initialTimeline: TimelineEvent[] = [
          {
            id: "time-1",
            year: isHindi ? "धूल युग, वर्ष 42" : "Era of Dust, Year 42",
            event: isHindi ? "स्मृति कर स्थापना" : "The Grand Tithe Inception",
            figures: isHindi ? "महाधिपति अर्कस और रक्षक सेना" : "Magister Kaelen & The First Watchers",
            description: isHindi
              ? "वह ऐतिहासिक समझौता जिसके तहत नागरिकों को अपनी यादों का हिस्सा केंद्रीय मशीन को सौंपने पर मजबूर किया गया।"
              : "The official extraction laws were signed, forcing lower-tier workers to offer key memories to power the city."
          }
        ];

        const initialCulture: CulturalDetail[] = [
          {
            id: "cult-1",
            tradition: isHindi ? "मौन संवाद (Sovereign Whisper)" : "The Sovereign Whisper",
            dialect: isHindi ? "उच्च अलोरिया भाषा और गलियों की बोली" : "High Alorian & Street Argot",
            customs: isHindi
              ? "नागरिक बाहरी सार्वजनिक स्थानों पर सुरक्षा सेंसर से बचने के लिए वास्तविक नाम का उपयोग कभी नहीं करते।"
              : "Citizens never offer their real names in public to prevent memory capture by the Overseer's sensors."
          }
        ];

        const initialArtifacts: ArtifactItem[] = [
          {
            id: "art-1",
            name: isHindi ? "तांबे की प्रतिबंधित मंजूषा (Brass Capsule)" : "The Brass Relic-Capsule",
            description: isHindi
              ? "एक अवैध चुंबकीय नलिका जिसके अंदर एक मासूम बच्चे की आखिरी हंसी सुरक्षित है।"
              : "A forbidden acoustic storage tube containing Julian's sister's final laugh.",
            significance: isHindi
              ? "यह उन नागरिकों के मस्तिष्क में खोई यादों को पुनः जीवंत कर सकती है जिनकी स्मृतियां मिटा दी गई हैं।"
              : "Able to resonate memories back to patients who have been completely wiped.",
            owner: isHindi ? "देवव्रत" : "Julian Vance"
          }
        ];

        const enrichedBlueprint: StoryBlueprint = {
          ...data.blueprint,
          world_building: {
            locations: initialLocations,
            timeline: initialTimeline,
            culture: initialCulture,
            artifacts: initialArtifacts
          }
        };

        setBlueprint(enrichedBlueprint);
        
        // Generate stunning custom-styled seed Manga Panels based on actual characters generated
        const charsList = enrichedBlueprint.characters || [];
        const leadCharacter = charsList[0]?.name || (isHindi ? "नायक (Hero)" : "Protagonist");
        const secondaryCharacter = charsList[1]?.name || (isHindi ? "प्रतिद्वंद्वी" : "Rival");

        const curGenre = options.find(o => o.id === selectedOptionId)?.genre || "Manga Anime Comic";
        const curTone = options.find(o => o.id === selectedOptionId)?.tone || "Dramatic";
        const curWorld = enrichedBlueprint.world?.name || "mystic world";

        const seedPanels: MangaPanel[] = [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: `Epic wide-angle opening page showing the pristine skyline of the newly discovered realm. ${leadCharacter} stands over the precipice looking at the city lights. Detailed dark ink outlines with screentone textures.`,
            charName: leadCharacter,
            dialogueEn: "The digital seals of this world are starting to fade. I can sense the system glitching!",
            dialogueHi: "इस दुनिया की डिजिटल सीलें अब धुंधली पड़ रही हैं। प्रणाली में बड़ी गड़बड़ शुरू हो चुकी है!",
            onomatopoeia: isHindi ? "कड़ा कड़!" : "SHOOOOM!",
            soundColor: "text-rose-450",
            backgroundGradient: "from-sky-950/40 via-[#0d1527]/80 to-slate-950 border-sky-500/05",
            sketchStatus: "completed",
            renderedImage: `https://image.pollinations.ai/prompt/${encodeURIComponent(`premium high contrast manga panel epic splash, masterpiece anime illustration, character ${leadCharacter} stands on precipice overlooking high detailed ${curWorld} futuristic sky and city lights at night, screen tone structures, dramatic dark lighting, genre: ${curGenre}, tone: ${curTone}`)}?width=800&height=450&nologo=true&enhance=true`
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "closeUp",
            illustrationPrompt: `Intense close-up zoom-in on ${leadCharacter}'s eyes sparkling with mystic energy, gripping their special cosmic relic artifact. Dramatic heavy shadow styling.`,
            charName: leadCharacter,
            dialogueEn: "They thought they could lock down our souls inside this Elysium patch... Let me rewrite the codes!",
            dialogueHi: "उन्हें लगा कि वे हमारी आत्माओं को इस एलीसियम सर्वर के अंदर कैद कर देंगे... मुझे सोर्स कोड फिर से लिखने दो!",
            onomatopoeia: isHindi ? "सूं सूं!" : "WHOOSH!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20",
            sketchStatus: "completed",
            renderedImage: `https://image.pollinations.ai/prompt/${encodeURIComponent(`intense close-up manga panel on character ${leadCharacter} eyes sparkling with cosmic energy, holding highly detailed glowing relic artifact, heavy ink contours, dark shadows, cell shaded anime, masterpiece, genre: ${curGenre}, tone: ${curTone}`)}?width=800&height=450&nologo=true&enhance=true`
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "twoGrid",
            illustrationPrompt: `Dramatically split frame. On one side, ${secondaryCharacter} steps out of the dark fog of the alley, raising an elemental staff with a mysterious smirk. Duo-shading panels.`,
            charName: secondaryCharacter,
            dialogueEn: "Do you really believe you can hack the divine cosmic update before eternity deletion, coder?",
            dialogueHi: "क्या तुम्हें सच में लगता है कि तुम महाविलय से पहले ईश्वरीय ब्रह्माण्ड कोड को हैक कर पाओगे, कोडर?",
            onomatopoeia: isHindi ? "धम!" : "CLANG!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-purple-950/40 via-[#120722]/85 to-slate-950 border-purple-500/20",
            sketchStatus: "completed",
            renderedImage: `https://image.pollinations.ai/prompt/${encodeURIComponent(`split screen anime manga panel showing character ${secondaryCharacter} stepping out of dark fog alleyways raising glowing staff with mystery smirk, duo-shading screen tones, masterpiece anime illustration, genre: ${curGenre}, tone: ${curTone}`)}?width=800&height=450&nologo=true&enhance=true`
          }
        ];
        
        const panelsSource = Array.isArray(enrichedBlueprint.mangaPanels)
          ? enrichedBlueprint.mangaPanels
          : Array.isArray(data.blueprint?.mangaPanels)
          ? data.blueprint.mangaPanels
          : seedPanels;

        const parsedMangaPanels: MangaPanel[] = panelsSource.map((p: any) => ({
          ...p,
          sketchStatus: p.sketchStatus || "completed"
        }));

        setMangaPanels(parsedMangaPanels);
        setSelectedPanelId(parsedMangaPanels[0]?.id || "manga-p1");
        setActiveStep(2);
        setStep3Tab("world"); // Reset section folders
      } else {
        setErrorText(data.error || "Blueprint synthesis error.");
      }
    } catch (err: any) {
      console.error("Blueprint synthesis error:", err);
      setErrorText(`API Error synthesizing storybook folder details: ${err.message || String(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger step 3 -> Finish plot framework and go to writing room
  const handleProceedToChapters = () => {
    setActiveStep(3);
    setActiveChapterNum(1);
    setChapterPrompt("");
  };

  const handleAIAutoDraftManga = async () => {
    if (!blueprint) {
      alert(lang === "English" ? "Please generate a story blueprint first!" : "कृपया पहले एक कहानी का खाका (blueprint) बनाएं!");
      return;
    }
    
    setIsGeneratingManga(true);
    setMangaDrawingProgress("aligning");
    
    try {
      const isHindi = lang === "Hindi";
      const response = await fetch("/api/wizard/manga-panels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: blueprint.title || "My Story",
          genre: blueprint.genre || "Sci-fi",
          tone: blueprint.tone || "Exciting",
          characters: blueprint.characters || [],
          world: blueprint.world || {},
          storyArcs: blueprint.storyArcs || [],
          language: lang
        })
      });
      
      const data = await response.json();
      if (data.success && data.mangaPanels) {
        setMangaDrawingProgress("lines");
        await new Promise(r => setTimeout(r, 600));
        setMangaDrawingProgress("screentone");
        await new Promise(r => setTimeout(r, 600));
        setMangaDrawingProgress("done");
        
        const mapped = data.mangaPanels.map((p: any) => ({
          ...p,
          sketchStatus: "completed"
        }));
        setMangaPanels(mapped);
        if (mapped.length > 0) {
          setSelectedPanelId(mapped[0].id);
        }
      } else {
        alert(data.error || "Failed to generate manga panels.");
      }
    } catch (err) {
      console.error(err);
      alert("Error calling manga panels API.");
    } finally {
      setIsGeneratingManga(false);
      setTimeout(() => setMangaDrawingProgress(""), 2200);
    }
  };

  // Generate specific chapter in Step 4
  const handleWriteChapter = async (targetChNum: number) => {
    setIsLoading(true);
    setErrorText("");
    const selected = options.find(o => o.id === selectedOptionId);
    const title = selected ? selected.title : "The Obsidian Vault";

    try {
      const response = await fetch("/api/wizard/chapter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blueprint,
          chapterNum: targetChNum,
          totalChapters: chaptersCount,
          title,
          customGuidance: chapterPrompt,
          language: lang,
          stylePreset: writerStylePreset,
          chaosMeter: chaosMeter,
          dialectFlavor: dialectFlavor
        })
      });

      const data = await response.json();
      if (data.success) {
        const updatedChapters = { ...chaptersContent, [targetChNum]: data.chapterText };
        setChaptersContent(updatedChapters);
        setChapterPrompt("");

        // Actively save or update manuscript in history
        const manuscriptId = activeManuscriptId || "ms-" + Date.now();
        const existingIndex = savedManuscripts.findIndex(m => m.id === manuscriptId);

        const newManuscript: GuidedManuscript = {
          id: manuscriptId,
          premise: ideaInput,
          selectedOption: selected || null,
          blueprint,
          chaptersCount,
          chaptersContent: updatedChapters,
          language: lang,
          lastUpdated: new Date().toISOString()
        };

        if (existingIndex !== -1) {
          const updated = [...savedManuscripts];
          updated[existingIndex] = newManuscript;
          setSavedManuscripts(updated);
        } else {
          setSavedManuscripts([newManuscript, ...savedManuscripts]);
          setActiveManuscriptId(manuscriptId);
        }
      } else {
        setErrorText(data.error || "Chapter drafting returned an empty result.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorText("API Error producing high-quality chapter draft.");
    } finally {
      setIsLoading(false);
    }
  };

  // AI Literary Masterclass Workshop Refinement handler
  const handleRefineText = async () => {
    if (!workshopDraftInput.trim()) return;
    setIsRefiningText(true);
    setWorkshopResult("");
    setWorkshopFeedback("");
    try {
      const response = await fetch("/api/workshop/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: workshopDraftInput,
          mode: workshopMode,
          stylePreset: writerStylePreset,
          language: lang
        })
      });
      const data = await response.json();
      if (data.success) {
        setWorkshopResult(data.polishedText);
        setWorkshopFeedback(data.feedback);
      } else {
        alert(data.error || "Failed to refine text.");
      }
    } catch (err) {
      console.error(err);
      alert("Error calling refine text API.");
    } finally {
      setIsRefiningText(false);
    }
  };

  // Chapter-wise Page-by-Page Colorful Manga panels draftsman
  const handleGenerateChapterManga = async () => {
    const activeText = chaptersContent[activeChapterNum];
    if (!activeText || !activeText.trim()) {
      alert(lang === "English" 
        ? "Please draft or write the chapter prose first before creating manga panels!" 
        : "कृपया मंगा फ़्रेम बनाने से पहले इस अध्याय को ड्राफ़्ट या लिखना सुनिश्चित करें!");
      return;
    }

    setIsGeneratingChapterManga(true);
    setChapterMangaProgressStep("aligning");

    try {
      const response = await fetch("/api/workshop/manga-storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterText: activeText,
          chapterNum: activeChapterNum,
          colorStyle: chapterMangaColorStyle,
          language: lang
        })
      });

      const data = await response.json();
      if (data.success && data.mangaPanels) {
        setChapterMangaProgressStep("drawing");
        await new Promise(r => setTimeout(r, 650));
        setChapterMangaProgressStep("coloring");
        await new Promise(r => setTimeout(r, 650));
        setChapterMangaProgressStep("done");
        await new Promise(r => setTimeout(r, 550));

        // Format and save
        const mapped: MangaPanel[] = data.mangaPanels.map((p: any) => ({
          ...p,
          sketchStatus: p.sketchStatus || "completed",
          // Construct live full-color pollinations URL using the illustrationPrompt & chosen aesthetic
          renderedImage: p.renderedImage || `https://image.pollinations.ai/prompt/${encodeURIComponent(p.illustrationPrompt)}?width=800&height=450&nologo=true&enhance=true`
        }));

        setChapterMangaPanels(prev => {
          const updated = { ...prev, [activeChapterNum]: mapped };
          return updated;
        });

        if (mapped.length > 0) {
          setSelectedChapterPanelId(mapped[0].id);
        }
      } else {
        alert(data.error || "Failed to synthesize chapter manga pages.");
      }
    } catch (err) {
      console.error("Manga studio synthesis error:", err);
      alert("An error occurred during colorful manga panels creation.");
    } finally {
      setIsGeneratingChapterManga(false);
      setChapterMangaProgressStep("");
    }
  };

  // Export current full book as Markdown
  const handleExportMarkdown = () => {
    const selected = options.find(o => o.id === selectedOptionId);
    const bookTitle = selected ? selected.title : "Manuscript";
    
    let md = `# ${bookTitle}\n\n`;
    md += `## Original Idea / Premise\n${ideaInput}\n\n`;
    
    if (selected) {
      md += `**Genre**: ${selected.genre}\n`;
      md += `**Tone**: ${selected.tone}\n`;
      md += `**Theme**: ${selected.theme}\n\n`;
      md += `### Official Logline\n${selected.logline}\n\n`;
    }

    if (blueprint) {
      md += `## World-Building Details\n`;
      md += `* **World Name**: ${blueprint.world.name}\n`;
      md += `* **Geography**: ${blueprint.world.geography}\n`;
      md += `* **Power System**: ${blueprint.world.powerSystem}\n`;
      md += `* **Atmosphere**: ${blueprint.world.atmosphere}\n\n`;

      md += `## Main Cast & Characters\n`;
      blueprint.characters.forEach((c) => {
        md += `### ${c.name} (${c.role})\n`;
        md += `* **Personality**: ${c.personality}\n`;
        md += `* **Biography**: ${c.description}\n`;
        md += `* **Backstory**: ${c.backstory}\n\n`;
      });

      md += `## Core Storyboard Timeline & Tension Curves\n`;
      blueprint.storyArcs.forEach((a) => {
        md += `### Beat: ${a.title} (Target Tension: ${a.tension}%)\n`;
        md += `* **Overview**: ${a.description}\n`;
        md += `* **Timeline Goal**: ${a.goal}\n`;
        md += `* **Emotional Path**: ${a.emotional_progression}\n\n`;
      });
    }

    md += `## Written Chapters\n\n`;
    for (let c = 1; c <= chaptersCount; c++) {
      md += `### Chapter ${c}\n\n`;
      if (chaptersContent[c]) {
        md += `${chaptersContent[c]}\n\n`;
      } else {
        md += `*Manuscript chapter not yet compiled in writing session.*\n\n`;
      }
    }

    // Trigger download
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${bookTitle.toLowerCase().replace(/\s+/g, "_")}_full_manuscript.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download action image from URL directly
  const handleDownloadMangaImage = async (imageUrl: string, charName: string) => {
    if (!imageUrl) return;
    
    // Copy link as background backup
    try {
      await navigator.clipboard.writeText(imageUrl);
    } catch (err) {}

    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const safeName = (charName || "manga_panel").toLowerCase().replace(/[^a-z0-9]+/g, "_");
      link.setAttribute("download", `manga_studio_${safeName}_${Date.now()}.png`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Direct download failed, showing clipboard backup option", e);
      alert(lang === "English"
        ? `📥 Photo link copied to your clipboard!\n\nTo save the image easily:\n1. Open link in a new browser window: ${imageUrl}\n2. Right-click or press-and-hold to 'Save Image As'!`
        : `📥 चित्र का लिंक क्लिपबोर्ड पर रख दिया गया है!\n\nसहेजने के लिए सरल उपाय:\n1. नए ब्राउज़र विंडो में लिंक खोलें: ${imageUrl}\n2. तस्वीर पर उंगली दबाकर रखें या राइट-क्लिक करें और 'Save Image' का चयन करें!`
      );
      window.open(imageUrl, "_blank");
    }
  };

  // Generate the standalone reader HTML text template
  const generatePortableAppHtml = () => {
    const selected = options.find(o => o.id === selectedOptionId);
    const bookTitle = selected ? selected.title : "NovelForge Masterpiece Draft";
    const bookGenre = selected ? selected.genre : "Novel & Manga";
    
    // Build chapters data index to embed
    const chaptersData = Object.keys(chaptersContent).map(numStr => {
      const num = parseInt(numStr, 10);
      const proseContent = chaptersContent[num] || "";
      const panels = chapterMangaPanels[num] || [];
      return { num, proseContent, panels };
    }).sort((a, b) => a.num - b.num);

    const chaptersJson = JSON.stringify(chaptersData);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>\${bookTitle} — Premium Portable Reader App</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2 family=Inter:wght@400;500;600;750&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Inter', sans-serif;
    }
    .serif-font {
      font-family: 'Playfair Display', serif;
    }
    .mono-font {
      font-family: 'JetBrains Mono', monospace;
    }
    /* Elegant paper style */
    .theme-parchment {
      background-color: #fcf8f2;
      color: #2b2319;
    }
    .theme-sepia {
      background-color: #f4ecd8;
      color: #3b2f1e;
    }
    .theme-light {
      background-color: #ffffff;
      color: #1a1a1a;
    }
    .theme-dark {
      background-color: #0d0f1a;
      color: #e2e8f0;
    }
    
    /* Paper texture */
    .paper-texture {
      background-image: radial-gradient(#00000006 1px, transparent 0), radial-gradient(#00000006 1px, transparent 0);
      background-size: 16px 16px;
      background-position: 0 0, 8px 8px;
    }
    .theme-dark .paper-texture {
      background-image: radial-gradient(#ffffff03 1px, transparent 0), radial-gradient(#ffffff03 1px, transparent 0);
    }
    
    /* Scrollbar */
    ::-webkit-scrollbar {
      width: 6px;
    }
    ::-webkit-scrollbar-track {
      background: transparent;
    }
    ::-webkit-scrollbar-thumb {
      background: rgba(156, 163, 175, 0.3);
      border-radius: 9999px;
    }
    
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-fadeIn {
      animation: fadeIn 0.3s ease-out forwards;
    }
  </style>
</head>
<body class="theme-dark min-h-screen flex flex-col transition-colors duration-300">
  <!-- Top bar -->
  <header class="border-b border-gray-200/10 bg-black/40 backdrop-blur-md sticky top-0 z-50 py-3.5 px-6 flex items-center justify-between">
    <div class="flex items-center gap-3">
      <span class="text-2xl">🖋️</span>
      <div>
        <h1 class="text-base font-bold text-white tracking-tight">\${bookTitle}</h1>
        <p class="text-[10px] text-gray-400 uppercase tracking-widest font-mono">\${bookGenre} — Standalone Reader Offline App</p>
      </div>
    </div>
    
    <!-- Controls -->
    <div class="flex items-center gap-3">
      <!-- Theme swappers -->
      <div class="flex items-center gap-1.5 bg-black/30 p-1 rounded-lg border border-gray-800/40">
        <button onclick="setTheme('parchment')" class="w-4 h-4 rounded-full bg-[#fcf8f2] border border-stone-300" title="Parchment"></button>
        <button onclick="setTheme('sepia')" class="w-4 h-4 rounded-full bg-[#f4ecd8] border border-amber-800/20" title="Sepia"></button>
        <button onclick="setTheme('light')" class="w-4 h-4 rounded-full bg-white border border-gray-300" title="Light"></button>
        <button onclick="setTheme('dark')" class="w-4 h-4 rounded-full bg-[#0d0f1a] border border-gray-800" title="Dark"></button>
      </div>
      
      <!-- Text Size controls -->
      <div class="flex items-center bg-black/30 text-xs text-gray-400 p-0.5 rounded-lg border border-gray-800/40">
        <button onclick="adjustFontSize(-2)" class="px-2 py-1 font-mono hover:text-white hover:bg-white/5 rounded">-A</button>
        <button onclick="adjustFontSize(2)" class="px-2 py-1 font-mono hover:text-white hover:bg-white/5 rounded">+A</button>
      </div>

      <!-- Soundtrack -->
      <button id="soundBtn" onclick="toggleAtmosphere()" class="bg-indigo-650/10 hover:bg-indigo-600/20 border border-indigo-500/20 text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-bold font-sans flex items-center gap-1.5 transition-all">
        🌧️ Sound: OFF
      </button>
    </div>
  </header>

  <!-- Main container -->
  <div class="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row relative">
    
    <!-- Sidebar navigation -->
    <aside class="w-full md:w-64 border-r border-gray-800/10 bg-black/10 shrink-0 p-4">
      <div class="sticky top-20 flex flex-col gap-3">
        <span class="text-[10px] font-mono tracking-wider text-gray-400 uppercase font-bold">📑 Chapters List</span>
        <div id="chaptersList" class="flex flex-col gap-1 max-h-[300px] md:max-h-[70vh] overflow-y-auto pr-1">
          <!-- Chapters appended dynamically -->
        </div>
      </div>
    </aside>

    <!-- Main novel display -->
    <main class="flex-1 p-6 md:p-10 flex flex-col gap-6 paper-texture">
      <!-- Mode selectors -->
      <div class="flex items-center gap-2 border-b border-gray-300/10 pb-4">
        <button id="modeProse" onclick="setViewMode('prose')" class="px-4 py-2 text-xs font-bold rounded-lg border bg-white/5 text-indigo-400 border-indigo-500/20 shadow flex items-center gap-1.5">
          📜 Novel Prose Text
        </button>
        <button id="modeManga" onclick="setViewMode('manga')" class="px-4 py-2 text-xs font-bold rounded-lg border border-transparent text-gray-400 hover:text-white flex items-center gap-1.5">
          🎨 Storyboard Comics
        </button>
      </div>

      <!-- Active Chapter Header decoration -->
      <div id="readingHeader" class="mb-4">
        <span id="activeChapterNumBadge" class="text-[10px] bg-indigo-500/10 text-indigo-400 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono font-bold font-sans">Chapter 1</span>
        <h2 id="activeChapterTitle" class="text-3xl font-bold serif-font text-white mt-2 mb-1">Chapter 1</h2>
        <div class="h-0.5 w-16 bg-gradient-to-r from-indigo-500 to-pink-500 rounded mt-3"></div>
      </div>

      <!-- Content Views -->
      <div id="contentViewContainer" class="flex-1 max-w-3xl">
        <!-- Novel text prose view -->
        <article id="proseView" class="serif-font text-lg leading-relaxed space-y-6 animate-fadeIn pb-12">
          <!-- Text content rendered here -->
        </article>

        <!-- Manga storyboard frames view -->
        <div id="mangaView" class="hidden flex flex-col gap-6 animate-fadeIn">
          <div id="mangaPanelsGrid" class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <!-- Panels appended dynamically -->
          </div>
        </div>
      </div>
    </main>
  </div>

  <!-- Footer block -->
  <footer class="border-t border-gray-200/10 bg-black/55 py-6 px-6 text-center text-xs text-gray-500 mt-auto">
    <p>© 2026 \${bookTitle} Standalone PORTABLE OFFLINE App. Powered by NovelForge Guided Studio.</p>
  </footer>

  <script>
    // Embedded JSON Draft data from workspace state
    const chapters = \${chaptersJson};
    let activeChapterIndex = 0;
    let currentTheme = 'dark';
    let currentFontSize = 18;
    let viewMode = 'prose';
    let audioCtx = null;
    let audioNode = null;

    function init() {
      renderChaptersList();
      if (chapters.length > 0) {
        selectChapter(0);
      } else {
        document.getElementById('proseView').innerHTML = '<p class="text-stone-400">Chapters are not yet drafted or written in writing session. Export from NovelForge to populate this portable app.</p>';
      }
    }

    function renderChaptersList() {
      const listEl = document.getElementById('chaptersList');
      listEl.innerHTML = '';
      chapters.forEach((ch, idx) => {
        const btn = document.createElement('button');
        btn.id = 'ch-btn-' + idx;
        btn.onclick = () => selectChapter(idx);
        btn.className = 'w-full text-left font-sans text-xs font-semibold py-2.5 px-3 rounded-lg transition-all border border-transparent ' + 
                        (idx === activeChapterIndex 
                          ? 'bg-indigo-600/10 border-indigo-550/20 text-indigo-400 font-bold' 
                          : 'text-gray-400 hover:bg-white/5 hover:text-white');
        btn.innerText = 'Chapter ' + ch.num;
        listEl.appendChild(btn);
      });
    }

    function selectChapter(idx) {
      // Update highlights
      document.getElementById('ch-btn-' + activeChapterIndex)?.classList.remove('bg-indigo-600/10', 'border-indigo-550/20', 'text-indigo-400', 'font-bold');
      document.getElementById('ch-btn-' + activeChapterIndex)?.classList.add('text-gray-400', 'hover:bg-white/5', 'hover:text-white');
      
      activeChapterIndex = idx;
      
      const activeBtn = document.getElementById('ch-btn-' + idx);
      if (activeBtn) {
        activeBtn.className = 'w-full text-left font-sans text-xs font-semibold py-2.5 px-3 rounded-lg transition-all border bg-indigo-600/10 border-indigo-550/20 text-indigo-400 font-bold';
      }

      const ch = chapters[idx];
      document.getElementById('activeChapterNumBadge').innerText = 'Chapter ' + ch.num;
      document.getElementById('activeChapterTitle').innerText = 'Chapter ' + ch.num;

      // Fill prose
      const proseEl = document.getElementById('proseView');
      if (ch.proseContent && ch.proseContent.trim()) {
        const paragraphs = ch.proseContent.split('\\\\n\\\\n').map(p => '<p class="leading-relaxed mb-6 hover:opacity-95 transition-opacity">' + p.replace(/\\\\n/g, '<br>') + '</p>').join('');
        proseEl.innerHTML = paragraphs;
      } else {
        proseEl.innerHTML = '<p class="text-stone-400 italic">No novel text compiled for this chapter yet.</p>';
      }

      // Fill manga
      const mangaGrid = document.getElementById('mangaPanelsGrid');
      mangaGrid.innerHTML = '';
      if (ch.panels && ch.panels.length > 0) {
        ch.panels.forEach(p => {
          const mainCol = document.createElement('div');
          mainCol.className = 'bg-stone-900 border-2 border-stone-950 rounded-xl overflow-hidden shadow-lg relative aspect-[16/9] flex flex-col justify-end p-4';
          
          if (p.renderedImage) {
            const img = document.createElement('img');
            img.src = p.renderedImage;
            img.className = 'absolute inset-0 w-full h-full object-cover opacity-85';
            img.referrerPolicy = 'no-referrer';
            mainCol.appendChild(img);
          }
          
          // Vignette
          const vig = document.createElement('div');
          vig.className = 'absolute inset-0 bg-gradient-to-t from-black via-black/20 to-black/30 z-0';
          mainCol.appendChild(vig);

          // Content Box
          const box = document.createElement('div');
          box.className = 'relative z-10 text-left';
          
          // Bubble badge
          const bubble = document.createElement('div');
          bubble.className = 'bg-white text-gray-950 border-2 border-gray-950 px-2.5 py-1.5 rounded-lg text-xs shadow-md font-sans leading-relaxed mb-1';
          bubble.innerHTML = '<strong class="text-pink-650 uppercase font-bold">' + p.charName + ' (' + p.emotion + ')</strong>: "' + (p.dialogueEn || p.dialogueHi || '') + '"';
          box.appendChild(bubble);

          // Onomatopoeia if exists
          if (p.onomatopoeia && p.onomatopoeia.trim()) {
            const ono = document.createElement('div');
            ono.className = 'absolute -top-24 right-2 font-mono text-xl md:text-2xl font-black text-yellow-500 tracking-wider rotate-[-125deg] transform scale-110 drop-shadow-[0_2px_4px_rgba(0,0,0,1)] uppercase animate-pulse';
            ono.innerText = p.onomatopoeia;
            box.appendChild(ono);
          }

          mainCol.appendChild(box);
          mangaGrid.appendChild(mainCol);
        });
      } else {
        mangaGrid.innerHTML = '<div class="col-span-2 text-center py-10 text-stone-400 italic font-sans text-xs">No colorful manga panel storyboards illustrated for this chapter yet.</div>';
      }
    }

    function setViewMode(mode) {
      viewMode = mode;
      const proseBtn = document.getElementById('modeProse');
      const mangaBtn = document.getElementById('modeManga');
      const proseV = document.getElementById('proseView');
      const mangaV = document.getElementById('mangaView');

      if (mode === 'prose') {
        proseBtn.className = 'px-4 py-2 text-xs font-bold rounded-lg border bg-white/5 text-indigo-400 border-indigo-500/20 shadow flex items-center gap-1.5';
        mangaBtn.className = 'px-4 py-2 text-xs font-bold rounded-lg border border-transparent text-gray-400 hover:text-white flex items-center gap-1.5';
        proseV.classList.remove('hidden');
        mangaV.classList.add('hidden');
      } else {
        mangaBtn.className = 'px-4 py-2 text-xs font-bold rounded-lg border bg-white/5 text-indigo-400 border-indigo-500/20 shadow flex items-center gap-1.5';
        proseBtn.className = 'px-4 py-2 text-xs font-bold rounded-lg border border-transparent text-gray-400 hover:text-white flex items-center gap-1.5';
        proseV.classList.add('hidden');
        mangaV.classList.remove('hidden');
      }
    }

    function setTheme(theme) {
      document.body.className = 'theme-' + theme + ' min-h-screen flex flex-col transition-colors duration-300';
    }

    function adjustFontSize(val) {
      currentFontSize = Math.max(12, Math.min(32, currentFontSize + val));
      document.getElementById('proseView').style.fontSize = currentFontSize + 'px';
    }

    function toggleAtmosphere() {
      const btn = document.getElementById('soundBtn');
      if (audioCtx) {
        audioCtx.close();
        audioCtx = null;
        btn.innerText = '🌧️ Sound: OFF';
        btn.className = 'bg-indigo-650/10 hover:bg-indigo-600/20 border border-indigo-500/20 text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-bold font-sans flex items-center gap-1.5 transition-all';
        return;
      }
      
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const bufferSize = 2 * audioCtx.sampleRate;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2.0 - 1.0;
        }
        
        const whiteNoise = audioCtx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;
        
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450, audioCtx.currentTime);
        
        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
        
        whiteNoise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        whiteNoise.start();
        btn.innerText = '🌧️ Rain Ambient: ON';
        btn.className = 'bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 px-3 py-1.5 rounded-lg text-xs font-bold font-sans flex items-center gap-1.5 transition-all animate-pulse';
      } catch (e) {
        console.error("Audio Web Synth failed:", e);
      }
    }

    window.onload = init;
  </script>
</body>
</html>`;
  };

  // Compile full story setup into a fully portable beautiful standalone HTML Reader & Storyboard app
  const handleDownloadPortableApp = () => {
    try {
      const selected = options.find(o => o.id === selectedOptionId);
      const bookTitle = selected ? selected.title : "NovelForge Masterpiece Draft";
      const offlineTemplate = generatePortableAppHtml();

      const blob = new Blob([offlineTemplate], { type: "text/html;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${bookTitle.toLowerCase().replace(/\s+/g, "_")}_standalone_app.html`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Direct download failed, copying to clipboard as fallback", err);
      handleCopyPortableAppCode();
    }
  };

  // Copy the entire standalone HTML reader app code directly to the user's clipboard
  const handleCopyPortableAppCode = () => {
    try {
      const offlineTemplate = generatePortableAppHtml();
      navigator.clipboard.writeText(offlineTemplate).then(() => {
        alert(lang === "English"
          ? "📋 Standalone Reader App code copied to Clipboard!\n\nTo save it instantly:\n1. Open Notepad (or any text editor) on your PC/Phone.\n2. Paste (Ctrl+V) the copied master code.\n3. Save file with the '.html' extension (e.g., 'story.html') and run it offline anytime!"
          : "📋 पोर्टेबल ऑफ़लाइन ऐप कोड क्लिपबोर्ड पर कॉपी हो गया है!\n\nसहेजने के उत्कृष्ट सरल नियम:\n1. अपने कंप्यूटर/फ़ोन पर नोटपैड (Notepad) या कोई भी सामान्य टेक्स्ट एडिटर खोलें।\n2. यहाँ कोड को पेस्ट (Ctrl+V) करें।\n3. फ़ाइल को '.html' फ़ॉर्मेट में (उदा. 'story.html') सेव कर लें। इसे कहीं भी बिना इंटरनेट खोलें!"
        );
      }).catch((err) => {
        // Direct download / secondary selector fallback
        const textArea = document.createElement("textarea");
        textArea.value = offlineTemplate;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        alert(lang === "English"
          ? "📋 Standalone App code copied to Clipboard successfully!\n\nPaste into notepad and save with '.html' suffix."
          : "📋 पोर्टेबल ऐप कोड क्लिपबोर्ड पर सफलतापूर्वक कॉपी हो गया है!\n\nइसे नोटपैड में पेस्ट करें और '.html' नाम से सेव करें।"
        );
      });
    } catch (e) {
      alert(lang === "English"
        ? "To make downloads or copy work, please click on 'Open in New Tab' on the top-right of your screen!"
        : "डाउनलोड और कॉपी सुविधा का लाभ लेने के लिए कृपया ऊपर दाईं ओर 'Open in New Tab' बटन पर क्लिक करके ऐप को नए टैब में खोलें!"
      );
    }
  };

  // Launch native PWA app installation modal or direct prompt if saved
  const handleTriggerPwaInstall = () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult && choiceResult.outcome === "accepted") {
          console.log("User happily accepted PWA launcher option");
        }
        setDeferredInstallPrompt(null);
      });
    } else {
      // Clean fallback instructions
      alert(lang === "English"
        ? "To officially install NovelForge Studio as a standalone desktop or mobile application:\n\n1. On Google Chrome: Click the three dots icon -> 'Save and share' or 'More Tools' -> Select 'Install Page...'\n2. On Apple Safari: Tap 'Share' menu option -> Select 'Add to Home Screen'"
        : "नॉवेलफोर्ज निर्देशित कल्पनाकक्ष को सीधे अपने कंप्यूटर या मोबाइल फोन में एक स्वतंत्र ऐप की तरह इंस्टॉल करने के लिए:\n\n1. गूगल क्रोम पर: ब्राउज़र की दाईं तरफ तीन बिंदुओं पर क्लिक करें -> 'सहेजें और साझा करें' ('Save and Share') या 'More Tools' पर जाएं -> 'पृष्ठ इंस्टॉल करें' ('Install Page...') का चयन करें।\n2. सफारी ब्राउज़र पर (iPhone/iPad): नीचे 'साझा करें' ('Share') बटन दबाएं -> 'होम स्क्रीन पर जोड़ें' ('Add to Home Screen') चुनें।"
      );
    }
  };

  // Helper to copy app URL
  const handleCopyAppUrl = () => {
    const directUrl = "https://ais-pre-xbia5c6kzhkg6xiacyusiw-838225966298.asia-southeast1.run.app";
    try {
      navigator.clipboard.writeText(directUrl).then(() => {
        setAppUrlCopied(true);
        setTimeout(() => setAppUrlCopied(false), 2500);
      }).catch(() => {
        const textArea = document.createElement("textarea");
        textArea.value = directUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setAppUrlCopied(true);
        setTimeout(() => setAppUrlCopied(false), 2500);
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Calculations for dynamic status stats
  const totalWordsWritten = useMemo(() => {
    return Object.values(chaptersContent).reduce((acc: number, text: unknown) => {
      const words = typeof text === "string" ? text.split(/\s+/).filter(Boolean).length : 0;
      return acc + words;
    }, 0);
  }, [chaptersContent]);

  return (
    <div className={`min-h-screen ${themeStyles.wrapperBg} text-slate-100 flex flex-col font-sans selection:bg-pink-500/30 selection:text-white transition-colors duration-500 relative lovey-grid overflow-hidden`}>
      
      {/* Absolute Ambient Background Glows (Lovable AI / Replit premium feel) */}
      <div className="absolute top-0 left-0 right-0 h-[650px] overflow-hidden pointer-events-none z-0">
        <div className={`absolute top-[-15%] left-[5%] w-[600px] h-[600px] rounded-full blur-[130px] opacity-[0.09] mix-blend-screen animate-float transition-all duration-[8s] ${
          activeTheme === "sakura-blossom" ? "bg-pink-500" : activeTheme === "cyber-ocean" ? "bg-cyan-500" : "bg-indigo-500"
        }`} />
        <div className={`absolute top-[-10%] right-[10%] w-[500px] h-[500px] rounded-full blur-[150px] opacity-[0.08] mix-blend-screen animate-subtle-pulse transition-all duration-[6s] ${
          activeTheme === "sakura-blossom" ? "bg-rose-500" : activeTheme === "cyber-ocean" ? "bg-teal-500" : "bg-purple-500"
        }`} />
      </div>

      {/* Extreme Premium Top Rainbow Border Ribbon (Replit style) */}
      {activeHeaderGlow && (
        <div className="h-1 w-full rainbow-glowing-border shrink-0 z-50 opacity-90" />
      )}

      {/* Dynamic Header */}
      <header className={`border-b ${themeStyles.headerBg} py-4 px-6 sticky top-0 z-50 shadow-sm transition-colors duration-500 backdrop-blur-md bg-opacity-95`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`${themeStyles.accentBg} p-2.5 rounded-xl text-white shadow-lg transition-all duration-500 relative overflow-hidden group`}>
              <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              <BookMarked size={22} className="text-white relative z-10" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                {ui.appTitle}
                <span className="text-[10px] bg-gradient-to-r from-indigo-500 to-pink-500 text-white font-bold px-2 py-0.5 rounded font-mono">
                  PRO
                </span>
              </h1>
              <p className="text-xs text-slate-400 font-normal">
                {ui.appSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 relative z-10">
            {/* Explicit Save / Delete action triggers */}
            <button
              onClick={handleManualSave}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all outline-none cursor-pointer shadow-sm hover:scale-102 hover:contrast-125 duration-200 border text-white ${
                activeTheme === "sakura-blossom"
                  ? "bg-pink-600 border-pink-505 hover:bg-pink-500 shadow-pink-500/10"
                  : activeTheme === "cyber-ocean"
                  ? "bg-cyan-600 border-cyan-505 hover:bg-cyan-500 shadow-cyan-500/10"
                  : "bg-indigo-600 border-indigo-505 hover:bg-indigo-550 shadow-indigo-500/10"
              }`}
              title="Save current story draft to browser history"
              id="manual-save-btn"
            >
              <Save size={12} />
              <span>{lang === "English" ? "Save Story" : "कहानी सहेजें"}</span>
            </button>

            {activeManuscriptId && (
              <button
                onClick={(e) => deleteManuscript(activeManuscriptId, e)}
                className="bg-rose-950/40 hover:bg-rose-900/40 text-rose-450 hover:text-rose-400 border border-rose-900/40 hover:border-rose-500/45 rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-all outline-none cursor-pointer shadow-sm duration-200"
                title="Delete this story completely"
                id="manual-delete-btn"
              >
                <Trash2 size={12} />
                <span>{lang === "English" ? "Delete Story" : "रचना मिटाएं"}</span>
              </button>
            )}

            {/* Elegant Auto-save status feedback indicator */}
            <div className="flex items-center gap-2 text-xs text-slate-400 border border-[#131b33] bg-indigo-950/15 rounded-lg px-3 py-1.5 font-mono">
              <span className={`w-2 h-2 rounded-full ${isAutosaving ? "bg-cyan-405 animate-ping bg-pink-400" : "bg-pink-450 bg-pink-500/40"}`} />
              <span className="text-[11px]">
                {isAutosaving 
                  ? (lang === "English" ? "Autosaving..." : "सहेज रहा है...") 
                  : (lang === "English" ? "Autosaved" : "स्व-सुरक्षित")}
              </span>
              {lastSavedTime && (
                <span className="text-[10px] text-slate-500 font-normal pl-1 border-l border-[#131b33]">
                  {lastSavedTime}
                </span>
              )}
            </div>

            {/* Status indicator */}
            <div className={`flex items-center gap-2 text-xs border rounded-lg px-3 py-1.5 font-mono ${
              hasApiKey 
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
            }`}>
              <span className={`w-2 h-2 rounded-full ${hasApiKey ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
              <span>{hasApiKey ? ui.statusActive : ui.statusDemo}</span>
            </div>

            {/* LOVABLE AI & REPLIT PREMIUM SPEED & FX CONTROLS */}
            <div className="flex items-center gap-1.5 bg-[#030612]/90 border border-slate-800/80 p-1 rounded-lg">
              <button
                onClick={() => {
                  setWriterSpeed(prev => prev === "turbo" ? "lightspeed" : "turbo");
                  // Make Aki companion react to supersonic speed activation!
                  alert(lang === "English" 
                    ? "🚀 Supersonic compilation speed enabled! NovelForge AI is now 400% faster!" 
                    : "🚀 सुपरसोनिक गति सक्रिय! नॉवेलफोर्ज एआई अब 400% तेज़ चलेगा!"
                  );
                }}
                className={`text-[9px] px-2 py-1 rounded transition-all font-mono font-extrabold flex items-center gap-1 cursor-pointer select-none ${
                  writerSpeed === "lightspeed"
                    ? "bg-gradient-to-r from-indigo-500 via-pink-500 to-amber-500 text-white shadow-md shadow-pink-500/15 animate-pulse" 
                    : "bg-[#11162d] text-slate-400 hover:text-white"
                }`}
                title="Toggle Supersonic Compiling Model"
              >
                <Zap size={10} className={writerSpeed === "lightspeed" ? "animate-bounce" : ""} />
                {writerSpeed === "lightspeed" ? "SUPERSONIC" : "TURBO SPEED"}
              </button>

              <button
                onClick={() => setSparkleSystem(prev => !prev)}
                className={`p-1.5 rounded transition-all cursor-pointer ${
                  sparkleSystem 
                    ? "bg-pink-500/15 text-pink-400 border border-pink-500/30" 
                    : "bg-slate-950 text-slate-600 hover:text-slate-400 border border-transparent"
                }`}
                title="Toggle Ambient Particles"
              >
                <Sparkles size={11} className={sparkleSystem ? "animate-spin-slow text-pink-400" : ""} />
              </button>

              <button
                onClick={() => setActiveHeaderGlow(prev => !prev)}
                className={`p-1.5 rounded transition-all cursor-pointer ${
                  activeHeaderGlow 
                    ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/35" 
                    : "bg-slate-950 text-slate-600 hover:text-slate-400 border border-transparent"
                }`}
                title="Toggle Top Rainbow Glow Line"
              >
                <Layers size={11} className={activeHeaderGlow ? "text-indigo-400 animate-pulse" : ""} />
              </button>
            </div>

            {/* Ambient Lovable AI Theme Swapper */}
            <div className="flex items-center gap-2 bg-[#050814] border border-slate-800 p-1.5 rounded-lg">
              <button
                onClick={() => setActiveTheme("mystic-indigo")}
                className={`w-4 h-4 rounded-full bg-indigo-600 transition-all transform flex items-center justify-center border cursor-pointer ${
                  activeTheme === "mystic-indigo" ? "ring-2 ring-white scale-110 border-white" : "opacity-48 hover:opacity-100 border-transparent"
                }`}
                title="Mystic Space Theme"
              />
              <button
                onClick={() => setActiveTheme("sakura-blossom")}
                className={`w-4 h-4 rounded-full bg-pink-500 transition-all transform flex items-center justify-center border cursor-pointer ${
                  activeTheme === "sakura-blossom" ? "ring-2 ring-white scale-110 border-white" : "opacity-48 hover:opacity-100 border-transparent"
                }`}
                title="Sakura Blossom Theme"
              />
              <button
                onClick={() => setActiveTheme("cyber-ocean")}
                className={`w-4 h-4 rounded-full bg-cyan-400 transition-all transform flex items-center justify-center border cursor-pointer ${
                  activeTheme === "cyber-ocean" ? "ring-2 ring-white scale-110 border-white" : "opacity-48 hover:opacity-100 border-transparent"
                }`}
                title="Cyber Ocean Steampunk Theme"
              />
            </div>

            {/* Download/Install PWA & Offline Companion App Triggers */}
            <button
              onClick={() => setIsDownloadAppModalOpen(true)}
              className="bg-indigo-600/10 hover:bg-indigo-550/20 text-indigo-400 border border-indigo-500/25 hover:border-indigo-500/50 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all outline-none cursor-pointer shadow-sm shadow-[#120a21]"
              title="Download standalone book app or install workspace to desktop homescreen"
            >
              <Download size={12} className="text-pink-400" />
              <span>{ui.downloadAppBtn}</span>
            </button>

            {/* Language Preference selection */}
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-0.5 rounded-lg animate-fade-in">
              <button
                onClick={() => setLang("English")}
                className={`text-xs px-2.5 py-1 rounded-md transition-all font-medium cursor-pointer ${
                  lang === "English" 
                    ? `${themeStyles.accentBg} text-white shadow-sm` 
                    : "text-slate-400 hover:text-white"
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLang("Hindi")}
                className={`text-xs px-2.5 py-1 rounded-md transition-all font-medium cursor-pointer ${
                  lang === "Hindi" 
                    ? `${themeStyles.accentBg} text-white shadow-sm` 
                    : "text-slate-400 hover:text-white"
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Guided Workspace Grid layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left column: saved stories & prompt helper suggestions (History panel) */}
        <aside className="lg:col-span-1 flex flex-col gap-5">
          
          {/* Lovable AI Manga Companion Aki-kun Module */}
          <LovableCompanion
            activeStep={activeStep}
            isLoading={isLoading}
            lang={lang}
            totalWordsWritten={totalWordsWritten}
            onGiveInspiration={handleInspirationFromCompanion}
            activeTheme={activeTheme}
            selectedThemeId={selectedThemeId}
          />
          
          {/* Active story manuscripts tracker */}
          <div className="bg-[#080d1e] border border-indigo-950/35 rounded-xl p-4 shadow-sm flex flex-col flex-1 max-h-[420px] lg:max-h-full">
            <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-3 flex items-center justify-between">
              <span>{ui.activeStories}</span>
              <BookOpen size={13} />
            </h3>

            {savedManuscripts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4 border border-dashed border-slate-800/60 rounded-lg">
                <span className="text-slate-600 text-2xl mb-2">✦</span>
                <p className="text-xs text-slate-500">
                  {lang === "English" 
                    ? "Your completed storybooks will be kept here securely." 
                    : "आपके संकलित उपन्यास यहाँ सुरक्षित रखे जाएंगे।"}
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {savedManuscripts.map((ms) => {
                  const isActive = ms.id === activeManuscriptId;
                  const displayTitle = ms.selectedOption?.title || ms.premise.slice(0, 18) + "...";
                  const displayGenre = ms.selectedOption?.genre || "Fiction";
                  const chCompleted = Object.keys(ms.chaptersContent || {}).length;
                  
                  return (
                    <div
                      key={ms.id}
                      onClick={() => loadManuscript(ms)}
                      className={`p-3 rounded-lg border text-left transition-all cursor-pointer relative group ${
                        isActive
                          ? "bg-indigo-500/10 border-indigo-500 text-white"
                          : "bg-slate-900/60 border-slate-800/80 hover:bg-slate-900 text-slate-300"
                      }`}
                    >
                      <button
                        onClick={(e) => deleteManuscript(ms.id, e)}
                        className="absolute right-2 top-2 text-slate-400 hover:text-rose-400 p-1.5 hover:bg-rose-950/45 border border-transparent hover:border-rose-900/40 rounded-lg transition-all z-10"
                        title="Delete story"
                      >
                        <Trash2 size={13} />
                      </button>

                      <p className="font-semibold text-xs leading-snug pr-7 text-white">
                        {displayTitle}
                      </p>
                      
                      <div className="flex items-center justify-between mt-1.5 text-[10px] text-slate-400 font-mono">
                        <span>{displayGenre}</span>
                        <span className="bg-indigo-500/10 text-indigo-400 px-1 py-0.5 rounded text-[9px] border border-indigo-500/10">
                          {chCompleted} Chs Written
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Save & Reset Action Controls Grid */}
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button
                onClick={handleManualSave}
                disabled={!ideaInput.trim() && !blueprint}
                className="bg-indigo-600 border border-indigo-500 hover:bg-indigo-500 disabled:opacity-40 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md shadow-indigo-500/10 cursor-pointer"
              >
                <Save size={12} />
                {lang === "English" ? "Save Draft" : "सहेजें"}
              </button>

              <button
                onClick={handleStartAgain}
                className="bg-slate-950 border border-indigo-950 hover:bg-slate-900 text-slate-200 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <RefreshCw size={12} />
                {ui.startAgain}
              </button>
            </div>
          </div>

          {/* Quick instructions indicator box for user feedback */}
          <div className="bg-[#080d1e] border border-indigo-950/20 rounded-xl p-4 shadow-sm text-xs text-slate-400 flex flex-col gap-2 bg-gradient-to-br from-[#080d1e] to-[#040813]">
            <p className="font-bold text-indigo-300 flex items-center gap-1">
              <Sparkles size={12} /> Write on Parchment
            </p>
            <p className="leading-relaxed">
              {lang === "English" 
                ? "Switch steps at any time to fine-tune your core layout of characters or world settings."
                : "पात्रों या दुनिया के ताने-बाने को संवारने के लिए किसी भी समय पिछले चरणों पर लौटें।"}
            </p>
          </div>

        </aside>

        {/* Middle & Right columns: Guided step-by-step master wizard panels */}
        <main className="lg:col-span-3 flex flex-col gap-6">
          
          {/* Stepper Wizard Indicator */}
          <div className="bg-[#080d1e]/85 backdrop-blur-md border border-indigo-950/35 p-4 rounded-xl flex items-center justify-between shadow-sm overflow-x-auto gap-4 transition-all">
            {[0, 1, 2, 3].map((step) => {
              const isActive = activeStep === step;
              const isPast = activeStep > step;
              
              let stepLabel = "";
              if (step === 0) stepLabel = lang === "English" ? "1. Sparks" : "1. कल्पित बीज";
              if (step === 1) stepLabel = lang === "English" ? "2. Options" : "2. कहानियां";
              if (step === 2) stepLabel = lang === "English" ? "3. Blueprint" : "3. विस्तृत नक्शा";
              if (step === 3) stepLabel = lang === "English" ? "4. Studio Room" : "4. सृजन कक्ष";

              return (
                <div key={step} className="flex items-center gap-2 shrink-0">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition-all duration-300 ${
                    isActive 
                      ? `${themeStyles.accentBg} text-white ring-4 ${themeStyles.glowRing || "ring-indigo-500/15"} scale-110` 
                      : isPast 
                        ? "bg-emerald-600/25 border border-emerald-500/40 text-emerald-400" 
                        : "bg-slate-900/60 text-slate-500 border border-slate-850"
                  }`}>
                    {isPast ? <Check size={12} className="stroke-[3]" /> : step + 1}
                  </div>
                  <span className={`text-xs font-mono font-semibold transition-all duration-300 ${
                    isActive 
                      ? "text-white scale-102" 
                      : isPast 
                        ? "text-emerald-400/90" 
                        : "text-slate-500"
                  }`}>
                    {stepLabel}
                  </span>
                  {step < 3 && <ChevronRight size={13} className="text-slate-700 mx-1" />}
                </div>
              );
            })}
          </div>

          {/* Core Panel Content Loader based on activeStep */}
          <div className="bg-[#080d1e] border border-indigo-950/30 rounded-2xl flex-1 flex flex-col shadow-md relative min-h-[500px]">
            
            {/* Overlay Loader Animator */}
            {isLoading && (
              <div className="absolute inset-0 bg-[#050814]/85 backdrop-blur-sm z-40 rounded-2xl flex flex-col items-center justify-center p-8 text-center animate-fade-in">
                <div className="bg-indigo-950/60 p-5 rounded-full border border-indigo-500/35 mb-4 relative">
                  <RefreshCw className="text-indigo-400 animate-spin" size={32} />
                  <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full absolute top-1.5 right-1.5 animate-ping" />
                </div>
                <h4 className="text-md font-bold text-white mb-2">{ui.generating}</h4>
                <p className="text-xs text-slate-400 max-w-md">
                  {ui.writingNotice}
                </p>
              </div>
            )}

            {/* Error Message banner */}
            {errorText && (
              <div className="mx-6 mt-6 p-4 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-300 text-xs flex items-center gap-2 animate-fade-in z-10">
                <AlertCircle size={14} className="shrink-0" />
                <span>{errorText}</span>
                <button onClick={() => setErrorText("")} className="ml-auto text-rose-300 hover:text-white pb-0.5">✕</button>
              </div>
            )}

            {/* STEP 0: THE CREATIVE SPARK PREMISE INPUT */}
            {activeStep === 0 && (
              <div className="p-6 flex-1 flex flex-col gap-6 animate-fade-in">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Sparkles className="text-indigo-400 animate-pulse" size={18} /> {ui.step1Title}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">{ui.step1Subtitle}</p>
                </div>

                {/* SAPARATE FOLDER JAHA DIFFERENT THEMES HO */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-indigo-950/40 pb-2">
                    <h3 className="text-xs font-bold text-slate-200 tracking-wide uppercase flex items-center gap-1.5">
                      📂 {lang === "English" ? "Select Story Folder (Trope Studio)" : "कहानी शैली फ़ोल्डर्स (विशेष थीम)"}
                      <span className="text-[9px] bg-indigo-500/15 text-indigo-400 px-1.5 py-0.5 rounded font-mono font-normal">CHOOSE THEME</span>
                    </h3>
                  </div>

                  {/* Horizontal Folder Tab Deck */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
                    {THEME_TEMPLATES.map((tmpl) => {
                      const isActive = selectedThemeId === tmpl.id;
                      return (
                        <button
                          key={tmpl.id}
                          onClick={() => {
                            setSelectedThemeId(tmpl.id);
                            setIdeaInput(lang === "English" ? tmpl.ideaEn : tmpl.ideaHi);
                          }}
                          className={`group relative text-left rounded-xl border p-3 flex flex-col gap-2 transition-all select-none cursor-pointer duration-300 ${
                            isActive
                              ? `bg-gradient-to-br ${tmpl.folderColor} border-indigo-500/40 shadow-lg shadow-indigo-500/10 scale-[1.03] ring-1 ring-indigo-500/30`
                              : "bg-[#040813]/65 border-indigo-950/40 hover:border-indigo-500/25 hover:bg-indigo-950/15"
                          }`}
                        >
                          {/* Folder Hanging Tab Sleeve */}
                          <div className={`absolute -top-1.5 left-3 px-1.5 py-0.5 rounded-t-md text-[8px] font-mono leading-none tracking-wider uppercase border-t border-x transition-all duration-300 ${
                            isActive
                              ? "bg-indigo-950 border-indigo-500/40 text-indigo-400"
                              : "bg-slate-950/90 border-indigo-950/30 text-slate-500 group-hover:text-slate-400"
                          }`}>
                            {lang === "English" ? tmpl.genreEn.split("/")[0] : tmpl.genreHi.split(" ")[0]}
                          </div>

                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-xl shrink-0 group-hover:scale-110 transition-transform duration-300">
                              {tmpl.emoji}
                            </span>
                            <span className={`text-[11px] font-bold leading-tight line-clamp-1 ${
                              isActive ? "text-white" : "text-slate-300 group-hover:text-white"
                            }`}>
                              {lang === "English" ? tmpl.nameEn : tmpl.nameHi}
                            </span>
                          </div>

                          <div className="text-[9px] text-slate-400 leading-normal line-clamp-2">
                            {lang === "English" ? tmpl.taglineEn : tmpl.taglineHi}
                          </div>

                          {isActive && (
                            <span className="absolute bottom-1 right-2 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                         )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Folder Metadata Dossier Card Description */}
                  {(() => {
                    const currentTmpl = THEME_TEMPLATES.find(t => t.id === selectedThemeId) || THEME_TEMPLATES[0];
                    return (
                      <div className="bg-[#050918]/60 border border-indigo-950/40 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-start md:items-center justify-between text-xs animate-fade-in">
                        <div className="flex-1 flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{currentTmpl.emoji}</span>
                            <span className="font-mono text-[10px] text-indigo-400 font-bold uppercase tracking-wider">
                              {lang === "English" ? currentTmpl.genreEn : currentTmpl.genreHi}
                            </span>
                            <span className="text-slate-600 font-mono text-[9px]">•</span>
                            <span className="text-slate-400 text-[10px] font-medium italic">
                              {lang === "English" ? currentTmpl.taglineEn : currentTmpl.taglineHi}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed font-normal">
                            {lang === "English" ? currentTmpl.descEn : currentTmpl.descHi}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setIdeaInput(lang === "English" ? currentTmpl.ideaEn : currentTmpl.ideaHi);
                          }}
                          className="bg-indigo-950/50 hover:bg-slate-900 border border-indigo-500/20 text-indigo-100 hover:text-white transition-all text-[11px] font-mono px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer shrink-0 font-medium"
                          title="Reset folder prompt to pristine template text"
                        >
                          <RefreshCw size={11} className="animate-spin-slow text-indigo-400" />
                          {lang === "English" ? "Reset to Seed Text" : "मूल पाठ को पुनर्स्थापित करें"}
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* Main text premise writing box */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                      ✍️ {lang === "English" ? "Write & Edit Your Custom Additions / Personal Idea Here:" : "यहाँ अपना व्यक्तिगत विचार (Idea) लिखें या चुने हुए थीम में बदलाव करें:"}
                    </label>
                    <span className="text-[9.5px] text-slate-400 font-mono font-normal">
                      {ideaInput.length} {lang === "English" ? "characters" : "अक्षर"}
                    </span>
                  </div>
                  <textarea
                    value={ideaInput}
                    onChange={(e) => setIdeaInput(e.target.value)}
                    placeholder={ui.ideaPlaceholder}
                    rows={6}
                    id="manuscript_premise_input"
                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded-xl p-4 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all custom-scrollbar bg-gradient-to-br from-[#050814] to-[#03050c]"
                  />

                  {/* Manga storytelling master preset integration notice */}
                  <div className="flex flex-wrap items-center gap-2 mt-1 px-1">
                    <span className="text-[9px] font-mono font-bold text-indigo-400 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-500/10 uppercase tracking-tight shrink-0">
                      🎭 Manga Masters Style Enabled
                    </span>
                    <span className="text-[10px] text-slate-400 leading-normal">
                      {lang === "English" 
                        ? "Rich worldbuilding, suspense, tragic backstories, and cinematic action by Oda, Urasawa, Inoue, Fujimoto, Gotouge, & Suzuki."
                        : "ओडा, उरासावा, इनोउ, फुजिमोटो, गोतोगे और सुजुकी जैसे महान चित्रकारों की शैली चालू है।"}
                    </span>
                  </div>

                  {/* PROMINENT STORY GENERATE BUTTON DIRECTLY BELOW THE IDEA PLOT BOX */}
                  <div className="mt-3 bg-[#0a1228] border border-indigo-950/40 p-3 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping shrink-0" />
                      <p className="text-[11px] font-medium text-slate-300">
                        {lang === "English" 
                          ? "Ready to weave? Trigger the intelligent co-writer now:" 
                          : "तैयार हैं? अभी बुद्धिमान सहायक से कहानी के विकल्प तैयार करवाएं:"}
                      </p>
                    </div>
                    <button
                      onClick={handleGenerateOptions}
                      className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-6 py-3 rounded-lg flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 active:translate-y-0.5 transition-all cursor-pointer uppercase tracking-wider"
                    >
                      <Sparkles size={14} className="text-white shrink-0" />
                      {ui.genOptionsBtn}
                      <ArrowRight size={13} className="text-white shrink-0" />
                    </button>
                  </div>
                </div>

                {/* Alternative seeded quick elements suggestions */}
                <div className="bg-[#050814]/40 border border-indigo-950/20 p-4 rounded-xl">
                  <h4 className="text-xs font-bold text-indigo-400 mb-2.5 flex items-center justify-between">
                    <span className="flex items-center gap-1"><Wand2 size={12} /> {lang === "English" ? "Alternative Seed Spark Accents:" : "अन्य त्वरित विचार (दबाएं):"}</span>
                    <span className="text-[9px] font-mono text-indigo-400/70 border border-indigo-500/10 bg-indigo-500/5 px-1.5 py-0.5 rounded-md uppercase tracking-wide">New Comic/Anime Themes Included</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                    <button
                      onClick={() => setIdeaInput(ui.seed1)}
                      className="text-left bg-[#050814] hover:bg-indigo-950/15 border border-indigo-950/50 hover:border-indigo-500/30 p-2.5 rounded-lg text-[11px] leading-relaxed text-slate-300 transition-all hover:translate-x-0.5 cursor-pointer"
                    >
                      🔮 <span className="font-semibold text-slate-100 block mt-0.5 mb-1">Steampunk Chronologist</span>
                      {ui.seed1}
                    </button>
                    <button
                      onClick={() => setIdeaInput(ui.seed2)}
                      className="text-left bg-[#050814] hover:bg-indigo-950/15 border border-indigo-950/50 hover:border-indigo-500/30 p-2.5 rounded-lg text-[11px] leading-relaxed text-slate-300 transition-all hover:translate-x-0.5 cursor-pointer"
                    >
                      🚀 <span className="font-semibold text-slate-100 block mt-0.5 mb-1">Deep Space Horizon</span>
                      {ui.seed2}
                    </button>
                    <button
                      onClick={() => setIdeaInput(ui.seed3)}
                      className="text-left bg-[#050814] hover:bg-indigo-950/15 border border-indigo-950/50 hover:border-indigo-500/30 p-2.5 rounded-lg text-[11px] leading-relaxed text-slate-300 transition-all hover:translate-x-0.5 cursor-pointer"
                    >
                      🌸 <span className="font-semibold text-slate-100 block mt-0.5 mb-1">Marigolds of Partition</span>
                      {ui.seed3}
                    </button>
                    <button
                      onClick={() => setIdeaInput(ui.seed4)}
                      className="text-left bg-[#050814] hover:bg-indigo-950/15 border border-indigo-950/50 hover:border-indigo-500/30 p-2.5 rounded-lg text-[11px] leading-relaxed text-slate-300 transition-all hover:translate-x-0.5 cursor-pointer"
                    >
                      🌆 <span className="font-semibold text-slate-100 block mt-0.5 mb-1">Cyber Resonance Detective</span>
                      {ui.seed4}
                    </button>
                  </div>

                  <h5 className="text-[10px] font-bold text-amber-500 mb-2 flex items-center gap-1 border-t border-indigo-950/25 pt-3 select-none uppercase tracking-widest">
                    <span>🎬</span> {lang === "English" ? "Action, Magic & Anime Story Frameworks:" : "एक्शन, जादुई और मंगा थीम:"}
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <button
                      onClick={() => setIdeaInput(ui.seedWizard)}
                      className="text-left bg-indigo-950/30 hover:bg-indigo-900/15 border border-indigo-500/20 hover:border-indigo-500/40 p-2.5 rounded-lg text-[11px] leading-relaxed text-slate-300 transition-all hover:translate-x-0.5 cursor-pointer"
                    >
                      🧙‍♂️ <span className="font-semibold text-amber-300 block mt-0.5 mb-1">{lang === "English" ? "The Arcane Academy of Whispers" : "विस्मृत विचारों की जादू अकादमी"}</span>
                      {ui.seedWizard}
                    </button>
                    <button
                      onClick={() => setIdeaInput(ui.seedSakamoto)}
                      className="text-left bg-indigo-950/30 hover:bg-indigo-900/15 border border-indigo-500/20 hover:border-indigo-500/40 p-2.5 rounded-lg text-[11px] leading-relaxed text-slate-300 transition-all hover:translate-x-0.5 cursor-pointer"
                    >
                      ⚡ <span className="font-semibold text-amber-300 block mt-0.5 mb-1">{lang === "English" ? "Convenience & Combat (Sakamoto Style)" : "किराना और कमबैक (सकमोटो स्टाइल)"}</span>
                      {ui.seedSakamoto}
                    </button>
                    <button
                      onClick={() => setIdeaInput(ui.seedMagicMuscle)}
                      className="text-left bg-indigo-950/30 hover:bg-indigo-900/15 border border-indigo-500/20 hover:border-indigo-500/40 p-2.5 rounded-lg text-[11px] leading-relaxed text-slate-300 transition-all hover:translate-x-0.5 cursor-pointer"
                    >
                      💪 <span className="font-semibold text-amber-300 block mt-0.5 mb-1">{lang === "English" ? "Zero Mana, Infinite Muscles" : "शून्य माया, वज्र काया (Mashle-like)"}</span>
                      {ui.seedMagicMuscle}
                    </button>
                    <button
                      onClick={() => setIdeaInput(ui.seedJujutsu)}
                      className="text-left bg-indigo-950/30 hover:bg-indigo-900/15 border border-indigo-500/20 hover:border-indigo-500/40 p-2.5 rounded-lg text-[11px] leading-relaxed text-slate-300 transition-all hover:translate-x-0.5 cursor-pointer"
                      id="jujutsu-theme-seed-btn"
                    >
                      👹 <span className="font-semibold text-amber-300 block mt-0.5 mb-1">{lang === "English" ? "The Cursed Domains of Tokyo" : "टोक्यो के अभिशप्त कोलाहल (Jujutsu Style)"}</span>
                      {ui.seedJujutsu}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 1: CHOOSE FRANCHISE OPTION CHASSIS */}
            {activeStep === 1 && (
              <div className="p-6 flex-1 flex flex-col gap-5 animate-fade-in">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <BookOpen className="text-indigo-400" size={18} /> {ui.step2Title}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">{ui.step2Subtitle}</p>
                </div>

                {options.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-800 rounded-xl">
                    <p className="text-sm text-slate-500">{ui.noOptionsYet}</p>
                    <button
                      onClick={() => setActiveStep(0)}
                      className="mt-4 bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-600/20 text-indigo-400 px-4 py-2 rounded-lg text-xs"
                    >
                      {ui.backBtn}
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4" id="storyboard_concept_cards">
                    {options.map((opt) => {
                      const isSelected = opt.id === selectedOptionId;
                      return (
                        <div
                          key={opt.id}
                          onClick={() => setSelectedOptionId(opt.id)}
                          className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-4 h-full group hover:shadow-md relative ${
                            isSelected
                              ? "bg-[#0b1227] border-indigo-500 text-white ring-2 ring-indigo-500/20"
                              : "bg-[#050814] border-[#131b33] text-slate-300 hover:bg-[#070c1e] hover:border-slate-800"
                          }`}
                        >
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono uppercase bg-indigo-550/15 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/10 font-bold">
                                {opt.genre}
                              </span>
                              {isSelected && (
                                <span className="bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 rounded-full p-0.5">
                                  <Check size={10} />
                                </span>
                              )}
                            </div>

                            <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                              {opt.title}
                            </h3>
                            
                            <p className="text-xs text-slate-400 leading-relaxed font-normal">
                              {opt.logline}
                            </p>
                          </div>

                          <div className="border-t border-indigo-950/50 pt-3 flex flex-col gap-1.5 text-[10px]">
                            <p className="text-slate-400">
                              <strong className="text-indigo-400 font-mono text-[9px] uppercase tracking-wider block">
                                Theme:
                              </strong>{" "}
                              {opt.theme}
                            </p>
                            <p className="text-slate-400">
                              <strong className="text-indigo-400 font-mono text-[9px] uppercase tracking-wider block">
                                Realm Setting:
                              </strong>{" "}
                              {opt.worldDescription}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Back, Next buttons */}
                <div className="flex items-center justify-between border-t border-indigo-950/40 pt-4">
                  <button
                    onClick={() => setActiveStep(0)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all"
                  >
                    <ChevronLeft size={14} />
                    {ui.backBtn}
                  </button>

                  <button
                    onClick={handleGenerateBlueprint}
                    disabled={!selectedOptionId}
                    className="disabled:opacity-50 disabled:pointer-events-none bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-indigo-500/10 ml-auto"
                  >
                    {ui.genBlueprintBtn}
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: NARRATIVE PLOT BLUEPRINTS (FOLDER SECTIONS) */}
            {activeStep === 2 && (
              <div className="p-6 flex-1 flex flex-col gap-5 animate-fade-in">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Globe className="text-indigo-400" size={18} /> {ui.step3Title}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">{ui.step3Subtitle}</p>
                </div>

                {!blueprint ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-800 rounded-xl">
                    <p className="text-sm text-slate-500">{ui.noBlueprintYet}</p>
                    <button
                      onClick={() => setActiveStep(1)}
                      className="mt-4 bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-600/20 text-indigo-400 px-4 py-2 rounded-lg text-xs"
                    >
                      {ui.backBtn}
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col gap-4">
                    
                    {/* Tabs / Folder selectors */}
                    <div className="flex items-center gap-2 border-b border-indigo-950/45 pb-0.5">
                      <button
                        onClick={() => setStep3Tab("world")}
                        className={`text-xs px-4 py-2 font-semibold border-b-2 transition-all ${
                          step3Tab === "world"
                            ? "border-indigo-500 text-white bg-indigo-500/5"
                            : "border-transparent text-slate-400 hover:text-white"
                        }`}
                      >
                        📂 {ui.tabWorld}
                      </button>
                      <button
                        onClick={() => setStep3Tab("chars")}
                        className={`text-xs px-4 py-2 font-semibold border-b-2 transition-all ${
                          step3Tab === "chars"
                            ? "border-indigo-500 text-white bg-indigo-500/5"
                            : "border-transparent text-slate-400 hover:text-white"
                        }`}
                      >
                        👥 {ui.tabCharacters}
                      </button>
                      <button
                        onClick={() => setStep3Tab("arcs")}
                        className={`text-xs px-4 py-2 font-semibold border-b-2 transition-all ${
                          step3Tab === "arcs"
                            ? "border-indigo-500 text-white bg-indigo-500/5"
                            : "border-transparent text-slate-400 hover:text-white"
                        }`}
                      >
                        📈 {ui.tabArcs}
                      </button>
                      <button
                        onClick={() => setStep3Tab("world_building")}
                        className={`text-xs px-4 py-2 font-semibold border-b-2 transition-all ${
                          step3Tab === "world_building"
                            ? "border-emerald-500 text-white bg-emerald-500/5"
                            : "border-transparent text-slate-400 hover:text-white"
                        }`}
                      >
                        🌐 {lang === "English" ? "World Building DB" : "विश्व निर्माण"}
                      </button>
                      <button
                        onClick={() => setStep3Tab("manga")}
                        className={`text-xs px-4 py-2 font-semibold border-b-2 transition-all flex items-center gap-1.5 relative group ${
                          step3Tab === "manga"
                            ? "border-pink-500 text-white bg-pink-500/5"
                            : "border-transparent text-pink-400 hover:text-pink-300"
                        }`}
                      >
                        🎨 {lang === "English" ? "Manga Storyboard Studio" : "मंगा स्टूडियो (Manga)"}
                        <span className="text-[8px] font-mono bg-pink-550/20 text-pink-400 border border-pink-500/30 px-1 rounded-sm leading-none animate-bounce scale-90">
                          HOT
                        </span>
                      </button>
                    </div>

                    {/* Tab 1: World & Setting */}
                    {step3Tab === "world" && (
                      <div className="bg-[#050814]/70 border border-indigo-950/40 p-5 rounded-xl space-y-4 animate-fade-in flex-1">
                        <div>
                          <label className="text-[10px] font-mono text-indigo-400 uppercase tracking-wider block mb-1">
                            {ui.worldName}
                          </label>
                          <p className="text-sm font-bold text-white">
                            {blueprint.world.name}
                          </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-indigo-950/40 pt-4">
                          <div>
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-tight block mb-1">
                              {ui.worldGeography}
                            </span>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {blueprint.world.geography}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-tight block mb-1">
                              {ui.worldPower}
                            </span>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {blueprint.world.powerSystem}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-tight block mb-1">
                              {ui.worldAtmosphere}
                            </span>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {blueprint.world.atmosphere}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Tab 2: Character Codex dossiers & Side-character Builders */}
                    {step3Tab === "chars" && (
                      <div className="space-y-6 animate-fade-in flex-1 text-left">
                        {/* Upper Creator Block: Generative Command Center */}
                        <div className="bg-gradient-to-r from-slate-950 via-indigo-950/20 to-slate-950 border border-indigo-500/15 p-5 rounded-2xl flex flex-col lg:flex-row gap-5 items-stretch">
                          <div className="lg:w-1/3 flex flex-col justify-between gap-3 border-r border-[#191f48] pr-0 lg:pr-5">
                            <div>
                              <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-wider block mb-1">
                                🎭 {lang === "English" ? "Storytelling Codex Builder" : "चरित्र संबंध एवं सृजन"}
                              </span>
                              <h3 className="text-sm font-bold text-white">
                                {lang === "English" ? "Enrich Story with Side Characters" : "नए सहायक पात्रों को जोड़ें"}
                              </h3>
                              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                                {lang === "English"
                                  ? "A true human-like narrative revolves around complex side characters with their own trauma, quirks, and secrets. Spawn deep characters to enrich the chapter builder automatically."
                                  : "सच्चे मानव लेखक की तरह सहायक चरित्रों को शामिल करें। कबीर या थॉर्न बेकेट जैसे पात्रों को जोड़ने से संवाद और भी जीवंत हो उठेंगे।"}
                              </p>
                            </div>
                            <div className="bg-indigo-950/10 border border-indigo-500/10 p-3 rounded-lg text-[10px] text-slate-450 leading-snug space-y-1">
                              <span className="text-indigo-300 font-bold block text-[9.5px]">✨ {lang === "English" ? "Author Craft Guidelines" : "विशेष लेखक निर्देश"}</span>
                              <span className="block text-slate-400">• <strong>Eiichiro Oda</strong>: Eccentric visual quirks paired with strong personal dreams.</span>
                              <span className="block text-slate-400">• <strong>Koyoharu Gotouge</strong>: Heartbreaking personal grief/trauma.</span>
                              <span className="block text-slate-400">• <strong>Tatsuya Endo</strong>: Extreme dual identity and secrets.</span>
                            </div>
                          </div>

                          {/* Quick Add Forms */}
                          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Option A: AI Synthesizer */}
                            <div className="bg-slate-950/40 border border-[#192147] p-4 rounded-xl flex flex-col justify-between gap-2.5">
                              <div>
                                <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                  <span>🔮 AI Side-Character Creator</span>
                                  <span className="text-[8px] bg-indigo-505 bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 px-1 rounded-sm scale-90 font-mono">FAST API</span>
                                </h4>
                                <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                                  {lang === "English" 
                                    ? "Describe their general identity background or core archetype:" 
                                    : "पात्र के मूल स्वभाव या रूपरेखा का वर्णन करें:"}
                                </p>
                                <textarea
                                  rows={2}
                                  value={sideCharPrompt}
                                  onChange={(e) => setSideCharPrompt(e.target.value)}
                                  placeholder={lang === "English" ? "e.g., A funny old street butcher who keeps a hidden ledger of royal spies..." : "उदा. एक बूढ़ा कबाड़ी जो तांबे की पहेलियां सुलझाता है..."}
                                  className="w-full mt-2 bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-xs text-slate-200 outline-none placeholder:text-slate-600 resize-none"
                                />
                              </div>
                              <button
                                type="button"
                                disabled={isGeneratingSideChar}
                                onClick={() => handleGenerateSideCharacter(false)}
                                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                {isGeneratingSideChar ? (
                                  <>
                                    <span className="animate-spin inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full" />
                                    <span>{lang === "English" ? "Weaving Side Character..." : "पात्र सृजन जारी..."}</span>
                                  </>
                                ) : (
                                  <>
                                    <span>✨ {lang === "English" ? "AI Generate Side Character" : "एआई द्वारा पात्र बनाएं"}</span>
                                  </>
                                )}
                              </button>
                            </div>

                            {/* Option B: Manual Crafting */}
                            <div className="bg-slate-950/40 border border-[#192147] p-4 rounded-xl flex flex-col justify-between gap-3">
                              <div className="space-y-2">
                                <h4 className="text-xs font-bold text-slate-200">➕ Manual Codex Entry</h4>
                                <div>
                                  <label className="text-[9px] text-slate-400 font-mono block mb-1">Name</label>
                                  <input
                                    type="text"
                                    value={sideCharName}
                                    onChange={(e) => setSideCharName(e.target.value)}
                                    placeholder="e.g. Captain Vance, Clara, Vikram"
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded px-2.5 py-1 text-xs text-slate-200 outline-none"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[9px] text-slate-400 font-mono block mb-1">Role / Affiliation</label>
                                    <select
                                      value={sideCharRole}
                                      onChange={(e) => setSideCharRole(e.target.value)}
                                      className="w-full bg-[#050814] border border-indigo-950/60 rounded px-1.5 py-1 text-[11px] text-slate-200 outline-none"
                                    >
                                      <option value="Supporting Ally">Supporting Ally</option>
                                      <option value="Side Character">Side Character</option>
                                      <option value="Mentor & Guide">Mentor & Guide</option>
                                      <option value="Complicated Rival">Complicated Rival</option>
                                      <option value="Comic Relief">Comic Relief</option>
                                      <option value="Antagonist Subordinate">Opposing Soldier</option>
                                    </select>
                                  </div>
                                  <div className="flex items-end">
                                    <button
                                      type="button"
                                      disabled={!sideCharName.trim()}
                                      onClick={() => handleGenerateSideCharacter(true)}
                                      className="w-full bg-indigo-950 border border-indigo-800/40 hover:bg-indigo-900/40 text-indigo-300 font-semibold text-xs py-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-40"
                                    >
                                      ➕ Add to Codex
                                    </button>
                                  </div>
                                </div>
                              </div>
                              <p className="text-[9px] text-slate-500 leading-tight">
                                {lang === "English"
                                  ? "Manual entries append immediately and are editable inside character list cards down below."
                                  : "मैन्युअल प्रविष्टि तुरंत जोड़ दी जाएगी जिसे नीचे संपादित किया जा सकता है।"}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Visual Characters Grid Header */}
                        <div className="flex items-center justify-between border-t border-indigo-950/30 pt-4 mt-2">
                          <h4 className="text-xs font-mono text-indigo-400 uppercase tracking-widest">
                            👥 {lang === "English" ? "Active Character Codex Dossiers" : "सक्रिय पात्र कोडेक्स"} ({(blueprint.characters || []).length})
                          </h4>
                          <span className="text-[10px] text-slate-500">
                            {lang === "English" ? "Chapters will automatically feature these actors" : "सभी पात्र अध्यायों के लेखन में भूमिका निभाएंगे"}
                          </span>
                        </div>

                        {/* Existing list grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {blueprint.characters.map((char, index) => {
                          const badgeThemes = [
                            "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
                            "bg-rose-500/10 text-rose-400 border-rose-500/20",
                            "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          ];
                          const useTheme = badgeThemes[index % badgeThemes.length];
                          
                          const isActiveConfig = activeAvatarCharId === char.id;
                          
                          // Quick style choices
                          const presetsList = [
                            { name: lang === "English" ? "Mystic Spell" : "रहस्यमयी माया", value: "mystic-spell", hint: "oil portrait, glowing ambient magic, cinematic fantasy" },
                            { name: lang === "English" ? "Cyber Netrunner" : "साइबर नेटरनर", value: "cyber-netrunner", hint: "cyberpunk, glowing neon circuits, rain-slick, tech suit" },
                            { name: lang === "English" ? "Steel Mercenary" : "लौह सैन्य", value: "steel-vanguard", hint: "warrior, battle-scarred heavy plating, embers, dark fantasy" },
                            { name: lang === "English" ? "Enigmatic Noble" : "गूढ़ कुलीन", value: "enigmatic-noir", hint: "gothic, shadow lighting, high collar, pencil sketch realism" },
                            { name: lang === "English" ? "Retro Anime" : "एनीमे शैली", value: "retro-anime", hint: "stylized cell-shading anime, cosmic sky, bold outlines" }
                          ];

                          return (
                            <div
                              key={char.id || index}
                              className={`bg-[#050814]/75 border rounded-xl p-4 flex flex-col justify-between gap-3 h-full transition-all duration-300 ${
                                isActiveConfig 
                                  ? "border-indigo-500/60 shadow-md shadow-indigo-950/30" 
                                  : "border-indigo-950/50 hover:border-indigo-700/30"
                              }`}
                            >
                              <div className="space-y-3">
                                {/* Profile Header: Avatar Bubble + Name + Role */}
                                <div className="flex items-start gap-3">
                                  {/* Avatar display frame with triggers */}
                                  <div 
                                    onClick={() => {
                                      if (isActiveConfig) {
                                        setActiveAvatarCharId(null);
                                      } else {
                                        setActiveAvatarCharId(char.id);
                                        setAvatarFormUrl(char.avatarUrl || "");
                                        setAvatarFormPrompt(char.personality || "cinematic masterpiece portrait");
                                        setAvatarFormPreset("");
                                      }
                                    }}
                                    className={`relative group shrink-0 w-14 h-14 rounded-xl border overflow-hidden cursor-pointer transition-all ${
                                      char.avatarUrl 
                                        ? "border-indigo-500/30" 
                                        : "border-dashed border-indigo-950/80 bg-[#02050e] flex items-center justify-center"
                                    }`}
                                    title={lang === "English" ? "Click to set avatar" : "प्रोफ़ाइल चित्र बदलने के लिए क्लिक करें"}
                                  >
                                    {char.avatarUrl ? (
                                      <img 
                                        src={char.avatarUrl} 
                                        alt={char.name} 
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                      />
                                    ) : (
                                      <div className="text-center flex flex-col items-center justify-center p-1">
                                        <span className="text-xs font-mono font-bold text-indigo-400">
                                          {char.name ? char.name.slice(0, 2).toUpperCase() : "👤"}
                                        </span>
                                      </div>
                                    )}
                                    {/* Edit Hover Overlay badge */}
                                    <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                      <span className="text-[8px] text-indigo-300 font-mono text-center font-bold tracking-tight px-1 block leading-tight">
                                        {lang === "English" ? "AI PORTRAIT" : "एआई चित्र"}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Identity lines */}
                                  <div className="space-y-1 min-w-0 flex-1 text-left">
                                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                      <h3 className="font-bold text-sm text-white truncate">
                                        {char.name}
                                      </h3>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <span className={`text-[8px] font-mono tracking-wider uppercase px-2 py-0.5 rounded border font-bold ${useTheme}`}>
                                          {char.role}
                                        </span>
                                        {char.id.startsWith("char-sc-") && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const updated = blueprint.characters.filter(c => c.id !== char.id);
                                              const updatedBP = { ...blueprint, characters: updated };
                                              setBlueprint(updatedBP);
                                              if (activeManuscriptId) {
                                                setSavedManuscripts(prev => prev.map(m => {
                                                  if (m.id === activeManuscriptId) {
                                                    return { ...m, blueprint: updatedBP, lastUpdated: new Date().toISOString() };
                                                  }
                                                  return m;
                                                }));
                                              }
                                            }}
                                            className="text-rose-450 text-[9px] bg-rose-500/10 hover:bg-rose-500/25 px-1.5 py-0.5 rounded border border-rose-500/20 text-rose-400 cursor-pointer transition-all shrink-0 font-bold"
                                            title="Delete Custom Side Character"
                                          >
                                            🗑️ Delete
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-snug">
                                      {char.description}
                                    </p>
                                  </div>
                                </div>

                                {/* Custom stats or short metadata values */}
                                <div className="border-t border-indigo-950/20 pt-2.5 mt-2 text-[10px] text-slate-400 space-y-2 text-left font-normal">
                                  <p>
                                    <strong className="text-indigo-400 block font-normal text-[9px] uppercase tracking-wider">{ui.charPersonality}</strong>
                                    <span className="text-slate-200 mt-0.5 block leading-normal">{char.personality}</span>
                                  </p>
                                  <p>
                                    <strong className="text-indigo-400 block font-normal text-[9px] uppercase tracking-wider">{ui.charBackstory}</strong>
                                    <span className="text-slate-300 mt-0.5 block leading-relaxed line-clamp-3">{char.backstory}</span>
                                  </p>
                                  <div className="pt-2 border-t border-indigo-950/20">
                                    <strong className="text-pink-400 block font-normal text-[9px] uppercase tracking-wider">
                                      🗣️ {lang === "English" ? "Speech Pattern / Dialect Tone" : "भाषण शैली और लहजा / टोन"}
                                    </strong>
                                    <input
                                      type="text"
                                      value={char.tone || ""}
                                      onChange={(e) => updateCharacterField(char.id, "tone", e.target.value)}
                                      placeholder={lang === "English" ? "e.g. Speaks in dry, short sarcasms..." : "उदा. धीमी गंभीर आवाज़, व्यंग्यात्मक टोन..."}
                                      className="w-full mt-1 bg-[#0b1228]/85 border border-indigo-950/60 focus:border-indigo-500/50 rounded px-2 py-1 text-[10.5px] text-slate-200 outline-none transition-colors"
                                    />
                                    <p className="text-[8.5px] text-slate-500 mt-1 leading-snug">
                                      {lang === "English" 
                                        ? "Defines the custom speech pattern or dialect which the AI follows for dialogue consistency."
                                        : "यह पात्र के संवादों के सृजन के दौरान उसकी शैली व टोन को सुसंगत रखने में सहायता करेगा।"}
                                    </p>
                                  </div>

                                  {/* TTS Voice Assignment */}
                                  <div className="pt-2 border-t border-indigo-950/20">
                                    <strong className="text-cyan-400 block font-normal text-[9px] uppercase tracking-wider mb-1">
                                      🎙️ {lang === "English" ? "Story Voice Actor Casting" : "कहानी वाचन आवाज़ चुनाव"}
                                    </strong>
                                    <div className="flex gap-1.5 mt-1">
                                      <button
                                        type="button"
                                        onClick={() => updateCharacterField(char.id, "gender", "male")}
                                        className={`flex-1 py-1 px-1.5 rounded-md font-mono text-[9px] flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                                          (char.gender || "male") === "male"
                                            ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-400 font-bold"
                                            : "bg-[#030611] border-slate-900 text-slate-500 hover:text-slate-300"
                                        }`}
                                      >
                                        👨 {lang === "English" ? "Male" : "पुरुष"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => updateCharacterField(char.id, "gender", "female")}
                                        className={`flex-1 py-1 px-1.5 rounded-md font-mono text-[9px] flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                                          char.gender === "female"
                                            ? "bg-pink-500/20 border-pink-500/40 text-pink-400 font-bold"
                                            : "bg-[#030611] border-slate-900 text-slate-500 hover:text-slate-300"
                                        }`}
                                      >
                                        👩 {lang === "English" ? "Female" : "महिला"}
                                      </button>
                                    </div>
                                    <p className="text-[8.5px] text-slate-500 mt-1 leading-snug">
                                      {lang === "English"
                                        ? "Set voice gender for text-to-speech recitation."
                                        : "ऑडियो कहानी वाचन के लिए आवाज़ का लिंक सेट करें।"}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Interactive Avatar synthesis panel expanded wrapper */}
                              {isActiveConfig && (
                                <div className="border-t border-indigo-500/25 pt-2.5 mt-2 space-y-3 bg-indigo-950/15 p-2.5 rounded-lg animate-fade-in text-left">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[9px] font-bold text-indigo-300 tracking-wider uppercase">
                                      ✨ {lang === "English" ? "AI Portrait Generator" : "एआई चित्र निर्माता"}
                                    </span>
                                    <button 
                                      onClick={() => setActiveAvatarCharId(null)}
                                      className="text-slate-400 hover:text-white transition-all text-[9.5px]"
                                    >
                                      ✕ Close
                                    </button>
                                  </div>

                                  {/* Preset style Quickchips */}
                                  <div className="space-y-1">
                                    <span className="text-[8.5px] font-mono text-slate-400 uppercase tracking-tight block">
                                      {lang === "English" ? "1. Select Cinematic Style Genre" : "1. सिनेमाई चित्र शैली चुनें"}
                                    </span>
                                    <div className="flex flex-wrap gap-1">
                                      {presetsList.map(pr => (
                                        <button
                                          key={pr.value}
                                          type="button"
                                          onClick={() => {
                                            setAvatarFormPreset(pr.value);
                                            // Auto combine character specs with selected preset guidelines
                                            const computedPrompt = `${char.name}, a ${char.role} character dossier, ${pr.hint}, fantasy novel illustration style`;
                                            setAvatarFormPrompt(computedPrompt);
                                          }}
                                          className={`text-[9px] px-2 py-1 rounded border transition-all ${
                                            avatarFormPreset === pr.value 
                                              ? "bg-indigo-600 border-indigo-500 text-white font-bold"
                                              : "bg-[#0b1228] border-indigo-950/60 text-slate-400 hover:text-white"
                                          }`}
                                        >
                                          {pr.name}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  {/* Custom prompt text form guidance description */}
                                  <div className="space-y-1">
                                    <div className="flex justify-between items-center text-[8.5px] font-mono text-slate-400 uppercase tracking-tight">
                                      <span>{lang === "English" ? "2. Refine Portrait Guidelines" : "2. चित्र दिशानिर्देश परिष्कृत करें"}</span>
                                      <span className="text-[8px] text-slate-500">Seed-based</span>
                                    </div>
                                    <input
                                      type="text"
                                      value={avatarFormPrompt}
                                      onChange={e => setAvatarFormPrompt(e.target.value)}
                                      placeholder={lang === "English" ? "e.g. Glowing eyes, mechanical shoulder implants..." : "उदा. चमकती आँखे, दिव्य कवच..."}
                                      className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-1.5 text-[10.5px] text-slate-200 outline-none"
                                    />
                                  </div>

                                  {/* Direct Image URL fallback insertion option */}
                                  <div className="space-y-1">
                                    <div className="flex justify-between items-center text-[8.5px] font-mono text-slate-400 uppercase tracking-tight">
                                      <span>{lang === "English" ? "Or Bind Custom Image Link" : "या कस्टम चित्र लिंक दर्ज करें"}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="url"
                                        value={avatarFormUrl}
                                        onChange={e => setAvatarFormUrl(e.target.value)}
                                        placeholder="https://images.unsplash.com/... or files/photo.png"
                                        className="flex-1 bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-1 text-[10px] text-slate-200 font-mono outline-none"
                                      />
                                      {avatarFormUrl.trim() && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            updateCharacterAvatar(char.id, avatarFormUrl);
                                            setActiveAvatarCharId(null);
                                          }}
                                          className="bg-emerald-600 hover:bg-emerald-555 text-white font-bold text-[9px] px-2 py-1.5 rounded cursor-pointer"
                                        >
                                          Apply Link
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {/* Trigger action buttons */}
                                  <div className="flex justify-end gap-1.5 border-t border-indigo-950/40 pt-2 text-[10px]">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        // Erase avatar
                                        updateCharacterAvatar(char.id, "");
                                        setAvatarFormUrl("");
                                        setActiveAvatarCharId(null);
                                      }}
                                      className="text-rose-400 bg-rose-500/5 hover:bg-rose-500/15 font-semibold px-2 py-1.5 rounded transition-all cursor-pointer"
                                    >
                                      Erase Profile
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isSynthesizingAvatar}
                                      onClick={() => {
                                        setIsSynthesizingAvatar(true);
                                        // Simulate a gorgeous AI synthesis time
                                        setTimeout(() => {
                                          const finalSeed = avatarFormPrompt ? avatarFormPrompt : char.personality;
                                          const generatedPortraitUrl = `https://picsum.photos/seed/${encodeURIComponent(char.name + "-" + finalSeed)}/400/400`;
                                          updateCharacterAvatar(char.id, generatedPortraitUrl);
                                          setIsSynthesizingAvatar(false);
                                          setActiveAvatarCharId(null);
                                        }, 1400);
                                      }}
                                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-1.5 rounded shadow shadow-indigo-500/10 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                    >
                                      {isSynthesizingAvatar ? "Synthesizing AI Art..." : "Generate AI Art"}
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Toggle editor button explicitly at card bottom */}
                              {!isActiveConfig && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveAvatarCharId(char.id);
                                    setAvatarFormUrl(char.avatarUrl || "");
                                    setAvatarFormPrompt(char.personality || "cinematic masterpiece portrait");
                                    setAvatarFormPreset("");
                                  }}
                                  className="w-full mt-2.5 text-center bg-indigo-950/15 border border-indigo-950/30 hover:border-indigo-500/20 hover:text-indigo-300 text-slate-400 text-[10.5px] py-1.5 rounded-lg font-medium transition-all"
                                >
                                  {char.avatarUrl 
                                    ? (lang === "English" ? "⚙️ Manage Profile Image" : "⚙️ प्रोफ़ाइल चित्र प्रबंधित करें")
                                    : (lang === "English" ? "🎭 Associate AI Profile Image" : "🎭 एआई प्रोफ़ाइल चित्र जोड़ें")}
                                </button>
                              )}
                            </div>
                          );
                        })}
                        </div>
                      </div>
                    )}

                    {/* Tab 3: Storyboard Arcs containing tension timeline */}
                    {step3Tab === "arcs" && (
                      <div className="space-y-5 animate-fade-in flex-1 flex flex-col justify-between">
                        
                        {/* Masterclass storyboard generation action banner */}
                        <div className="bg-gradient-to-r from-indigo-950/40 to-indigo-900/15 border border-indigo-500/20 p-4 rounded-xl space-y-3 text-left">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                                🎭 {lang === "English" ? "Manga Masterclass Storyboarder" : "मंगा मास्टरक्लास स्टोरीबोर्ड"}
                                {blueprint.storyArcs.length === 5 ? (
                                  <span className="text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-2 py-0.5 rounded font-mono font-bold tracking-wider uppercase">
                                    5-BEAT ACTIVE
                                  </span>
                                ) : (
                                  <span className="text-[9px] bg-indigo-950 text-slate-400 border border-indigo-950/40 px-2 py-0.5 rounded font-mono">
                                    {blueprint.storyArcs.length} BEATS
                                  </span>
                                )}
                              </h4>
                              <p className="text-[11px] text-slate-300 leading-relaxed max-w-2xl">
                                {lang === "English" 
                                  ? "Remix this story into exactly 5 high-impact storyboard beats, utilizing Eiichiro Oda's grand mysteries, Naoki Urasawa's psychological secrets, and Tatsuki Fujimoto's intense emotional pacing."
                                  : "अपनी कहानी को ठीक 5 उच्च-प्रभाव वाले स्टोरीबोर्ड चरणों में बदलें, जिसमें ओडा के भव्य रहस्य, उरासावा के मनोवैज्ञानिक रहस्य और फुजीमोटो के तीव्र भावनात्मक उतार-चढ़ाव शामिल हैं।"}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={isSynthesizingStoryboard}
                              onClick={handleGenerateMasterclassStoryboard}
                              className="shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow shadow-indigo-500/10 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                            >
                              {isSynthesizingStoryboard ? (
                                <>
                                  <span className="animate-spin inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full" />
                                  {lang === "English" ? "Synthesizing Arcs..." : "बीट्स तैयार हो रहे हैं..."}
                                </>
                              ) : (
                                <>
                                  ✨ {lang === "English" ? "Synthesize 5 Master Beats" : "5 मास्टर बीट्स बदलें"}
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Dynamic Horizontal Tension Meter Curve visualization */}
                        <div className="bg-[#050814]/60 border border-indigo-950/40 p-4 rounded-xl">
                          <h4 className="text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-4">
                            {ui.arcTension} (Timeline Map)
                          </h4>
                          <div className="relative h-16 w-full flex items-center mt-3 px-4">
                            {/* Line connecting beats */}
                            <div className="absolute left-6 right-6 h-0.5 bg-indigo-950" />
                            <div className="absolute left-6 right-6 h-0.5 bg-gradient-to-r from-indigo-500 to-rose-500" />
                            
                            <div className="w-full flex justify-between relative z-10">
                              {blueprint.storyArcs.map((arc, index) => {
                                return (
                                  <div key={arc.id || index} className="flex flex-col items-center">
                                    <div
                                      style={{ transform: `scale(${1 + arc.tension / 200})` }}
                                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-bold text-white shadow-md transition-all ${
                                        arc.tension > 75 
                                          ? "bg-rose-500 shadow-rose-500/20" 
                                          : arc.tension > 45 
                                            ? "bg-indigo-500 shadow-indigo-500/20" 
                                            : "bg-cyan-550 bg-cyan-500 shadow-cyan-500/20"
                                      }`}
                                      title={`Tension: ${arc.tension}%`}
                                    >
                                      {index + 1}
                                    </div>
                                    <span className="text-[9px] text-slate-400 font-mono mt-2 text-center max-w-[80px] truncate leading-tight block">
                                      {arc.title}
                                    </span>
                                    <span className="text-[9px] text-indigo-400 font-bold font-mono mt-0.5">
                                      {arc.tension}%
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Storyboard beats grid detail summary */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-2">
                          {blueprint.storyArcs.map((arc, index) => (
                            <div
                              key={arc.id || index}
                              className="bg-[#050814]/40 border border-[#131b33] p-3.5 rounded-lg flex flex-col justify-between gap-2 text-xs"
                            >
                              <div>
                                <h4 className="font-bold text-white flex items-center gap-1.5">
                                  <span className="text-[10px] bg-indigo-505/10 text-indigo-400 border border-indigo-500/10 w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold">
                                    {index + 1}
                                  </span>
                                  {arc.title}
                                </h4>
                                <p className="text-slate-300 leading-relaxed text-[11px] mt-1">
                                  {arc.description}
                                </p>
                                
                                {/* Human Author Resonance Box */}
                                <div className="bg-[#060b1e]/60 border border-indigo-500/10 p-3 rounded-lg space-y-1.5 mt-3 text-left">
                                  <span className="text-[10.5px] font-mono text-indigo-400 block font-bold">🎭 Emotional Subtext & Character Friction</span>
                                  <p className="text-[10.5px] text-slate-400 leading-relaxed">
                                    {lang === "English"
                                      ? `Force ${blueprint.characters[0]?.name || "the protagonist"} to face an ideological confrontation here. Their outer goal opposes a secret oath or a deep duty they feel toward ${blueprint.characters[2]?.name || "their companion"}.`
                                      : `यहाँ ${blueprint.characters[0]?.name || "नायक"} को वैचारिक आंतरिक द्वंद्व का सामना करना होगा। उनके बाहरी उद्देश्य और उनके साथी ${blueprint.characters[2]?.name || "मित्र"} के प्रति गहरे कर्तव्य के बीच तनाव बढ़ेगा।`}
                                  </p>
                                  <span className="text-[9px] text-amber-400 font-medium bg-amber-500/5 border border-amber-500/15 px-2 py-0.5 rounded block w-fit font-mono">
                                    Author Drafting Guideline: {index === 0 ? "Establish nostalgic silence, let core relationships shine before events accelerate." : index === 4 ? "A human climax must satisfy the emotional wounds, not just the physical conflict." : "Use contrasting tones - let a humorous quirk build empathy right before a dark revelation."}
                                  </span>
                                </div>
                              </div>
                              <div className="border-t border-indigo-950/30 pt-2 mt-2 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                                <span>🎯 {ui.arcGoal}: {arc.goal}</span>
                                <span className="text-purple-400">📈 {arc.emotional_progression}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tab 4: World Building Database */}
                    {step3Tab === "world_building" && (
                      <div className="space-y-4 animate-fade-in flex-1 flex flex-col justify-between">
                        {/* Notice info banner */}
                        <div className="bg-emerald-950/15 border border-emerald-500/25 p-3 rounded-lg flex items-start gap-2.5">
                          <span className="text-emerald-400 p-0.5 mt-0.5">🌟</span>
                          <div>
                            <p className="text-[11px] font-bold text-emerald-400">
                              {lang === "English" ? "Active World Consistency Engine" : "सक्रिय विश्व संगति प्रणाली"}
                            </p>
                            <p className="text-[10px] text-slate-300 leading-relaxed font-sans mt-0.5">
                              {lang === "English" 
                                ? "Every location, timeline milestone, custom, and relic added below will be actively mapped and used by Gemini during the chapter draft generation to ensure pristine coherence of world history!"
                                : "नीचे जोड़े गए प्रत्येक स्थान, ऐतिहासिक कालक्रम, परंपराओं और अमूल्य धरोहरों को जेमिनी अध्याय लेखन में स्वचालित रूप से समाहित करेगा ताकी सम्पूर्ण उपन्यास में पूर्ण सुसंगतता बनी रहे!"}
                            </p>
                          </div>
                        </div>

                        {/* Interactive Sub-tabs for locations, timeline, culture, artifacts */}
                        <div className="flex flex-wrap items-center gap-1.5 bg-[#030611] p-1.5 rounded-lg border border-indigo-950/40">
                          <button
                            onClick={() => { setWbCategory("locations"); setIsWbModalOpen(false); }}
                            className={`flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-md font-medium transition-all ${
                              wbCategory === "locations" 
                                ? "bg-indigo-600 text-white shadow"
                                : "text-slate-400 hover:text-white hover:bg-slate-900"
                            }`}
                          >
                            🗺️ {lang === "English" ? "Locations & Realms" : "स्थान और क्षेत्र"}
                          </button>
                          <button
                            onClick={() => { setWbCategory("timeline"); setIsWbModalOpen(false); }}
                            className={`flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-md font-medium transition-all ${
                              wbCategory === "timeline"
                                ? "bg-indigo-600 text-white shadow"
                                : "text-slate-400 hover:text-white hover:bg-slate-900"
                            }`}
                          >
                            ⏳ {lang === "English" ? "Historical Timeline" : "इतिहास कालक्रम"}
                          </button>
                          <button
                            onClick={() => { setWbCategory("culture"); setIsWbModalOpen(false); }}
                            className={`flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-md font-medium transition-all ${
                              wbCategory === "culture"
                                ? "bg-indigo-600 text-white shadow"
                                : "text-slate-400 hover:text-white hover:bg-slate-900"
                            }`}
                          >
                            🎭 {lang === "English" ? "Society & Customs" : "आचार और समाज"}
                          </button>
                          <button
                            onClick={() => { setWbCategory("artifacts"); setIsWbModalOpen(false); }}
                            className={`flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-md font-medium transition-all ${
                              wbCategory === "artifacts"
                                ? "bg-indigo-600 text-white shadow"
                                : "text-slate-400 hover:text-white hover:bg-slate-900"
                            }`}
                          >
                            🔮 {lang === "English" ? "Relics & Artifacts" : "धроहरें और वस्तुएं"}
                          </button>
                        </div>

                        {/* Form state toggler button */}
                        {!isWbModalOpen && (
                          <div className="flex items-center justify-between border-b border-indigo-950/20 pb-2">
                            <span className="text-xs font-bold text-slate-300 capitalize">
                              {wbCategory} ({((blueprint.world_building?.[wbCategory] as any[]) || []).length})
                            </span>
                            <button
                              onClick={() => {
                                setWbEditingId(null);
                                // Reset form values
                                setFormLocName(""); setFormLocDesc(""); setFormLocClimate(""); setFormLocSensory(""); setFormLocFaction("");
                                setFormTimeYear(""); setFormTimeEvent(""); setFormTimeFigures(""); setFormTimeDesc("");
                                setFormCultTradition(""); setFormCultDialect(""); setFormCultCustoms("");
                                setFormArtName(""); setFormArtDesc(""); setFormArtSignificance(""); setFormArtOwner("");
                                setIsWbModalOpen(true);
                              }}
                              className="bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-500/10 hover:text-white text-indigo-400 px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wider uppercase transition-all flex items-center gap-1"
                            >
                              ➕ {lang === "English" ? "Create New Aspect" : "नया पहलू जोड़ें"}
                            </button>
                          </div>
                        )}

                        {/* Form Fields Renderer */}
                        {isWbModalOpen && (
                          <div className="bg-[#0b1228] border border-indigo-500/20 p-4 rounded-xl space-y-3 animate-fade-in text-xs">
                            <div className="flex items-center justify-between border-b border-indigo-950/40 pb-2">
                              <h4 className="font-bold text-white uppercase text-[10px] tracking-wider text-indigo-400">
                                {wbEditingId 
                                  ? (lang === "English" ? "✍️ Edit Aspect Details" : "✍️ विवरण संपादित करें")
                                  : (lang === "English" ? "➕ Synthesize New World Element" : "➕ नया विश्व तत्व सम्मिश्रित करें")}
                              </h4>
                              <button 
                                onClick={() => setIsWbModalOpen(false)}
                                className="text-slate-400 hover:text-white transition-all"
                              >
                                <X size={15} />
                              </button>
                            </div>

                            {/* Location form */}
                            {wbCategory === "locations" && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Location Name" : "स्थान का नाम"} *</label>
                                  <input 
                                    type="text" 
                                    value={formLocName} 
                                    onChange={e => setFormLocName(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Whispering Docks" : "उदा. मौन नौकाघाट"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Control Faction" : "अधिकार गुट / संस्था"}</label>
                                  <input 
                                    type="text" 
                                    value={formLocFaction} 
                                    onChange={e => setFormLocFaction(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Iron Guild" : "उदा. लौह गिल्ड"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Climate & Atmosphere Vibe" : "मौसम और वातावरण"}</label>
                                  <input 
                                    type="text" 
                                    value={formLocClimate} 
                                    onChange={e => setFormLocClimate(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Freezing steam fog, neon glare" : "उदा. बर्फीला कोहरा, पीली रोशनी"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Sensory Metaphors" : "संवेदी विवरण (गंध/ध्वनि)"}</label>
                                  <input 
                                    type="text" 
                                    value={formLocSensory} 
                                    onChange={e => setFormLocSensory(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Smell of burnt grease, rhythmic ticking" : "उदा. जलते तेल की गंध, लगातार टिक-टिक करती ध्वनि"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Lore Description" : "विस्तृत विवरण"}</label>
                                  <textarea 
                                    rows={2}
                                    value={formLocDesc} 
                                    onChange={e => setFormLocDesc(e.target.value)}
                                    placeholder={lang === "English" ? "What secrets lie in this place?" : "इस स्थान में क्या रहस्य छुपे हैं?"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none custom-scrollbar resize-none"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Timeline form */}
                            {wbCategory === "timeline" && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Era or Year" : "युग या वर्ष"} *</label>
                                  <input 
                                    type="text" 
                                    value={formTimeYear} 
                                    onChange={e => setFormTimeYear(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Year of the First Solar Tithe" : "उदा. सूर्य-अभिषेक का वर्ष 12"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Event Name" : "ऐतिहासिक घटना मुख्य शीर्षक"} *</label>
                                  <input 
                                    type="text" 
                                    value={formTimeEvent} 
                                    onChange={e => setFormTimeEvent(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Siege of the Deep" : "उदा. गहराइयों की घेराबंदी"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Key Figures Involved" : "शामिल मुख्य पात्र / नायक"}</label>
                                  <input 
                                    type="text" 
                                    value={formTimeFigures} 
                                    onChange={e => setFormTimeFigures(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Magister Kaelen, Julian Vance" : "उदा. महाधिपति अर्कस, देवव्रत"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Event Description & Consequences" : "घटना का परिणाम और संपूर्ण विवरण"}</label>
                                  <textarea 
                                    rows={2}
                                    value={formTimeDesc} 
                                    onChange={e => setFormTimeDesc(e.target.value)}
                                    placeholder={lang === "English" ? "What historical fallout happened here?" : "इतिहास पर इस घटना का क्या प्रभाव पड़ा?"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none custom-scrollbar resize-none"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Culture form */}
                            {wbCategory === "culture" && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Tradition / Societal Belief" : "परंपरा या सामाजिक विश्वास"} *</label>
                                  <input 
                                    type="text" 
                                    value={formCultTradition} 
                                    onChange={e => setFormCultTradition(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. The Quiet Tithe" : "उदा. मूक आहुति"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Slang & Dialects" : "भाषाई लहजा या बोलियाँ"}</label>
                                  <input 
                                    type="text" 
                                    value={formCultDialect} 
                                    onChange={e => setFormCultDialect(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Brass Argot, High Alorian" : "उदा. तांबे की सांकेतिक भाषा"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Customs & Taboos" : "रीति-रिवाज और वर्जनाएं (क्या मना है)"}</label>
                                  <textarea 
                                    rows={2}
                                    value={formCultCustoms} 
                                    onChange={e => setFormCultCustoms(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Forbidden to talk about lost people or write memoirs without license." : "उदा. लाइसेंस के बिना पुराने संस्मरण लिखना राष्ट्रद्रोह माना जाता है।"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none custom-scrollbar resize-none"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Artifact form */}
                            {wbCategory === "artifacts" && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Artifact Name" : "धроहर का नाम"} *</label>
                                  <input 
                                    type="text" 
                                    value={formArtName} 
                                    onChange={e => setFormArtName(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Timekeeper Guild Key" : "उदा. समयपाल संघ की अनमोल चाबी"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Current Owner / Guardian" : "वर्तमान संरक्षक / स्वामी"}</label>
                                  <input 
                                    type="text" 
                                    value={formArtOwner} 
                                    onChange={e => setFormArtOwner(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. Julian Vance" : "उदा. देवव्रत"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Core Powers & Significance" : "शक्ति, महत्व और कार्यप्रणाली"}</label>
                                  <input 
                                    type="text" 
                                    value={formArtSignificance} 
                                    onChange={e => setFormArtSignificance(e.target.value)}
                                    placeholder={lang === "English" ? "Why is this artifact sought after?" : "इस वस्तु के पीछे सभी क्यों पड़े हैं?"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none"
                                  />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                  <label className="text-[10px] text-slate-400 uppercase tracking-tight font-semibold block">{lang === "English" ? "Description & Aesthetic Lore" : "रूप-रंग और विस्तृत महत्व"}</label>
                                  <textarea 
                                    rows={2}
                                    value={formArtDesc} 
                                    onChange={e => setFormArtDesc(e.target.value)}
                                    placeholder={lang === "English" ? "e.g. A hollow, ticking capsule with cold brass dials and intricate engraving." : "उदा. नक्काशीदार ठंडे पीतल से बनी एक खोखली मंजूषा जिसके ऊपर गियर घूमते हैं।"}
                                    className="w-full bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded p-2 text-slate-100 outline-none custom-scrollbar resize-none"
                                  />
                                </div>
                              </div>
                            )}

                            {/* Trigger Save Actions */}
                            <div className="flex justify-end gap-2 border-t border-indigo-950/40 pt-2 text-[11px]">
                              <button
                                type="button"
                                onClick={() => setIsWbModalOpen(false)}
                                className="bg-slate-900 text-slate-400 hover:text-white border border-slate-800 px-4 py-1.5 rounded"
                              >
                                {lang === "English" ? "Cancel" : "रद्द करें"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  // Validation check
                                  if (wbCategory === "locations" && !formLocName.trim()) return alert(lang === "English" ? "Name required!" : "नाम आवश्यक है!");
                                  if (wbCategory === "timeline" && (!formTimeYear.trim() || !formTimeEvent.trim())) return alert(lang === "English" ? "Year & Event required!" : "वर्ष और घटना आवश्यक है!");
                                  if (wbCategory === "culture" && !formCultTradition.trim()) return alert(lang === "English" ? "Tradition belief required!" : "परंपरा आवश्यक है!");
                                  if (wbCategory === "artifacts" && !formArtName.trim()) return alert(lang === "English" ? "Artifact name required!" : "धरोहर नाम आवश्यक है!");

                                  updateBlueprintWorldBuilding((currentWb) => {
                                    const id = wbEditingId || "wbi-" + Date.now();
                                    
                                    if (wbCategory === "locations") {
                                      const newLoc: LocationItem = {
                                        id, name: formLocName, description: formLocDesc, climate: formLocClimate, sensory: formLocSensory, faction: formLocFaction
                                      };
                                      const locs = wbEditingId 
                                        ? (currentWb.locations || []).map(l => l.id === wbEditingId ? newLoc : l)
                                        : [...(currentWb.locations || []), newLoc];
                                      return { ...currentWb, locations: locs };
                                    } 
                                    else if (wbCategory === "timeline") {
                                      const newEv: TimelineEvent = {
                                        id, year: formTimeYear, event: formTimeEvent, figures: formTimeFigures, description: formTimeDesc
                                      };
                                      const evs = wbEditingId
                                        ? (currentWb.timeline || []).map(e => e.id === wbEditingId ? newEv : e)
                                        : [...(currentWb.timeline || []), newEv];
                                      return { ...currentWb, timeline: evs };
                                    }
                                    else if (wbCategory === "culture") {
                                      const newCult: CulturalDetail = {
                                        id, tradition: formCultTradition, dialect: formCultDialect, customs: formCultCustoms
                                      };
                                      const cultures = wbEditingId
                                        ? (currentWb.culture || []).map(c => c.id === wbEditingId ? newCult : c)
                                        : [...(currentWb.culture || []), newCult];
                                      return { ...currentWb, culture: cultures };
                                    }
                                    else {
                                      const newArt: ArtifactItem = {
                                        id, name: formArtName, description: formArtDesc, significance: formArtSignificance, owner: formArtOwner
                                      };
                                      const arts = wbEditingId
                                        ? (currentWb.artifacts || []).map(a => a.id === wbEditingId ? newArt : a)
                                        : [...(currentWb.artifacts || []), newArt];
                                      return { ...currentWb, artifacts: arts };
                                    }
                                  });

                                  setIsWbModalOpen(false);
                                }}
                                className="bg-indigo-600 hover:bg-indigo-500 font-bold px-4 py-1.5 rounded text-white shadow shadow-indigo-500/10 cursor-pointer"
                              >
                                {lang === "English" ? "Save Coherence Element" : "पहलू सहेजें"}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* List Renderer */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[350px] overflow-y-auto pr-1.5 custom-scrollbar">
                          {(((blueprint.world_building?.[wbCategory] || []) as any[]).length === 0) ? (
                            <div className="md:col-span-2 text-center py-8 border border-dashed border-indigo-950/25 rounded-xl bg-[#030611] flex flex-col items-center justify-center p-4">
                              <p className="text-xs text-slate-500 font-mono">
                                {lang === "English" 
                                  ? `No custom ${wbCategory} registered yet.` 
                                  : `अभी तक कोई ${wbCategory} पंजीकृत नहीं किया गया है।`}
                              </p>
                            </div>
                          ) : (
                            ((blueprint.world_building?.[wbCategory] || []) as any[]).map((item) => {
                              return (
                                <div 
                                  key={item.id}
                                  className="bg-[#050814]/75 border border-indigo-950/55 p-3.5 rounded-lg flex flex-col justify-between gap-3 text-xs shadow-sm hover:border-indigo-500/35 transition-all hover:translate-y-[-1px]"
                                >
                                  <div>
                                    <div className="flex items-center justify-between mb-1 gap-2">
                                      <h5 className="font-bold text-slate-100 flex items-center gap-1.5 leading-tight truncate">
                                        <Sparkles size={11} className="text-indigo-400 shrink-0" />
                                        {item.name || item.event || item.tradition}
                                      </h5>
                                      {/* Controls */}
                                      <div className="flex items-center gap-1 font-sans shrink-0">
                                        <button
                                          onClick={() => {
                                            setWbEditingId(item.id);
                                            // Prepopulate states
                                            if (wbCategory === "locations") {
                                              setFormLocName(item.name || ""); setFormLocDesc(item.description || ""); setFormLocClimate(item.climate || ""); setFormLocSensory(item.sensory || ""); setFormLocFaction(item.faction || "");
                                            } else if (wbCategory === "timeline") {
                                              setFormTimeYear(item.year || ""); setFormTimeEvent(item.event || ""); setFormTimeFigures(item.figures || ""); setFormTimeDesc(item.description || "");
                                            } else if (wbCategory === "culture") {
                                              setFormCultTradition(item.tradition || ""); setFormCultDialect(item.dialect || ""); setFormCultCustoms(item.customs || "");
                                            } else {
                                              setFormArtName(item.name || ""); setFormArtDesc(item.description || ""); setFormArtSignificance(item.significance || ""); setFormArtOwner(item.owner || "");
                                            }
                                            setIsWbModalOpen(true);
                                          }}
                                          className="text-slate-400 hover:text-white border border-[#131b33] hover:border-indigo-500/30 p-1 rounded transition-all cursor-pointer"
                                          title={lang === "English" ? "Edit" : "संपादित करें"}
                                        >
                                          <Edit3 size={11} />
                                        </button>
                                        <button
                                          onClick={() => {
                                            if (window.confirm(lang === "English" ? "Erase this element from universe?" : "इस तत्व को हटाना चाहते हैं?")) {
                                              updateBlueprintWorldBuilding((currentWb) => {
                                                const list = ((currentWb[wbCategory] || []) as any[]).filter(i => i.id !== item.id);
                                                return { ...currentWb, [wbCategory]: list };
                                              });
                                            }
                                          }}
                                          className="text-rose-500 hover:text-rose-400 border border-[#131b33] hover:border-rose-500/15 p-1 rounded transition-all cursor-pointer"
                                          title={lang === "English" ? "Erase" : "हटाएं"}
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      </div>
                                    </div>

                                    {/* Location specifications */}
                                    {wbCategory === "locations" && (
                                      <div className="space-y-1.5 mt-2">
                                        <p className="text-slate-300 antialiased leading-relaxed text-[11px] text-left">{item.description}</p>
                                        <div className="grid grid-cols-2 gap-1 text-[9px] font-mono text-slate-400 mt-2 border-t border-indigo-950/20 pt-1.5 text-left">
                                          <div>🎭 {lang === "English" ? "Faction" : "अधिकार"}: <span className="text-slate-200">{item.faction || "N/A"}</span></div>
                                          <div>💨 {lang === "English" ? "Climate" : "जलवायु"}: <span className="text-slate-200">{item.climate || "N/A"}</span></div>
                                          <div className="col-span-2">🔔 {lang === "English" ? "Sensory" : "संवेदी"}: <span className="text-slate-200 truncate block">{item.sensory || "N/A"}</span></div>
                                        </div>
                                      </div>
                                    )}

                                    {/* Timeline specifications */}
                                    {wbCategory === "timeline" && (
                                      <div className="space-y-1.5 mt-2">
                                        <span className="inline-block text-[9px] font-mono text-indigo-400 bg-indigo-500/5 px-2 py-0.5 rounded border border-indigo-500/10">{item.year}</span>
                                        <p className="text-slate-300 antialiased leading-relaxed text-[11px] mt-1.5 text-left">{item.description}</p>
                                        {item.figures && (
                                          <div className="text-[9px] font-mono text-slate-400 mt-2 border-t border-indigo-950/20 pt-1.5 text-left">
                                            👥 {lang === "English" ? "Actors" : "शामिल पात्र"}: <span className="text-slate-200">{item.figures}</span>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* Culture specifications */}
                                    {wbCategory === "culture" && (
                                      <div className="space-y-1.5 mt-2">
                                        <p className="text-slate-300 antialiased leading-relaxed text-[11px] text-left">{item.customs}</p>
                                        {item.dialect && (
                                          <div className="text-[9px] font-mono text-slate-400 mt-2 border-t border-indigo-950/20 pt-1.5 text-left">
                                            🗣️ {lang === "English" ? "Dialect" : "बोली/लहजा"}: <span className="text-slate-200">{item.dialect}</span>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    {/* Artifact specifications */}
                                    {wbCategory === "artifacts" && (
                                      <div className="space-y-1.5 mt-2">
                                        <p className="text-slate-300 antialiased leading-relaxed text-[11px] text-left">{item.description}</p>
                                        <div className="grid grid-cols-2 gap-1 text-[9px] font-mono text-slate-400 mt-2 border-t border-indigo-950/20 pt-1.5 text-left">
                                          <div>🔑 {lang === "English" ? "Owner" : "स्वामी"}: <span className="text-indigo-300">{item.owner || "N/A"}</span></div>
                                          <div className="col-span-2 mt-1 font-sans text-slate-300 text-left">
                                            💡 <span className="font-mono text-[9px] text-slate-400">{lang === "English" ? "Power" : "शक्ति / रहस्य"}:</span> {item.significance}
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}

                    {/* Tab 5: Interactive Manga Storyboard Creator Studio */}
                    {step3Tab === "manga" && (
                      <div className="flex-1 flex flex-col gap-5 animate-fade-in text-left">
                        {/* Interactive Header for Manga Folder */}
                        <div className="bg-[#040813]/90 border border-pink-500/20 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <span className="text-3xl animate-spin-slow select-none">🎨</span>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5 font-mono">
                                  📁 {lang === "English" ? "Manga Draft & Storyboard Folder" : "📁 मंगा स्केच व स्टोरीबोर्ड फ़ोल्डर (ओपन)"}
                                </h3>
                                <span className="bg-pink-500/15 text-pink-400 text-[9px] font-mono px-2 py-0.5 rounded-full border border-pink-500/20">
                                  {mangaPanels.length} {lang === "English" ? "Active Panels" : "सक्रिय फ्रेम"}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-1 max-w-xl font-sans">
                                {lang === "English"
                                  ? "A dedicated publishing environment to draft comic layouts, dialogue bubbles, and action frames synchronized with your characters."
                                  : "एक विशिष्ट कॉमिक पब्लिशिंग वातावरण जहाँ आप पात्रों के संवाद गुब्बारे (speech bubbles), पृष्ठभूमि और एक्शन दृश्यों का स्टोरीबोर्ड तैयार कर सकते हैं।"}
                              </p>
                            </div>
                          </div>
                          
                          {/* Quick seed options */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              onClick={() => {
                                const extraNum = mangaPanels.length + 1;
                                const isHindi = lang === "Hindi";
                                const extra: MangaPanel = {
                                  id: `manga-p${Date.now()}`,
                                  panelNum: extraNum,
                                  layout: "actionFocus",
                                  illustrationPrompt: "Dynamic action frame showing characters colliding with high elemental powers.",
                                  charName: blueprint?.characters[0]?.name || (isHindi ? "नायक" : "Protagonist"),
                                  dialogueEn: "This isn't my final form!",
                                  dialogueHi: "यह मेरा अंतिम रूप नहीं है!",
                                  onomatopoeia: "ZAAAAAAAP!",
                                  soundColor: "text-cyan-400",
                                  backgroundGradient: "from-rose-950/40 via-purple-950/65 to-slate-950 border-rose-500/35",
                                  sketchStatus: "none"
                                };
                                setMangaPanels([...mangaPanels, extra]);
                                setSelectedPanelId(extra.id);
                              }}
                              className="bg-pink-600 hover:bg-pink-500 text-white text-[11px] font-mono font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-pink-950/20"
                            >
                              <span>➕</span> {lang === "English" ? "Add Frame" : "फ्रेम जोड़ें"}
                            </button>
                            
                            <button
                              onClick={handleAIAutoDraftManga}
                              disabled={isGeneratingManga}
                              className={`bg-indigo-950/60 hover:bg-slate-900 border border-indigo-500/20 text-indigo-200 hover:text-white text-[11px] font-mono px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${isGeneratingManga ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <span>🪄</span> {isGeneratingManga ? (lang === "English" ? "Generating..." : "मंगा बनाया जा रहा है...") : (lang === "English" ? "AI Auto-draft Line" : "एआई ऑटो-ड्राफ्ट मंगा")}
                            </button>
                          </div>
                        </div>

                        {/* Storyboard Workspace Area */}
                        {mangaPanels.length === 0 ? (
                          <div className="p-12 text-center bg-[#030611] rounded-2xl border border-slate-900 flex flex-col items-center justify-center">
                            <span className="text-4xl mb-2 animate-bounce">🎬</span>
                            <p className="text-xs text-slate-500 font-mono">
                              {lang === "English" ? "Manga panels drawer is empty." : "कोई कल्पित मंगा फ्रेम उपलब्ध नहीं है।"}
                            </p>
                          </div>
                        ) : (
                          (() => {
                            const filteredMangaPanels = mangaPanels.filter(p => mangaLayoutFilter === "all" || p.layout === mangaLayoutFilter);
                            return (
                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                                
                                {/* Left Col (4/12 width): List of Panels Stack */}
                                <div className="lg:col-span-4 flex flex-col gap-3 max-h-[500px] overflow-y-auto pr-1.5 custom-scrollbar">
                                  <div className="flex items-center justify-between border-b border-indigo-950/20 pb-2">
                                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold">
                                      {lang === "English" ? "Story Pages & Wireframes" : "कहानी पन्ने और वायरफ्रेम्स"}
                                    </span>
                                    <span className="text-[10px] font-mono text-pink-400 font-semibold text-right">
                                      {filteredMangaPanels.length === mangaPanels.length ? (
                                        `${mangaPanels.length} total`
                                      ) : (
                                        `${filteredMangaPanels.length} showing of ${mangaPanels.length}`
                                      )}
                                    </span>
                                  </div>

                                  {/* Layout Filter System */}
                                  <div className="bg-[#050918] border border-indigo-950 p-2.5 rounded-xl flex flex-col gap-1.5 shadow-sm">
                                    <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-wider block font-bold">
                                      🔍 {lang === "English" ? "Filter by Layout Type" : "लेआउट के अनुसार फ़िल्टर"}
                                    </span>
                                    <div className="flex flex-wrap gap-1.5">
                                      {[
                                        { key: "all", label: "All", labelHi: "सभी", icon: "🌌" },
                                        { key: "splash", label: "Splash", labelHi: "स्प्लैश", icon: "💥" },
                                        { key: "wide", label: "Wide", labelHi: "वाइड", icon: "🎞️" },
                                        { key: "actionFocus", label: "Action", labelHi: "एक्शन", icon: "⚡" },
                                        { key: "closeUp", label: "Close-Up", labelHi: "क्लोज़-अप", icon: "👁️" },
                                        { key: "twoGrid", label: "2-Split", labelHi: "स्प्लिट", icon: "📖" }
                                      ].map((filterOption) => {
                                        const isSelected = mangaLayoutFilter === filterOption.key;
                                        const count = filterOption.key === "all" 
                                          ? mangaPanels.length 
                                          : mangaPanels.filter(p => p.layout === filterOption.key).length;
                                        return (
                                          <button
                                            type="button"
                                            key={filterOption.key}
                                            onClick={() => setMangaLayoutFilter(filterOption.key as any)}
                                            className={`px-2 py-1 rounded-md text-[10px] transition-all flex items-center gap-1 cursor-pointer font-mono border ${
                                              isSelected
                                                ? "bg-pink-500/20 text-pink-400 border-pink-500/50 shadow-sm font-bold"
                                                : "bg-[#030611] text-slate-450 border-slate-900/60 hover:text-slate-200 hover:border-slate-800"
                                            }`}
                                          >
                                            <span>{filterOption.icon}</span>
                                            <span>{lang === "English" ? filterOption.label : filterOption.labelHi}</span>
                                            <span className={`text-[8.5px] px-1 rounded-full font-bold ml-0.5 ${
                                              isSelected ? "bg-pink-500/30 text-white" : "bg-slate-900 text-slate-500"
                                            }`}>{count}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <div className="flex flex-col gap-2.5">
                                    {filteredMangaPanels.length === 0 ? (
                                      <div className="p-8 text-center bg-[#030611]/70 rounded-xl border border-dashed border-indigo-950/40 flex flex-col items-center justify-center gap-2">
                                        <span className="text-xl">🔍</span>
                                        <p className="text-[10px] text-slate-500 font-mono">
                                          {lang === "English" ? "No panels match this layout filter." : "इस लेआउट फ़िल्टर से कोई मेल नहीं मिला।"}
                                        </p>
                                        <button
                                          type="button"
                                          onClick={() => setMangaLayoutFilter("all")}
                                          className="text-[9px] font-mono bg-pink-500/15 border border-pink-500/20 text-pink-400 px-2 py-1 rounded hover:bg-pink-500/30 transition-all cursor-pointer font-bold"
                                        >
                                          {lang === "English" ? "Clear Filter" : "फ़िल्टर हटाएं"}
                                        </button>
                                      </div>
                                    ) : (
                                      filteredMangaPanels.map((panel, pIdx) => {
                                  const isActive = panel.id === selectedPanelId;
                                  return (
                                    <button
                                      key={panel.id}
                                      onClick={() => {
                                        setSelectedPanelId(panel.id);
                                        setMangaDrawingProgress("");
                                      }}
                                      className={`p-3 rounded-xl text-left border relative transition-all duration-300 flex flex-col gap-2 select-none cursor-pointer group ${
                                        isActive
                                          ? "bg-indigo-950/45 border-pink-500/50 shadow-md shadow-pink-500/5 scale-[1.01]"
                                          : "bg-[#040813]/60 border-slate-900/80 hover:border-slate-800 hover:bg-slate-950/40"
                                      }`}
                                    >
                                      {/* Wireframe Thumbnail Mock box */}
                                      <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-lg border flex flex-col items-center justify-center relative overflow-hidden transition-all shrink-0 ${
                                          isActive 
                                            ? "border-pink-500/30 bg-gradient-to-br from-[#12132d] to-slate-950" 
                                            : "border-slate-850 bg-[#03050c]"
                                        }`}>
                                          {panel.layout === "splash" && (
                                            <div className="w-8 h-8 border border-dashed border-slate-600/40 rounded flex items-center justify-center text-[10px] text-slate-500 font-mono font-bold">SPLASH</div>
                                          )}
                                          {panel.layout === "closeUp" && (
                                            <div className="w-5 h-5 rounded-full border border-slate-700 bg-slate-800/10 text-[9px] text-slate-400 flex items-center justify-center">👁️</div>
                                          )}
                                          {panel.layout === "wide" && (
                                            <div className="w-8 h-3 border border-slate-700/60 rounded bg-slate-800/20 text-[6px] text-slate-500 text-center font-mono font-bold flex items-center justify-center">WIDE</div>
                                          )}
                                          {panel.layout === "twoGrid" && (
                                            <div className="grid grid-cols-2 gap-0.5 w-8 h-6 border border-slate-700">
                                              <div className="border-r border-slate-705 bg-indigo-500/5" />
                                              <div className="bg-pink-500/5" />
                                            </div>
                                          )}
                                          {panel.layout === "actionFocus" && (
                                            <div className="w-6 h-6 rotate-45 border border-red-500/10 bg-red-500/5 flex items-center justify-center text-[8px] text-rose-500 font-mono font-bold">⚡</div>
                                          )}

                                          {/* Dynamic sound overlay on mock preview */}
                                          <div className="absolute bottom-0 right-0 bg-[#030612]/92 border-t border-l border-slate-800 rounded-tl px-1 text-[7px] text-pink-400 font-mono scale-95 uppercase">
                                            {panel.onomatopoeia.split(" ")[0]}
                                          </div>
                                        </div>

                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-1.5">
                                            <span className="font-mono text-[9.5px] font-bold text-pink-400">
                                              PANEL #{pIdx + 1}
                                            </span>
                                            <span className="text-[8px] px-1 py-0.2 uppercase font-mono bg-[#11142a] text-slate-400 rounded leading-none">
                                              {panel.layout}
                                            </span>
                                          </div>
                                          
                                          {/* Character Tag */}
                                          <span className="text-[10px] font-mono text-slate-300 font-semibold block truncate mt-0.5 animate-fade-in">
                                            👤 {panel.charName}
                                          </span>
                                          
                                          {/* Short prompt preview */}
                                          <p className="text-[10px] text-slate-500 line-clamp-1 italic font-sans mt-0.5">
                                            {panel.illustrationPrompt}
                                          </p>
                                        </div>
                                      </div>

                                      {/* Indicator bullet */}
                                      {isActive && (
                                        <div className="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse" />
                                      )}
                                    </button>
                                  );
                                })
                                )}
                              </div>
                            </div>

                            {/* Right Col (8/12 width): High Fidelity Interactive Manga Page Screen */}
                            {(() => {
                              const activeP = filteredMangaPanels.find(p => p.id === selectedPanelId) || filteredMangaPanels[0] || mangaPanels[0];
                              if (!activeP) return null;
                              return (
                                <div className="lg:col-span-8 flex flex-col gap-4 animate-scale-up">
                                  {/* Dynamic Preview screen framing */}
                                  <div className={`p-5 rounded-2xl border bg-slate-950 ${activeP.backgroundGradient} shadow-xl relative overflow-hidden transition-all duration-500 min-h-[460px] flex flex-col justify-between`}>
                                    
                                    {/* Illustrated Photo Background suitable to the story theme and character design */}
                                    <div className="absolute inset-0 z-0">
                                      {activeP.renderedImage ? (
                                        <div className="relative w-full h-full">
                                          <img
                                            src={activeP.renderedImage}
                                            alt={activeP.illustrationPrompt}
                                            className="w-full h-full object-cover opacity-85 pointer-events-none transition-all duration-700"
                                            referrerPolicy="no-referrer"
                                          />
                                          {/* High-fidelity comic book screen tone and dark vignetting */}
                                          <div className="absolute inset-0 bg-gradient-to-t from-[#020308] via-transparent to-[#020308]/50" />
                                          <div className="absolute inset-0 bg-slate-950/25 lovey-grid opacity-30 pointer-events-none" />
                                        </div>
                                      ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-indigo-950/15 via-[#030612]/70 to-[#0c041c]/50 text-center">
                                          <span className="text-4xl animate-bounce mb-3 select-none">🖤🎨</span>
                                          <span className="text-xs font-mono text-pink-400 font-bold uppercase tracking-widest block">No High-Fi Scene Rendered Yet</span>
                                          <p className="text-[10px] text-slate-400 max-w-sm mt-1.5 leading-relaxed">
                                            {lang === "English"
                                              ? `Click "Render Sketch" to synthesize custom high-fidelity key art for ${activeP.charName} matching the visual story prompt.`
                                              : `"रेंडर स्केच" पर क्लिक करें ताकि इस सीन के लिए कड़ा आर्टवर्क प्रॉम्ट के अनुसार स्वचालित रूप से जनरेट हो सके।`}
                                          </p>
                                        </div>
                                      )}
                                    </div>

                                    {/* Action Screentone mesh simulation filter (lovey-grid retro feel) */}
                                    <div className="absolute inset-0 bg-slate-950/15 pointer-events-none lovey-grid opacity-35" />
                                    
                                    {/* Manga Action Speed Lines overlays for premium replit/lovable anime feel */}
                                    <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-white/5 to-transparent opacity-60 pointer-events-none z-10" />
                                    <div className="absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white/3 to-transparent opacity-30 pointer-events-none z-10" />
                                    <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white/3 to-transparent opacity-30 pointer-events-none z-10" />

                                    {/* Top Comic Book frame Header */}
                                    <div className="flex items-center justify-between relative z-10 text-[9px] font-mono tracking-widest text-slate-300 bg-slate-950/85 p-2 rounded-lg border border-slate-905 shadow-md">
                                      <span>COMIC CODE: MN-009A</span>
                                      <span className="text-pink-400 font-bold uppercase">{lang === "English" ? "Active Live Composition" : "लाइव कॉमिक पैनल कम्पोजिशन"}</span>
                                      <div className="flex items-center gap-2">
                                        <span>PAGE 0{activeP.panelNum}</span>
                                        {activeP.renderedImage && (
                                          <button
                                            type="button"
                                            onClick={() => handleDownloadMangaImage(activeP.renderedImage, activeP.charName)}
                                            className="bg-indigo-600/60 hover:bg-indigo-550 text-white font-sans font-bold px-1.5 py-0.5 rounded text-[8px] flex items-center gap-1 cursor-pointer select-none transition border border-indigo-505/20"
                                            title="Download this panel image"
                                          >
                                            <Download size={8} />
                                            <span>SAVE</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {/* Interactive Dialogue and Rendering Graphic in center of Canvas */}
                                    <div className="my-6 relative z-10 flex flex-col gap-4">
                                      
                                      {/* Dialogue Balloon Block (SPEECH BUBBLING) */}
                                      <div className="flex items-start gap-3 justify-center mb-1">
                                        <div className="bg-white text-slate-950 px-4 py-2.5 rounded-2xl text-xs font-bold shadow-xl border-2 border-slate-950 relative max-w-[80%] animate-fade-in group hover:scale-103 transition-transform">
                                          {/* speech pointer tail triangle */}
                                          <div className="absolute bottom-[-7px] left-6 w-3 h-3 bg-white border-b-2 border-r-2 border-slate-950 rotate-45" />
                                          
                                          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1 mb-1 font-mono">
                                            <span className="text-[9px] text-pink-600 tracking-wider font-bold">
                                              💬 {activeP.charName.toUpperCase()}
                                            </span>
                                            <span className="text-[8px] text-slate-400 font-normal">Speech Bubble</span>
                                          </div>
                                          
                                          <p className="font-sans leading-relaxed text-left text-[11.5px] select-all">
                                            {lang === "English" ? activeP.dialogueEn : activeP.dialogueHi}
                                          </p>
                                        </div>
                                      </div>

                                      {/* Illustration Visual Sketchboard Display Card */}
                                      <div className="bg-[#030612]/92 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between gap-4 text-left shadow-lg">
                                        <div className="flex-1 flex flex-col gap-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            <span className="text-xs">🎨</span>
                                            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
                                              {lang === "English" ? "Visual Comic Prompt Blueprint" : "विजुअल कॉमिक प्रॉम्ट ब्लूप्रिंट"}
                                            </span>
                                          </div>
                                          <p className="text-[11px] text-slate-200 font-normal leading-relaxed italic truncate">
                                            {activeP.illustrationPrompt}
                                          </p>
                                        </div>

                                        <button
                                          onClick={async () => {
                                            setMangaDrawingProgress("aligning");
                                            setTimeout(() => {
                                              setMangaDrawingProgress("lines");
                                              setTimeout(() => {
                                                setMangaDrawingProgress("screentone");
                                                setTimeout(() => {
                                                  // Find character details
                                                  const relatedChar = blueprint?.characters?.find(c => c.name === activeP.charName);
                                                  const charDesc = relatedChar ? `, descriptive traits: ${relatedChar.description}. Personality: ${relatedChar.personality}` : "";
                                                  const storyGenre = options[0]?.genre || "Anime Manga Comic";
                                                  const storyTone = options[0]?.tone || "Dramatic";
                                                  
                                                  // Detailed flux image prompt for perfect high contrast manga/anime styling, cell art
                                                  const promptSeed = `premium high contrast manga panel key art, masterpieces character ${activeP.charName} in ${blueprint?.world?.name || "manga world"}. ${activeP.illustrationPrompt}. Genre: ${storyGenre}, Tone: ${storyTone}${charDesc}. sharp hand-drawn ink contours, rich screen tone overlay, retro aesthetic, cinematic lights, 8k Resolution, no text, no captions`;
                                                  const encoded = encodeURIComponent(promptSeed);
                                                  const generativePhotoUrl = `https://image.pollinations.ai/prompt/${encoded}?width=800&height=450&nologo=true&enhance=true&seed=${Math.floor(Math.random() * 999999)}`;

                                                  setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { 
                                                    ...p, 
                                                    renderedImage: generativePhotoUrl,
                                                    sketchStatus: "completed"
                                                  } : p));

                                                  setMangaDrawingProgress("done");
                                                }, 800);
                                              }, 700);
                                            }, 600);
                                          }}
                                          className="bg-pink-600 hover:bg-pink-500 text-white font-mono text-[10px] font-bold px-3 py-1.5 rounded-lg shrink-0 flex items-center gap-1.5 shadow-md shadow-pink-900/35 transition-all active:translate-y-0.5 cursor-pointer"
                                        >
                                          🌀 Render Sketch
                                        </button>
                                      </div>

                                      {/* Onomatopoeia Comic Sound sticker floating dynamic */}
                                      <div className="text-center my-1 select-all hover:scale-110 transition-transform cursor-grab animate-subtle-pulse">
                                        <span className={`inline-block font-sans font-black tracking-tighter text-3xl md:text-4xl text-stroke border-pink-900 border-2 bg-[#020306] p-2.5 px-4 rounded-xl skew-x-[-12deg] shadow-lg ${activeP.soundColor}`}>
                                          💥 {activeP.onomatopoeia}
                                        </span>
                                      </div>

                                    </div>

                                    {/* Action progress model logs drawer */}
                                    {mangaDrawingProgress && (
                                      <div className="bg-slate-950/95 border border-pink-500/20 p-2.5 rounded-xl text-left font-mono text-[10px] text-pink-400 animate-fade-in mb-3 flex flex-col gap-1.5 relative z-20">
                                        <div className="flex items-center justify-between">
                                          <span className="font-bold flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-ping" />
                                            {lang === "English" ? "CODER COMIC COMPILE SERVER:" : "कॉमिक कंपाइलर सर्वर:"} 
                                          </span>
                                          <span className="text-[8px] bg-indigo-500/10 px-1 py-0.2 rounded">SUPERSONIC ACTIVE</span>
                                        </div>
                                        
                                        {mangaDrawingProgress === "aligning" && <div className="text-slate-400">⚡ [LOG-1]: Aligning perspective angles with {activeP.charName}'s position vector...</div>}
                                        {mangaDrawingProgress === "lines" && <div className="text-slate-400">⚡ [LOG-2]: Formulating heavy ink strokes and cosmic speed-lines in 0.04s...</div>}
                                        {mangaDrawingProgress === "screentone" && <div className="text-slate-400">⚡ [LOG-3]: Synthesizing retro screen-tone overlays & halftone shadows...</div>}
                                        {mangaDrawingProgress === "done" && <div className="text-emerald-400 font-bold">🎉 [LOG-OK]: Panel rendered successfully in 1.8 milliseconds cache. Ready!</div>}
                                      </div>
                                    )}

                                    {/* Bottom Info Ribbon of Panel */}
                                    <div className="flex items-center justify-between text-[10px] font-mono font-medium text-slate-300 relative z-10 border-t border-slate-950/45 pt-3">
                                      <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                        <span>Trope Folder: {options.find(o => o.id === selectedOptionId)?.genre || "General Trope"}</span>
                                      </div>
                                      <span className="text-pink-400">✨ {activeHeaderGlow ? "RAINBOW SYSTEM" : "STANDALONE"}</span>
                                    </div>

                                  </div>

                                  {/* Dynamic Panel Editing Dossier Form below preview */}
                                  <div className="bg-[#040813]/60 border border-slate-900 p-4 rounded-xl flex flex-col gap-4 text-left">
                                    <div className="flex items-center justify-between border-b border-indigo-950/20 pb-2">
                                      <h4 className="text-xs font-bold text-slate-200 tracking-wide uppercase flex items-center gap-1.5">
                                        📝 {lang === "English" ? "Direct Panel Properties Editor Drawer" : "संपादक दराज (फ्रेम विवरण)"}
                                      </h4>
                                      <span className="text-[9px] font-mono text-slate-500">Edit Frame Parameters</span>
                                    </div>

                                    {/* Edit Grid inputs */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                      {/* Parameter 1: Speaker Actor name dropdown populated from blueprint! */}
                                      <div className="flex flex-col gap-1">
                                        <label className="text-[10px] font-mono text-slate-400">🗣️ Speaker Character:</label>
                                        <select
                                          value={activeP.charName}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { ...p, charName: val } : p));
                                          }}
                                          className="bg-[#030611] text-xs text-white border border-[#141830] focus:border-indigo-500 p-2 rounded-lg outline-none cursor-pointer"
                                        >
                                          {blueprint.characters.map((c) => (
                                            <option key={c.name} value={c.name}>{c.name}</option>
                                          ))}
                                          <option value="Narrator">Narrator (Voice Over)</option>
                                        </select>
                                      </div>

                                      {/* Parameter 2: Panel Framing Layout style */}
                                      <div className="flex flex-col gap-1">
                                        <label className="text-[10px] font-mono text-slate-400">🖼️ Framing Layout:</label>
                                        <select
                                          value={activeP.layout}
                                          onChange={(e) => {
                                            const val = e.target.value as any;
                                            setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { ...p, layout: val } : p));
                                          }}
                                          className="bg-[#030611] text-xs text-white border border-[#141830] focus:border-indigo-505 p-2 rounded-lg outline-none cursor-pointer"
                                        >
                                          <option value="splash">Splash Page (Main Epic Art)</option>
                                          <option value="closeUp">Close Up (Focus Eye/Expression)</option>
                                          <option value="wide">Widescreen Landscape</option>
                                          <option value="twoGrid">Dual Split Column Grid</option>
                                          <option value="actionFocus">Action Shock (Speed Lines)</option>
                                        </select>
                                      </div>

                                      {/* Parameter 3: Sound Onomatopoeia Word */}
                                      <div className="flex flex-col gap-1">
                                        <label className="text-[10px] font-mono text-slate-400">💥 Sound Word (FX):</label>
                                        <input
                                          type="text"
                                          value={activeP.onomatopoeia}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { ...p, onomatopoeia: val } : p));
                                          }}
                                          className="bg-[#030611] text-xs text-white border border-[#141830] focus:border-indigo-500 p-2 rounded-lg outline-none"
                                        />
                                      </div>

                                      {/* Parameter 4: Color Styling Cycler */}
                                      <div className="flex flex-col gap-1">
                                        <label className="text-[10px] font-mono text-slate-400 mb-0.5">💫 Colorize Panel Theme:</label>
                                        <button
                                          onClick={() => {
                                            const colorGradients = [
                                              "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25",
                                              "from-rose-950/40 via-purple-950/65 to-slate-950 border-rose-500/35",
                                              "from-indigo-950/45 via-pink-900/30 to-slate-950 border-pink-500/35",
                                              "from-[#031521]/60 via-teal-950/35 to-[#010811] border-cyan-500/25",
                                              "from-slate-950 via-amber-950/30 to-[#0c041c] border-amber-500/20"
                                            ];
                                            const textColors = [
                                              "text-rose-400",
                                              "text-cyan-400",
                                              "text-emerald-400",
                                              "text-amber-400",
                                              "text-purple-400"
                                            ];
                                            const currentGradIdx = colorGradients.indexOf(activeP.backgroundGradient);
                                            const nextGrad = colorGradients[(currentGradIdx + 1) % colorGradients.length];
                                            
                                            const currentTextIdx = textColors.indexOf(activeP.soundColor);
                                            const nextText = textColors[(currentTextIdx + 1) % textColors.length];

                                            setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { 
                                              ...p, 
                                              backgroundGradient: nextGrad,
                                              soundColor: nextText
                                            } : p));
                                          }}
                                          className="bg-[#11142a] border border-pink-500/20 hover:bg-slate-900 hover:border-pink-500/40 text-pink-400 text-xs py-2 rounded-lg font-mono transition-all text-center cursor-pointer font-bold"
                                        >
                                          💫 Trigger Color Explosion
                                        </button>
                                      </div>
                                    </div>

                                    {/* Speech text inputs */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div className="flex flex-col gap-1">
                                        <label className="text-[10px] font-mono text-slate-400">🇺🇸 English Dialogue:</label>
                                        <textarea
                                          value={activeP.dialogueEn}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { ...p, dialogueEn: val } : p));
                                          }}
                                          rows={2}
                                          className="bg-[#030611] text-xs text-white border border-[#141830] focus:border-indigo-500 p-3 rounded-lg outline-none focus:ring-1 focus:ring-pink-500/45"
                                        />
                                      </div>

                                      <div className="flex flex-col gap-1">
                                        <label className="text-[10px] font-mono text-slate-400">🇮🇳 Hindi Dialogue (हिंदी संवाद):</label>
                                        <textarea
                                          value={activeP.dialogueHi}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { ...p, dialogueHi: val } : p));
                                          }}
                                          rows={2}
                                          className="bg-[#030611] text-xs text-white border border-[#141830] focus:border-indigo-505 p-3 rounded-lg outline-none focus:ring-1 focus:ring-pink-500/45"
                                        />
                                      </div>
                                    </div>

                                    {/* Action description prompt input */}
                                    <div className="flex flex-col gap-1.5">
                                      <div className="flex items-center justify-between">
                                        <label className="text-[10px] font-mono text-slate-400">🖼️ Comic Layout Prompt Descriptor (Action/Scene Visuals):</label>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const current = activeP.illustrationPrompt || "";
                                            const sec = "dynamic cinematic action speed lines and high-tension particle effects";
                                            const added = current ? `${current}, ${sec}` : sec;
                                            setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { ...p, illustrationPrompt: added } : p));
                                          }}
                                          className="text-[9px] font-mono font-bold text-yellow-400 bg-yellow-400/10 hover:bg-yellow-400/20 px-1.5 py-0.5 rounded border border-yellow-400/20 cursor-pointer"
                                        >
                                          ⚡ Speed lines & Particles
                                        </button>
                                      </div>
                                      <input
                                        type="text"
                                        value={activeP.illustrationPrompt}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setMangaPanels(mangaPanels.map(p => p.id === activeP.id ? { ...p, illustrationPrompt: val } : p));
                                        }}
                                        className="illustrationPrompt bg-[#030611] text-xs text-white border border-[#141830] focus:border-indigo-505 p-2 rounded-lg outline-none"
                                      />
                                    </div>

                                    {/* Delete option */}
                                    <div className="text-right border-t border-slate-900 pt-2 flex items-center justify-between">
                                      <p className="text-[9.5px] text-slate-500 font-mono italic">
                                        *Parameters synchronize instantly. Safe and saved locally.
                                      </p>
                                      <button
                                        onClick={() => {
                                          if (confirm(lang === "English" ? "Are you sure you want to delete this manga panel?" : "क्या आप वाकई इस मंगा फ्रेम को हटाना चाहते हैं?")) {
                                            const filtered = mangaPanels.filter(p => p.id !== activeP.id);
                                            setMangaPanels(filtered);
                                            if (filtered.length > 0) {
                                              setSelectedPanelId(filtered[0].id);
                                            } else {
                                              setSelectedPanelId(null);
                                            }
                                          }
                                        }}
                                        className="text-[10px] font-mono font-bold text-red-400 hover:text-red-300 transition-all cursor-pointer"
                                      >
                                        ☠️ Delete Panel
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}

                              </div>
                            );
                          })()
                        )}
                      </div>
                    )}

                  </div>
                )}

                {/* Navigation and Back/Next operations details */}
                <div className="flex items-center justify-between border-t border-indigo-950/40 pt-4">
                  <button
                    onClick={() => setActiveStep(1)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all"
                  >
                    <ChevronLeft size={14} />
                    {ui.backBtn}
                  </button>

                  <button
                    onClick={handleProceedToChapters}
                    className="bg-indigo-650 bg-indigo-600 hover:bg-indigo-550 text-white font-semibold text-xs px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-indigo-500/15"
                  >
                    {ui.proceedChapters}
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: HIGH-QUALITY DIRECT CHAPTER WRITING ROOM */}
            {activeStep === 3 && (
              <div className="p-5 flex-1 flex flex-col gap-5 animate-fade-in">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-950/30 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                       <BookOpenCheck className="text-indigo-400 animate-pulse" size={18} /> {ui.step4Title}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">{ui.step4Subtitle}</p>
                  </div>

                  {/* Export Trigger */}
                  <button
                    onClick={handleExportMarkdown}
                    className="bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all outline-none"
                  >
                    <Download size={13} />
                    {ui.exportMark}
                  </button>
                </div>

                {/* Length modifier configurations panel */}
                <div className="bg-[#050814]/60 border border-indigo-950/45 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
                    <span className="text-xs font-semibold text-slate-350">
                      {ui.chaptersCountLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={chaptersCount}
                        onChange={(e) => {
                          const count = Number(e.target.value);
                          setChaptersCount(count);
                          if (activeChapterNum > count) setActiveChapterNum(count);
                        }}
                        className="bg-slate-950 text-xs text-white border border-[#131b33] focus:border-indigo-500 p-1.5 rounded-lg outline-none cursor-pointer"
                      >
                        <option value={5}>5 Chapters (Quick Preview)</option>
                        <option value={10}>10 Chapters (Mid-Arc Book)</option>
                        <option value={21}>21 Chapters (Volume 1 - Debut Saga)</option>
                        <option value={42}>42 Chapters (Volume 2 - Climax Saga)</option>
                        <option value={63}>63 Chapters (Volume 3 - Master Saga)</option>
                        <option value={84}>84 Chapters (Volume 4 - Genesis Saga)</option>
                        <option value={105}>105 Chapters (Volume 5 - Final Saga)</option>
                      </select>

                      {/* Dynamic Volume divisions tag */}
                      <span className="text-[10px] font-mono px-2 py-1 rounded bg-indigo-500/10 border border-indigo-500/15 text-indigo-300">
                        📦 {Math.ceil(chaptersCount / 21)} {lang === "English" ? `Volume(s) (21 Ch/Vol)` : `वॉल्यूम (21 Ch/वॉल्यूम)`}
                      </span>
                    </div>
                  </div>

                  {/* Words / Chars statistics details output */}
                  <div className="flex items-center gap-3 text-[10px] font-mono">
                    <div className="bg-[#131a35]/40 text-rose-450 border border-indigo-500/10 px-2.5 py-1 rounded-md text-slate-300">
                      📝 {ui.wordGoalReached}: <strong className="text-indigo-400">{totalWordsWritten}</strong> words
                    </div>
                    <div className="hidden sm:block bg-[#131a35]/40 text-slate-300 border border-indigo-500/10 px-2.5 py-1 rounded-md">
                      👥 {ui.charsCount}
                    </div>
                  </div>
                </div>

                {/* GLOBAL AI LITERARY COCKPIT & DESIGNER */}
                <div className={`p-4 rounded-xl border border-indigo-500/15 bg-gradient-to-br ${activeTheme === "sakura-blossom" ? "from-[#170923]/40 via-[#100418]/60 to-[#070010]/80" : activeTheme === "cyber-ocean" ? "from-[#041525]/40 via-[#030c17]/60 to-[#01030a]/80" : "from-[#090e21]/40 via-[#060917]/60 to-[#02040b]/80"} shadow-lg flex flex-col gap-4 animate-fade-in`}>
                  
                  {/* Title & Concept summary */}
                  <div className="flex items-center justify-between border-b border-indigo-950/20 pb-2 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg bg-${themeStyles.accentRaw}/15 text-${themeStyles.accentRaw}`}>
                        <Globe size={15} className="animate-spin-slow text-indigo-400" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white tracking-wide uppercase flex items-center gap-1.5">
                          {lang === "English" ? "🌐 Global AI Literary Director Settings" : "🌐 वैश्विक साहित्यिक निदेशक सेटिंग्स"}
                        </h4>
                      </div>
                    </div>
                  </div>

                  {chaptersContent[activeChapterNum] ? (
                    <div className="flex flex-col gap-4">
                      {/* In-App Storytelling Multi-Voice Clear TTS Narrator Deck */}
                      <div className="p-4 md:p-5 rounded-2xl bg-amber-500/10 border border-[#ddc289]/30 flex flex-col gap-4 relative overflow-hidden text-left shadow-lg">
                        {/* Soft ambient soundwave backdrop grid */}
                        <div className="absolute inset-0 bg-[#ebdcae]/5 opacity-10 pointer-events-none" />
                        
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
                          <div className="flex items-center gap-3 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={handleToggleNarrator}
                              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-md shrink-0 cursor-pointer text-white border ${
                                audioNarrationActive 
                                  ? "bg-rose-600 hover:bg-rose-500 border-rose-500 shadow-rose-900/20 animate-pulse scale-102" 
                                  : "bg-amber-600 hover:bg-amber-500 border-amber-550"
                              }`}
                              title={audioNarrationActive ? "Stop Audio Story" : "Read Chapter Out Loud"}
                            >
                              {audioNarrationActive ? (
                                <span className="text-lg">⏹️</span>
                              ) : (
                                <span className="text-lg pl-0.5">▶️</span>
                              )}
                            </button>
                            
                            <div className="space-y-1">
                              <span className="text-[10px] font-mono tracking-widest font-bold text-amber-400 uppercase block">
                                🎙️ {audioNarrationActive ? (lang === "English" ? "MULTIPLE VOICE STORYTELLER ACTIVE" : "बहु-स्वर कहानी वाचक सक्रिय") : (lang === "English" ? "HUMAN-LIKE CLEAR VOICE NARRATION" : "मानव जैसी स्पष्ट आवाज कहानी वाचन")}
                              </span>
                              <span className="text-[13.5px] font-sans text-slate-100 font-semibold leading-none block text-left font-sans">
                                {audioNarrationActive 
                                  ? `${lang === "English" ? "Speaking" : "वाचन हो रहा है"}: ${narratorCurrentSpeaking}`
                                  : (lang === "English" ? "Audible High-Fidelity Storyteller" : "सुंदर मानव स्वर में कहानी वाचन")}
                              </span>
                            </div>
                          </div>

                          {/* Interactive sound equalizer animation */}
                          {audioNarrationActive && (
                            <div className="flex items-end gap-1 h-5 px-3">
                              <span className="w-1 bg-[#d8b066] animate-bounce" style={{ height: '70%', animationDelay: '0.1s' }} />
                              <span className="w-1 bg-[#e0bf82] animate-bounce" style={{ height: '100%', animationDelay: '0.3s' }} />
                              <span className="w-1 bg-[#c89d53] animate-bounce" style={{ height: '40%', animationDelay: '0.5s' }} />
                              <span className="w-1 bg-[#ffd88e] animate-bounce" style={{ height: '85%', animationDelay: '0.2s' }} />
                              <span className="w-1 bg-[#d0aa60] animate-bounce" style={{ height: '60%', animationDelay: '0.4s' }} />
                            </div>
                          )}
                        </div>

                        {/* Controls Panel */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-[#ddc289]/15 pt-3 relative z-10 w-full">
                          
                          {/* Narrator Voice Selection */}
                          <div className="flex flex-col gap-1 text-left">
                            <label className="text-[10.5px] font-bold text-slate-300">
                              🔊 {lang === "English" ? "Narrator Voice" : "कथावाचक का स्वर"}
                            </label>
                            <select
                              value={selectedNarratorVoiceName}
                              onChange={(e) => setSelectedNarratorVoiceName(e.target.value)}
                              className="w-full bg-[#050814] text-[11px] text-white border border-[#141830] focus:border-amber-500 p-1.5 rounded-lg outline-none cursor-pointer font-sans"
                            >
                              <option value="">-- {lang === "English" ? "Default Elegant Match" : "डिफ़ॉल्ट उत्कृष्ट स्वर"} --</option>
                              {voicesList.map((v, i) => (
                                <option key={i} value={v.name}>
                                  {v.name} ({v.lang})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Speed Controller */}
                          <div className="flex flex-col gap-1 text-left">
                            <div className="flex items-center justify-between">
                              <label className="text-[10.5px] font-bold text-slate-300">
                                ⚡ {lang === "English" ? "Narration Speed" : "वाचन गति (गति)"}
                              </label>
                              <span className="text-[10px] font-mono text-amber-400 font-bold">
                                {narrationRate}x
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <input
                                type="range"
                                min="0.6"
                                max="1.8"
                                step="0.1"
                                value={narrationRate}
                                onChange={(e) => setNarrationRate(parseFloat(e.target.value))}
                                className="w-full accent-amber-500 h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>
                          </div>

                          {/* Voice Pitch Modifier */}
                          <div className="flex flex-col gap-1 text-left">
                            <div className="flex items-center justify-between">
                              <label className="text-[10.5px] font-bold text-slate-300">
                                🎵 {lang === "English" ? "Voice Tone (Pitch)" : "स्वर टोन (पिच)"}
                              </label>
                              <span className="text-[10px] font-mono text-amber-400 font-bold">
                                {narrationPitch}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <input
                                type="range"
                                min="0.8"
                                max="1.3"
                                step="0.05"
                                value={narrationPitch}
                                onChange={(e) => setNarrationPitch(parseFloat(e.target.value))}
                                className="w-full accent-amber-500 h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer"
                              />
                            </div>
                          </div>

                        </div>

                        {/* Expandable Advanced Cast Members */}
                        <div className="border-t border-[#ddc289]/10 pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 relative z-10 w-full">
                          <div className="flex flex-col gap-1 text-left">
                            <label className="text-[9.5px] font-mono text-slate-400">
                              👩 {lang === "English" ? "Female Dialogue Voice" : "महिला संवाद स्वर (Female)"}
                            </label>
                            <select
                              value={selectedFemaleVoiceName}
                              onChange={(e) => setSelectedFemaleVoiceName(e.target.value)}
                              className="w-full bg-[#050814] text-[10.5px] text-slate-300 border border-[#141830] focus:border-amber-500 p-1 rounded-md outline-none cursor-pointer font-sans"
                            >
                              <option value="">-- {lang === "English" ? "Default Smart Female" : "स्मार्ट ऑटो महिला"} --</option>
                              {voicesList.map((v, i) => (
                                <option key={i} value={v.name}>
                                  {v.name} ({v.lang})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1 text-left">
                            <label className="text-[9.5px] font-mono text-slate-400">
                              👨 {lang === "English" ? "Male Dialogue Voice" : "पुरुष संवाद स्वर (Male)"}
                            </label>
                            <select
                              value={selectedMaleVoiceName}
                              onChange={(e) => setSelectedMaleVoiceName(e.target.value)}
                              className="w-full bg-[#050814] text-[10.5px] text-slate-300 border border-[#141830] focus:border-amber-500 p-1 rounded-md outline-none cursor-pointer font-sans"
                            >
                              <option value="">-- {lang === "English" ? "Default Smart Male" : "स्मार्ट ऑटो पुरुष"} --</option>
                              {voicesList.map((v, i) => (
                                <option key={i} value={v.name}>
                                  {v.name} ({v.lang})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <p className="text-[9.5px] text-[#ebdcae]/60 leading-tight mt-1.5 border-t border-[#ddc289]/5 pt-2 flex items-center gap-1 font-sans">
                          🔔 <span>{lang === "English" ? "Tip: Highly clear human-like text-to-speech option? Choose active Google/Microsoft Premium Voices from list above." : "सुझाव: स्पष्ट मानव जैसी कहानी वाचन के लिए सूची से सक्रिय Google या Microsoft Premium आवाज चुनें।"}</span>
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-[#ebdcae]/80 italic px-2 text-left font-sans">
                      {lang === "English" ? "Please draft chapters first to activate voice and media panels." : "मीडिया और आवाज़ सुविधाओं को सक्रिय करने के लिए पहले अध्याय लिखें।"}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                    {/* Literary Dialect Selection */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10.5px] font-bold text-slate-200">
                        🎭 {lang === "English" ? "Dialect & Atmosphere Style" : "साहित्यिक प्रवाह और वातावरण"}
                      </label>
                      <select
                        value={dialectFlavor}
                        onChange={(e) => setDialectFlavor(e.target.value)}
                        className="w-full bg-[#030611] text-xs text-white border border-[#141830] focus:border-indigo-505 p-2 rounded-lg outline-none cursor-pointer"
                      >
                        <option value="Classic Literary Prose">Classic Literary Prose (Standard)</option>
                        <option value="Varanasi Mystical Realism">Varanasi Mystical Realism (Ghat lights, Marigolds)</option>
                        <option value="High Steampunk Gothic">High Steampunk Gothic (Brass steam, Clockworks)</option>
                        <option value="Neon Cyberpunk Noir">Neon Cyberpunk Noir (Holographic alleys, Chrome rain)</option>
                        <option value="Victorian Dark Detective">Victorian Dark Detective (Gravel, Cobblestones, Trenchcoats)</option>
                        <option value="Desi Hinglish Street Vibe">Desi Hinglish Street Vibe (Hinglish dialogs, local slang)</option>
                      </select>
                      <p className="text-[9px] text-slate-500 leading-normal">
                        {dialectFlavor === "Classic Literary Prose" && (lang === "English" ? "Polished, elite bestselling narrative prose pacing suitable for any layout." : "सरल लेकिन उच्च दर्जे की गंभीर साहित्यिक शैली।")}
                        {dialectFlavor.includes("Varanasi") && (lang === "English" ? "Spices vocabulary with Ganga ghats description, marigold dust, and ancient bells." : "गंगा घाटों के दृश्य, आरती की प्राचीन ध्वनि, गेंदे के पुष्प और देवत्व की गंध।")}
                        {dialectFlavor.includes("Steampunk") && (lang === "English" ? "Heavy descriptions of brass pistons, clockwork gears, and pressurized twilight boilers." : "तांबे के चमकते गियर, कोयले की तीखी महक और भाप की परिक्रमा करती दुनिया।")}
                        {dialectFlavor.includes("Cyberpunk") && (lang === "English" ? "Infuses chrome limbs, holographic billboards, grid gutters, and constant synthetic downpours." : "चमकीली नीली लाइटें, साइबरनेटिक अंग, कृत्रिम बारिश और शहर की सड़ांध।")}
                        {dialectFlavor.includes("Victorian") && (lang === "English" ? "Gravel paths, heavy fog blankets, leather bound diaries, and long wool coats." : "लंबे ऊनी कोट, घने कोहरे का साया, गीली रोड़ी और शाही जासूसी अंदाज।")}
                        {dialectFlavor.includes("Hinglish") && (lang === "English" ? "Translates raw street conversations using conversational Hinglish expressions." : "कहानियों व संवाद के बीच हिंग्लिश व आम बोलचाल के शब्दों का चटपटी तड़का।")}
                      </p>
                    </div>

                    {/* Elite Author / Showrunner Preset Select */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10.5px] font-bold text-[#abb4ff]">
                        🖋️ {lang === "English" ? "Elite Author & Showrunner Preset" : "उत्कृष्ट लेखक और शो-रनर प्रेसेट"}
                      </label>
                      <select
                        value={writerStylePreset}
                        onChange={(e) => setWriterStylePreset(e.target.value)}
                        className="w-full bg-[#030611] text-xs text-[#abb4ff] border border-indigo-950/60 focus:border-pink-500 p-2 rounded-lg outline-none cursor-pointer"
                      >
                        <option value="Masterclass Blend">📚 Masterclass Shonen & Seinen Blend (Default)</option>
                        <option value="Hollywood Novel & Showrunner Creator">🎬 Hollywood Novel & Universe Creator (GOT, Witcher, Money Heist)</option>
                        <option value="Haruki Murakami Magical Realism">🐱 Haruki Murakami (Magical Realism & Intramural Silence)</option>
                        <option value="George Orwell Chilling Narrative">👁️ George Orwell (Dystopian Control & Chilling Irony)</option>
                        <option value="Naoki Urasawa Forensic Suspense">🧩 Naoki Urasawa (Psychological Forensics & Puzzle Tension)</option>
                        <option value="Tatsuki Fujimoto Raw Vulnerability">💥 Tatsuki Fujimoto (Raw Cinematic Pacing & Heartfelt Chaos)</option>
                      </select>
                      <p className="text-[9px] text-[#abb4ff]/60 leading-normal">
                        {writerStylePreset === "Masterclass Blend" && "Blends deep foreshadowing, tactile systems, and emotional comradery."}
                        {writerStylePreset === "Hollywood Novel & Showrunner Creator" && "Elite lore (GoT, Witcher) fused with deep strategy (Money Heist) & cold charisma (Hannibal)."}
                        {writerStylePreset.includes("Murakami") && "Injects nostalgic jazz tunes, stray cats, surreal dream wells, and introspective isolation."}
                        {writerStylePreset.includes("Orwell") && "Chilling societal blueprints, doublethink, and heavy surveillance atmosphere."}
                        {writerStylePreset.includes("Urasawa") && "Subplot weaving, puzzle-piece pacing, and morally complex deep interrogations."}
                        {writerStylePreset.includes("Fujimoto") && "High-octane unpredictable actions offset by sudden silent tragic confessions."}
                      </p>
                    </div>

                    {/* Chaos Temperature Selector */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10.5px] font-bold text-slate-200 flex items-center gap-1">
                          ⚡ {lang === "English" ? "Creative Spark / Chaos Slider" : "रचनात्मक तापमान / उन्माद मीटर"}
                        </label>
                        <span className="text-[10px] font-mono font-bold text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded border border-pink-500/10">
                          {chaosMeter} Temp
                        </span>
                      </div>
                      
                      <input
                        type="range"
                        min="0.2"
                        max="1.1"
                        step="0.1"
                        value={chaosMeter}
                        onChange={(e) => setChaosMeter(parseFloat(e.target.value))}
                        className="w-full mt-1.5 h-1.5 bg-[#141830] rounded-lg appearance-none cursor-pointer"
                      />
                      
                      <div className="flex items-center justify-between text-[8px] text-slate-500 font-mono mt-0.5">
                        <span>LITE (0.2)</span>
                        <span>BESTSELLER</span>
                        <span>MAX PLOT TWIST (1.1)</span>
                      </div>

                      <div className="bg-[#030611] border border-indigo-950/30 p-2 rounded-lg text-[9px] text-slate-400 font-normal mt-1 leading-relaxed">
                        <strong>
                          {chaosMeter <= 0.3 && "🥱 Focused Prose:"}
                          {chaosMeter > 0.3 && chaosMeter <= 0.6 && "🧐 Solid Classic Flow:"}
                          {chaosMeter > 0.6 && chaosMeter <= 0.85 && "🚀 Immersive Bestseller:"}
                          {chaosMeter > 0.85 && "🤯 Extreme Plot Twists:"}
                        </strong>{" "}
                        {chaosMeter <= 0.3 && (lang === "English" ? "Extremely safety-locked, consistent vocabulary but little plot risk." : "कहानियों में भटकाव नहीं, बेहद सुसंगत शब्द पर कोई नया अप्रत्याशित मोड़ नहीं।")}
                        {chaosMeter > 0.3 && chaosMeter <= 0.6 && (lang === "English" ? "Perfect for standard descriptive chronicles or history timelines." : "इतिहास कल्पित और सीधे-सादे कथा-वर्णन के लिए बिल्कुल सटीक टोन।")}
                        {chaosMeter > 0.6 && chaosMeter <= 0.85 && (lang === "English" ? "Optimized bestseller pacing, elegant dialogue cadence and human soul." : "सर्वश्रेष्ठ रोमांचक लेखक प्रवाह, गहन संवाद व शानदार सांसारिक गति।")}
                        {chaosMeter > 0.85 && (lang === "English" ? "Highly dramatic. AI models will inject experimental tragic deaths, secret spies or core twists." : "बेहद नाटकीय! पात्र अचानक बदलेंगे, रहस्यमय हत्याएँ व अद्भुत साहसिक कृत्य होंगे।")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Studio Split Layout Work Area */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-5 flex-1">
                  
                  {/* Left Side: Chapters Selector Tabs with Volume Divisions */}
                  <div className="md:col-span-1 flex flex-col gap-3 bg-[#030712]/40 border border-[#131b34]/70 p-3 rounded-2xl shrink-0">
                    <div className="flex items-center justify-between border-b border-[#131b33]/60 pb-2 select-none">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-300 font-bold flex items-center gap-1.5 prose">
                        📦 {lang === "English" ? `Vols & Chapters` : `वॉल्यूम्स और अध्याय`}
                      </span>
                      <span className="text-[9px] font-mono text-slate-500 bg-slate-950/80 px-1.5 py-0.5 rounded-md">
                        {chaptersCount} total
                      </span>
                    </div>

                    {/* Volume tab buttons inside the panel */}
                    {Math.ceil(chaptersCount / 21) > 1 && (
                      <div className="flex flex-row md:flex-wrap gap-1 overflow-x-auto pb-1.5 md:pb-0 shrink-0 select-none no-scrollbar">
                        {Array.from({ length: Math.ceil(chaptersCount / 21) }).map((_, vIdx) => {
                          const vNum = vIdx + 1;
                          const calculatedTotalVol = Math.max(1, Math.ceil(chaptersCount / 21));
                          const activeVolNum = Math.min(currentSelectedVolume, calculatedTotalVol);
                          const isVolActive = activeVolNum === vNum;
                          return (
                            <button
                              key={vNum}
                              type="button"
                              onClick={() => {
                                setCurrentSelectedVolume(vNum);
                                const firstChOfVol = (vIdx * 21) + 1;
                                if (firstChOfVol <= chaptersCount) {
                                  setActiveChapterNum(firstChOfVol);
                                  setChapterPrompt("");
                                }
                              }}
                              className={`shrink-0 text-[10px] font-semibold font-mono tracking-wider uppercase px-2 py-1.5 rounded-lg transition-all cursor-pointer text-center whitespace-nowrap border ${
                                isVolActive
                                  ? "bg-indigo-600/20 text-indigo-300 border-indigo-500/30 font-bold shadow-sm"
                                  : "bg-slate-950/45 text-slate-500 hover:text-slate-350 hover:bg-[#0c1122]/50 border-transparent"
                              }`}
                            >
                              Vol {vNum}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Scrollable list of chapters belonging to active volume */}
                    <div className="flex flex-row md:flex-col overflow-x-auto md:overflow-y-auto gap-2 md:pr-1 custom-scrollbar">
                      {(() => {
                        const calculatedTotalVol = Math.max(1, Math.ceil(chaptersCount / 21));
                        const activeVolNum = Math.min(currentSelectedVolume, calculatedTotalVol);
                        const startCh = (activeVolNum - 1) * 21 + 1;
                        const endCh = Math.min(activeVolNum * 21, chaptersCount);
                        const volumeChapters = Array.from({ length: Math.max(0, endCh - startCh + 1) }).map((_, idx) => startCh + idx);

                        return volumeChapters.map((num) => {
                          const isActive = num === activeChapterNum;
                          const isCompiled = !!chaptersContent[num];
                          
                          return (
                            <button
                              key={num}
                              onClick={() => {
                                setActiveChapterNum(num);
                                setChapterPrompt("");
                              }}
                              className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all shrink-0 md:w-full min-w-[120px] ${
                                isActive
                                  ? "bg-indigo-600/15 border-indigo-500 text-white ring-1 ring-indigo-505/15"
                                  : "bg-slate-950/60 border-slate-800/80 hover:bg-slate-900 text-slate-400 hover:text-white"
                              }`}
                            >
                              <div className="flex flex-col text-left">
                                <span className="text-[9px] font-mono tracking-wider opacity-60 text-indigo-400">
                                  Vol {activeVolNum} • Ch {num}
                                </span>
                                <span className="text-xs font-semibold mt-0.5">
                                  📜 {ui.chPrefix} {num}
                                </span>
                              </div>
                              
                              {isCompiled ? (
                                <span className="text-emerald-400 bg-emerald-500/15 p-0.5 rounded-full border border-emerald-500/10 ml-2">
                                  <Check size={10} />
                                </span>
                              ) : (
                                <span className="text-[9px] text-indigo-400 uppercase tracking-widest bg-indigo-505/10 px-1 py-0.5 rounded border border-indigo-500/10 ml-2">
                                  Draft
                                </span>
                              )}
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Right Side: High Literary Quality Parchment Panel Workspace */}
                  <div className="md:col-span-3 flex flex-col gap-4">
                    
                    {/* Folder Tab Switcher Deck */}
                    <div className="flex items-center gap-1.5 p-1 bg-slate-950 border border-indigo-950 rounded-xl relative overflow-hidden shrink-0">
                      <button
                        type="button"
                        onClick={() => setChapterMangaActiveTab("prose")}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          chapterMangaActiveTab === "prose"
                            ? "bg-[#161c33]/50 border border-indigo-505/20 text-[#abb4ff]"
                            : "text-slate-500 hover:text-slate-350"
                        }`}
                      >
                        <span>📜</span>
                        <span>{lang === "English" ? "Novel Text Prose" : "उपन्यास गद्य संपादक"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setChapterMangaActiveTab("manga");
                          // Select the first panel if panels exist for the active chapter
                          const activeP = chapterMangaPanels[activeChapterNum];
                          if (activeP && activeP.length > 0) {
                            setSelectedChapterPanelId(activeP[0].id);
                          }
                        }}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer relative overflow-hidden ${
                          chapterMangaActiveTab === "manga"
                            ? "bg-[#161c33]/50 border border-indigo-505/20 text-[#abb4ff]"
                            : "text-slate-500 hover:text-slate-350"
                        }`}
                      >
                        <span className="relative">
                          🎨
                          <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-pink-500 rounded-full animate-ping" />
                        </span>
                        <span>{lang === "English" ? "Colorful Manga Studio" : "मंगा स्टूडियो (रंगीन)"}</span>
                        <span className="text-[9px] bg-indigo-555/20 text-indigo-350 border border-indigo-500/20 px-1 rounded uppercase tracking-widest font-mono scale-90 leading-none">
                          STUDIO
                        </span>
                      </button>
                    </div>

                    {chapterMangaActiveTab === "manga" ? (
                      <div className="flex-1 bg-slate-950 border border-indigo-950/45 p-5 rounded-2xl flex flex-col gap-5 min-h-[480px] relative overflow-hidden animate-fade-in text-slate-100 font-sans">
                        
                        {/* Shimmer cosmic grid lines background */}
                        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0c1328_1px,transparent_1px),linear-gradient(to_bottom,#0c1328_1px,transparent_1px)] bg-[size:24px_24px] opacity-25 pointer-events-none" />

                        {/* Loader overlay for generating manga pages */}
                        {isGeneratingChapterManga && (
                          <div className="absolute inset-0 bg-[#050814]/95 z-55 rounded-2xl flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                            <div className="bg-indigo-950/60 p-4 rounded-full border border-pink-500/30 mb-4 animate-bounce">
                              <Sparkles className="text-pink-400" size={28} />
                            </div>
                            <h4 className="text-sm font-bold text-white mb-2">
                              {lang === "English" 
                                ? "🎨 AI Creative Draftsman Board Synthesizing..." 
                                : "🎨 एआई कलाकार रंगीन मंगा तैयार कर रहा है..."}
                            </h4>
                            
                            <div className="max-w-xs space-y-1 bg-slate-900/60 p-3 rounded-xl border border-indigo-950 text-[10.5px] font-mono font-medium text-slate-400 text-left">
                              {chapterMangaProgressStep === "aligning" && (
                                <p className="text-pink-400 animate-pulse">⚡ [STAGE 1/3]: Analyzing chapter prose & segmenting page sequences...</p>
                              )}
                              {chapterMangaProgressStep === "drawing" && (
                                <p className="text-indigo-400 animate-pulse">⚡ [STAGE 2/3]: Sketching deep high-contrast hand-drawn key outlines...</p>
                              )}
                              {chapterMangaProgressStep === "coloring" && (
                                <p className="text-[#38bdf8] animate-pulse">⚡ [STAGE 3/3]: Inking full spectral coloring and rendering active overlays...</p>
                              )}
                              {chapterMangaProgressStep === "done" && (
                                <p className="text-emerald-400 font-bold">🎉 [COMPLETED]: Colorful Manga Pages successfully generated!</p>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-indigo-950/40 pb-3">
                          <div>
                            <span className="text-[10px] font-mono text-pink-400 font-bold block tracking-wider uppercase">
                              🎭 CHAPTER VIS-À-VIS GRAPHIC NOVEL STUDIO
                            </span>
                            <h3 className="text-sm font-bold text-white mt-0.5 animate-pulse">
                              {lang === "English" 
                                ? `Volume ${Math.ceil(activeChapterNum / 21)} • Chapter ${activeChapterNum} Pages` 
                                : `वॉल्यूम ${Math.ceil(activeChapterNum / 21)} • अध्याय ${activeChapterNum} मंगा पृष्ठ`}
                            </h3>
                          </div>

                          {/* Action preset for coloring style */}
                          {chapterMangaPanels[activeChapterNum] && chapterMangaPanels[activeChapterNum].length > 0 && (
                            <div className="flex items-center gap-2 w-full sm:w-auto self-stretch sm:self-auto">
                              <select
                                value={chapterMangaColorStyle}
                                onChange={(e) => setChapterMangaColorStyle(e.target.value)}
                                className="flex-1 sm:flex-none bg-slate-900 text-[10.5px] text-white border border-indigo-950 p-1.5 rounded-lg focus:border-indigo-500 outline-none cursor-pointer font-mono"
                              >
                                <option value="Vibrant Anime Color">🎨 Vibrant Anime Color Style (रंगीन एनीमे)</option>
                                <option value="Sunset Retro Pastel">🌅 Sunset Retro Pastel (गर्म पेस्टल)</option>
                                <option value="Cyberpunk Synthwave Neon">🌆 Cyberpunk Synthwave (साइबर नियॉन)</option>
                                <option value="Ethereal Watercolor">💧 Ethereal Watercolor (ईथर जलरंग)</option>
                                <option value="Crimson Noir">🩸 Crimson Noir (क्रिमसन थ्रिलर)</option>
                              </select>

                              <button
                                type="button"
                                onClick={handleGenerateChapterManga}
                                className="bg-pink-650 hover:bg-pink-600 active:translate-y-0.5 text-white text-[10.5px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-md cursor-pointer whitespace-nowrap"
                              >
                                ⚡ {lang === "English" ? "Regen Pages" : "पुनः बनाएं"}
                              </button>
                            </div>
                          )}
                        </div>

                        {!chapterMangaPanels[activeChapterNum] || chapterMangaPanels[activeChapterNum].length === 0 ? (
                          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-dashed border-indigo-900/35 rounded-xl bg-[#030611]/50 py-10">
                            <span className="text-4xl mb-3 block animate-bounce">🎨</span>
                            <h4 className="text-xs font-bold text-slate-200">
                              {lang === "English" ? "This Chapter has no Manga Pages yet" : "इस अध्याय के लिए कोई मंगा पृष्ठ उपलब्ध नहीं है"}
                            </h4>
                            <p className="text-[11px] text-slate-400 max-w-sm mt-1 mb-5">
                              {lang === "English" 
                                ? "Choose your color template below to synthesize a gorgeous page-by-page color graphic strip based directly on your written prose!"
                                : "अपने लिखे गए गद्य (prose) के आधार पर सीधे सुंदर रंगे-बिरंगे मंगा स्ट्रिप बनाने के लिए नीचे रंग शैली चुनें और 'बनाएं' पर क्लिक करें!"}
                            </p>

                            <div className="bg-slate-900/80 border border-indigo-950 p-4 rounded-xl max-w-md w-full mb-6">
                              <label className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block font-bold text-left mb-2">
                                Select Visual Manga Palette (मंगा रंग शैली चुनें)
                              </label>
                              <div className="grid grid-cols-2 gap-2 text-left">
                                {[
                                  { key: "Vibrant Anime Color", label: lang === "English" ? "Vibrant Anime Art" : "रंगीन एनीमे", desc: "Glorious modern full spectral cel shading" },
                                  { key: "Sunset Retro Pastel", label: lang === "English" ? "Sunset Retro 90s" : "गर्म पेस्टल", desc: "Warm cozy nostalgic 90s celluloid aesthetic" },
                                  { key: "Cyberpunk Synthwave Neon", label: lang === "English" ? "Neon Cyberpunk" : "साइबरपंक नियॉन", desc: "Deep dark canvas with glowing synth glows" },
                                  { key: "Ethereal Watercolor", label: lang === "English" ? "Dream Watercolor" : "ईथर जलरंग", desc: "Translucent brush hand-wash magical paints" },
                                ] .map((preset) => (
                                  <button
                                    key={preset.key}
                                    onClick={() => setChapterMangaColorStyle(preset.key)}
                                    type="button"
                                    className={`p-2.5 rounded-lg text-left border text-xs transition-all flex flex-col gap-0.5 cursor-pointer ${
                                      chapterMangaColorStyle === preset.key
                                        ? "bg-pink-950/20 border-pink-500 text-pink-300 ring-1 ring-pink-500/10"
                                        : "bg-slate-950 border-slate-900 text-slate-350 hover:bg-slate-900"
                                    }`}
                                  >
                                    <span className="font-semibold block">{preset.label}</span>
                                    <span className="text-[9.5px] text-slate-500 font-mono leading-none block mt-0.5">{preset.desc}</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={handleGenerateChapterManga}
                              className="bg-indigo-600 hover:bg-indigo-500 active:translate-y-0.5 text-white font-bold text-xs px-6 py-3 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md shadow-indigo-900/25 cursor-pointer animate-pulse"
                            >
                              <Sparkles size={14} />
                              {lang === "English" ? "AI Create Page-wise Colorful Manga" : "एआई द्वारा अध्याय-वार रंगीन मंगा बनाएं"}
                            </button>
                          </div>
                        ) : (
                          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 relative text-left">
                            
                            {/* Left Column Chapter Pages index (4/12 columns) */}
                            <div className="lg:col-span-4 flex flex-col gap-2 overflow-y-auto max-h-[420px] pr-1 custom-scrollbar">
                              <span className="text-[10px] font-mono tracking-wider text-slate-500 uppercase font-bold text-left mb-1 block">
                                📑 Select Active Page Frame ({chapterMangaPanels[activeChapterNum].length} panels)
                              </span>
                              
                              {chapterMangaPanels[activeChapterNum].map((panel, pIdx) => {
                                const isSelected = panel.id === selectedChapterPanelId || (!selectedChapterPanelId && pIdx === 0);
                                return (
                                  <button
                                    key={panel.id}
                                    onClick={() => setSelectedChapterPanelId(panel.id)}
                                    type="button"
                                    className={`p-3 rounded-xl text-left border text-xs transition-all relative flex flex-col gap-1.5 cursor-pointer ${
                                      isSelected
                                        ? "bg-[#181d30] border-[#6366f1]/80 text-white shadow-md ring-1 ring-indigo-500/10"
                                        : "bg-slate-950 border-indigo-950 hover:bg-slate-900 text-slate-400"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-mono text-[10px] text-indigo-400 font-bold">
                                        📄 Page {pIdx + 1} ({panel.layout === 'splash' ? 'Splash' : panel.layout === 'closeUp' ? 'Close-Up' : panel.layout === 'twoGrid' ? 'Two Split' : panel.layout === 'actionFocus' ? 'Action Focus' : 'Wide Layout'})
                                      </span>
                                      
                                      <span className="text-[9.5px] bg-[#ec4899]/10 border border-[#f472b6]/20 text-pink-300 font-bold px-1 rounded uppercase tracking-widest scale-90">
                                        {panel.colorStyle ? panel.colorStyle.split(" ")[0] : "Colorful"}
                                      </span>
                                    </div>
                                    
                                    <div className="font-sans text-[11px] font-medium leading-normal truncate max-w-[200px]">
                                      🎭 <strong className="text-slate-300">{panel.charName}</strong>: {lang === "English" ? panel.dialogueEn : panel.dialogueHi}
                                    </div>
                                  </button>
                                );
                              })}

                              <div className="mt-4 pt-3 border-t border-indigo-950/30">
                                <span className="text-[9.5px] font-mono block text-slate-500">PRO TIP: CHAPTER RE-COLORS</span>
                                <p className="text-[10px] text-slate-450 leading-relaxed mt-1 font-serif">
                                  You can switch the visual palette on the top-right select control and click <strong className="text-pink-400 font-sans">Regen Pages</strong> to repaint all 4 frames of this page into a brand-new palette context instantly!
                                </p>
                              </div>
                            </div>

                            {/* Right Column details output (8/12 columns) */}
                            <div className="lg:col-span-8 flex flex-col gap-3 min-h-[350px] bg-slate-950 border border-indigo-950 p-4 rounded-xl relative justify-between">
                              {(() => {
                                const activeP = chapterMangaPanels[activeChapterNum].find(p => p.id === selectedChapterPanelId) || chapterMangaPanels[activeChapterNum][0];
                                if (!activeP) return null;

                                return (
                                  <div className="flex-1 flex flex-col justify-between gap-4">
                                    <div className="relative rounded-lg overflow-hidden border border-indigo-950 aspect-[16/9] w-full bg-[#030611] flex items-center justify-center">
                                      <img
                                        referrerPolicy="no-referrer"
                                        src={activeP.renderedImage}
                                        alt={activeP.illustrationPrompt}
                                        className="w-full h-full object-cover rounded-lg"
                                      />
                                      
                                      {/* Floating Download / Save Button */}
                                      {activeP.renderedImage && (
                                        <button
                                          type="button"
                                          onClick={() => handleDownloadMangaImage(activeP.renderedImage, activeP.charName)}
                                          className="absolute top-3 right-3 bg-slate-950/90 hover:bg-slate-900 text-slate-100 hover:text-white px-2.5 py-1.5 rounded-lg text-[10.5px] font-sans font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer border border-indigo-950/50 hover:border-indigo-500/50"
                                          title="Download high-resolution panel illustration"
                                        >
                                          <Download size={11} className="text-pink-400" />
                                          <span>Download Panel</span>
                                        </button>
                                      )}
                                      
                                      {/* Caption dialogue bubble on top banner */}
                                      <div className="absolute bottom-3 left-3 right-3 bg-white/95 text-slate-900 border-2 border-slate-950 p-3 rounded-lg shadow-xl text-[11px] md:text-xs text-left">
                                        <div className="flex items-center gap-1.5 mb-1">
                                          <span className="inline-block w-2.5 h-2.5 rounded-full bg-pink-500 border border-white" />
                                          <strong className="text-pink-650 uppercase font-sans tracking-wide text-[9px] font-bold">
                                            {activeP.charName} ({activeP.emotion})
                                          </strong>
                                        </div>
                                        <p className="font-serif leading-relaxed italic">
                                          "{lang === "English" ? activeP.dialogueEn : activeP.dialogueHi}"
                                        </p>
                                      </div>
                                    </div>

                                    {/* Edit panel description */}
                                    <div className="bg-[#050917] p-3.5 rounded-lg border border-indigo-950 flex flex-col gap-3">
                                      <div className="flex flex-col gap-1.5 text-left">
                                        <div className="flex items-center justify-between flex-wrap gap-2">
                                          <label className="text-[10px] font-mono text-slate-400">🖼️ Comic Layout Prompt Descriptor (Action/Scene Visuals):</label>
                                          <div className="flex items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const current = activeP.illustrationPrompt || "";
                                                const sec = "dynamic cinematic action speed lines and high-tension particle effects";
                                                const added = current ? `${current}, ${sec}` : sec;
                                                setChapterMangaPanels(prev => {
                                                  const list = prev[activeChapterNum].map(p => p.id === activeP.id ? { ...p, illustrationPrompt: added } : p);
                                                  return { ...prev, [activeChapterNum]: list };
                                                });
                                              }}
                                              className="text-[9px] font-mono font-bold text-yellow-400 bg-yellow-400/10 hover:bg-yellow-400/20 px-1.5 py-0.5 rounded border border-yellow-400/20 cursor-pointer"
                                              title="Inject dynamic, high-tension action speedlines and beautiful particle effects"
                                            >
                                              ⚡ Speed lines & Particles
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setChapterMangaPanels(prev => {
                                                  const list = prev[activeChapterNum].map(p => p.id === activeP.id ? { 
                                                    ...p, 
                                                    renderedImage: `https://image.pollinations.ai/prompt/${encodeURIComponent(p.illustrationPrompt)}?width=800&height=450&nologo=true&enhance=true&seed=${Date.now()}` 
                                                  } : p);
                                                  return { ...prev, [activeChapterNum]: list };
                                                });
                                              }}
                                              className="text-pink-400 bg-pink-500/10 hover:text-white px-2 py-0.5 rounded text-[10px] border border-pink-500/20 flex items-center gap-1 transition-all cursor-pointer font-sans font-bold"
                                              title="Regenerate this specific frame with updated description or fresh cosmic seed!"
                                            >
                                              🤖 {lang === "English" ? "Repaint Canvas Frame" : "पैनल फिर से पेंट करें"}
                                            </button>
                                          </div>
                                        </div>
                                        <textarea
                                          rows={2}
                                          value={activeP.illustrationPrompt}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setChapterMangaPanels(prev => {
                                              const list = prev[activeChapterNum].map(p => p.id === activeP.id ? { ...p, illustrationPrompt: val } : p);
                                              return { ...prev, [activeChapterNum]: list };
                                            });
                                          }}
                                          className="illustrationPrompt w-full bg-slate-950 text-[10.5px] font-mono text-slate-300 border border-indigo-950 focus:border-indigo-500 rounded-lg p-2 focus:outline-none"
                                        />
                                      </div>

                                      {/* Interactive Manga Perfection and Surrounding Suite */}
                                      <div className="border-t border-indigo-950/60 pt-3 flex flex-col gap-3 text-left">
                                        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                                          <span className="flex items-center gap-1 text-pink-400 font-bold">✨ Master Anime Detailer & Background Surroundings</span>
                                          <span className="text-[#a48c66]/70">No Out of Quota Fallback</span>
                                        </div>

                                        {/* Background Selection Row */}
                                        <div className="flex flex-col gap-1">
                                          <span className="text-[10px] text-slate-500">Manga Scene Surroundings Preset:</span>
                                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                                            {[
                                              { id: "manga_desk", name: "🖋️ Drawing Office", bPrompt: "cozy professional manga drawing desk workspace loaded with drafting lamps, ink bottles, copic markers, and neat draft story papers" },
                                              { id: "cyber_neon", name: "🌆 Neon City", bPrompt: "dazzling futuristic cyberpunk Tokyo neon twilight skyline with towering tech skyscrapers and rain reflections" },
                                              { id: "cherry_grove", name: "🌸 Sakura Garden", bPrompt: "enchanting traditional Japanese zen temple garden filled with floating pink cherry blossom petals and hazy mist" },
                                              { id: "epic_fantasy", name: "🏰 Dark Castle", bPrompt: "atmospheric dark gothic fantasy mountain fortress ruins surrounding under a gigantic majestic full moon" },
                                              { id: "urban_school", name: "🏫 Anime School", bPrompt: "sunlit high school campus corridor surrounding with lockers and warm cinematic sunbeams shining through windows" }
                                            ].map(bg => (
                                              <button
                                                key={bg.id}
                                                type="button"
                                                onClick={() => setSelectedMangaStudioBg(bg.id)}
                                                className={`py-1.5 px-2 rounded text-[10.5px] font-sans font-bold transition-all text-center border cursor-pointer ${selectedMangaStudioBg === bg.id ? "bg-indigo-950/60 border-indigo-500 text-indigo-300 shadow-sm" : "bg-slate-950 border-slate-900 text-slate-400 hover:bg-slate-900"}`}
                                              >
                                                {bg.name}
                                              </button>
                                            ))}
                                          </div>
                                        </div>

                                        {/* Toggles for High perfection anime details */}
                                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[10.5px] bg-slate-950 p-2 rounded border border-indigo-950/40">
                                          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer user-select-none">
                                            <input
                                              type="checkbox"
                                              checked={mangaDetailOutline}
                                              onChange={(e) => setMangaDetailOutline(e.target.checked)}
                                              className="accent-pink-500 rounded focus:ring-0 cursor-pointer"
                                            />
                                            <span>Perfect Anime Outlines</span>
                                          </label>
                                          
                                          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer user-select-none">
                                            <input
                                              type="checkbox"
                                              checked={mangaDetailLighting}
                                              onChange={(e) => setMangaDetailLighting(e.target.checked)}
                                              className="accent-pink-500 rounded focus:ring-0 cursor-pointer"
                                            />
                                            <span>Atmospheric Godrays</span>
                                          </label>

                                          <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer user-select-none">
                                            <input
                                              type="checkbox"
                                              checked={mangaDetailDepth}
                                              onChange={(e) => setMangaDetailDepth(e.target.checked)}
                                              className="accent-pink-500 rounded focus:ring-0 cursor-pointer"
                                            />
                                            <span>Parallax Surrounding Depth</span>
                                          </label>
                                        </div>

                                        {/* Action: Compose & Draw with perfection */}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            // Extract the core subject from current prompt (remove any trailing detail signatures if they exist)
                                            let core = activeP.illustrationPrompt;
                                            
                                            // Split on common separators or just keep the core tidy
                                            const separators = ["set in a", "situated in a", "highly detailed", "epic surrounding", "anime background", "colored in"];
                                            for (const s of separators) {
                                              if (core.includes(s)) {
                                                core = core.split(s)[0].trim();
                                              }
                                            }
                                            if (core.endsWith(",")) {
                                              core = core.slice(0, -1).trim();
                                            }

                                            // Get background description
                                            const bgData = [
                                              { id: "manga_desk", bPrompt: "cozy professional manga drawing desk workspace loaded with drafting lamps, ink bottles, copic markers, and neat draft story papers" },
                                              { id: "cyber_neon", bPrompt: "dazzling futuristic cyberpunk Tokyo neon twilight skyline with towering tech skyscrapers and rain reflections" },
                                              { id: "cherry_grove", bPrompt: "enchanting traditional Japanese zen temple garden filled with floating pink cherry blossom petals and hazy mist" },
                                              { id: "epic_fantasy", bPrompt: "atmospheric dark gothic fantasy mountain fortress ruins surrounding under a gigantic majestic full moon" },
                                              { id: "urban_school", bPrompt: "sunlit high school campus corridor surrounding with lockers and warm cinematic sunbeams shining through windows" }
                                            ].find(b => b.id === selectedMangaStudioBg);

                                            const bgString = bgData ? bgData.bPrompt : "";

                                            // Detail modifiers
                                            const modifiers: string[] = [];
                                            if (mangaDetailOutline) modifiers.push("ultra-sharp high-contrast clean line art, flawless clean anime contours, professional cel-shaded rendering");
                                            if (mangaDetailLighting) modifiers.push("highly detailed cinematic volumetric godrays, dramatic lighting leaks, glowing particles, beautiful light contrast");
                                            if (mangaDetailDepth) modifiers.push("intricate foreground clutter, extreme detail surrounding context, breathtaking masterclass depth, 8k resolution, perfect perspective");

                                            const colorStyleContext = chapterMangaColorStyle ? `colored in ${chapterMangaColorStyle} style` : "colored in beautiful manga tones";

                                            // Build the perfect masterpiece prompt
                                            const finalPrompt = `${core}, situated in a ${bgString}, ${colorStyleContext}, featuring ${modifiers.join(", ")}`;

                                            // Set in state and refresh image
                                            setChapterMangaPanels(prev => {
                                              const list = prev[activeChapterNum].map(p => p.id === activeP.id ? { 
                                                ...p, 
                                                illustrationPrompt: finalPrompt,
                                                renderedImage: `https://image.pollinations.ai/prompt/${encodeURIComponent(finalPrompt)}?width=800&height=450&nologo=true&enhance=true&seed=${Date.now()}` 
                                              } : p);
                                              return { ...prev, [activeChapterNum]: list };
                                            });
                                          }}
                                          className="bg-indigo-650 hover:bg-indigo-600 text-white py-2 px-4 rounded-lg text-xs font-bold transition-all shadow active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-1.5 w-full"
                                        >
                                          <Sparkles size={11} className="text-yellow-300 pointer-events-none" />
                                          <span>🎨 Draw Perfect Anime Scene with Background & Surroundings</span>
                                        </button>
                                      </div>

                                    </div>

                                  </div>
                                );
                              })()}
                            </div>

                          </div>
                        )}

                      </div>
                    ) : (
                      <>
                        {/* Interactive Collaborative Co-Authoring & Parchment System */}
                        <div className="flex-1 bg-transparent rounded-2xl flex flex-col gap-4 relative">
                          
                          {/* Live Collaboration Status & Control Bar */}
                          <div className="bg-slate-900/60 border border-indigo-950/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs z-20">
                            <div className="flex items-center gap-2">
                              <span className={`h-2.5 w-2.5 rounded-full inline-block ${socketConnected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-rose-500 animate-ping'}`} />
                              <span className="font-mono text-slate-300">
                                {socketConnected ? `WebSockets Synced` : `Sync Disconnected`}
                              </span>
                              <span className="text-slate-700">|</span>
                              <span className="text-slate-400 font-sans">Chapter Room {activeChapterNum}</span>
                            </div>

                            <div className="flex items-center gap-2.5 flex-wrap">
                              {/* Collaborator Profile Customizer */}
                              <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: collabColor }} />
                                <input
                                  type="text"
                                  value={collabUsername}
                                  onChange={(e) => setCollabUsername(e.target.value)}
                                  className="bg-transparent text-[11px] text-slate-200 outline-none w-24 font-mono font-bold"
                                  placeholder="Alias name..."
                                  title="Change your active Author alias"
                                />
                                <span className="text-[9px] bg-indigo-950 text-indigo-400 font-extrabold px-1.5 py-0.5 rounded uppercase">
                                  {collabUserRole}
                                </span>
                              </div>

                              {/* Simulation Trigger button */}
                              <button
                                onClick={handleTriggerSimulatedCoWriter}
                                className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 hover:text-indigo-200 border border-indigo-500/20 px-2.5 py-1 rounded-lg text-[11px] font-sans font-semibold flex items-center gap-1.5 transition-all cursor-pointer active:translate-y-0.5"
                                title="Spawns a real background WebSocket client to type text and add comments"
                              >
                                <Plus size={11} className="text-indigo-400" />
                                <span>Simulate Co-Author</span>
                              </button>

                              {/* Mode toggler */}
                              <button
                                onClick={() => setCollabMode(!collabMode)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-sans font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${collabMode ? 'bg-emerald-650 hover:bg-emerald-600 text-white border-emerald-600' : 'bg-slate-800 hover:bg-slate-750 text-slate-350 border-slate-700'}`}
                              >
                                <Users size={11} />
                                <span>{collabMode ? 'Workspace Open' : 'Open Workspace'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Multi-notification Toast Stack */}
                          {collaboratorNotifications.length > 0 && (
                            <div className="flex flex-col gap-1.5 absolute top-14 right-2 z-50 max-w-[280px]">
                              {collaboratorNotifications.map(n => (
                                <div key={n.id} className="bg-slate-950/95 border border-emerald-500/30 rounded-lg px-3 py-2 text-[10px] font-mono text-emerald-300 flex items-center gap-1.5 shadow-xl shadow-black/60 animate-fade-in">
                                  <Sparkles size={10} className="shrink-0 text-emerald-400" />
                                  <span>{n.text}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Main Work Area */}
                          <div className={`flex flex-col ${collabMode ? 'lg:flex-row' : ''} gap-4`}>
                            
                            {/* LEFT SIDE: Parchment Sheet Canvas */}
                            <div className="flex-1 bg-[#faf6eb] text-slate-900 p-5 md:p-6 rounded-2xl shadow-inner border border-[#eadcb8] flex flex-col justify-between min-h-[380px] relative font-serif">
                              
                              <div className="absolute inset-0 bg-[#fbf8f0] opacity-40 rounded-2xl pointer-events-none" />

                              <div className="relative z-10 flex-1 flex flex-col">
                                {/* Header Info */}
                                <div className="flex items-center justify-between border-b border-[#ebd7be]/65 pb-2.5 mb-4 text-[10px] font-mono uppercase tracking-widest text-[#846b41] flex-wrap gap-2 text-left">
                                  <span className="flex items-center gap-1.5 font-bold">
                                    📖 {collabMode ? "CO-AUTHOR CANVAS" : ui.readingParchment}
                                    <span className="mx-1 text-[#846b41]/40">•</span>
                                    <span className="text-[#846b41] bg-[#ebd7be]/25 px-2 py-0.5 rounded text-[9px]">
                                      Vol {Math.ceil(activeChapterNum / 21)} • Ch {activeChapterNum}
                                    </span>
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <span className="font-sans text-[9px] bg-[#f2ead3] text-[#58411d] px-2 py-0.5 rounded uppercase font-bold border border-[#eadcb8]">
                                      {collabUserRole === "Viewer" ? "Read Only (Locked)" : "Active Draft"}
                                    </span>
                                    {chaptersContent[activeChapterNum] && (
                                      <button
                                        id="open-full-screen-btn"
                                        onClick={() => setIsChapterFullScreen(true)}
                                        className="bg-[#f2ead3] hover:bg-[#e4d7b7] text-[#58411d] border border-[#d6c39a] px-2 py-0.5 rounded text-[9px] font-sans font-bold flex items-center gap-1 transition-all cursor-pointer"
                                      >
                                        <Maximize2 size={9} />
                                        <span>Full Screen</span>
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* Active Chapter Editor or Viewer Content */}
                                {chaptersContent[activeChapterNum] !== undefined ? (
                                  <div className="flex-1 flex flex-col justify-between h-full">
                                    {collabUserRole === "Viewer" ? (
                                      // Locked Display for Viewers
                                      <div className="text-sm md:text-base text-slate-800 leading-relaxed font-serif space-y-4 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar text-left relative">
                                        <div className="flex items-center justify-center gap-2 p-2.5 bg-rose-50 border border-rose-100 rounded-lg text-[11px] font-sans text-rose-800 mb-4 text-center">
                                          <Lock size={12} className="text-rose-600 shrink-0" />
                                          <span>Locked content: Viewer privileges. Click any paragraph block below to request details or tag notes.</span>
                                        </div>
                                        <div className="text-center mb-6">
                                          <span className="block text-[9px] font-mono tracking-widest text-[#846b41] mb-1">
                                            {lang === "English" ? `Volume ${Math.ceil(activeChapterNum / 21)}` : `वॉल्यूम ${Math.ceil(activeChapterNum / 21)}`}
                                          </span>
                                          <h3 className="text-lg font-bold font-serif text-[#58411d]">
                                            {ui.chPrefix} {activeChapterNum}
                                          </h3>
                                        </div>
                                        {(chaptersContent[activeChapterNum] || "").split("\n\n").map((para, pIdx) => (
                                          <p 
                                            key={pIdx} 
                                            className={`indent-6 leading-relaxed first-line:tracking-tight font-serif text-justify cursor-pointer hover:bg-[#ebd7be]/20 p-2 rounded-xl transition-all ${selectedParagraphIndex === pIdx ? 'bg-[#ebd7be]/30 border-l-2 border-amber-600' : ''}`} 
                                            onClick={() => { setSelectedParagraphIndex(pIdx); setActiveTabSidePane("comments"); }}
                                            title="Click to anchor feedback comments to this section"
                                          >
                                            {para}
                                          </p>
                                        ))}
                                      </div>
                                    ) : (
                                      // Real-time Collaborative Editor Textarea for Editors & Owners
                                      <div className="flex-1 flex flex-col gap-3 min-h-[320px]">
                                        <div className="text-[11px] text-slate-500 font-sans flex items-center justify-between mb-1 gap-2">
                                          <span className="italic flex items-center gap-1.5"><Edit3 size={11} className="text-indigo-600" /> Co-authoring canvas active. Changes sync live to connected tabs.</span>
                                          {activeCollaborators.length > 1 && (
                                            <div className="flex items-center -space-x-1 shrink-0">
                                              {activeCollaborators.map((c: any) => (
                                                <span key={c.id} className="h-4.5 w-4.5 rounded-full border border-white flex items-center justify-center text-[7px] font-extrabold text-white uppercase shadow-sm" style={{ backgroundColor: c.color }} title={`${c.username} (${c.permission})`}>
                                                  {c.username.charAt(0)}
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                        <textarea
                                          value={chaptersContent[activeChapterNum] || ""}
                                          onChange={(e) => handleLocalTextChange(e.target.value)}
                                          className="flex-1 w-full p-4 bg-[#faf2dd] hover:bg-[#faf0d8] focus:bg-[#fbf5e6] text-slate-900 border border-[#ebdcb8] focus:border-[#c2af81] rounded-xl outline-none text-sm md:text-base font-serif leading-relaxed font-normal min-h-[260px] resize-none shadow-inner custom-scrollbar text-justify"
                                          placeholder="Enter or paste model output, write your dramatic lines, refine descriptions..."
                                        />
                                        
                                        {/* Dynamic Inline Comments Selector Anchor */}
                                        <div className="flex items-center gap-2 flex-wrap text-[11px]">
                                          <span className="text-slate-500 font-sans">Comment Target Section:</span>
                                          <select
                                            value={selectedParagraphIndex !== null ? selectedParagraphIndex : ""}
                                            onChange={(e) => setSelectedParagraphIndex(e.target.value === "" ? null : Number(e.target.value))}
                                            className="bg-[#ebdcb8]/40 border border-[#eadcb8] rounded px-2 py-0.5 text-[11px] font-sans text-slate-700 outline-none"
                                          >
                                            <option value="">General (Full manuscript)</option>
                                            {chaptersContent[activeChapterNum] && chaptersContent[activeChapterNum].split("\n\n").map((_, pIdx) => (
                                              <option key={pIdx} value={pIdx}>Paragraph Paragraph #{pIdx + 1}</option>
                                            ))}
                                          </select>
                                          {selectedParagraphIndex !== null && (
                                            <button onClick={() => setSelectedParagraphIndex(null)} className="text-[10px] text-amber-850 underline font-sans font-bold">Clear Anchor</button>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="h-full flex flex-col items-center justify-center text-center p-8 py-12 text-[#8c7453]/70">
                                    <span className="text-4xl mb-3 block text-[#a48c66]">🖋️</span>
                                    <p className="text-xs italic leading-relaxed max-w-sm">
                                      {lang === "English" 
                                        ? "This chapter is unwritten. Direct the models below with emotions, character milestones, or let the core blueprint narrate automatically!"
                                        : "यह अध्याय अभी नहीं लिखा गया है। नीचे दिशानिर्देश दर्ज करें या विस्तृत रूपरेखा के अनुसार स्वचालित लेखन का आनंद लें!"}
                                    </p>
                                  </div>
                                )}
                                
                                {/* Bottom credit line */}
                                <div className="text-right mt-4 text-[9px] font-mono text-[#8c7453] border-t border-[#ebd7be]/40 pt-2 flex items-center justify-between">
                                  <span>Client ID: {socketId || "Pending Socket Client Sync..."}</span>
                                  <span>🖋️ NovelForge Co-Authoring Engine</span>
                                </div>
                              </div>
                            </div>

                            {/* RIGHT SIDE: Co-Authoring Side Panel */}
                            {collabMode && (
                              <div className="w-full lg:w-72 bg-slate-900/90 border border-indigo-950/30 rounded-2xl flex flex-col min-h-[380px] text-slate-300">
                                {/* Navigation tabs */}
                                <div className="flex border-b border-slate-800/80 text-[11px] font-bold font-sans">
                                  <button
                                    onClick={() => setActiveTabSidePane("comments")}
                                    className={`flex-1 py-3 px-1.5 flex items-center justify-center gap-1.5 border-b-2 transition-all ${activeTabSidePane === "comments" ? "border-indigo-500 bg-slate-950 text-slate-100" : "border-transparent hover:bg-slate-850 text-slate-400"}`}
                                  >
                                    <MessageSquare size={12} />
                                    <span>Notes ({collabComments.filter(c => !c.resolved).length})</span>
                                  </button>
                                  
                                  <button
                                    onClick={() => setActiveTabSidePane("revisions")}
                                    className={`flex-1 py-3 px-1.5 flex items-center justify-center gap-1.5 border-b-2 transition-all ${activeTabSidePane === "revisions" ? "border-indigo-500 bg-slate-950 text-slate-100" : "border-transparent hover:bg-slate-850 text-slate-400"}`}
                                  >
                                    <History size={12} />
                                    <span>Versions ({collabRevisions.length})</span>
                                  </button>

                                  <button
                                    onClick={() => setActiveTabSidePane("users")}
                                    className={`flex-1 py-3 px-1.5 flex items-center justify-center gap-1.5 border-b-2 transition-all ${activeTabSidePane === "users" ? "border-indigo-500 bg-slate-950 text-slate-100" : "border-transparent hover:bg-slate-850 text-slate-400"}`}
                                  >
                                    <Users size={12} />
                                    <span>Roles ({activeCollaborators.length})</span>
                                  </button>
                                </div>

                                {/* Tab Body Contents */}
                                <div className="flex-1 p-3 overflow-y-auto max-h-[310px] custom-scrollbar text-xs">
                                  
                                  {/* Tab A: COMMENTS */}
                                  {activeTabSidePane === "comments" && (
                                    <div className="space-y-3">
                                      <div className="flex items-center justify-between text-[9px] text-slate-400 uppercase font-mono tracking-wider">
                                        <span>Collaborator Discussion</span>
                                        {selectedParagraphIndex !== null && <span className="text-amber-500 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded">Para #{selectedParagraphIndex + 1} Selected</span>}
                                      </div>

                                      {/* New comment input form */}
                                      <div className="space-y-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                                        <textarea
                                          value={commentText}
                                          onChange={(e) => setCommentText(e.target.value)}
                                          placeholder={selectedParagraphIndex !== null ? `Comment on paragraph #${selectedParagraphIndex + 1}...` : "Add feedback or revision notes on this chapter..."}
                                          className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 p-2 text-[11px] rounded outline-none h-14 resize-none text-slate-200"
                                        />
                                        <div className="flex items-center justify-between">
                                          <span className="text-[9px] text-slate-500">Post details as {collabUsername}</span>
                                          <button
                                            onClick={handleAddComment}
                                            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] px-3 py-1 rounded shadow-sm cursor-pointer"
                                            disabled={!commentText.trim()}
                                          >
                                            Add Note
                                          </button>
                                        </div>
                                      </div>

                                      {/* Comments list */}
                                      <div className="space-y-2 max-h-[140px] overflow-y-auto custom-scrollbar">
                                        {collabComments.filter(cmt => !cmt.resolved).length === 0 ? (
                                          <p className="text-[11px] text-slate-500 italic text-center py-4">No active comments. Highlight paragraphs or use general feedback above!</p>
                                        ) : (
                                          collabComments.filter(cmt => !cmt.resolved).map((cmt) => (
                                            <div key={cmt.id} className="bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/85 text-left relative flex flex-col gap-1.5 animate-fade-in shadow-inner">
                                              <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1.5">
                                                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cmt.authorColor }} />
                                                  <span className="font-bold text-[10px] text-slate-350">{cmt.authorName}</span>
                                                  {cmt.sectionIndex !== undefined && (
                                                    <span className="text-[9px] bg-indigo-950 text-indigo-400 px-1 rounded font-mono font-bold">
                                                      p.{cmt.sectionIndex + 1}
                                                    </span>
                                                  )}
                                                </div>
                                                <button
                                                  onClick={() => handleResolveComment(cmt.id)}
                                                  className="text-slate-500 hover:text-emerald-400 transition-colors p-0.5"
                                                  title="Resolve Note"
                                                >
                                                  <CheckCircle2 size={11} />
                                                </button>
                                              </div>
                                              <p className="text-[11px] text-slate-400 pl-3 leading-relaxed whitespace-pre-wrap font-sans">{cmt.text}</p>
                                            </div>
                                          ))
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  {/* Tab B: REVISIONS SNAPSHOTS TIMELINE */}
                                  {activeTabSidePane === "revisions" && (
                                    <div className="space-y-3">
                                      <div className="flex items-center justify-between text-[9px] text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800/60 pb-1.5">
                                        <span>Draft Version Control</span>
                                        <span className="text-slate-500">{collabRevisions.length} Snapshots</span>
                                      </div>

                                      {/* Manual backup checkpoint input */}
                                      <div className="flex gap-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                                        <input
                                          type="text"
                                          value={revisionSnapshotSummary}
                                          onChange={(e) => setRevisionSnapshotSummary(e.target.value)}
                                          placeholder="Version summary..."
                                          className="flex-1 bg-slate-900 border border-slate-800 text-[10px] rounded px-2.5 py-1 text-slate-200 outline-none"
                                        />
                                        <button
                                          onClick={() => handleCreateManualRevision(revisionSnapshotSummary)}
                                          className="bg-indigo-650 hover:bg-indigo-600 border border-indigo-600/30 text-white font-bold text-[10px] px-2 py-1 rounded cursor-pointer"
                                        >
                                          Snapshot
                                        </button>
                                      </div>

                                      {/* Actions History timeline list */}
                                      <div className="space-y-2 max-h-[170px] overflow-y-auto custom-scrollbar">
                                        {collabRevisions.map((rev, rIdx) => (
                                          <div key={rev.id || rIdx} className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-850 text-left flex flex-col gap-1 hover:border-slate-750 transition shadow-inner">
                                            <div className="flex items-center justify-between">
                                              <span className="font-bold text-[10px] text-indigo-400 capitalize truncate max-w-[130px] font-sans">{rev.summary}</span>
                                              <div className="flex gap-1 shadow-sm">
                                                <button
                                                  onClick={() => handleRestoreRevision(rev)}
                                                  className="text-[9px] bg-indigo-950 hover:bg-indigo-900 text-indigo-300 font-bold px-2 py-0.5 rounded transition"
                                                  title="Restore this version as active chapter draft"
                                                >
                                                  Restore
                                                </button>
                                              </div>
                                            </div>
                                            <div className="flex justify-between items-center text-[9px] text-[#a48c66]/80 font-mono">
                                              <span>Author: {rev.editedBy}</span>
                                              <span>{new Date(rev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {/* Tab C: ROLES AND COLLABORATORS */}
                                  {activeTabSidePane === "users" && (
                                    <div className="space-y-3 text-left">
                                      <div className="flex items-center justify-between text-[9px] text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800/60 pb-1.5">
                                        <span>Roster & Security Permissions</span>
                                        <span className="text-emerald-500 font-mono text-[9px] bg-emerald-550/10 px-1.5 py-0.5 rounded-full animate-pulse">● Connected</span>
                                      </div>

                                      <div className="space-y-2">
                                        {activeCollaborators.map((user, uIdx) => (
                                          <div key={user.id || uIdx} className="bg-slate-950/80 p-2 rounded-xl border border-slate-850 flex items-center justify-between gap-1 shadow-sm">
                                            <div className="flex items-center gap-2">
                                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: user.color }} />
                                              <div className="flex flex-col">
                                                <span className="font-semibold text-slate-200 text-[11px] truncate max-w-[110px]">
                                                  {user.username} {user.username === collabUsername && " (You)"}
                                                </span>
                                                <span className="text-[9px] text-slate-500">ID: {user.id}</span>
                                              </div>
                                            </div>

                                            {/* Permission dropdown */}
                                            {collabUserRole === "Owner" && user.username !== collabUsername ? (
                                              <select
                                                value={user.permission}
                                                onChange={(e) => handleUpdateUserPermission(user.username, e.target.value as any)}
                                                className="bg-slate-900 border border-slate-850 text-[10px] rounded px-1.5 py-0.5 text-slate-350 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                              >
                                                <option value="Viewer">Viewer</option>
                                                <option value="Editor">Editor</option>
                                                <option value="Owner">Owner</option>
                                              </select>
                                            ) : (
                                              <span className="text-[10px] bg-slate-950 text-indigo-400 font-bold border border-indigo-950/40 px-2 py-0.5 rounded capitalize">
                                                {user.permission}
                                              </span>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                </div>

                                {/* Quick instructions */}
                                <div className="border-t border-slate-800/80 p-2.5 px-3 text-[10px] text-slate-500 italic text-left flex items-center gap-1.5 text-[#a48c66]/70">
                                  <span>💡 Real socket connections: open a duplicate browser tab and change credentials to collaborate side-by-side!</span>
                                </div>
                              </div>
                            )}

                          </div>
                        </div>

                        {/* Fast Sequence Creator panel for Chapter 2, 3, 4 etc */}
                        {chaptersContent[activeChapterNum] && activeChapterNum < chaptersCount && (
                          <div className="bg-[#0b172a]/95 border border-emerald-500/25 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in shadow-md">
                            <div className="flex items-center gap-3">
                              <div className="bg-emerald-500/10 p-2 rounded-lg text-emerald-400 shrink-0">
                                <Sparkles size={16} />
                              </div>
                              <div className="text-left">
                                <p className="text-xs font-bold text-emerald-400">
                                  {lang === "English" 
                                    ? `Chapter ${activeChapterNum} Completed Successfully!` 
                                    : `अध्याय ${activeChapterNum} सफलतापूर्वक पूरा हो गया है!`}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  {lang === "English" 
                                    ? `Proceed automatically to write Chapter ${activeChapterNum + 1} with deep human emotions:` 
                                    : `गहन मानवीय संवेदनाओं के साथ सीधे अध्याय ${activeChapterNum + 1} लिखने के लिए आगे बढ़ें:`}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={async () => {
                                const nextNum = activeChapterNum + 1;
                                setActiveChapterNum(nextNum);
                                setChapterPrompt("");
                                // Directly invoke the writing function on the next chapter
                                await handleWriteChapter(nextNum);
                              }}
                              className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 active:translate-y-0.5 text-white font-bold text-xs px-5 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-950/20 cursor-pointer text-center"
                            >
                              <Wand2 size={12} />
                              {lang === "English" 
                                ? `Draft Chapter ${activeChapterNum + 1} Now` 
                                : `अभी अध्याय ${activeChapterNum + 1} तैयार करें`}
                              <ChevronRight size={12} />
                            </button>
                          </div>
                        )}

                        {/* Dynamic Action Trigger Input Form */}
                        <div className="bg-slate-950 border border-indigo-950/50 p-3 rounded-xl flex flex-col sm:flex-row items-center gap-3">
                          <input
                            type="text"
                            value={chapterPrompt}
                            onChange={(e) => setChapterPrompt(e.target.value)}
                            placeholder={ui.chapterPromptPlaceholder}
                            className="flex-1 bg-[#050814] border border-indigo-950/60 focus:border-indigo-500 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />

                          <button
                            onClick={() => handleWriteChapter(activeChapterNum)}
                            className="w-full sm:w-auto shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2 px-5 rounded-lg flex items-center justify-center gap-1.5 shadow-sm outline-none transition-all active:translate-y-0.5"
                          >
                            <Wand2 size={12} />
                            {chaptersContent[activeChapterNum] ? ui.reGenerateBtn : ui.generateChapterBtn}
                          </button>
                        </div>
                      </>
                    )}

                  </div>

                </div>

                {/* AI LITERARY MASTERCLASS WORKSHOP BOARD */}
                <div className="bg-[#050815]/90 border border-indigo-500/20 rounded-2xl p-5 md:p-6 shadow-xl relative overflow-hidden flex flex-col gap-5 mt-4">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
                  
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-indigo-950/40 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-gradient-to-tr from-pink-500/10 to-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Wand2 size={20} className="animate-pulse" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          {lang === "English" ? "🎓 AI Literary Masterclass Workshop" : "🎓 एआई साहित्यिक मास्टरक्लास कार्यशाला"}
                          <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/10 px-1.5 py-0.5 rounded uppercase font-mono tracking-widest leading-none">
                            Pro Writer Coach
                          </span>
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {lang === "English" 
                            ? "Refine amateur drafts into award-winning literary prose. Master the stylistic cues of legendary authors." 
                            : "कमज़ोर वाक्यों को पुरस्कार विजेता साहित्यिक गद्य में बदलें। दिग्गज लेखकों की शैलीगत युक्तियों में महारत हासिल करें।"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Mode select tabs */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {[
                      { id: "showDontTell", labelEn: "Show, Don't Tell", labelHi: "दिखाएं, बताएं नहीं", descEn: "Replace passive emotions with physical cues", descHi: "भावनाओं को संवेदी क्रियाओं में बदलें" },
                      { id: "dialogueSubtext", labelEn: "Dialogue Subtext", labelHi: "संवाद उपपाठ", descEn: "Mask agendas behind ordinary conversations", descHi: "साधारण चर्चा के पीछे छुपा एजेंडा" },
                      { id: "kineticFlow", labelEn: "Kinetic Action Flow", labelHi: "तीव्र गति प्रवाह", descEn: "High-velocity cinematic physical action", descHi: "तीव्र गतिवान सिनेमाई भौतिक क्रियाएँ" },
                      { id: "surrealPhilosophy", labelEn: "Surreal Philosophy", labelHi: "अति-यथार्थवादी दर्शन", descEn: "Slow, introspective magical mono-dialogues", descHi: "धीमे, गहन और सुंदर दार्शनिक एकालाप" },
                    ].map((modeItem) => (
                      <button
                        key={modeItem.id}
                        onClick={() => {
                          setWorkshopMode(modeItem.id);
                          setWorkshopResult("");
                          setWorkshopFeedback("");
                        }}
                        className={`p-3 rounded-xl border text-left transition-all relative cursor-pointer ${
                          workshopMode === modeItem.id
                            ? "bg-indigo-650/15 border-indigo-550 text-white ring-1 ring-indigo-500/15"
                            : "bg-slate-950/80 border-slate-900 hover:bg-slate-900 text-slate-400 hover:text-white"
                        }`}
                      >
                        <span className="text-xs font-bold block">
                          {lang === "English" ? modeItem.labelEn : modeItem.labelHi}
                        </span>
                        <span className="text-[9px] text-slate-500 leading-normal block mt-1">
                          {lang === "English" ? modeItem.descEn : modeItem.descHi}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Textarea and help panel */}
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                    
                    {/* Left: Input box */}
                    <div className="lg:col-span-3 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-350 flex items-center gap-1">
                          📝 {lang === "English" ? "Enter raw draft or basic detail here:" : "अपूर्ण या साधारण गद्य यहाँ लिखें:"}
                        </label>
                        {workshopDraftInput && (
                          <button
                            onClick={() => setWorkshopDraftInput("")}
                            className="text-[10px] text-slate-500 hover:text-slate-350"
                          >
                            {lang === "English" ? "Clear" : "साफ़ करें"}
                          </button>
                        )}
                      </div>
                      
                      <textarea
                        value={workshopDraftInput}
                        onChange={(e) => setWorkshopDraftInput(e.target.value)}
                        placeholder={
                          workshopMode === "showDontTell"
                            ? (lang === "English" ? "Example: He was very worried and couldn't sleep." : "उदाहरण: देव बहुत चिंतित था और सो नहीं पा रहा था।")
                            : workshopMode === "dialogueSubtext"
                            ? (lang === "English" ? "Example: Rohan said to Clara that they must leave right now." : "उदाहरण: रोहन ने क्लारा से कहा कि हमें अभी निकलना होगा।")
                            : workshopMode === "kineticFlow"
                            ? (lang === "English" ? "Example: The monster jumped and Alex fought it with his sword." : "उदाहरण: दानव कूदा और एलेक्स ने अपनी तलवार से उसका मुकाबला किया।")
                            : (lang === "English" ? "Example: I felt lonely in the cold room." : "उदाहरण: मुझे ठंड से जमे उस कमरे में अकेलापन महसूस हो रहा था।")
                        }
                        className="w-full h-32 bg-slate-950 border border-indigo-950/65 focus:border-indigo-500 rounded-xl p-3 text-xs text-white placeholder:text-slate-650 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans resize-none"
                      />

                      {/* Amateur Draft Suggestions */}
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] text-slate-500 font-mono">
                          💡 {lang === "English" ? "CLICK A DRAFT TO AUTO-FILL & TRY:" : "स्वचालित रूप से भरने के लिए एक ड्राफ्ट पर क्लिक करें:"}
                        </span>
                        <div className="flex flex-wrap gap-1.5 select-none font-sans">
                          {(workshopMode === "showDontTell"
                            ? [
                                { en: "He was extremely afraid of the soldier.", hi: "सैनिक को पास आते देख देव बहुत डर गया।" },
                                { en: "The weather was very cold and uncomfortable.", hi: "मौसम बहुत ठंडा और असुविधाजनक था।" }
                              ]
                            : workshopMode === "dialogueSubtext"
                            ? [
                                { en: "Raman told Julian to watch out because Kaelen has spies.", hi: "रमन ने जूलियन से कहा कि सावधान रहो, केलन के जासूस घूम रहे हैं।" },
                                { en: "Amrita said she is leaving tomorrow.", hi: "अमृता ने कहा कि वह कल चली जाएगी।" }
                              ]
                            : workshopMode === "kineticFlow"
                            ? [
                                { en: "He jumped over the broken pipes and twisted the lever to stop the steam.", hi: "वह टूटी पाइपों के ऊपर से कूदा और भाप बंद करने के लिए लीवर घुमा दिया।" },
                                { en: "The dragon slammed its tail and the castle broke.", hi: "ड्रैगन ने अपनी पूंछ से प्रहार किया और किला टूट गया।" }
                              ]
                            : [
                                { en: "He sat near the cold empty window feeling lonely.", hi: "वह ठंडी खाली खिड़की के पास अकेलापन महसूस करते हुए बैठा था।" },
                                { en: "She wondered if life has any meaning after the war.", hi: "वह सोच रही थी कि क्या युद्ध के बाद जीवन का कोई अर्थ बचा है।" }
                              ]
                          ).map((item, idx) => (
                            <button
                              key={idx}
                              onClick={() => setWorkshopDraftInput(lang === "English" ? item.en : item.hi)}
                              className="bg-indigo-950/45 hover:bg-indigo-900/60 border border-indigo-500/10 hover:border-indigo-550 text-indigo-300 text-[9px] px-2 py-1 rounded transition-all cursor-pointer"
                            >
                              "{lang === "English" ? item.en : item.hi}"
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        onClick={handleRefineText}
                        disabled={isRefiningText || !workshopDraftInput.trim()}
                        className={`w-full bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/20 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 active:translate-y-0.5 transition-all shadow-md shadow-indigo-950/40 cursor-pointer ${
                          isRefiningText || !workshopDraftInput.trim() ? "opacity-50 cursor-not-allowed" : ""
                        }`}
                      >
                        {isRefiningText ? (
                          <>
                            <RefreshCw size={13} className="animate-spin" />
                            <span>{lang === "English" ? "Analyzing Literary Textures..." : "साहित्यिक बुनावटों का विश्लेषण..."}</span>
                          </>
                        ) : (
                          <>
                            <Zap size={13} className="animate-pulse" />
                            <span>{lang === "English" ? "Polish & Elevate Draft" : "लिखावट चमकाएं और उत्कृष्ट गद्य बनाएं"}</span>
                          </>
                        )}
                      </button>

                    </div>

                    {/* Right: Refined Output Compartment */}
                    <div className="lg:col-span-2 flex flex-col gap-3 min-h-[220px]">
                      <span className="text-xs font-semibold text-slate-350 flex items-center gap-1.5">
                        ✨ {lang === "English" ? "Polished Masterpiece Prose:" : "निखरा हुआ उत्कृष्ट साहित्यिक गद्य:"}
                      </span>

                      {workshopResult ? (
                        <div className="flex-1 flex flex-col gap-3 animate-fade-in">
                          
                          {/* Comparative parchment preview */}
                          <div className="bg-[#FAF7EE] border border-[#ECD9BD] rounded-xl p-4 text-xs font-serif leading-relaxed text-slate-800 shadow-sm text-justify h-36 overflow-y-auto custom-scrollbar italic">
                            "{workshopResult}"
                          </div>

                          {/* Action controls */}
                          <div className="flex items-center gap-2 select-none">
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(workshopResult);
                              }}
                              className="flex-1 bg-slate-950 hover:bg-slate-900 border border-indigo-500/15 hover:border-indigo-400 text-indigo-300 text-[10px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                            >
                              <span>📋 {lang === "English" ? "Copy Masterpiece" : "गद्य कॉपी करें"}</span>
                            </button>
                          </div>

                          {/* Critical Craft secrets feedback block */}
                          {workshopFeedback && (
                            <div className="bg-indigo-950/25 border border-indigo-500/15 p-3 rounded-lg flex flex-col gap-1 text-left animate-fade-in">
                              <span className="text-[9.5px] font-mono font-bold tracking-widest text-indigo-400 uppercase flex items-center gap-1">
                                🔑 {lang === "English" ? "Tactile Craft Secrets (Educational Guide):" : "साहित्यिक शिल्प का गुप्त सूत्र (शिक्षण):"}
                              </span>
                              <p className="text-[10.5px] text-slate-300 leading-relaxed font-sans mt-0.5">
                                {workshopFeedback}
                              </p>
                            </div>
                          )}

                        </div>
                      ) : (
                        <div className="flex-1 border border-dashed border-indigo-950/60 rounded-xl flex flex-col items-center justify-center p-6 text-center text-slate-500">
                          {isRefiningText ? (
                            <div className="flex flex-col items-center gap-2">
                              <RefreshCw size={22} className="text-indigo-400 animate-spin" />
                              <p className="text-[10px] font-mono text-indigo-300 animate-pulse tracking-wide mt-1">
                                {lang === "English" ? "EMULATING WORLD-CLASS NARRATORS..." : "विश्व स्तरीय कथा शिल्प निर्मित हो रहा है..."}
                              </p>
                            </div>
                          ) : (
                            <>
                              <span className="text-2xl mb-1.5">🌟</span>
                              <p className="text-[10px] leading-relaxed italic max-w-xs font-sans">
                                {lang === "English" 
                                  ? "Your polished masterpiece comparing your amateur draft side-by-side with full craft commentary will appear here!" 
                                  : "लेखन चमकाने के बाद, आपका उत्कृष्ट गद्य और उसके निर्माण के पीछे की बारीकियां यहाँ सविस्तार प्रकट होंगी!"}
                              </p>
                            </>
                          )}
                        </div>
                      )}

                    </div>

                  </div>

                </div>

                {/* Return back button step */}
                <div className="flex items-center justify-between border-t border-indigo-950/40 pt-4">
                  <button
                    onClick={() => setActiveStep(2)}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all"
                  >
                    <ChevronLeft size={14} />
                    {ui.backBtn}
                  </button>
                </div>

              </div>

            )}
          </div>
        </main>
      </div>

      {/* Full Screen Chapter Reader Modal Overlay */}
      <AnimatePresence>
        {isChapterFullScreen && (
          <>
            {/* Ambient Background Dimming Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 cursor-pointer"
              onClick={() => setIsChapterFullScreen(false)}
            />

            {/* Sliding Reader Room Dialog Panel */}
            <motion.div 
              initial={{ y: "100%", opacity: 0.95 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.95 }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              className={`fixed inset-x-0 bottom-0 top-3 sm:top-6 md:top-10 z-[55] flex flex-col font-serif rounded-t-3xl shadow-[0_-20px_50px_rgba(0,0,0,0.6)] border-t border-white/5 overflow-hidden ${
                readerTheme === "parchment" ? "bg-[#13110d] text-[#1e1a15]" :
                readerTheme === "sepia" ? "bg-[#1a140a] text-[#2a1d0d]" :
                readerTheme === "light" ? "bg-slate-250 text-slate-950" :
                "bg-[#050608] text-[#e2e8f0]"
              } transition-colors duration-300`}
            >
          {/* Top Control Bar */}
          <header className={`px-4 py-3 md:px-6 flex items-center justify-between border-b font-sans shrink-0 backdrop-blur-md ${
            readerTheme === "parchment" ? "bg-[#1f1b15]/95 border-[#2c271e] text-[#fbf8f2]" :
            readerTheme === "sepia" ? "bg-[#251e12]/95 border-[#342b1b] text-[#ebdcb9]" :
            readerTheme === "light" ? "bg-white/95 border-slate-300 text-slate-805" :
            "bg-[#0a0d13]/95 border-slate-800 text-white"
          }`}>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold tracking-wide capitalize select-none hidden sm:inline-block">
                📖 {blueprint?.title || "Story"} — {lang === "English" ? "Reader Room" : "पठन कक्ष"}
              </span>
              <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full select-none font-bold ${
                readerTheme === "parchment" ? "bg-[#faf6eb]/10 text-amber-250" :
                readerTheme === "sepia" ? "bg-amber-500/15 text-amber-300" :
                readerTheme === "light" ? "bg-slate-100 text-slate-600 border border-slate-200" :
                "bg-slate-850 text-indigo-300 border border-slate-800"
              }`}>
                {lang === "English" 
                  ? `Volume ${Math.ceil(activeChapterNum / 21)} • Chapter ${activeChapterNum} of ${chaptersCount}` 
                  : `वॉल्यूम ${Math.ceil(activeChapterNum / 21)} • अध्याय ${activeChapterNum} / ${chaptersCount}`}
              </span>
            </div>

            {/* Middle Tools: Font Size & Background Themes */}
            <div className="flex items-center gap-4">
              {/* Font Size controls */}
              <div className="flex items-center gap-1.5 border-r pr-4 border-current/25">
                <span className="text-[10px] uppercase tracking-widest opacity-60 mr-1 hidden md:inline">{lang === "English" ? "Size:" : "आकार:"}</span>
                <button
                  id="font-size-sm"
                  onClick={() => setReaderFontSize("sm")}
                  className={`px-2 py-1 text-xs rounded transition-all cursor-pointer font-bold ${readerFontSize === "sm" ? "bg-indigo-600 text-white" : "hover:bg-white/10 text-current"}`}
                  title={lang === "English" ? "Small Text" : "छोटा आकार"}
                >
                  A-
                </button>
                <button
                  id="font-size-base"
                  onClick={() => setReaderFontSize("base")}
                  className={`px-2 py-1 text-xs rounded transition-all cursor-pointer font-bold ${readerFontSize === "base" ? "bg-indigo-600 text-white" : "hover:bg-white/10 text-current"}`}
                  title={lang === "English" ? "Medium Text" : "मध्यम आकार"}
                >
                  A
                </button>
                <button
                  id="font-size-lg"
                  onClick={() => setReaderFontSize("lg")}
                  className={`px-2 py-1 text-xs rounded transition-all cursor-pointer font-bold ${readerFontSize === "lg" ? "bg-indigo-600 text-white" : "hover:bg-white/10 text-current"}`}
                  title={lang === "English" ? "Large Text" : "बड़ा आकार"}
                >
                  A+
                </button>
                <button
                  id="font-size-xl"
                  onClick={() => setReaderFontSize("xl")}
                  className={`px-2 py-1 text-sm rounded transition-all cursor-pointer font-bold ${readerFontSize === "xl" ? "bg-indigo-600 text-white" : "hover:bg-white/10 text-current"}`}
                  title={lang === "English" ? "Extra Large Text" : "अति बड़ा आकार"}
                >
                  A++
                </button>
              </div>

              {/* Theme selectors */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-widest opacity-60 mr-1 hidden md:inline">{lang === "English" ? "Theme:" : "थीम:"}</span>
                
                {/* Parchment Theme Bulb */}
                <button
                  id="theme-parchment"
                  onClick={() => setReaderTheme("parchment")}
                  className={`w-6 h-6 rounded-full bg-[#faf6eb] border-2 transition-transform cursor-pointer shadow-sm relative ${readerTheme === "parchment" ? "border-indigo-650 scale-110" : "border-transparent hover:scale-105"}`}
                  title={lang === "English" ? "Parchment Theme" : "चर्मपत्र थीम"}
                >
                  {readerTheme === "parchment" && <span className="absolute inset-0 flex items-center justify-center text-[10px] text-indigo-700">✓</span>}
                </button>

                {/* Sepia Theme Bulb */}
                <button
                  id="theme-sepia"
                  onClick={() => setReaderTheme("sepia")}
                  className={`w-6 h-6 rounded-full bg-[#ebdcb9] border-2 transition-transform cursor-pointer shadow-sm relative ${readerTheme === "sepia" ? "border-indigo-650 scale-110" : "border-transparent hover:scale-105"}`}
                  title={lang === "English" ? "Sepia Theme" : "सेपिया थीम"}
                >
                  {readerTheme === "sepia" && <span className="absolute inset-0 flex items-center justify-center text-[10px] text-indigo-900">✓</span>}
                </button>

                {/* Light Theme Bulb */}
                <button
                  id="theme-light"
                  onClick={() => setReaderTheme("light")}
                  className={`w-6 h-6 rounded-full bg-white border-2 border-slate-300 transition-transform cursor-pointer shadow-sm relative ${readerTheme === "light" ? "border-indigo-650 scale-110" : "border-transparent hover:scale-105"}`}
                  title={lang === "English" ? "Light Theme" : "लाइट थीम"}
                >
                  {readerTheme === "light" && <span className="absolute inset-0 flex items-center justify-center text-[10px] text-indigo-809">✓</span>}
                </button>

                {/* Dark Theme Bulb */}
                <button
                  id="theme-dark"
                  onClick={() => setReaderTheme("dark")}
                  className={`w-6 h-6 rounded-full bg-[#0d1117] border-2 border-[#1c2234] transition-transform cursor-pointer shadow-sm relative ${readerTheme === "dark" ? "border-indigo-400 scale-110" : "border-transparent hover:scale-105"}`}
                  title={lang === "English" ? "Dark Theme" : "डार्क थीम"}
                >
                  {readerTheme === "dark" && <span className="absolute inset-0 flex items-center justify-center text-[10px] text-white">✓</span>}
                </button>
              </div>
            </div>

            {/* Minimize / Exit button */}
            <button
              id="exit-full-screen-btn"
              onClick={() => setIsChapterFullScreen(false)}
              className={`p-1.5 md:p-2 rounded-xl transition-all cursor-pointer border ${
                readerTheme === "parchment" ? "bg-[#2c271e] hover:bg-[#3d362a] border-[#3d362a] hover:text-white" :
                readerTheme === "sepia" ? "bg-[#342b1b] hover:bg-[#483c27] border-[#483c27] hover:text-white" :
                readerTheme === "light" ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800" :
                "bg-[#1c2234] hover:bg-slate-800 border-[#2b354e] text-indigo-300 hover:text-white"
              } flex items-center gap-1.5 text-xs font-semibold`}
            >
              <Minimize2 size={13} />
              <span className="hidden md:inline">{lang === "English" ? "Exit Full Screen" : "पूर्ण स्क्रीन बंद करें"}</span>
            </button>
          </header>

          {/* Reader Scrollable Stage */}
          <div className="flex-1 overflow-y-auto pr-1 md:pr-2 custom-scrollbar flex justify-center py-10 md:py-16 px-4">
            <article 
              className={`w-full max-w-3xl rounded-3xl p-6 md:p-12 shadow-2xl border transition-all relative leading-relaxed font-serif ${
                readerTheme === "parchment" ? "bg-[#faf6eb] text-slate-800 border-[#eadcb8] shadow-black/10" :
                readerTheme === "sepia" ? "bg-[#ebdcb9] text-amber-950 border-[#dfd4ab] shadow-black/20" :
                readerTheme === "light" ? "bg-white text-slate-900 border-slate-300 shadow-slate-300/10" :
                "bg-[#0d1117] text-slate-100 border-[#1b2234] shadow-black/40"
              }`}
            >
              {/* Soft texture pattern only for parchment and sepia */}
              {(readerTheme === "parchment" || readerTheme === "sepia") && (
                <div className="absolute inset-0 bg-[#fbf8f0] opacity-35 rounded-3xl pointer-events-none" />
              )}

              <div className="relative z-10">
                {/* Chapter Title Badge */}
                <div className="text-center mb-10">
                  <span className={`text-[10px] tracking-[0.25em] font-mono uppercase font-bold px-4 py-1.5 rounded-full ${
                    readerTheme === "parchment" ? "bg-[#2c271e]/5 text-[#58411d]" :
                    readerTheme === "sepia" ? "bg-[#342b1b]/5 text-[#4a3411]" :
                    readerTheme === "light" ? "bg-slate-100 text-slate-500" :
                    "bg-slate-800 text-indigo-300"
                  }`}>
                    {options.find(o => o.id === selectedOptionId)?.genre || "Novel Masterpiece"}
                  </span>
                  
                  <div className="text-center mt-5">
                    <span className="block text-[10px] tracking-[0.25em] uppercase font-mono text-current opacity-60 mb-1 leading-none">
                      {lang === "English" ? `Volume ${Math.ceil(activeChapterNum / 21)}` : `वॉल्यूम ${Math.ceil(activeChapterNum / 21)}`}
                    </span>
                    <h1 className={`text-2xl md:text-3xl font-bold font-serif ${
                      readerTheme === "parchment" ? "text-[#58411d]" :
                      readerTheme === "sepia" ? "text-[#4a3411]" :
                      readerTheme === "light" ? "text-slate-800" :
                      "text-white"
                    }`}>
                      {ui.chPrefix} {activeChapterNum}
                    </h1>
                  </div>
                  
                  <div className={`w-16 h-0.5 mx-auto mt-4 rounded-full ${
                    readerTheme === "parchment" ? "bg-[#58411d]/25" :
                    readerTheme === "sepia" ? "bg-[#4a3411]/25" :
                    readerTheme === "light" ? "bg-slate-300" :
                    "bg-[#2b354e]"
                  }`} />
                </div>

                {/* Real story prose */}
                {chaptersContent[activeChapterNum] ? (
                  <div className={`space-y-6 text-justify ${
                    readerFontSize === "sm" ? "text-sm leading-relaxed" :
                    readerFontSize === "base" ? "text-base leading-relaxed" :
                    readerFontSize === "lg" ? "text-lg md:text-xl leading-relaxed" :
                    "text-xl md:text-2xl leading-relaxed"
                  }`}>
                    {chaptersContent[activeChapterNum].split("\n\n").map((para, pIdx) => (
                      <p key={pIdx} className="indent-8 text-justify font-serif">
                        {para}
                      </p>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 text-slate-400">
                    <span className="text-5xl mb-4 block">🖋️</span>
                    <p className="italic text-sm">
                      {lang === "English" ? "Chapter content is empty or uncompiled." : "अध्याय की विषय-वस्तु खाली या संकलित नहीं है।"}
                    </p>
                  </div>
                )}
              </div>
            </article>
          </div>

          {/* Bottom Floating Step Navigations */}
          <footer className={`px-4 py-3 md:px-8 border-t flex flex-wrap items-center justify-between gap-4 font-sans shrink-0 backdrop-blur-md ${
            readerTheme === "parchment" ? "bg-[#1f1b15]/95 border-[#2c271e] text-[#fbf8f2]" :
            readerTheme === "sepia" ? "bg-[#251e12]/95 border-[#342b1b] text-[#ebdcb9]" :
            readerTheme === "light" ? "bg-slate-50 border-slate-300 text-slate-800" :
            "bg-[#0a0d13]/95 border-slate-800 text-white"
          }`}>
            {/* Left Nav */}
            <button
              onClick={() => {
                if (activeChapterNum > 1) {
                  setActiveChapterNum(prev => prev - 1);
                }
              }}
              disabled={activeChapterNum === 1}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all select-none border cursor-pointer ${
                activeChapterNum === 1 ? "opacity-30 cursor-not-allowed" : ""
              } ${
                readerTheme === "parchment" ? "bg-[#2c271e] hover:bg-[#3d362a] border-[#3d362a] hover:text-white" :
                readerTheme === "sepia" ? "bg-[#342b1b] hover:bg-[#483c27] border-[#483c27] hover:text-white" :
                readerTheme === "light" ? "bg-white hover:bg-slate-100 border-slate-200 text-slate-800" :
                "bg-[#1c2234] hover:bg-slate-800 border-[#2b354e] text-indigo-300 hover:text-white"
              }`}
            >
              <ChevronLeft size={14} />
              {lang === "English" ? "Previous Chapter" : "पिछला अध्याय"}
            </button>

            {/* Hint message */}
            <span className="hidden md:inline-block text-[10px] font-mono opacity-60">
              💡 {lang === "English" ? "Tip: Use Keyboard Arrow Keys (← / →) or Esc key" : "सुझाव: कीबोर्ड के एरो कीज़ (← / →) या Esc का प्रयोग करें"}
            </span>

            {/* Right Nav */}
            <button
              onClick={() => {
                if (activeChapterNum < chaptersCount) {
                  setActiveChapterNum(prev => prev + 1);
                }
              }}
              disabled={activeChapterNum === chaptersCount}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all select-none border cursor-pointer ${
                activeChapterNum === chaptersCount ? "opacity-30 cursor-not-allowed" : ""
              } ${
                readerTheme === "parchment" ? "bg-[#2c271e] hover:bg-[#3d362a] border-[#3d362a] hover:text-white" :
                readerTheme === "sepia" ? "bg-[#342b1b] hover:bg-[#483c27] border-[#483c27] hover:text-white" :
                readerTheme === "light" ? "bg-white hover:bg-slate-100 border-slate-200 text-slate-800" :
                "bg-[#1c2234] hover:bg-slate-800 border-[#2b354e] text-indigo-300 hover:text-white"
              }`}
            >
              {lang === "English" ? "Next Chapter" : "अगला अध्याय"}
              <ChevronRight size={14} />
            </button>
          </footer>
        </motion.div>
      </>
    )}
  </AnimatePresence>

      {/* Footer details */}
      <footer className="border-t border-indigo-950/30 bg-[#040813] py-5 px-6 mt-12 text-center text-xs text-slate-500 font-normal">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p>
            © 2026 NovelForge Guided Studio. Made for desaiganesh011@gmail.com.
          </p>
          <p className="flex items-center gap-1 font-mono text-[10px] text-indigo-400">
            <span>Powered by Gemini 3.5 Flash Model</span>
          </p>
        </div>
      </footer>

      {/* Immersive standalone application package & native PWA installer modal */}
      <AnimatePresence>
        {isDownloadAppModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDownloadAppModalOpen(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-2xl bg-[#090e1f] border border-slate-800/80 rounded-2xl shadow-2xl p-6 overflow-hidden z-10 text-left"
            >
              {/* Absolutes decorative glows */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

              {/* Header */}
              <div className="flex items-center justify-between border-b border-indigo-950/50 pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-600/10 p-2.5 rounded-xl border border-indigo-500/20 text-pink-400">
                    <Download size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight">
                      {ui.downloadAppTitle}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {lang === "English" ? "Save NovelForge on your Devices" : "नॉवेलफोर्ज को अपने डिवाइस पर सुरक्षित करें"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsDownloadAppModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer border-none outline-none"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Mobile app install guide directly explaining Google AI Studio iframe load issue */}
              <div className="bg-gradient-to-r from-pink-950/40 to-indigo-950/40 border border-pink-500/35 rounded-xl p-4 mb-5 shadow-inner">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm select-none">📱</span>
                  <h4 className="text-xs font-bold text-pink-400">
                    {lang === "English" ? "MOBILE EASY INSTALLATION GUIDE" : "मोबाइल पर बिना लोड एरर ऐप इंस्टॉल करने का आसान तरीका"}
                  </h4>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                  {lang === "English" ? (
                    <>
                      When you install or add to home screen while inside Google AI Studio, it wrongly downloads Google AI Studio itself (causing load screens or blank pages). <strong className="text-white">Follow these simple 3 steps to install cleanly:</strong>
                    </>
                  ) : (
                    <>
                      जब आप Google AI Studio के अन्दर रहकर "Add to Home Screen" करते हैं, तो आपका फ़ोन भ्रमित होकर AI Studio का फ़्रेम ही सेव कर लेता है जिससे ऐप लोड नहीं होता या बंद हो जाता है। <strong className="text-white">कृपया ये साधारण 3 स्टेप्स अपनाएं:</strong>
                    </>
                  )}
                </p>
                
                <div className="mt-3.5 space-y-2.5 text-[11px] text-slate-300 font-sans">
                  <div className="bg-slate-950/65 rounded-lg p-3 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <span className="font-bold text-pink-400 mr-1.5 font-mono">1.</span>
                      {lang === "English" 
                        ? "Copy this direct app URL and open it in your Mobile's main browser (Chrome or Safari):" 
                        : "इस डायरेक्ट लिंक को कॉपी करें और अपने मोबाइल के मुख्य ब्राउज़र (Chrome या Safari) में खोलें:"}
                      <div className="text-[10px] text-slate-400 mt-1.5 select-all break-all bg-slate-950 px-2.5 py-1.5 rounded border border-slate-900 font-mono">
                        https://ais-pre-xbia5c6kzhkg6xiacyusiw-838225966298.asia-southeast1.run.app
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyAppUrl}
                      className="shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px] py-1.5 border-none cursor-pointer rounded-md px-3 transition-all self-end sm:self-auto shadow shadow-black"
                    >
                      {appUrlCopied ? "✓ Link Copied!" : "📋 Copy Link"}
                    </button>
                  </div>

                  <div className="bg-slate-950/35 rounded-lg p-3 border border-slate-800/80">
                    <span className="font-bold text-pink-400 mr-1.5 font-mono">2.</span>
                    {lang === "English" ? (
                      <>
                        Once opened in standard browser, click browser menu button:
                        <ul className="list-disc pl-4 mt-1.5 space-y-1 text-slate-400 text-[10px]">
                          <li><strong>Chrome (Android):</strong> Tap the 3 dots (top-right) → select <strong>"Add to Home screen"</strong> or <strong>"Install app"</strong>.</li>
                          <li><strong>Safari (iPhone):</strong> Tap the Share button (bottom menu) → select <strong>"Add to Home Screen"</strong>.</li>
                        </ul>
                      </>
                    ) : (
                      <>
                        अपने मुख्य क्रोम या सफारी ब्राउज़र में लिंक खुलने के बाद:
                        <ul className="list-disc pl-4 mt-1.5 space-y-1 text-slate-400 text-[10px]">
                          <li><strong>Chrome (Android) पर:</strong> ऊपर दाईं ओर 3 डॉट्स (⋮) पर क्लिक करें → <strong>"Install App"</strong> या <strong>"Add to home screen"</strong> चुनें।</li>
                          <li><strong>Safari (iPhone) पर:</strong> नीचे बने शेयर (Share 📤) बटन पर क्लिक करें → <strong>"Add to Home Screen"</strong> चुनें।</li>
                        </ul>
                      </>
                    )}
                  </div>

                  <div className="bg-emerald-950/20 rounded-lg p-3 border border-emerald-500/20 flex items-center gap-2">
                    <div>
                      <span className="font-bold text-emerald-400 mr-1.5 font-mono">3. Done!</span>
                      {lang === "English" 
                        ? "NovelForge will now load cleanly from your home screen as a perfect standalone mobile application!" 
                        : "अब आपके होम स्क्रीन पर केवल शुद्ध NovelForge ऐप आ जाएगा, जो हर बार बिना किसी रुकावट के तुरंत लोड होगा!"}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2.5 mt-4 justify-end">
                  <a
                    href="https://ais-pre-xbia5c6kzhkg6xiacyusiw-838225966298.asia-southeast1.run.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-bold text-[11px] py-2 px-4 rounded-lg shadow-md transition-all cursor-pointer no-underline"
                  >
                    🚀 {lang === "English" ? "Open Clean Tab Now" : "अभी नए सुरक्षित टैब में खोलें"}
                  </a>
                </div>
              </div>

              <p className="text-xs text-slate-350 leading-relaxed mb-6 font-sans">
                {ui.downloadAppSubtitle}
              </p>

              {/* Options lists */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Option 1: Compiled Standalone HTML Reader App */}
                <div className="bg-slate-950/40 hover:bg-slate-950/70 border border-slate-800/60 hover:border-indigo-500/30 p-5 rounded-xl transition-all flex flex-col justify-between group">
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-pink-400 transition-colors flex items-center gap-2">
                      {ui.downloadOption1Title}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed mt-2.5 font-sans">
                      {ui.downloadOption1Desc}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 mt-5">
                    <button
                      onClick={() => {
                        handleDownloadPortableApp();
                        setIsDownloadAppModalOpen(false);
                      }}
                      className="w-full bg-indigo-600 hover:bg-indigo-550 text-white font-semibold rounded-lg text-xs py-2 px-3 shadow transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer border-none"
                    >
                      <Download size={12} />
                      <span>{lang === "English" ? "Compile & Download File" : "फ़ाइल डाउनलोड करें"}</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        handleCopyPortableAppCode();
                        setIsDownloadAppModalOpen(false);
                      }}
                      className="w-full bg-pink-600 hover:bg-pink-500 text-white font-semibold rounded-lg text-xs py-2 px-3 shadow-md transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer border-none"
                    >
                      <X size={12} className="hidden" /> {/* dummy icon to keep structure */}
                      <span>📋 {lang === "English" ? "Copy App Code (Simplest!)" : "पूरा कोड कॉपी करें (सबसे आसान!)"}</span>
                    </button>
                  </div>
                </div>

                {/* Option 2: Native progressive web app install prompt */}
                <div className="bg-slate-950/40 hover:bg-slate-950/70 border border-slate-800/60 hover:border-indigo-500/30 p-5 rounded-xl transition-all flex flex-col justify-between group">
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-pink-400 transition-colors flex items-center gap-2">
                      {ui.downloadOption2Title}
                    </h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed mt-2.5 font-sans">
                      {ui.downloadOption2Desc}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      handleTriggerPwaInstall();
                      setIsDownloadAppModalOpen(false);
                    }}
                    className="w-full bg-[#111827] hover:bg-indigo-950/40 text-indigo-400 hover:text-white border border-indigo-500/20 hover:border-indigo-500 font-semibold rounded-lg text-xs py-2 px-4 shadow mt-5 transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>📲 {ui.downloadInstallBtn}</span>
                  </button>
                </div>
              </div>

              {/* Visual note/badge */}
              <div className="bg-amber-500/5 border border-amber-500/10 rounded-lg p-3 mt-5 flex items-start gap-2">
                <span className="text-[14px]">💡</span>
                <p className="text-[10px] text-amber-300 leading-normal font-sans">
                  {lang === "English" 
                    ? "Tip: The standalone reader compiles offline with your written novels, allowing you to instantly share it as a playable standalone application book with friends!"
                    : "सुझाव: पोर्टेबल पाठक ऐप आपके द्वारा संकलित पूर्ण उपन्यासों के साथ ऑफ़लाइन काम करता है, जिसे आप सीधे अपने मित्रों या प्रकाशकों के साथ एक लाइव ऐप की तरह साझा कर सकते हैं!"
                  }
                </p>
              </div>

              {/* Close Button */}
              <div className="flex justify-end gap-3 mt-6 border-t border-slate-800/40 pt-4">
                <button
                  type="button"
                  onClick={() => setIsDownloadAppModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-705 text-slate-205 hover:text-white px-4 py-2 rounded-lg text-[11px] font-sans font-bold transition-all cursor-pointer border-none"
                >
                  {ui.downloadCancel}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
