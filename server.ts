import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// 1. SMART CONTEXT MATCHING (Proactive AI Memory System)
// This implements the active world state/lore context matching algorithm for AI generation
interface Character {
  id: string;
  name: string;
  role: string;
  description: string;
  relationship?: string;
}

interface LoreItem {
  id: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
}

function matchStoryContext(
  text: string, 
  characters: Character[], 
  loreItems: LoreItem[]
) {
  const activeCharacters: Character[] = [];
  const activeLore: LoreItem[] = [];
  const lowercaseText = text.toLowerCase();

  // Find characters mentioned
  for (const char of characters) {
    if (char.name && lowercaseText.includes(char.name.toLowerCase())) {
      activeCharacters.push(char);
    }
  }

  // Find lore items mentioned (by title or tags)
  for (const item of loreItems) {
    const titleMentioned = item.title && lowercaseText.includes(item.title.toLowerCase());
    const tagMentioned = (item.tags || []).some(tag => lowercaseText.includes(tag.toLowerCase()));
    
    if (titleMentioned || tagMentioned) {
      activeLore.push(item);
    }
  }

  return { activeCharacters, activeLore };
}

// ==========================================
// --- COLLABORATIVE LIVE CO-AUTHORING STATE ---
// ==========================================
interface ServerCollaborator {
  id: string;
  username: string;
  color: string;
  permission: "Owner" | "Editor" | "Viewer";
  cursor?: number;
}

interface ServerComment {
  id: string;
  chapterNum: number;
  text: string;
  authorName: string;
  authorColor: string;
  createdAt: string;
  sectionIndex?: number;
  resolved?: boolean;
}

interface ServerRevision {
  id: string;
  chapterNum: number;
  text: string;
  timestamp: string;
  editedBy: string;
  summary: string;
}

// Global server-authoritative databases in RAM
const serverState = {
  chaptersText: {} as { [key: number]: string },
  comments: {} as { [key: number]: ServerComment[] },
  revisions: {} as { [key: number]: ServerRevision[] },
  collaborators: {} as { [key: number]: ServerCollaborator[] }
};

// Setup WebSocket Server to sync active authors, paragraphs, notes & cursors
function setupWebSocketServer(httpServer: http.Server) {
  const wss = new WebSocketServer({ server: httpServer });

  const clientSockets = new Map<WebSocket, { chapterNum: number; id: string; username: string }>();

  wss.on("connection", (ws: WebSocket) => {
    ws.on("message", (rawMessage: string) => {
      try {
        const message = JSON.parse(rawMessage);
        
        switch (message.type) {
          case "join": {
            const { chapterNum, username, color, permission, defaultText } = message;
            const socketId = Math.random().toString(36).substring(2, 9);
            
            clientSockets.set(ws, { chapterNum, id: socketId, username });

            // Initialize database records if empty
            if (serverState.chaptersText[chapterNum] === undefined) {
              serverState.chaptersText[chapterNum] = defaultText || "";
            }
            if (!serverState.comments[chapterNum]) {
              serverState.comments[chapterNum] = [];
            }
            if (!serverState.revisions[chapterNum]) {
              serverState.revisions[chapterNum] = [
                {
                  id: "rev-init",
                  chapterNum,
                  text: serverState.chaptersText[chapterNum],
                  timestamp: new Date().toISOString(),
                  editedBy: "System (Auto)",
                  summary: "Initial Document Snapshot"
                }
              ];
            }
            if (!serverState.collaborators[chapterNum]) {
              serverState.collaborators[chapterNum] = [];
            }

            // Remove previous instances of same user on re-join
            serverState.collaborators[chapterNum] = serverState.collaborators[chapterNum].filter(
              c => c.username !== username
            );

            // Establish role permission
            let userPermission: "Owner" | "Editor" | "Viewer" = permission || "Editor";
            const currentOwner = serverState.collaborators[chapterNum].find(c => c.permission === "Owner");
            if (!currentOwner && username !== "System") {
              userPermission = "Owner";
            }

            const newCollaborator: ServerCollaborator = {
              id: socketId,
              username,
              color,
              permission: userPermission,
              cursor: 0
            };

            serverState.collaborators[chapterNum].push(newCollaborator);

            // Send initial baseline state back
            ws.send(JSON.stringify({
              type: "init_state",
              chapterNum,
              text: serverState.chaptersText[chapterNum],
              comments: serverState.comments[chapterNum],
              revisions: serverState.revisions[chapterNum],
              collaborators: serverState.collaborators[chapterNum],
              socketId
            }));

            // Sync presence
            broadcastToRoom(chapterNum, {
              type: "presence",
              chapterNum,
              collaborators: serverState.collaborators[chapterNum]
            });
            break;
          }

          case "edit_text": {
            const { chapterNum, text, username } = message;
            
            // Authorization guard
            const meta = clientSockets.get(ws);
            if (meta) {
              const activeCollab = serverState.collaborators[chapterNum]?.find(c => c.username === meta.username);
              if (activeCollab && activeCollab.permission === "Viewer") {
                ws.send(JSON.stringify({
                  type: "error",
                  message: "Read-Only: You do not have edit permission for this chapter!"
                }));
                return;
              }
            }

            serverState.chaptersText[chapterNum] = text;

            // Sync diff text
            broadcastToRoom(chapterNum, {
              type: "text_sync",
              chapterNum,
              text,
              editedBy: username
            }, ws);
            break;
          }

          case "cursor_move": {
            const { chapterNum, cursor, username } = message;
            const colList = serverState.collaborators[chapterNum] || [];
            const targetCol = colList.find(c => c.username === username);
            if (targetCol) {
              targetCol.cursor = cursor;
              
              broadcastToRoom(chapterNum, {
                type: "cursor_sync",
                chapterNum,
                username,
                cursor,
                color: targetCol.color
              }, ws);
            }
            break;
          }

          case "add_comment": {
            const { chapterNum, text, sectionIndex, authorName, authorColor } = message;
            const newCmt: ServerComment = {
              id: "cmt-" + Math.random().toString(36).substring(2, 9),
              chapterNum,
              text,
              authorName,
              authorColor,
              createdAt: new Date().toISOString(),
              sectionIndex: sectionIndex !== undefined ? Number(sectionIndex) : undefined,
              resolved: false
            };

            if (!serverState.comments[chapterNum]) {
              serverState.comments[chapterNum] = [];
            }
            serverState.comments[chapterNum].push(newCmt);

            broadcastToRoom(chapterNum, {
              type: "comments_sync",
              chapterNum,
              comments: serverState.comments[chapterNum]
            });
            break;
          }

          case "resolve_comment": {
            const { chapterNum, commentId } = message;
            if (serverState.comments[chapterNum]) {
              serverState.comments[chapterNum] = serverState.comments[chapterNum].map(c => 
                c.id === commentId ? { ...c, resolved: true } : c
              );

              broadcastToRoom(chapterNum, {
                type: "comments_sync",
                chapterNum,
                comments: serverState.comments[chapterNum]
              });
            }
            break;
          }

          case "create_revision": {
            const { chapterNum, text, editedBy, summary } = message;
            const newRev: ServerRevision = {
              id: "rev-" + Math.random().toString(36).substring(2, 9),
              chapterNum,
              text,
              timestamp: new Date().toISOString(),
              editedBy,
              summary: summary || "Checkpoint Snapshot"
            };

            if (!serverState.revisions[chapterNum]) {
              serverState.revisions[chapterNum] = [];
            }
            if (serverState.revisions[chapterNum].length >= 25) {
              serverState.revisions[chapterNum].shift();
            }
            serverState.revisions[chapterNum].push(newRev);

            broadcastToRoom(chapterNum, {
              type: "revisions_sync",
              chapterNum,
              revisions: serverState.revisions[chapterNum]
            });
            break;
          }

          case "restore_revision": {
            const { chapterNum, text, editedBy, summary } = message;
            serverState.chaptersText[chapterNum] = text;

            const newRev: ServerRevision = {
              id: "rev-" + Math.random().toString(36).substring(2, 9),
              chapterNum,
              text,
              timestamp: new Date().toISOString(),
              editedBy,
              summary: summary || `Restored version checkpoint`
            };

            if (!serverState.revisions[chapterNum]) {
              serverState.revisions[chapterNum] = [];
            }
            serverState.revisions[chapterNum].push(newRev);

            // Sync current text to everyone
            broadcastToRoom(chapterNum, {
              type: "text_sync",
              chapterNum,
              text,
              editedBy
            });

            // Sync updated revisions list to everyone
            broadcastToRoom(chapterNum, {
              type: "revisions_sync",
              chapterNum,
              revisions: serverState.revisions[chapterNum]
            });
            break;
          }

          case "update_user_permission": {
            const { chapterNum, targetUsername, permission } = message;
            const colList = serverState.collaborators[chapterNum] || [];
            const targetCol = colList.find(c => c.username === targetUsername);
            
            if (targetCol) {
              targetCol.permission = permission;

              broadcastToRoom(chapterNum, {
                type: "presence",
                chapterNum,
                collaborators: serverState.collaborators[chapterNum]
              });
            }
            break;
          }
        }
      } catch (err) {
        console.error("WS parse error:", err);
      }
    });

    ws.on("close", () => {
      const meta = clientSockets.get(ws);
      if (meta) {
        const { chapterNum, username } = meta;
        if (serverState.collaborators[chapterNum]) {
          serverState.collaborators[chapterNum] = serverState.collaborators[chapterNum].filter(
            c => c.username !== username
          );

          broadcastToRoom(chapterNum, {
            type: "presence",
            chapterNum,
            collaborators: serverState.collaborators[chapterNum]
          });
        }
        clientSockets.delete(ws);
      }
    });
  });

  function broadcastToRoom(roomNum: number, data: any, excludeSocket?: WebSocket) {
    const raw = JSON.stringify(data);
    clientSockets.forEach((meta, socket) => {
      if (meta.chapterNum === roomNum && socket !== excludeSocket && socket.readyState === WebSocket.OPEN) {
        socket.send(raw);
      }
    });
  }
}

// PWA MANIFEST, SERVICE WORKER & GRAPHICAL ACCESS ROUTES

// Service Worker route
app.get("/sw.js", (req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.send(`
    const CACHE_NAME = 'novelforge-cache-v2';
    const ASSETS_TO_CACHE = [
      '/',
      '/index.html'
    ];

    self.addEventListener('install', (event) => {
      event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
          return cache.addAll(ASSETS_TO_CACHE).catch(() => {});
        })
      );
      self.skipWaiting();
    });

    self.addEventListener('activate', (event) => {
      event.waitUntil(
        caches.keys().then((keys) => {
          return Promise.all(
            keys.map((key) => {
              if (key !== CACHE_NAME) {
                return caches.delete(key);
              }
            })
          );
        })
      );
      self.clients.claim();
    });

    self.addEventListener('fetch', (event) => {
      const url = event.request.url;
      // Never intercept, block or cache dynamic API calls or WebSockets
      if (url.includes('/api/') || url.includes('/socket.io') || requestIsWss(event.request)) {
        return;
      }
      
      event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(event.request).then((response) => {
            // Cache static assets dynamically
            if (response && response.status === 200 && (url.endsWith('.js') || url.endsWith('.css') || url.includes('fonts.googleapis.com'))) {
              const responseCopy = response.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, responseCopy);
              });
            }
            return response;
          }).catch(() => {
            // Fail safely if offline
            return new Response("Offline mode active.");
          });
        })
      );
    });

    function requestIsWss(request) {
      return request.headers.get('Upgrade') === 'websocket';
    }
  `);
});

// web manifest configuration
app.get("/manifest.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.json({
    short_name: "NovelForge",
    name: "NovelForge Guided Studio",
    description: "Premium Story Drafting & Planning Studio with Storyboard Illustration Generator",
    icons: [
      {
        src: "/icon-192.png",
        type: "image/png",
        sizes: "192x192"
      },
      {
        src: "/icon-512.png",
        type: "image/png",
        sizes: "512x512"
      }
    ],
    start_url: "/",
    background_color: "#090e1f",
    theme_color: "#090e1f",
    display: "standalone",
    orientation: "any"
  });
});

// High performance inline PNG generators for PWA graphics
app.get("/icon-192.png", (req, res) => {
  generatePngIcon(192, res);
});

app.get("/icon-512.png", (req, res) => {
  generatePngIcon(512, res);
});

function generatePngIcon(size: number, res: any) {
  // Balanced default PNG buffer representing a beautifully colored purple/pink launcher icon layout
  const base64Png = "iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAsTAAALEwEAmpwYAAACk0lEQVR4nO2WsW4SQRRF78MiiRVDbbyipLOioKSzsaLgHzgLfkFpZ0VBSeeGgqSzo7GioKRFXosEQuI98O7AsjAsLDvvzTJhkrfYeW9m7r2Z92YWE6vVqqgXf+U/XQB6gI87QAygI70eADF6gE9pAdXWp49T9S9p7xU+ZfUvqT6v8Clrn1f4lE+ZAdhK6t8WPsX69HGqPk7Vv8RnhU8f94mI2FvN2e6M/g7vT6r+bVvbyIeNfNfU9yS1byr6O6B/R9VvsbI/Z9v68E1F/0f6/rFtsfA27b2p/j9V9ndVPhgR4yID6AA6gA6gA+gAOoAOoAPoADqADqAD6AA6gA6gA+jw3wLgq77jZ8F/bZz/R9vO7/P57Kq+A6gHeP+9tU1m7O+S/vSxbbe3eUv6u7T3BvTvKPr9P5L+vG2vsXm70V/S3ivYFshmY5P0h/r2sW136lPWPq7wqTrGg67/hO3Z+P2p/U7tT9M+/I/W3bM+re01tldre7VbIu23v0P0v2xboN3+D9Gfwb4zIuK6+G5Gf4e6DvvK1N/69LHt8Dajv8O7g33vNfIhaW8f24b07+A2bVtv+HhX9v+tPhP0zZq/b1b86KrfYvj9O/r6v9h3f9E+vF/ZlzO2V2f7787or9v43bV8U+XDE9HjZ9bof+zN2dfW6P/8TdlXF+iLbeun/++2tP595r/F8vt3ZPzzfVvTv7Ttdf0XgXkR1HlS/fO0vVv8t0596mXvKfo4Uz7O1Zcl24S/Ldpz/f1oAboA9AAfE/8C57QAn3qBj4n/ALb9BvK96K7eXg0IAAAAAElFTkSuQmCC";
  const imgBuffer = Buffer.from(base64Png, 'base64');
  res.setHeader("Content-Type", "image/png");
  res.send(imgBuffer);
}

// RESTFUL API CLIENT ROUTES

// NEW guided wizard endpoints for Storyboard Assembly
app.post("/api/wizard/ideate", async (req, res) => {
  const { idea, language = "English" } = req.body;
  const ai = getGeminiClient();
  const isHindi = language.toLowerCase().includes("hindi") || language.includes("हिंदी") || language.toLowerCase().includes("hinglish");

  if (!ai) {
    // Elegant fallback simulation when API key is not configured
    const textLower = (idea || "").toLowerCase();
    const isWizard = textLower.includes("wizard") || textLower.includes("spell") || textLower.includes("academy") || textLower.includes("जादू") || textLower.includes("मंत्र");
    const isSakamoto = textLower.includes("sakamoto") || textLower.includes("grocery") || textLower.includes("grocer") || textLower.includes("convenience") || textLower.includes("assassin") || textLower.includes("हत्यारा") || textLower.includes("किराना");
    const isMashle = textLower.includes("muscle") || textLower.includes("mashle") || textLower.includes("biceps") || textLower.includes("mana") || textLower.includes("बल") || textLower.includes("बाइसेप्स") || textLower.includes("काय");
    const isJujutsu = textLower.includes("jujutsu") || textLower.includes("curse") || textLower.includes("demon") || textLower.includes("sorcerer") || textLower.includes("भूत") || textLower.includes("झाड़-फूंक") || textLower.includes("अभिशप्त") || textLower.includes("कोलाहल");

    if (isHindi) {
      let optionsList = [
        {
          id: "opt-1",
          title: "अलोरिया के थरथराते कल-पुर्जे",
          genre: "यांत्रिक फंतासी (Steampunk Fantasy)",
          tone: "भावुक और मंत्रमुग्ध करने वाला (Lyrical)",
          logline: "एक अनाथ घड़ीसाज़ को पता चलता है कि उसके यांत्रिक शहर के गियर वास्तव में निर्वासित प्रेमियों की कैद की गई यादों से घूम रहे हैं।",
          theme: "यादों की ताकत और बलिदान",
          worldDescription: "एक ऐसा शहर जो पूरी तरह तांबे, गियर्स और धुएं से बना है, जहां यादों को तरल ईंधन के रूप में बेचा जाता है।"
        },
        {
          id: "opt-2",
          title: "सोल विंग की रहस्यमयी परछाइयां",
          genre: "अंतरिक्ष रहस्य (Sci-Fi Suspense)",
          tone: "रहस्यमयी और तनावपूर्ण (Suspenseful)",
          logline: "गहरे अंतरिक्ष में खोजी दल को एक ऐसा लावारिस जहाज मिलता है जहां समय थम चुका है, पर चालक दल की परछाइयां अभी भी गलियारों में भटक रही हैं।",
          theme: "समय से परे प्रेम और अस्तित्व",
          worldDescription: "एक विशाल, बर्फीला तैरता हुआ धातु का किला जो दो आकाशगंगाओं के बीच की खाई में बिना किसी ऊर्जा के तैर रहा है।"
        },
        {
          id: "opt-3",
          title: "गंगा के मौन किनारे",
          genre: "ऐतिहासिक नाट्य (Historical Drama)",
          tone: "महाकाव्य और गहन (Epic)",
          logline: "विभाजन के दौरान अलग हुए दो बचपन के मित्र नदी में बहते गेंदे के दीयों में गुप्त नक्शे और प्रेम पत्र छुपाकर एक दूसरे की रक्षा करते हैं।",
          theme: "विभाजन के दर्द पर विजय और अटूट विश्वास",
          worldDescription: "1940 का एक छोटा, प्राचीन नदी किनारे बसा गाँव जहाँ पारंपरिक रीति-रिवाज और आधुनिक अशांति आपस में टकरा रहे हैं।"
        }
      ];

      if (isWizard) {
        optionsList = [
          {
            id: "opt-wiz-1",
            title: "एवरमोर का अंधा मंत्रवादी",
            genre: "रहस्यमयी जादू अकादमी",
            tone: "गहन और रहस्यमयी (Mystical Noir)",
            logline: "जादू सीखने के लिए अपनी आंखों की रोशनी खोने वाला एक छात्र अकादमी के प्राचीन पुस्तकालय में छिपे उस खूनी सच को खंगालता है जो दुनिया तबाह कर सकता है।",
            theme: "ज्ञान की कीमत और आत्म-बलिदान",
            worldDescription: "एक विशालकाय पत्थर की अकादमी जो तैरती हुई वादियों और विशाल प्राचीन गुप्त किताबों से घिरी हुई है।"
          },
          {
            id: "opt-wiz-2",
            title: "एवलोन का पांचवा सूत्र",
            genre: "जादू और षड्यंत्र",
            tone: "रोमांचक और भव्य",
            logline: "जब स्कूल की संभ्रांत परिषद के प्रमुख की हत्या हो जाती है, एक बहरा लेखक जादू-किताबी रोश और उसके बिल्ली साथी पर ही हत्या का शक जाता है।",
            theme: "गलतफहमी से उपजा न्याय और विश्वास",
            worldDescription: "एक ऐसा रहस्यमयी महल जहाँ सीढ़ियां अपनी मर्जी से चलती हैं और दीवारें स्वयं फुसफुसाती हैं।"
          },
          {
            id: "opt-wiz-3",
            title: "अभिशप्त वर्णमाला",
            genre: "गॉथिक जादू (Dark Arcane)",
            tone: "चिंताजनक और काव्यात्मक",
            logline: "मंत्र यहाँ जीवित कोशिकाओं जैसे होते हैं। एक होनहार छात्र खोजता है कि उसके गुरु का हत्यारा कोई इंसान नहीं, बल्कि एक पुराना जीवित मंत्र है।",
            theme: "विज्ञान का अनियंत्रित विकास और प्रकृति का संतुलन",
            worldDescription: "सदा कोहरे से घिरी एक पुरानी गॉथिक शैली की पत्थरों वाली जादू यूनिवर्सिटी जहाँ आकाश हमेशा बादलों से सुसज्जित रहता है।"
          }
        ];
      } else if (isSakamoto) {
        optionsList = [
          {
            id: "opt-sak-1",
            title: "सकमोटो कल्ट: किराना और कमबैक",
            genre: "अपराध एक्शन कॉमेडी (Action Comedy)",
            tone: "तेज़-तर्रार, मज़ाकिया और धुआंधार",
            logline: "एक भारी-भरकम संन्यास ले चुका पौराणिक शूटर जो अब एक स्थानीय परचून दुकान चलाता है, बिना खून बहाए और ग्राहकों को कष्ट दिए बड़े-बड़े हत्यारों को धूल चटाता है।",
            theme: "पारिवारिक शांति की रक्षा और साधारण जीवन की अमूल्यता",
            worldDescription: "एक व्यस्त जापानी उपनगरीय बाजार जहाँ स्टोर के काउंटर पर बन्दूकें और ताजी सब्जियां अगल-बगल सजी हुई हैं।"
          },
          {
            id: "opt-sak-2",
            title: "डिस्काउंट और डेंजर ज़ोन",
            genre: "कॉमेडी थ्रिलर (Comedy Crime)",
            tone: "मस्ती और सनसनीखेज एक्शन",
            logline: "जब एक सुपरमार्केट में भारी फ्रूट सेल के दिन ही शहर के हिंसक शूटर ग्रुप के लोग हमला बोलते हैं, स्टोर का गोलमटोल मालिक घरेलू मॉप और वैक्यूम क्लीनर से बवाल मचाता है।",
            theme: "बिना खून बहाए अपनी रक्षा और दैनिक जीवन का संघर्ष",
            worldDescription: "एक चमकीली विशाल सुपरमार्केट जहाँ वीकेंड डिस्काउंट बटोरने के लिए जाबांजों का हड़कंप मचा रहता है।"
          },
          {
            id: "opt-sak-3",
            title: "मूक गवाह - शांत सुपरस्टोर",
            genre: "एक्शन ड्रामा",
            tone: "भावुक और हास्य-व्यंग्य",
            logline: "एक पूर्व हत्यारे ने कभी न मारने की कसम खाई है, लेकिन जब उसके पुराने अनाथ शागिर्द की जान दांव पर लगती है, तो वह मूक रहकर भी स्टोर के झाड़ू और मकई दानों से गदर काटता है।",
            theme: "सच्ची निष्ठा की सीमा और अहिंसा की चरम चतुरता",
            worldDescription: "एक गाँव की नुक्कड़ की दुकान जहाँ सिर्फ मीठे क्रीम केक की खरीद-फरोख्त के लिए दुनिया भर के भाड़े के हत्यारे जुटते हैं।"
          }
        ];
      } else if (isMashle) {
        optionsList = [
          {
            id: "opt-mas-1",
            title: "मार्शल कल्ट: शून्य शक्ति, शत-प्रतिशत थप्पड़",
            genre: "बाइसेप्स फंतासी पैरोडी",
            tone: "अत्यधिक मज़ाकिया और विनाशकारी कड़े मुकाबले",
            logline: "जादूगरों के एक बड़े रॉयल स्कूल में बिना किसी जादुई शक्ति के पैदा हुआ लड़का अपने बाइसेप्स की भीषण ताकत से आग के गोलों को फुटबॉल बनाकर मारता है।",
            theme: "कठिन शारीरिक परिश्रम बनाम जन्मजात जादूई विशेषाधिकार",
            worldDescription: "एक बहुत ही अमीर और अहंकारी जादू स्कूल जहाँ सब हाथ में छड़ी लेकर पैतरे मारते हैं, और एक लड़का लोहे के डम्बल लेकर घूम रहा है।"
          },
          {
            id: "opt-mas-2",
            title: "बाइसेप्स और काले जादू का काल",
            genre: "एक्शन पैरोडी (Muscle & Comedy)",
            tone: "ठहाकों से भरपूर और महाकाव्य",
            logline: "गुरुत्वाकर्षण के महामंत्र को अपने एक हाथ से उठाने वाला नौजवान क्रीम रोलर ब्रेड की खातिर जादू की प्रतियोगिता जीतकर दुनिया का सबसे बड़ा जादूगर बनने की कसम खाता है।",
            theme: "असंभव को साधारण शारीरिक बल से संभव करना",
            worldDescription: "एक सुंदर यूरोपीय शास्त्रीय हॉगवर्ट्स जैसा महल, जहाँ जिम और कसरत का कोई सामान नहीं था पर अब बन चुका है।"
          },
          {
            id: "opt-mas-3",
            title: "लोहे का मुक्का, सोने का दिल",
            genre: "हास्य एडवेंचर",
            tone: "भोला और महा-रोमांचक",
            logline: "जब जादुई ड्रैगन उस लड़के पर आग उगलता है, तो लड़का उस आग को अपनी फूँक की हवा से बुझा देता है। क्या वह बिना किसी मंत्र के सर्वश्रेष्ठ उपाधि पा सकेगा?",
            theme: "साख और दिखावे से परे अपनी सच्ची ताकत को पहचानना",
            worldDescription: "एक डरावना जादुई जंगल जहाँ ड्रैगन्स और राक्षस रहते हैं, जो केवल इस सीधे-सादे पहलवान से खौफ खाते हैं।"
          }
        ];
      } else if (isJujutsu) {
        optionsList = [
          {
            id: "opt-juj-1",
            title: "जुजुत्सु थ्रिलर: टोक्यो भूतिया तंत्र",
            genre: "डार्क फंतासी एक्शन (Sorcery & Spirits)",
            tone: "अत्यंत गंभीर, रोमांचक और भयानक",
            logline: "इंसानी नफरत से जन्मे अभिशप्त भूतों से लड़ने वाले तांत्रिकों का एक सीक्रेट ग्रुप, जिसमें एक युवा एक प्राचीन महादैत्य की उंगली निगलकर खुद ही शैतान बन बैठता है।",
            theme: "इंसानी बुरे कर्मों का फल और अपनी मौत का खुद चुनाव",
            worldDescription: "अंधेरा, कोहरे से भरा टोक्यो का सबवे और रद्दी गोदाम जहाँ सीपियों जैसी आँखें वाले भयानक अभिशाप दीवार से झाँकते हैं।"
          },
          {
            id: "opt-juj-2",
            title: "असीमित शून्य काल",
            genre: "रहस्यमयी सुपरपॉवर",
            tone: "रोमांचक और हिंसक",
            logline: "एक आँख पर पट्टी बांधे सफेद बालों वाले शिक्षक अपने शिष्यों को सबसे भयानक अभिशापों से बचाने के लिए अपने विशेष डोमेन (Domain Expansion) का विस्तार करते हैं।",
            theme: "गुरु-शिष्य का सर्वोच्च कर्तव्य और अभिशप्त नियति",
            worldDescription: "टोक्यो के ऊपर खिंचे हुए समानांतर आयामी कालखंड जहाँ आकाश सितारे की तरह बिखर जाता है।"
          },
          {
            id: "opt-juj-3",
            title: "अभिशाप का आखिरी निवाला",
            genre: "डार्क एक्शन ड्रामा",
            tone: "मर्मस्पर्शी और रोंगटे खड़े करने वाला",
            logline: "बदकिस्मती के बीच घिरे तीन छात्र टोक्यो के भूतिया कबीलों से लड़ते हैं, केवल यह जानने के लिए कि उनका अपना ही एक साथी अंतिम महायुद्ध का मुख्य विलेन है।",
            theme: "बलिदान, दोस्ती और भयानक नियति का सच स्वीकारना",
            worldDescription: "एक खंडहर मंदिर, जिसके स्तंभों पर अजीब चेहरे बने हैं और रात में हवा हिंसक चीखें गाती है।"
          }
        ];
      }

      return res.json({
        success: true,
        options: optionsList,
        isDemo: true
      });
    } else {
      let optionsList = [
        {
          id: "opt-1",
          title: "The Whispering Gears of Aloria",
          genre: "Steampunk Fantasy",
          tone: "Lyrical & Immersive",
          logline: "An orphaned chronologist learns that the infinite mechanical gears of her clockwork realm are powered by the extracted memories of forbidden dreamers.",
          theme: "The preservation of memory against industrial conformity",
          worldDescription: "An expansive Victorian brass city suspended in perpetual twilight among clouds of hot steam and floating iron islands."
        },
        {
          id: "opt-2",
          title: "Shadows of the Sol Ring",
          genre: "Sci-Fi Suspense",
          tone: "Suspenseful & Tense",
          logline: "In the void of deep space, a salvage investigator boards a silent colony vessel where physical time has frozen, but the consciousness of its dead crew remains active in the cabin shadows.",
          theme: "Self-identity, legacy, and the ghosts of forgotten engineering",
          worldDescription: "A circular metal super-station orbiting a dying white dwarf star, filled with abandoned, frostbitten luxury decks."
        },
        {
          id: "opt-3",
          title: "Marigold Lamps of the River",
          genre: "Historical Drama",
          tone: "Epic & Grandiloquent",
          logline: "In the turbulence of a 1947 village, two childhood friends separated by borders build a secret communication channel by dropping coded letters inside marigold lamps on the sacred river.",
          theme: "Human connection transcending geopolitical lines and borders",
          worldDescription: "A sprawling riverbank community painted in turmeric yellows and midnight blues, caught between ancient folkways and colonial dawn."
        }
      ];

      if (isWizard) {
        optionsList = [
          {
            id: "opt-wiz-1",
            title: "The Blind Spellweaver of Evermore",
            genre: "Arcane Academy Mystery",
            tone: "Eerie & Intellectual (Mystical Noir)",
            logline: "An apprentice who traded his physical vision to perceive lines of magic must decode a hidden glyph written in blood before the academy archives crumble.",
            theme: "The heavy toll of ancient knowledge and active sacrifice",
            worldDescription: "A colossal floating stone fortress anchored to sheer cliffs, housing millions of sentient whisper-books."
          },
          {
            id: "opt-wiz-2",
            title: "Shattered Echoes of the Spire",
            genre: "Arcane Detective Realism",
            tone: "Suspenseful & Majestic",
            logline: "When a cursed tome begins eating the auditory memory of student sorcerers, a completely deaf scholar must race to trap the spell before her own sister's voice is erased forever.",
            theme: "Trust, familial trauma, and the pursuit of inner silence",
            worldDescription: "A spell academy made of shifting spiral staircases and crystal observatories overlooking a cosmic void."
          },
          {
            id: "opt-wiz-3",
            title: "Living Seals of Alastor",
            genre: "Dark Magic & Conspiracy",
            tone: "Gothic & Lyrical",
            logline: "Spells are sentient symbiotic parasites in this high-wizard school. A young scholar investigates his mentor's death, discovering the culprit is an escapee ancient summon spell.",
            theme: "Unregulated dangerous research versus natural human empathy",
            worldDescription: "An ancient, damp university town carved entirely from obsidian spires, blanketed in purple toxic glowing mist."
          }
        ];
      } else if (isSakamoto) {
        optionsList = [
          {
            id: "opt-sak-1",
            title: "Bargains & Bulletproof Vests",
            genre: "Crime Action Comedy",
            tone: "High-Octane, Hilarious & Wholesome",
            logline: "A plump, retired legendary assassin happily running a neighborhood grocery store must protect his family and discounts from waves of hitmen using standard store items.",
            theme: "The extreme, comedic lengths parent figures will go for domestic tranquility",
            worldDescription: "A chaotic town market styled with neon, retro Japanese ramen stalls, and a back-alley convenience store hiding massive martial weaponry."
          },
          {
            id: "opt-sak-2",
            title: "Checkout Counter Conflict",
            genre: "Martial Arts Humor",
            tone: "Fast-Paced & Punchy",
            logline: "When an elite squad of killers invades during the Sunday vegetable discount sale, the chubby store owner neutralizes them with a mop, a melon, and extreme tactical weight shifts.",
            theme: "Humility, mundane happiness, and the absolute power of local community",
            worldDescription: "An incredibly vibrant, brightly illuminated hypermarket store with neon signs reading: 'No Shooting on Super-Discount Sunday!'"
          },
          {
            id: "opt-sak-3",
            title: "The Silent Cashier's Oath",
            genre: "Action Suspense",
            tone: "Cinematic & Heartwarming",
            logline: "An assassin who vowed to never kill again struggles to keep his promise when his naive, former apprentice is targeted by a national syndicate.",
            theme: "True peace is not the absence of power, but the choice toward gentleness",
            worldDescription: "An old-school wooden seaside grocery shack filled with dry fish, warm lighting, and a silent bouncer who can catch bullets."
          }
        ];
      } else if (isMashle) {
        optionsList = [
          {
            id: "opt-mas-1",
            title: "Zero Mana, Infinite Biceps",
            genre: "Muscle Fantasy Parody",
            tone: "Absurdly Hilarious & Overpowered Action",
            logline: "A boy born with zero magical ability in an elite society of wizards conceals his identity by physically swatting super-spells and gravity curses away with sheer brute force.",
            theme: "Pure, hard honest work breaking down systemic legacy privileges",
            worldDescription: "A snobbish, Gothic magic academy with gold-gilded classrooms, now heavily dented by dumbbells."
          },
          {
            id: "opt-mas-2",
            title: "The Cream Puff & The Ultimate Spell",
            genre: "Action Comedy Anime style",
            tone: "Epic & Comedic",
            logline: "To preserve his peaceful life and his deep love for cream puffs, a boy must graduate as the top 'Divine Visionary' wizard using only his fists.",
            theme: "Fulfilling impossible promises with stubborn, heartwarming simplicity",
            worldDescription: "A glorious, magical, medieval colosseum filled with rich wizard lords who are constantly shocked by physical lifting."
          },
          {
            id: "opt-mas-3",
            title: "Heavy Metal Spellbreaker",
            genre: "Epic Brawler Parody",
            tone: "Heavy Metal & Hype",
            logline: "When dark sorcerers attack with indestructible walls of absolute darkness, a muscle kid literally peels the dark wall back and folds it into a small paper airplane.",
            theme: "Direct, common sense defeating over-complicated sorcerous schemes",
            worldDescription: "A dark mystical forest holding rare beasts that are thoroughly bewildered by a kid running deadlifts."
          }
        ];
      } else if (isJujutsu) {
        optionsList = [
          {
            id: "opt-juj-1",
            title: "The Cursed Specters of Tokyo",
            genre: "Dark Sorcery Action Thriller",
            tone: "Gritty, Severe, High Stakes & Horrific",
            logline: "A high schooler eats a sealed, rotting finger of an ancient demon king to protect his friends, dragging himself into a secret war of elite Jujutsu sorcerers fighting malice-born curses.",
            theme: "The tragic weight of carrying other humans' negative energy and active legacy",
            worldDescription: "A dark, gritty modern Tokyo styled with rainy neon crosswalks, cursed subway stations, and deconstructive schools breathing dark energy."
          },
          {
            id: "opt-juj-2",
            title: "Infinite Domain Expansion",
            genre: "Supernatural Noir (Battle Shonen)",
            tone: "Suspenseful, Stylish & Hype",
            logline: "A blindfolded, silver-haired master sorcerer uses his spatial infinity manipulation to tutor a rogue teenager, while a shadow network plot to seal him forever in a pocket dimension.",
            theme: "The terrifying responsibility of absolute strength protecting frail mortality",
            worldDescription: "A pocket universe of absolute cosmic void where reality breaks into floating shattered shards of colored glass."
          },
          {
            id: "opt-juj-3",
            title: "Malice and Marrow",
            genre: "Occult Battle Drama",
            tone: "Emotional, Dark & Cinematic",
            logline: "Three young student sorcerers investigate anomalies across Tokyo, realizing that their classmate is the chosen vessel slated for a ritual execution on New Year's Eve.",
            theme: "Inevitability of fate, camaraderie, and defining a worthy human death",
            worldDescription: "A crumbling mountain-side shrine with ancient seals, red torii gates, and a sky painted in a permanent crimson solar eclipse."
          }
        ];
      }

      return res.json({
        success: true,
        options: optionsList,
        isDemo: true
      });
    }
  }

  try {
    const prompt = `Synthesize 3 highly creative, emotionally captivating, and distinct story options based on this user idea: "${idea}".
Format your output strictly using both creative depth and a professional bestselling novelist's style.
The target language of the response must be ${language || "English"}.

Incorporate the masterclass manga storytelling influences of legendary creators:
- Eiichiro Oda & Naoki Urasawa: Massive grand world mysteries with deeply foreshadowed, hidden historical linkages, grand scale adventures, and intense psychological thrillers where everything is interconnected by secrets.
- Takehiko Inoue & Tatsuki Fujimoto: Raw human vulnerability, profound silent introspection, characters driven by absolute passion or broken dreams, and highly unpredictable cinematic emotional swings.
- Gege Akutami & Koyoharu Gotouge: Clean rules/power mechanics, severe stakes, and deeply emotional family or comradery roots.
- Tatsuya Endo: Dual-identity contrasts, combining high-stakes secrets with beautiful, warm, slice-of-life humor and connection.

Return your response strictly in JSON format as an array containing exactly 3 objects with this structure (with all properties translated to the target language as appropriate):
[
  {
    "id": "opt-1",
    "title": "A highly creative, human-sounding title",
    "genre": "The story genre (e.g. Noir Mystery, Epic Fantasy)",
    "tone": "The writing tone (e.g. Gritty, Majestic)",
    "logline": "A powerful 2-sentence emotional hook",
    "theme": "The deep artistic underlying theme",
    "worldDescription": "A beautiful description of the world setting and aesthetic style"
  }
]`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              title: { type: "STRING" },
              genre: { type: "STRING" },
              tone: { type: "STRING" },
              logline: { type: "STRING" },
              theme: { type: "STRING" },
              worldDescription: { type: "STRING" }
            },
            required: ["id", "title", "genre", "tone", "logline", "theme", "worldDescription"]
          }
        }
      }
    });

    const options = JSON.parse(response.text || "[]");
    return res.json({ success: true, options, isDemo: false });
  } catch (err: any) {
    console.error("Ideation API error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

function generateBlueprintFallback(title: string, genre: string, tone: string, logline: string, worldDescription: string, theme: string, isHindi: boolean) {
  const textLower = ((title || "") + " " + (genre || "") + " " + (logline || "") + " " + (worldDescription || "")).toLowerCase();
  
  const isWizard = textLower.includes("wizard") || textLower.includes("spell") || textLower.includes("academy") || textLower.includes("जादू") || textLower.includes("मंत्र");
  const isSakamoto = textLower.includes("sakamoto") || textLower.includes("grocery") || textLower.includes("grocer") || textLower.includes("convenience") || textLower.includes("assassin") || textLower.includes("हत्यारा") || textLower.includes("किराना");
  const isMashle = textLower.includes("muscle") || textLower.includes("mashle") || textLower.includes("biceps") || textLower.includes("mana") || textLower.includes("बल") || textLower.includes("बाइसेप्स") || textLower.includes("काया") || textLower.includes("muscles");
  const isJujutsu = textLower.includes("jujutsu") || textLower.includes("curse") || textLower.includes("demon") || textLower.includes("sorcerer") || textLower.includes("भूत") || textLower.includes("झाड़-फूंक") || textLower.includes("अभिशप्त") || textLower.includes("कोलाहल");
  const isSciFi = textLower.includes("space") || textLower.includes("cyberpunk") || textLower.includes("galaxy") || textLower.includes("robot") || textLower.includes("star") || textLower.includes("अंतरिक्ष") || textLower.includes("विज्ञान") || textLower.includes("ग्रह");

  if (isHindi) {
    if (isWizard) {
      return {
        world: {
          name: "एवरमूर की रहस्यमयी गंधर्वशाला",
          geography: "बादलों में तैरते हुए काले संगमरमर के मीनार, जहाँ हवा में चमकती हुई नीली जादुई रगें तरंगित होती हैं।",
          powerSystem: "संवेदी बलिदान विद्या: जितना शक्तिशाली मंत्रोच्चार, उतनी ही आँख-कान जैसे संवेदी अंगों की क्षणिक या स्थायी बलि।",
          atmosphere: "सुरमई जादुई कोहरा, प्राचीन चर्मपत्र किताबों की महक और अदृश्य हवा में गूंजती मूक फुसफुसाहटें।"
        },
        characters: [
          {
            id: "bchar-1",
            name: "अरण्या देव (Protagonist)",
            role: "मुख्य नायक (The Blind Spellweaver)",
            description: "एक कुशाग्र बुद्धि वाला युवा छात्र जिसने प्राचीन जादुई सूत्रों को देखने की छटपटाहट में अपनी दोनों आँखों की दृष्टि विसर्जित कर दी।",
            personality: "शांत, अद्भुत संवेदनशील कर्ण-इंद्रियों वाला, जिद्दी सत्यप्रेमी और आंतरिक संकल्प से भरपूर।",
            backstory: "अकादमी के गुप्त अभिलेखागार में उसे अपनी बहन के नाम लिखा आखिरी पत्र मिला, जिसमें विनाशकारी साज़िश के कोड थे।",
            tone: "ठहरावयुक्त गंभीर बोली; जैसे वह अदृश्य ध्वनियों और दीवारों की धड़कन को ध्यान से सुन रहा हो।"
          },
          {
            id: "bchar-2",
            name: "कुलाधिपति वज्रसेन (Antagonist)",
            role: "मुख्य खलनायक (The Silent Archivist)",
            description: "अकादमी का असीम शक्तिशाली प्रधान जो संपूर्ण अमरता के गुप्त राज के लिए निर्दोष छात्रों की संवेदी ऊर्जा निचोड़ रहा है।",
            personality: "अत्यंत शिष्ट, सम्मोहक मुस्कान वाला, कूटनीतिज्ञ पर भीतर से बर्फीला और संवेदनहीन।",
            backstory: "अमरत्व की भट्टी का अंतिम कोड प्राप्त करने के लिए वह अरण्या देव की अद्भुत श्रवण शक्ति को चुराना चाहता है।",
            tone: "सांस्कृतिक और शिष्ट लहजा; बातों ही बातों में भयानक सच बेहद नम्रता से बोलता है।"
          },
          {
            id: "bchar-3",
            name: "श्रुति सेन (Ally)",
            role: "मुख्य सहयोगी (The Soundless Scribe)",
            description: "एक साहसी मूक-बधिर छात्रा जो फर्श पर चलने वाले पैरों के कंपन से जादुई ताकतों के आगमन और षड्यंत्र को भांप लेती है।",
            personality: "चंचल, तीव्र बुद्धि वाली, वफादार और बगावती स्वभाव की।",
            backstory: "अकादमी के रक्षकों के गुप्त कोड को डिकोड करने के लिए उसने अपना सब कुछ दांव पर लगा दिया है।",
            tone: "हाथ के इशारों और त्वरित जादुई चिन्हों से तीव्र संवाद करने वाली अनूठी शैली।"
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "पहला सूत्र: मूक प्रतिज्ञा", description: "अरण्या देव को अकादमी के प्रतिबंधित कक्ष में एक अभिशप्त चर्मपत्र मिलता है जो बिना देखे भी अपनी आवाज़ सुनाता है।", tension: 25, goal: "अभिशप्त पत्र का सही अनुवादन करना", emotional_progression: "एकाकीपन से तीव्र कौतूहल" },
          { id: "barc-2", title: "दूसरा सूत्र: बहरे कानों का संगीत", description: "अरण्या देव और श्रुति सेन एक होकर भूमिगत गुफा में वज्रसेन के जादुई सुरक्षा घेरे को दरकिनार करते हैं।", tension: 55, goal: "सुरक्षा प्रणालियों को मूक रूप से विफल करना", emotional_progression: "भय और विश्वास का पनपना" },
          { id: "barc-3", title: "तीसरा सूत्र: दृष्टिहीन सच", description: "अरण्या देव अपनी स्मृति के गुप्त कपाट खोलता है और पाता है कि उसकी आँखें किसी और ने नहीं, बल्कि वज्रसेन ने ही बचपन में चुरा ली थीं।", tension: 85, goal: "अतीत के सबसे गहरे विश्वासघात का सामना करना", emotional_progression: "गहन दुःख और वज्र संकल्प" },
          { id: "barc-4", title: "चरम परिणाम: अनंत प्रकाश की वृष्टि", description: "वज्रसेन के अंतिम यज्ञ के दौरान, अरण्या अपनी समस्त दबी शक्तियों को मुक्त कर वेदी को नष्ट कर देता है, जिससे छात्रों की छीनी गई दिव्य ज्ञानेन्द्रियाँ वर्षा बनकर बरस जाती हैं।", tension: 98, goal: "अकादमी का विनाश और मुक्ति", emotional_progression: "अंतिम संघर्ष और असीम शांति" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Aranya Dev stands beautifully in the floating balcony of Evermore, hands glowing with magical glyphs, blindfold fluttering. Spires and violet clouds behind.",
            charName: "अरण्या देव (Protagonist)",
            dialogueEn: "The glyphs are shouting without a sound... The magic of this academy is built on stolen sights!",
            dialogueHi: "ये प्रतीक बिना आवाज़ के चीख रहे हैं... इस अकादमी का जादू हमारी चोरी की गई दृष्टि पर टिका है!",
            onomatopoeia: "शू शूं!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-purple-950/40 via-[#120722]/85 to-slate-950 border-purple-500/20"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Split-screen close-up showing Aranya placing his hands on the glyph rock while Shruti Sen points in warnings, sensing massive footstep tremors.",
            charName: "श्रुति सेन (Ally)",
            dialogueEn: "Vajrasen's guards are coming! The earth is singing their heavy iron boots!",
            dialogueHi: "वज्रसेन के प्रहरी आ रहे हैं! धरती उनके भारी लोहे के जूतों का कंपन गा रही है!",
            onomatopoeia: "धम धम!",
            soundColor: "text-red-400",
            backgroundGradient: "from-sky-950/40 via-[#0d1527]/80 to-slate-950 border-sky-500/25"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Deep introspective close up on Aranya Dev shedding a single tear as his glowing blindfold begins to dissolve.",
            charName: "अरण्या देव (Protagonist)",
            dialogueEn: "If my darkness can restore the stars to everyone else, I will swallow the entire night myself.",
            dialogueHi: "अगर मेरा अंधेरा बाकियों के जीवन में सितारे लौटा सकता है, तो मैं पूरी रात खुद पीने को तैयार हूँ।",
            onomatopoeia: "सलल...",
            soundColor: "text-indigo-400",
            backgroundGradient: "from-slate-950 via-indigo-950/30 to-slate-950 border-indigo-500/15"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "High energy frame showing Aranya bursting a golden spell wave through his hands, shattering Chancellor Vajrasen's dark magic shield.",
            charName: "कुलाधिपति वज्रसेन (Antagonist)",
            dialogueEn: "Impossible! Blind worms are not supposed to break the absolute cosmic archives!",
            dialogueHi: "असंभव! एक दृष्टिहीन कीड़ा इस ब्रह्मांडीय तिजोरी को नहीं तोड़ सकता!",
            onomatopoeia: "कड़ाकड़ धमाका!",
            soundColor: "text-amber-300",
            backgroundGradient: "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25"
          }
        ]
      };
    }

    if (isSakamoto) {
      return {
        world: {
          name: "सकमोटो जनरल स्टोर और शिनजुकु की गलियाँ",
          geography: "एक हलचल भरी, तंग जापानी बाजार गली जहाँ ताजे क्रीम केक पाले हैं और सुपरस्टोर के काउंटर पर कद्दू और बंदूकें अगल-बगल रखे हैं।",
          powerSystem: "घरेलू रक्षा सिद्धांत: बिना खून बहाए रसोई के सामान, तरबूज और डिस्काउंट बैनर से अंतरराष्ट्रीय हत्यारों को नॉकआउट करना।",
          atmosphere: "हल्की, बेहद घरेलू, मज़ाकिया पर पलक झपकते ही तेज़-तर्रार सुपर-एक्शन कॉम्बैट वाली चमकीली रातें।"
        },
        characters: [
          {
            id: "bchar-1",
            name: "सकमोटो राज (Protagonist)",
            role: "मुख्य नायक (The Retired Chubby Legend)",
            description: "एक संन्यास ले चुका गोलमटोल, बेहद शांत और अपनी गोल चश्मा पहने किराना स्टोर मालिक जो पूर्व में दुनिया का नंबर 1 शार्पशूटर था।",
            personality: "अत्यंत वफादार पति व पिता, आलसी और बेफिक्र स्वभाव पर पलक झपकते बुलेट को मुँह से पकड़ लेने वाला महारथी।",
            backstory: "शांति से जीने के लिए हत्या की दुनिया को अलविदा कहा, पर पुराने साथी और नए गुंडे स्टोर के साप्ताहिक डिस्काउंट पर हमला करते हैं।",
            tone: "मुश्किल से बोलता है; मुस्कुरा कर धीमे से बात करेगा और केवल डिस्काउंट पर ध्यान देगा।"
          },
          {
            id: "bchar-2",
            name: "शूटर कबीर (Antagonist)",
            role: "मुख्य खलनायक (The Showman Hitman)",
            description: "सकमोटो के सिर पर रखे करोड़ों के इनाम को हथियाने और उसे दोबारा हिंसक कल्ट में वापस खींचने आया एक बेहद स्टाइलिश और सिरफिरा हत्यारा।",
            personality: "मनोरंजक, क्रूर, हर लड़ाई को संगीत और कैमरों के सामने प्रदर्शित करने का शौकीन नाटककार।",
            backstory: "सकमोटो के साथ पुराना प्रशिक्षण ले चुका था और अब उसे मारकर खुद को श्रेष्ठ साबित करना चाहता है।",
            tone: "नाटकीय, तेज़ और हंसता हुआ; हर वाक्य में शायरी और मौत का ताना।"
          },
          {
            id: "bchar-3",
            name: "चिंकी (Ally)",
            role: "मुख्य सहयोगी (The Mind-Reading Cashier)",
            description: "सकमोटो के किराना स्टोर की युवा कैशियर जो तांत्रिक दिमाग पढ़ सकती है और सकमोटो के मौन विचारों का अनुवाद बाकी ग्राहकों के लिए करती है।",
            personality: "ऊर्जावान, थोड़ी लालची, सकमोटो को पिता तुल्य मानने वाली समझदार लड़की।",
            backstory: "अनाथ आश्रम से भागकर सकमोटो की दुकान पर ताजी ब्रेड चुराने आई थी, जहाँ उसने उसे आश्रय दिया।",
            tone: "तेज़, चंचल और मज़ाकिया; लगातार दूसरों के गुप्त विचार बोलकर हंगामा खड़ा करने वाली।"
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "पहला सूत्र: गोभी और कारतूस", description: "स्टोर पर टमाटर बेचते वक्त कबीर के सैनिक हमला करते हैं; सकमोटो बिना किसी ग्राहक को चोट पहुँचाए कद्दू के थैलों से उन्हें धूल चटाता है।", tension: 25, goal: "सब्ज़ी बिना कुचले दुश्मनों को शांत करना", emotional_progression: "घरेलू शांति से अप्रत्याशित धमाल" },
          { id: "barc-2", title: "दूसरा सूत्र: सुपरमार्केट में दंगा", description: "कबीर पूरा मॉड्यूलर मॉल हाईजैक कर लेता है; सकमोटो झाड़ू और खाली डिब्बों से लैस होकर काउंटर की तरफ बढ़ता है।", tension: 55, goal: "खरीदारों को बचाना", emotional_progression: "हँसी-मज़ाक और जबरदस्त मुकाबला" },
          { id: "barc-3", title: "तीसरा सूत्र: वफादारी का बिल", description: "कबीर सकमोटो के परिवार को निशाना बनाने की धमकी देता है; सकमोटो अपने गोल चश्मे उतरता है जिससे उसका पुराना भीषण रूप जाग उठता है।", tension: 85, goal: "परिवार की अंतिम रक्षा", emotional_progression: "तीव्र संवेग और शांत क्रोध" },
          { id: "barc-4", title: "चरम परिणाम: Cashier का अंतिम हिसाब", description: "सकमोटो कबीर को सुपरमार्केट के बड़े रेफ्रिजरेटर में बंद कर देता है और भारी सेल बंद होने से ठीक पहले बिलिंग काउंटर पर लौट आता है।", tension: 98, goal: "कबीर को हराना और डिस्काउंट बचाना", emotional_progression: "शानदार विजय और पारिवारिक मस्ती" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Sakamoto Raj standing behind the counter of his small grocery shop, holding an apron and looking incredibly sleepy while bullet shells bounce off an organic cabbage in front of him.",
            charName: "सकमोटो राज (Protagonist)",
            dialogueEn: "Any violence is strictly prohibited during block discount hours... Cabbages are 10 yen today.",
            dialogueHi: "ब्लॉक डिस्काउंट घंटों के दौरान किसी भी प्रकार की हिंसा सख्त वर्जित है... आज पत्तागोभी सिर्फ 10 रुपये की है।",
            onomatopoeia: "धम!",
            soundColor: "text-emerald-400",
            backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Split screen of Sakamoto Raj sweeping the floor calmly while Kabir Shooter's bullets shred the background instant-noodle shelves to snow.",
            charName: "शूटर कबीर (Antagonist)",
            dialogueEn: "Show me your real face, Sakamoto! The legendary killer of the Red Dome!",
            dialogueHi: "मुझे अपना असली चेहरा दिखाओ, सकमोटो! रेड डोम के अमर पौराणिक हत्यारे!",
            onomatopoeia: "रैटा-टैट!",
            soundColor: "text-rose-400",
            backgroundGradient: "from-sky-950/40 via-[#0d1527]/80 to-slate-950 border-sky-500/25"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Close-up of Sakamoto Raj's eyes starting to glow under his glasses as a stray bullet grazes his family photo on the shelf.",
            charName: "सकमोटो राज (Protagonist)",
            dialogueEn: "Rule number one of our house: Never make my family cry. Your bill has expired.",
            dialogueHi: "हमारे घर का नियम नंबर एक: मेरे परिवार को कभी मत रुलाना। आपका खेल का बिल समाप्त हो गया है।",
            onomatopoeia: "सनऽऽन...",
            soundColor: "text-indigo-400",
            backgroundGradient: "from-slate-950 via-purple-950/20 to-slate-950 border-purple-500/15"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Speed lines flying. Sakamoto headbutts Kabir hard using a massive bag of frozen peas, breaking Kabir's gun in half. Shockwaves visible.",
            charName: "सकमोटो राज (Protagonist)",
            dialogueEn: "Thank you for shopping at Sakamoto's. Here is your free recipe slip.",
            dialogueHi: "सकमोटो की दुकान पर खरीदारी के लिए धन्यवाद। ये रहा आपका मुफ्त रेसिपी पर्चा।",
            onomatopoeia: "धड़ाक-धूम!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25"
          }
        ]
      };
    }

    if (isMashle) {
      return {
        world: {
          name: "ईस्टन जादू विद्रोहालय",
          geography: "सोने से तैरते आलीशान जादुई झाड़फानूसों वाले राजसी गॉथिक किले, जहाँ हवा में सिंदूरी जादुई चिंगारियां तैरती हैं।",
          powerSystem: "वज्र मुष्टिका बनाम कृष्ण माया: जादुई मंत्रों, अग्निबाणों और गुरुत्वाकर्षण अभिशापों को लोहे की डम्बल और नंगी बाहों से फुटबॉल की तरह लात मारना।",
          atmosphere: "व्यंग्यात्मक हास्य, अखाड़े की मिट्टी की महक, and स्वादिष्ट बटर क्रीम रोल्स की भीनी-भीनी खुशबू।"
        },
        characters: [
          {
            id: "bchar-1",
            name: "भीमदेव 'कोडर' (Protagonist)",
            role: "मुख्य नायक (The Muscle Spellbreaker)",
            description: "इस संपूर्ण जादुई संसार में बिना किसी जादुई चिन्ह के जन्मा एक परम सरल पहलवान लड़का जो केवल कसरत और क्रीम रोल पसंद करता है।",
            personality: "सपाट चेहरे वाला, अपनी ताकत से अनभिज्ञ, परम दयालु पर जो भी उसके परिवार को छूए उसे ज़मीन में गाड़ने वाला।",
            backstory: "बूढ़े दादाजी के संग जंगल में डम्बल उठाते बड़ा हुआ। जब जादुई पुलिस ने हमला किया तो उसने उनके महामंत्रों को मुक्के से हवा में उड़ा दिया।",
            tone: "बिल्कुल सपाट, भावहीन और अत्यंत शांत; बातों के बीच अक्सर 'क्रीम-रोल' याद करता है।"
          },
          {
            id: "bchar-2",
            name: "लोर्ड चंद्रकांत (Antagonist)",
            role: "मुख्य खलनायक (The Pureblood Archmage)",
            description: "शाही काउंसिल का सर्वोच्च नेता जो मानता है कि जिनके पास जन्मजात जादुई ताकत नहीं है वे इस संसार पर बोझ हैं और नष्ट होने योग्य हैं।",
            personality: "अहंकारी, कुलीनवादी, दूसरों को कीड़ा समझने वाला पर भीम के सामने लगातार अपनी छड़ी टूटने पर घबरा जाने वाला।",
            backstory: "दुनिया की सारी शक्ति अपने कब्जे में कर अमर बनना चाहता था, पर भीम के सीधे लोहे के डम्बल से खौफ खाता है।",
            tone: "गर्व से भरा, संस्कृतनिष्ठ और अति-कुलीन उपदेशात्मक शैली।"
          },
          {
            id: "bchar-3",
            name: "डब्बू भैया (Ally)",
            role: "मुख्य सहयोगी (The Panic Companion)",
            description: "भीम का सीधा-सादा सहपाठी जो थोड़ी जादू जानता है पर हर पल भीम के कारनामों पर घबराकर अपना सिर पकड़ लेता है।",
            personality: "डरपोक, अति-संवेदनशील, पर दोस्ती निभाने के लिए भीम के पीछे लाठी लेकर खड़ा रहने वाला सच्चा साथी।",
            backstory: "अकादमी के बड़े कमरों में अकेला रोता हुआ मिला था, जहाँ भीम ने उसके साथ अपना क्रीम रोल बाँटा था।",
            tone: "लगातार घबराहट और तेज़ आवाज़ में चीखने वाला मनोरंजक वार्तालाप।"
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "पहला सूत्र: आग का गोला, पैर का लात", description: "भीम के ऊपर प्रोफेसर भयंकर आग का वार फेंकते हैं; भीम उसे साधारण फुटबॉल की तरह पैर से मारकर दीवार में घुसा देता है।", tension: 25, goal: "आग से अपनी ब्रेड को बचाना", emotional_progression: "उदासीनता से अप्रत्याशित तबाही" },
          { id: "barc-2", title: "दूसरा सूत्र: अखाड़ा और जादू की झाड़ू", description: "भीम हवा में उड़ने वाली जादू की झाड़ू पर बैठता है और उड़ने के बजाय अपनी जांघों की ताकत से उसे हेलीकॉप्टर की तरह हवा में नचाने लगता है।", tension: 55, goal: "झाड़ू उड़ने की परीक्षा पास करना", emotional_progression: "भीषण मज़ाक और लोक-हड़कंप" },
          { id: "barc-3", title: "तीसरा सूत्र: गुरुत्वाकर्षण का तोड़", description: "लोर्ड चंद्रकांत भीम पर सौ गुना गुरुत्वाकर्षण का काला जादू करता है; भीम उसे ज़मीन से उठाकर चंद्रकांत के ऊपर ही फेंक देता है।", tension: 85, goal: "काले जाल का प्रतिकार", emotional_progression: "क्रोध और अपार वफादारी का ज्वार" },
          { id: "barc-4", title: "चरम परिणाम: मुक्के का महाकुंभ", description: "भीम सीधा चंद्रकांत की सोने की जादुई छड़ी को हाथ से चबाकर दो टुकड़े कर देता है और उसे क्रीम-रोल खाने का न्योता देता है।", tension: 98, goal: "प्रधान को सीधे मुक्के से शांत करना", emotional_progression: "पूर्ण विजय और अत्यंत शांत हास्य" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Bheem stands completely expressionless while a giant magical dragon breathes red flames at his face. Bheem simply blows a strong gust of breath from his mouth to extinguish the fire.",
            charName: "भीमदेव 'कोडर' (Protagonist)",
            dialogueEn: "Please do not blow hot air near my cream roll... It destroys the sweet butter glaze.",
            dialogueHi: "कृपया मेरे क्रीम रोल के पास गर्म हवा न फूंकें... इससे मीठा मक्खन पिघल जाता है।",
            onomatopoeia: "फूऽऽऽ!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-amber-950/45 via-[#1a0f02]/85 to-slate-950 border-amber-500/20"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Split screen comparing Lord Chandrakant chanting a complex glyph with dynamic spell circles, next to Bheem casually doing 1000 fast pushups on one finger.",
            charName: "डब्बू भैया (Ally)",
            dialogueEn: "Bheem! He is invoking the Absolute Void spell! Run! Why are you doing deadlifts?!",
            dialogueHi: "भीम! वह शून्य महामंत्र का आह्वान कर रहा है! भागो! तुम दंड-बैठक क्यों लगा रहे हो?!",
            onomatopoeia: "हाफ़-हाफ़!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-indigo-950/40 via-[#0a1128]/80 to-slate-950 border-indigo-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Close up of Bheem's hand. He casually grabs a solid light beam spell with his bare hand and folds it into a small square box as if it were a clean metallic sheet.",
            charName: "भीमदेव 'कोडर' (Protagonist)",
            dialogueEn: "Your light spells make good napkin holders. Here, I folded it nicely for you.",
            dialogueHi: "आपके ये जादुई प्रकाश की किरणें नैपकिन रखने के काम आएंगी। ये लीजिए, मैंने इसे मोड़ दिया है।",
            onomatopoeia: "चरड़-चरड़!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-[#0c051a] via-slate-950 to-[#0e071e] border-purple-500/15"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Action speed lines. Bheem slaps the ground with his palm, creating an earthquake that completely shatters Lord Chandrakant's golden throne into dust. Chandrakant looks absolutely horrified.",
            charName: "लोर्ड चंद्रकांत (Antagonist)",
            dialogueEn: "This is madness! The absolute gravity seal of the royal bloodline was undone by... raw physical muscle?!",
            dialogueHi: "यह सरासर पागलपन है! हमारे राजवंश का सर्वोच्च गुरुत्वाकर्षण कवच केवल... नंगे शारीरिक बल से टूट गया?!",
            onomatopoeia: "धड़म धड़ाका!",
            soundColor: "text-red-500",
            backgroundGradient: "from-[#1d0707] via-slate-950 to-slate-950 border-rose-500/20"
          }
        ]
      };
    }

    if (isJujutsu) {
      return {
        world: {
          name: "टोक्यो के अभिशप्त शमशान लोक",
          geography: "बरसती बारिश में डूबा हुआ आधुनिक जापानी सबवे और विशाल बौद्ध मंदिर जहाँ कँगूरों पर तांत्रिक मंत्रपत्र चिपके हैं।",
          powerSystem: "अभिशप्त ऊर्जा और डोमेन प्रसार: इंसानी ईर्ष्या और नफरत से पैदा हुए भयानक भूतों को जादुई तंत्र-मंत्र और अपने निजी कालचक्र में कैद कर संहार करना।",
          atmosphere: "डार्क फंतासी, बेहद गंभीर जीवन-मरण के मुकाबले, प्राचीन शैतानी साये और काले तांत्रिक लिबास।"
        },
        characters: [
          {
            id: "bchar-1",
            name: "युग शर्मा (Protagonist)",
            role: "मुख्य नायक (The Demon Host)",
            description: "एक बेहद फुर्तीला और परोपकारी हाई स्कूल का नौजवान जिसने अपने सहपाठियों की जान बचाने के लिए प्राचीन शैतानी राजा की सड़ी हुई उंगली निगल ली।",
            personality: "सच्चा, दिल का साफ़, पर युद्ध के मैदान में काल का दूसरा रूप धारण कर लेने वाला असाधारण योद्धा।",
            backstory: "दादाजी की आखिरी सीख को सच बनाने के लिए कि 'सबकी मदद करना ताकि तुम अकेले मत मरो', वह अपनी मौत का काउंट-डाउन झेल रहा है।",
            tone: "ऊर्जावान, ईमानदार और साहसी; गुस्से में इसकी आवाज़ के पीछे दैत्य की भयानक प्रतिध्वनि गूंजती है।"
          },
          {
            id: "bchar-2",
            name: "महारुद्र सुकुन (Antagonist)",
            role: "मुख्य खलनायक (The Sorcery King)",
            description: "युग के भीतर सो रहा चार आँखों वाला प्राचीन शैतानी राजा जो युग की कमज़ोरी पाते ही शरीर पर राज कर तबाही मचाना चाहता है।",
            personality: "परम क्रूर, अहंकारी, कलात्मक हत्या का शौकीन और इंसानों को कीड़ों की तरह कुचलने वाला निर्दयी दैत्य।",
            backstory: "हजार साल पहले सारे तांत्रिकों ने मिलकर इसे हराया था और इसकी उंगलियाँ अभिशप्त सील में कैद कर दी थीं।",
            tone: "ठहाकों से भरा, डरावना और अत्यंत रौद्र लहजा; हर शब्द में विनाश की गूंज।"
          },
          {
            id: "bchar-3",
            name: "गुरु रुद्रदत्त (Ally)",
            role: "मुख्य सहयोगी (The Infinite Master)",
            description: "दुनिया का सबसे शक्तिशाली तांत्रिक गुरु जो सदा अपनी आँखों पर काली पट्टी बांधे रखता है और अंतरिक्ष की असीमित शून्यता को नियंत्रित करता है।",
            personality: "मज़ाकिया, बिंदास, पर दुश्मनों के लिए साक्षात् यमराज की तरह शांत और विनाशकारी।",
            backstory: "युग की फांसी को रुकवाकर उसे तांत्रिक विज्ञान सिखाने और बचाने की कसम खाई है।",
            tone: "बिंदास, थोड़ा आलसी पर असीम आत्मविश्वास से भरा हुआ।"
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "पहला सूत्र: अभिशप्त भोजन", description: "युग अपने स्कूल की छत पर भयानक भूत के हमले के समय राक्षस की उंगली निगलकर सुकुन को जागृत कर देता है।", tension: 25, goal: "राक्षसी उर्जा को वश में रखना", emotional_progression: "भयभीत चौंक से दैवीय शौर्य" },
          { id: "barc-2", title: "दूसरा सूत्र: असीमित शून्यता का द्वार", description: "गुरु रुद्रदत्त युग को अपनी अनंत डोमेन प्रविष्टि (Domain Expansion) दिखाते हैं जहाँ समय और स्थान दोनों थम जाते हैं।", tension: 55, goal: "डोमेन के रहस्य को डिकोड करना", emotional_progression: "आश्चर्य और असीम प्रेरणा" },
          { id: "barc-3", title: "तीसरा सूत्र: सुकुन का तांडव", description: "सुकुन युग की आत्मा पर कब्ज़ा कर कुछ पलों के लिए शहर के केंद्र में तबाही मचाता है; युग अपनी चेतना वापस पाने के लिए खुद को घायल करता है।", tension: 85, goal: "सुकुन को वश में बहाल करना", emotional_progression: "गहन अपराधबोध और आंसुओं का सैलाब" },
          { id: "barc-4", title: "चरम परिणाम: अभिशप्त डोमेन का महायुद्ध", description: "युग और गुरु रुद्रदत्त मिलकर प्राचीन भूतिया सेना पर वज्र प्रहार करते हैं और सुकुन को दोबारा युग के दिल की काल कोठरी में बंद कर देते हैं।", tension: 98, goal: "भूत सेना का विनाश और शांति", emotional_progression: "धमाकेदार शौर्य और विजय" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Yuji Itadori standing on a rainy Tokyo rooftop, black energy sparks of curse swirling around his hands, a second demonic eye opening beneath his cheekbone.",
            charName: "युग शर्मा (Protagonist)",
            dialogueEn: "I don't care if I have to swallow twenty more rotting curses... I will make sure my friends get a proper death!",
            dialogueHi: "मुझे परवाह नहीं है अगर मुझे बीस और सड़े हुए अभिशाप निगलने पड़े... मैं यह सुनिश्चित करूँगा कि मेरे दोस्तों को एक सही मौत मिले!",
            onomatopoeia: "धधऽधध!",
            soundColor: "text-red-500",
            backgroundGradient: "from-rose-950/45 via-[#1a0505]/85 to-slate-950 border-rose-500/20"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Split screen showing Guru Rudradatta pulling down his black blindfold to reveal his glowing starry limitless eyes, next to a cursed specter evaporating into ashes.",
            charName: "गुरु रुद्रदत्त (Ally)",
            dialogueEn: "Don't worry, Yug. I am the absolute limit of space. Within my Infinite Void, there is nothing but eternity.",
            dialogueHi: "चिंता मत करो, युग। मैं अंतरिक्ष की अंतिम सीमा हूँ। मेरी असीमित शून्यता के भीतर, अनंत काल के अलावा कुछ भी नहीं है।",
            onomatopoeia: "शूऽऽऽन!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-sky-950/40 via-[#0a1128]/80 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Subconscious red blood throne. Sukun sits lazily on a giant mountain of skulls, looking down with a terrifying multi-eyed grin.",
            charName: "महारुद्र सुकुन (Antagonist)",
            dialogueEn: "Silly brat! You think you hold the lease to this body? I am the sovereign of blood and marrow!",
            dialogueHi: "मूर्ख लड़के! तुम्हें लगता है कि इस शरीर पर तुम्हारा पट्टा है? मैं रक्त और मज्जा का एकमात्र सम्राट हूँ!",
            onomatopoeia: "हाहाहाहा!",
            soundColor: "text-red-600",
            backgroundGradient: "from-[#220505] via-[#120202] to-slate-950 border-red-500/15"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Yug delivers a heavy double punch of black flash explosive energy against a giant curse monster, blowing it into pieces. Incredible impact.",
            charName: "युग शर्मा (Protagonist)",
            dialogueEn: "Black Flash! Feel the weight of eighteen million human regrets!",
            dialogueHi: "ब्लैक फ्लैश! एक करोड़ अस्सी लाख मानवाधिकारों के पछतावे का भार महसूस करो!",
            onomatopoeia: "धूम-धड़ाका!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-purple-950/45 via-slate-950 to-slate-950 border-purple-500/20"
          }
        ]
      };
    }

    if (isSciFi) {
      return {
        world: {
          name: "ओरियन की दिव्य नक्षत्रशाला",
          geography: "तैरते हुए बर्फीले सौर चक्र, तांबे के विशाल संवाही अंतरिक्ष स्टेशन और ग्रहों की घूमती हुई धातु की बेल्ट्स।",
          powerSystem: "एंटीग्रैविटी स्टार प्रणाली: नक्षत्रों और तारों की चुम्बकीय ऊर्जा से भारी जहाजों को वश में रखना।",
          atmosphere: "नीली चमक, तारों की चमचमाती कतार, और गहरे शून्य अंतरिक्ष की असीम शांति व रहस्य।"
        },
        characters: [
          {
            id: "bchar-1",
            name: "लियो वेंस (Protagonist)",
            role: "मुख्य नायक (The Star Coder)",
            description: "अंतरिक्ष अन्वेषक जो तारों की बेल्ट पर टूटे उपग्रहों को दोबारा कोड करके एक छिपे हुए नए ग्रह का पता लगाना चाहता है।",
            personality: "साहसी, तकनीक विज्ञान का मास्टर, वफादार पर अकेले रहना पसंद करने वाला मुसाफिर।",
            backstory: "बचपन में उसके माता-पिता की खोजी टीम रहस्यमयी ब्लैक होल में खो गई थी, जिसका सोर्स कोड अब उसे मिला है।",
            tone: "तेज़, स्पष्ट और वैज्ञानिक शब्दों से भरा तकनीकी संवाद।"
          },
          {
            id: "bchar-2",
            name: "एडमिरल एरिस (Antagonist)",
            role: "मुख्य खलनायक (The Cosmos Tyrant)",
            description: "ओरियन काउंसिल का सर्वोच्च सेनापति जो नए ग्रह के असीमित सौर ईंधन को चुराकर संपूर्ण नक्षत्र मंडल पर राज करना चाहता है।",
            personality: "निर्दयी, कड़े फौजी नियमों का पालन करवाने वाला और असीमित सत्ता का अभिलाषी शासक।",
            backstory: "वह पुराने समय में लियो के पिता का जूनियर अधिकारी था जिसने लालच में आकर उन्हें ब्लैकहोल में धक्का दिया था।",
            tone: "हठी, कमांडिंग और अत्यंत कठोर फौजी भाषा।"
          },
          {
            id: "bchar-3",
            name: "माया कोल (Ally)",
            role: "मुख्य सहयोगी (The Renegade Pilot)",
            description: "एक बागी फाइटर पायलट जो अंतरिक्ष की तंग घाटियों और उल्कापिंडों के बीच अद्भुत गति से युद्धपोत चलाने में माहिर है।",
            personality: "निडर, बेबाक, मज़ाकिया पर मुश्किल समय में अपनी जान दे देने वाली सबसे पक्की हमसफ़र।",
            backstory: "अमलगमेशन सुरक्षा बल से निष्कासित होने के बाद लियो की टीम के प्रमुख पायलट के रूप में शामिल हुई।",
            tone: "लापरवाह, मज़ाकिया और तेज़-तर्रार गालियों से युक्त बागी बातचीत।"
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "पहला सूत्र: शटर ब्लॉक लिंक", description: "लियो को मलबे से एक ऐसा पुराना ब्लैक बॉक्स मिलता है जो दिव्य आकाशगंगा का गुप्त मार्ग दिखाता है।", tension: 25, goal: "ब्लैक बॉक्स को बूट करना", emotional_progression: "उदासी से उज्जवल भविष्य" },
          { id: "barc-2", title: "दूसरा सूत्र: उल्कापिंडों में भागदौड़", description: "माया ओरियन के जहाजों के बीच से लियो के शटल को अद्भुत कलाबाज़ी खाकर सुरक्षित बाहर ले जाती है।", tension: 55, goal: "तंग रास्तों से सुरक्षित भागना", emotional_progression: "रोमांचक हड़कंप" },
          { id: "barc-3", title: "तीसरा सूत्र: ब्लैकहोल का सच", description: "लियो डेटा रीसेट करता है और डिकोड करता है कि उसके पिता ब्लैकहोल में जीवित हैं, पर एडमिरल उनकी ऊर्जा सोख रहा है।", tension: 85, goal: "पिता की ऊर्जा को बहाल करना", emotional_progression: "गहन दुःख और अंतिम प्रतिशोध" },
          { id: "barc-4", title: "चरम परिणाम: दिव्य धमाका", description: "लियो मुख्य एंटीग्रैविटी स्टेशन का कोड हैक कर एरिस का रिएक्टर तबाह कर देता है, जिससे खोए हुए अंतरिक्षयात्रियों के शटल बाहर निकल आते हैं।", tension: 98, goal: "पिता को बचाना और एरिस की हार", emotional_progression: "अंतिम मुक्ति व अद्भुत ख़ुशी" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Leo Vance looks at the floating neon holograms of the star map from the control room window, infinite glowing star belts visible in the pitch black space background.",
            charName: "लियो वेंस (Protagonist)",
            dialogueEn: "The coordinates of the star map are live! Keep the system steady, we are jumping into the blackhole!",
            dialogueHi: "नक्षत्र मानचित्र के निर्देशांक सक्रिय हैं! सिस्टम को स्थिर रखें, हम ब्लैक होल में जा रहे हैं!",
            onomatopoeia: "शूशऽऽऽ!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-sky-950/40 via-[#0a1128]/80 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Split screen of Leo hacking the central fusion engine compared with Admiral Aris standing over his star cruiser, laughing coldly with crossed arms.",
            charName: "एडमिरल एरिस (Antagonist)",
            dialogueEn: "Insolent space rat! This star system answers to the absolute militarized energy of the Council!",
            dialogueHi: "मूर्ख अंतरिक्ष के चूहे! यह सौर मंडल केवल परिषद के परम फौजी बल को जवाब देता है!",
            onomatopoeia: "क्लिक-क्लैंग!",
            soundColor: "text-red-500",
            backgroundGradient: "from-rose-950/45 via-[#1a0505]/85 to-slate-950 border-rose-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Maya Cole smiling through her space helmet as her ship dives directly down into a narrow glowing asteroid tunnel. High speed tracks.",
            charName: "माया कोल (Ally)",
            dialogueEn: "Sit tight, Leo! I am showing these military cruisers how real renegade pilots drift across the stars!",
            dialogueHi: "तैयार रहो, लियो! मैं इन फौजी विमानों को दिखाती हूँ कि असली बागी पायलट तारों के बीच विमान कैसे उड़ाते हैं!",
            onomatopoeia: "शूऽशूम!",
            soundColor: "text-amber-500",
            backgroundGradient: "from-amber-950/40 via-[#1a1102]/80 to-slate-950 border-amber-500/15"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Detailed space explosion showing the core military cruiser cracking in half from a massive glowing blue antimatter strike. Leo's shuttle rides the escape shockwave.",
            charName: "लियो वेंस (Protagonist)",
            dialogueEn: "Reactor offline. The stars are finally set free from your containment fields!",
            dialogueHi: "रिएक्टर निष्क्रिय! तारे आखिरकार आपकी कैद के चंगुल से मुक्त हो चुके हैं!",
            onomatopoeia: "महा-धमाका!",
            soundColor: "text-cyan-500",
            backgroundGradient: "from-slate-950 via-cyan-950/20 to-slate-950 border-cyan-500/20"
          }
        ]
      };
    }

    // Default Hindi SteamPunk / Custom derived fallback
    return {
      world: {
        name: `${title} का लोक (अलोरिया)`,
        geography: "जलती हुई तांबे की खदानें और बादलों के बीच तैरती प्राचीन मीनारें।",
        powerSystem: "यादों के तरल रस से संचालित लौह चुंबकीय बल प्रणाली।",
        atmosphere: "गर्म पीतल जैसी रंगत, लगातार बरसता वाष्प और रहस्यमयी साये।"
      },
      characters: [
        {
          id: "bchar-1",
          name: "देवव्रत (Protagonist)",
          role: "मुख्य नायक (Explorer)",
          description: "एक कुशाग्र बुद्धि वाला यंत्रशास्त्री जो बचपन में हुए एक हादसे में अपनी दाहिनी आँख के साथ-साथ परिवार की यादें खो बैठा था।",
          personality: "शांत, खोजी प्रवृत्ति, अन्याय के खिलाफ जिद्दी आक्रोश और आंतरिक रूप से अत्यंत भावुक।",
          backstory: "शहर की केंद्रीय भट्टी में काम करते हुए उसे धातु की पुरानी प्लेट में कुछ ऐसे कोड मिले जो गायब सपनों की जगह बताते थे।",
          tone: "गंभीर, धीमा और विचारशील; संवादों के बीच में छोटे ठहराव लेता है।"
        },
        {
          id: "bchar-2",
          name: "महाधिपति अर्कस (Antagonist)",
          role: "मुख्य खलनायक (Oppressor)",
          description: "शहर का क्रूर प्रशासक जो हर नागरिक के सपनों और सुंदर स्मृतियों को कर के रूप में निचोड़कर खुद को अमर रखना चाहता है।",
          personality: "अहंकारी, कूटनीतिक, असीम बुद्धिमान परंतु उसकी आँखें ठंडी और बेजान हैं।",
          backstory: "वह कभी इस तकनीक का सह-आविष्कारक था, पर शाश्वत सत्ता के मोह ने उसे राक्षस बना दिया।",
          tone: "अत्यधिक औपचारिक, ठंडी शिष्टता से युक्त और बेहद सुसंस्कृत व नपे-तुले शब्द।"
        },
        {
          id: "bchar-3",
          name: "वैदेही (Ally)",
          role: "मुख्य सहयोगी (Rebel Leader)",
          description: "भूमिगत प्रतिरोध सेनानी जो खामोशी से यादों के चुराए गए नमूनों को उनके असली मालिकों तक वापस पहुँचाती है।",
          personality: "साहसी, फुर्तीली, वफादार पर दूसरों पर आसानी से भरोसा न करने वाली।",
          backstory: "उसकी माता को 'स्मृति-हीन' घोषित कर शहर से बाहर फेंक दिया गया था, तभी से वह बदले की आग में जल रही है।",
          tone: "तीखी, तेज और बेबाक बोली; सीधे काम की बात करने वाली बागी शैली।"
        }
      ],
      storyArcs: [
        { id: "barc-1", title: "पहला सूत्र: विद्रोह की चिंगारी", description: "देवव्रत को भट्टी में एक प्राचीन यांत्रिक कुंजी मिलती है जो शहर के केंद्रीय नियंत्रण कक्ष की खुफिया दिशा दिखाती है।", tension: 25, goal: "कुंजी के रहस्य को सुलझाना", emotional_progression: "उदासी से कौतूहल की ओर" },
        { id: "barc-2", title: "दूसरा सूत्र: भूमिगत गठबंधन", description: "देवव्रत वैदेही के गुट से मिलता है और सीखता है कि कैसे स्मृतियों की चोरी रोकी जा सकती है, पर अर्कस के सैनिक उनके ठिकानों पर हमला करते हैं।", tension: 55, goal: "सैनिकों के घेरे से सकुशल बाहर निकलना", emotional_progression: "भय और आपसी विश्वास का उदय" },
        { id: "barc-3", title: "तीसरा सूत्र: खोई याद की खोज", description: "देवव्रत स्वेच्छा से स्वयं की दबी हुई स्मृति के डिब्बे को खोलता है, जिससे अर्कस के साथ उसके पुराने पारिवारिक रक्त-संबंध का भयानक सच उजागर हो जाता है।", tension: 85, goal: "अतीत के सच का सामना करना", emotional_progression: "गहन सदमा और प्रतिशोध की प्रतिज्ञा" },
        { id: "barc-4", title: "चरम सीमा: भट्टी की आहुति", description: "बड़े विद्रोह के बीच, देवव्रत और वैदेही स्मृति-भट्टी को हमेशा के लिए तोड़ देते हैं, जिससे छीने गए सारे सपने खुली हवा में वर्षा बनकर बरस जाते हैं।", tension: 98, goal: "अर्कस का मुकाबला कर मशीन को नष्ट करना", emotional_progression: "अंतिम साहस और मुक्ति की अपार शान्ति" }
      ],
      mangaPanels: [
        {
          id: "manga-p1",
          panelNum: 1,
          layout: "splash",
          illustrationPrompt: "Epic opening wide angle view of the furnace. Developer Devavrat stands over the copper railing looking down at the giant smoke engine.",
          charName: "देवव्रत (Protagonist)",
          dialogueEn: "The digital seals of this world are starting to fade. I can sense the system glitching!",
          dialogueHi: "इस दुनिया की डिजिटल सीलें अब धुंधली पड़ रही हैं। प्रणाली में बड़ी गड़बड़ शुरू हो चुकी है!",
          onomatopoeia: "कड़ा कड़!",
          soundColor: "text-rose-400",
          backgroundGradient: "from-sky-950/40 via-[#0d1527]/80 to-slate-950 border-sky-500/25"
        },
        {
          id: "manga-p2",
          panelNum: 2,
          layout: "twoGrid",
          illustrationPrompt: "Split screen of Devavrat hiding custom circuit logs next to Vaidehi nodding with a determined rebel look.",
          charName: "वैदेही (Ally)",
          dialogueEn: "They call memory a tax. I call it robbery. Are you in, Devavrat?",
          dialogueHi: "वे यादों को टैक्स कहते हैं। मैं इसे सरेआम लूट कहती हूँ। क्या तुम हमारे साथ हो, देवव्रत?",
          onomatopoeia: "सूं सूं!",
          soundColor: "text-cyan-400",
          backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20"
        },
        {
          id: "manga-p3",
          panelNum: 3,
          layout: "closeUp",
          illustrationPrompt: "Deep emotional zoom-in on Devavrat standing in the quiet rain under rusted copper plates.",
          charName: "देवव्रत (Protagonist)",
          dialogueEn: "If we delete the central memory database, the backup file is our only hope.",
          dialogueHi: "अगर हमने कोर मेमोरी डेटाबेस मिटा दिया, तो बैकअप फाइल ही हमारी अंतिम उम्मीद होगी।",
          onomatopoeia: "धम!",
          soundColor: "text-purple-400",
          backgroundGradient: "from-purple-950/40 via-[#120722]/85 to-slate-950 border-purple-500/20"
        },
        {
          id: "manga-p4",
          panelNum: 4,
          layout: "actionFocus",
          illustrationPrompt: "Dynamic slash speed lines showing Devavrat crashing his wrench into the reactor center of Magister Arkas.",
          charName: "महाधिपति अर्कस (Antagonist)",
          dialogueEn: "Insolent gearsman! The furnace is what keeps Aloria from freezing!",
          dialogueHi: "मूर्ख कारीगर! यह भट्टी ही है जो अलोरिया को बर्फ बनने से बचाती है!",
          onomatopoeia: "धमाका!",
          soundColor: "text-amber-400",
          backgroundGradient: "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25"
        }
      ]
    };
  } else {
    if (isWizard) {
      return {
        world: {
          name: `Arcane Sanctum of Evermourne`,
          geography: "Black marble spires suspended in storm-tossed violet nebulae, where glowing runic ley-lines course through the rain.",
          powerSystem: "Sensory sacrifice spellcraft; casting higher-tier magic requires temporary sensory trade-offs of sight, scent, or speech.",
          atmosphere: "Soft lavender mists, aroma of ancient leather-bound scrolls, and whispering silent enchantments."
        },
        characters: [
          {
            id: "bchar-1",
            name: "Alistair Vance",
            role: "Protagonist",
            description: "A blind apprentice scribe who uncovers forbidden high-frequency sound glyphs that bypass standard magic locks.",
            personality: "Quietly brilliant, patient, deeply introspective, carrying a gentle humor that masks his trauma.",
            backstory: "Exiled from high nobility after a failed spellcasting left him blind and without core magical abilities.",
            tone: "Soft-spoken and highly specific, often pausing to listen to environmental acoustic vibrations before replying."
          },
          {
            id: "bchar-2",
            name: "Grand Magister Ignatius",
            role: "Antagonist",
            description: "The absolute ruler of Evermourne who seeks to sacrifice the magicless peasant classes to reinforce the dying lay-lines.",
            personality: "Chillingly protective of the Academy's elite status, speaking with elegant absolute authority.",
            backstory: "Lost his entire family to a cosmic leyline breach, sparking his obsessive belief that only magic-bloodlines deserve survival.",
            tone: "Resonant, majestic, utilizing grand magical titles with polite icy dismissiveness."
          },
          {
            id: "bchar-3",
            name: "Lyra Thorne",
            role: "Supporting Ally",
            description: "A rebel runic rogue who manipulates wind vibrations to project illusions and assist Alistair.",
            personality: "Fiery, blunt, fast-talking, possessing a fierce sense of street-legal justice.",
            backstory: "Ran away from her noble family when she realized they were funding Ignatius's secret peasant purge.",
            tone: "Wry, sarcastic, speaking in rapid rhythmic street phrases with constant playful teasing."
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "Act I: Sound of the Forgotten Glyph", description: "Alistair hears a hidden frequency inside the central library, deciphering a banned sound-relic of Aethelgard.", tension: 30, goal: "Decipher the relic before the warden sweep", emotional_progression: "Quiet curiosity turning into active fear" },
          { id: "barc-2", title: "Act II: Whisperers of the Ley-lines", description: "Alistair teams up with Lyra to evade elite inquisitors, hiding in the humid runic sewage ducts.", tension: 58, goal: "Evade the Grand Magister's hounds and secure coordinates", emotional_progression: "Mistrust to intense companionship" },
          { id: "barc-3", title: "Act III: The Sanctum Breach", description: "Alistair infiltrates the high sanctum altar, discovering his sister's essence is being used as a power battery.", tension: 88, goal: "Infiltrate the spell-altar and shut down the extraction", emotional_progression: "Blinding rage resolved into absolute focus" },
          { id: "barc-4", title: "Act IV: Resonance Climax", description: "Alistair triggers his high-frequency glyphs, shattering the crystal altars in a kinetic magic showdown with Ignatius.", tension: 99, goal: "Dismantle the leyline cage and rescue captives", emotional_progression: "Cathartic relief and release of the mists" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Alistair Vance stands in the ancient gothic library of Evermourne, clutching a brass runic compass. Magical runic scripts glow around him like dust particles. Rich ink shading styles.",
            charName: "Alistair Vance",
            dialogueEn: "The mages only see the light... but the magic truly vibrates in the silent spaces.",
            dialogueHi: "जादूगर केवल प्रकाश देखते हैं... लेकिन जादू वास्तव में मौन स्थानों में कंपन करता है।",
            onomatopoeia: "ZUMMM!",
            soundColor: "text-rose-400",
            backgroundGradient: "from-sky-950/40 via-[#0d1527]/80 to-slate-950 border-sky-500/25"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Lyra Thorne is featured grinning widely inside a dark stone archway, drawing custom glowing wind glyphs with dual daggers.",
            charName: "Lyra Thorne",
            dialogueEn: "Hurry up, Alistair! The guards are bringing the sensory-sniffing hounds. Let's make some noise!",
            dialogueHi: "जल्दी करो, एलिस्टेयर! गार्ड जादुई शिकारी कुत्ते ला रहे हैं। चलो कुछ कोलाहल मचाते हैं!",
            onomatopoeia: "SWIIIIP!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Exquisite details of Alistair's closed eyes as a tear falls, holding a shattered rune. Mystical sound-wave lines ripple around his head.",
            charName: "Alistair Vance",
            dialogueEn: "I can hear her voice... trapped inside the central core of this grand illusion.",
            dialogueHi: "मैं उसकी आवाज़ सुन सकता हूँ... इस भव्य भ्रम के केंद्रीय मूल में फँसी हुई है।",
            onomatopoeia: "THRMM!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-purple-950/40 via-[#120722]/85 to-slate-950 border-purple-500/20"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Alistair strikes his compass onto the tiled altar chamber floor, triggering explosive soundwaves that shatter Grand Magister Ignatius's defensive glass mirrors.",
            charName: "Grand Magister Ignatius",
            dialogueEn: "Impossible! A magicless cur cannot break the grand celestial spell!",
            dialogueHi: "असंभव! एक शक्तिहीन कमज़ोर इंसान इस भव्य आकाशीय मंत्र को नहीं तोड़ सकता!",
            onomatopoeia: "KARR-RUMBLE!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25"
          }
        ]
      };
    } else if (isSakamoto) {
      return {
        world: {
          name: "Sato's Neighborhood Grocery Haven",
          geography: "A neon-lit cosy neighborhood store nested inside the shady underbellies of a crime-ridden metropolis.",
          powerSystem: "Improvised grocery martial arts; utilizing ordinary store goods (baguettes, soda bottles, ramen packs) for cinematic lethal combat.",
          atmosphere: "Humorous and fast-paced comic action, wholesome retro vibes mixed with sudden high-octane gunfights."
        },
        characters: [
          {
            id: "bchar-1",
            name: "Kenji Sato",
            role: "Protagonist",
            description: "A chubby, extremely polite ex-legendary hitman who retired to run a family grocery store and swore never to kill again.",
            personality: "Calm, gentle, deeply devoted to his wife, but possessing lightning-quick instincts and superhuman environmental combat speed.",
            backstory: "The top-ranking assassin globally, he vanished overnight after falling in love in a convenience store checkout line.",
            tone: "Soft, humble, and polite, often offering discounts on eggs or apologizing mid-combat."
          },
          {
            id: "bchar-2",
            name: "Boss Goro",
            role: "Antagonist",
            description: "A loud and eccentric assassin leader determined to drag Kenji back to the Syndicate, or kill him trying.",
            personality: "Extremely dramatic, prideful, obsessed with style, acting like a theatrical gang drama leader.",
            backstory: "Was Kenji's former understudy who claims Kenji's quiet retail life is an insult to the assassin underworld.",
            tone: "Loud, flamboyant, constantly shouting dramatic slogans and threats with operatic hand-waving."
          },
          {
            id: "bchar-3",
            name: "Shin the Clerk",
            role: "Supporting Ally",
            description: "A hyper-loyal teenage store employee who possesses minor mind-reading abilities.",
            personality: "Eager, clumsy but loyal, constantly panicking as he reads the violent thoughts of shoppers.",
            backstory: "Saved by Kenji from a rogue hitman squad, he decided to become Kenji's apprentice in 'the path of retail.'",
            tone: "Frantic and expressive, speaking in rapid excited bursts with constant inner complaints."
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "Act I: Sale of the Century", description: "Unknown executioners invade Sato's store during a Saturday egg sale. Kenji must neutralize them silently without shattering the milk cartons.", tension: 25, goal: "Defeat attackers without disturbing regular customers", emotional_progression: "Comfortable retail peace to extremely clean swift tactical action" },
          { id: "barc-2", title: "Act II: Kidnapping at the Checkout", description: "Shin is captured by Boss Goro's elite motorcycle duo. Kenji chases them on a massive retail tricycle.", tension: 52, goal: "Rescue Shin before the ice cream melts", emotional_progression: "Mild annoyance giving way to absolute protective brotherhood" },
          { id: "barc-3", title: "Act III: Grocery Store Siege", description: "Goro builds a massive barricade inside the central mall, holding hostages. Kenji infiltrates using a frozen-fish weapon.", tension: 85, goal: "Disarm the explosive triggers and save shoppers", emotional_progression: "High-level action-comedy tension" },
          { id: "barc-4", title: "Act IV: Checkout Counter Climax", description: "Kenji and Goro duel in a spectacular kinetic brawl inside Goro's vault, using shopping carts and plastic tape.", tension: 98, goal: "Defeat Boss Goro using only a sticker labeler", emotional_progression: "Spectacular fast-paced climax and heartwarming family celebration" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Kenji Sato stands behind the register counter of his bright store, holding a plastic scanner with a peaceful smile, while three armed gang members panic behind him. Classic comedy layout.",
            charName: "Kenji Sato",
            dialogueEn: "Please no fighting inside the shop, gentlemen. The eggs are on half-off discount today.",
            dialogueHi: "कृपया दुकान के अंदर झगड़ा न करें, सज्जनों। आज अंडों पर आधी कीमत की छूट है।",
            onomatopoeia: "BEEP!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-amber-950/40 via-[#180d04]/80 to-slate-950 border-amber-500/20"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Split screen of Shin screaming in absolute terror as a projectile lollipop flies past his nose, next to Kenji balancing on a cart.",
            charName: "Shin the Clerk",
            dialogueEn: "Boss! He is thinking about throwing a high-velocity canned tomato at your forehead!",
            dialogueHi: "बॉस! वह आपके माथे पर तेज़ रफ़्तार डिब्बाबंद टमाटर फेंकने की सोच रहा है!",
            onomatopoeia: "SH-WOOOSH!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Close up of Kenji's mild-looking face instantly turning serious. His eyes become sharp like a hawk's. Dramatic black shadows around his profile.",
            charName: "Kenji Sato",
            dialogueEn: "If you break my store rules... I will have to issue a lifetime ban.",
            dialogueHi: "यदि आपने मेरी दुकान के नियम तोड़े... तो मुझे आजीवन प्रतिबंध लगाना होगा।",
            onomatopoeia: "CLANK!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-purple-950/40 via-[#120722]/85 to-slate-950 border-purple-500/20"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Super dynamic double splash frame. Kenji wraps Boss Goro inside yellow packaging tape with superhuman speed, trapping his arms. Screentone sparks fly.",
            charName: "Boss Goro",
            dialogueEn: "What the?! Packing tape?! This speed... you truly are the Shadow Ghost!",
            dialogueHi: "यह क्या?! पैकिंग टेप?! इतनी गति... तुम सच में परछाईं वाले भूत हो!",
            onomatopoeia: "ZZZ-ZIP!",
            soundColor: "text-rose-450",
            backgroundGradient: "from-[#220505] via-[#120202] to-slate-950 border-red-500/15"
          }
        ]
      };
    } else if (isMashle) {
      return {
        world: {
          name: "Onyx Academy of Magic and Muscles",
          geography: "A majestic hanging stone academy where elite magic users sit in high cloud-towers, discarding the magicless below.",
          powerSystem: "Pure brute kinetic physical strength; using incredible body speed, biceps, and heavy weight lifts to mimic or counter supreme elemental magic.",
          atmosphere: "Delightfully absurd action-comedy, high energy, with a scent of fresh protein powder and bakery cream puffs."
        },
        characters: [
          {
            id: "bchar-1",
            name: "Magnus Steel",
            role: "Protagonist",
            description: "A completely magicless teenager who trained his body to absolute god-tier limits. He can deflect nuclear fireballs with a racket and loves cream puffs.",
            personality: "Direct, blank-faced, incredibly pure, acts slow but gets extremely protective of his friends and family.",
            backstory: "Abandoned in the woods for having no magic mark, he was adopted by a kind old man who taught him weightlifting.",
            tone: "Flat, monotonous, and extremely simple, often focusing on baking schedules mid-crisis."
          },
          {
            id: "bchar-2",
            name: "Lord Abyss",
            role: "Antagonist",
            description: "The elite High Prefect of the Magic Bureau who carries double magical marks and views non-wizards as genetic stains.",
            personality: "Utterly arrogant, elegant, ruthless, believing that destiny is entirely determined by magical genetics.",
            backstory: "A prodigy born with high status who was praised as a god from birth, creating his absolute elitist worldview.",
            tone: "Overly dramatic, aristocratic, using words like 'peasant,' 'unworthy,' and 'genetic trash.'"
          },
          {
            id: "bchar-3",
            name: "Finn Cavendish",
            role: "Supporting Ally",
            description: "Magnus's anxious roommate who has basic wind-floating magic and serves as the comedic commentator.",
            personality: "Terrified of everything, hyper-rational, but acts incredibly brave when Magnus is in actual danger.",
            backstory: "A low-talent wizard from a family of elite mages, constantly living in his brothers' shadows.",
            tone: "Loud, high-pitched comedic commentary, constantly pointing out the ridiculousness of Magnus's muscle activities."
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "Act I: Biceps vs. Fireballs", description: "Magnus is challenged to a duel by a high-ranking fire wizard. He solves the issue by blowing the fire out with his mouth.", tension: 30, goal: "Win the magic assessment without using any spells", emotional_progression: "Comedic amusement to pure awe" },
          { id: "barc-2", title: "Act II: Roommate Rescue", description: "Finn is locked inside a gravity chamber by Abyss's loyal bullies. Magnus kicks the door off its steel hinges.", tension: 55, goal: "Infiltrate the gravity tower and rescue Finn", emotional_progression: "Mild shock to intense muscle determination" },
          { id: "barc-3", title: "Act III: The Dragon Trial", description: "A giant fire dragon is unleashed during the exam. Magnus uses the dragon as a giant jump-rope.", tension: 88, goal: "Subdue the dragon using pure physical speed", emotional_progression: "Absolute hilarity and glorious victory" },
          { id: "barc-4", title: "Act IV: Brawn Climax", description: "Magnus confronts Lord Abyss, de-charging Abyss's ultimate meteor spell with a single thunderous high-speed punch.", tension: 99, goal: "Defeat Lord Abyss and earn the title of Divine Brawn", emotional_progression: "Cathartic epic showdown" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Magnus Steel stands with a blank, circular-eyed face, holding a giant weights barbell while balancing a delicious cream puff on his head. Clean minimalist humor.",
            charName: "Magnus Steel",
            dialogueEn: "I don't know any spells... but my father told me my left tricep counts as a protective barrier.",
            dialogueHi: "मुझे कोई मंत्र नहीं आता... लेकिन मेरे पिता ने कहा था कि मेरा बायाँ ट्राइसेप एक सुरक्षा कवच का काम करता है।",
            onomatopoeia: "FLEX!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-amber-950/40 via-yellow-950/15 to-slate-950 border-amber-500/20"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Finn Cavendish looking at Magnus with bulging eyes, sweat-sparks flying, as Magnus bends an legendary iron wand into a circle.",
            charName: "Finn Cavendish",
            dialogueEn: "That is a holy legendary artifact, Magnus! You cannot use it to stir your protein shake!",
            dialogueHi: "वह एक पवित्र पौराणिक जादुई छड़ी है, मैग्नस! तुम इसका उपयोग अपना प्रोटीन शेक मिलाने के लिए नहीं कर सकते!",
            onomatopoeia: "CREEEAK!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Magnus takes a bite of his cream puff with a serene expression, ignoring a giant explosion happening right behind his back.",
            charName: "Magnus Steel",
            dialogueEn: "Mmm... Cream puffs really make the soul peaceful after a heavy leg-day.",
            dialogueHi: "मम्म... भारी लेग-डे के बाद क्रीम पफ सचमुच आत्मा को शांति देते हैं।",
            onomatopoeia: "CHOMP!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-purple-950/40 via-[#120722]/85 to-slate-950 border-purple-500/20"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Super dramatic grid panel. Magnus launches a thunderous double fist punch right into Abyss's massive gravity sphere, exploding it into light fragments. Spectacular muscle action.",
            charName: "Lord Abyss",
            dialogueEn: "What?! He shattered my legendary magic circle using... sheer compressed wind from his knuckle punch?!",
            dialogueHi: "क्या?! उसने मेरे पौराणिक जादुई दायरे को नष्ट कर दिया... केवल अपनी मुक्के की संपीड़ित हवा से?!",
            onomatopoeia: "KARR-R-BOOOM!",
            soundColor: "text-rose-450",
            backgroundGradient: "from-[#220505] via-[#120202] to-slate-950 border-red-500/15"
          }
        ]
      };
    } else if (isJujutsu) {
      return {
        world: {
          name: "Tokyo Occult Metropolitan Jujutsu",
          geography: "Tokyo's dark rainy back-alleys and abandoned subways, where human regrets materialize as biological cursed monsters.",
          powerSystem: "Cursed emotional sorcery; channeling human fear, regret, and hatred into intense barrier techniques and absolute domain expansions.",
          atmosphere: "Dark gothic urban action, tense high-consequence encounters, dynamic raw ink shading patterns."
        },
        characters: [
          {
            id: "bchar-1",
            name: "Kaito Jin",
            role: "Protagonist",
            description: "A kind-hearted high school boy who accidentally absorbed a thousand-year-old Primordial Cursed Seal inside his heart.",
            personality: "Fiercely protective, deeply empathetic, carrying a heavy burden but always smiling to comfort others.",
            backstory: "Swore to protect his grandfather's legacy by ensuring every human gets a proper, dignified death, drawing him into the world of curses.",
            tone: "Warm, direct, but hardening into cold focus when a curse threatens lives."
          },
          {
            id: "bchar-2",
            name: "Ryomen the Phantom Lord",
            role: "Antagonist",
            description: "The ancient four-armed demon king residing inside Kaito's heart, waiting for Kaito to lose control.",
            personality: "Ruthless, sadistic, representing pure absolute power, viewing all humans as insects to be sliced at will.",
            backstory: "Defeated only by the combined alliance of all sorcerers a thousand years ago, his soul was sealed in twenty indestructible fingers.",
            tone: "Mocking, deep, aristocratic, speaking with chilling amusement and dry bloodlust."
          },
          {
            id: "bchar-3",
            name: "Yuto Fushiguro",
            role: "Supporting Ally",
            description: "A stoic, prodigy jujutsu sorcerer who manipulates shadows to summon shikigami beast allies.",
            personality: "Reserved, analytical, deeply logical, believing only good people deserve saving.",
            backstory: "Hails from an elite zen-clan of sorcerers but rejected his ancestry to protect his sister the humane way.",
            tone: "Quiet, calm, using precise tactical commands and short phrases."
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "Act I: Sealing the Primordial Cursed Heart", description: "Kaito swallows the ancient relic finger to save Yuto, triggering the awakening of Ryomen inside him.", tension: 35, goal: "Survive the curse awakening and secure control", emotional_progression: "Extreme terror turned into blinding willpower" },
          { id: "barc-2", title: "Act II: The Shadow Alliance", description: "Kaito trains with Yuto under a rainy bridge, fighting off minor curse larvae in the sewers.", tension: 58, goal: "Refine energy flow and build trust with Yuto", emotional_progression: "Guarding secrets to mutual warrior bond" },
          { id: "barc-3", title: "Act III: Domain Siege of Shibuya", description: "An elite volcanic curse traps Yuto inside a domain. Kaito forces a boundary crack using his raw curse sparks.", tension: 88, goal: "Crack the domain from outside and rescue Yuto", emotional_progression: "Extreme suspense to epic battle coordination" },
          { id: "barc-4", title: "Act IV: Black Flash Resonance", description: "Kaito delivers a explosive double Black Flash of dark purple energy against the curse boss, saving the city.", tension: 99, goal: "Destroy the curse lord and secure the sector", emotional_progression: "Cathartic explosive finish" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Kaito Jin stands in Shibuya crossing in the heavy pouring rain. Black lightning sparks of cursed energy crackle around his knuckles. Classic dark shonen ink outlines.",
            charName: "Kaito Jin",
            dialogueEn: "I don't care about destiny. If my heart is cursed, then I will use this curse to save everyone I can!",
            dialogueHi: "मुझे नियति की परवाह नहीं है। यदि मेरा हृदय शापित है, तो मैं इस अभिशाप का उपयोग हर संभव व्यक्ति को बचाने के लिए करूँगा!",
            onomatopoeia: "ZZZ-SPARK!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-[#080315] via-[#110729]/88 to-slate-950 border-purple-500/20"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Duo-view screen. Left: Yuto Fushiguro crossing his hands to summon shadow dogs. Right: Kaito grinning with a purple curse fist.",
            charName: "Yuto Fushiguro",
            dialogueEn: "Keep your stance steady, Jin! Don't let Ryomen take over your mind. Shadow Hounds, rise!",
            dialogueHi: "अपनी स्थिति मजबूत रखो, जिन! रयोमेन को अपने दिमाग पर हावी मत होने देना। छाया शिकारी कुत्तों, जागो!",
            onomatopoeia: "WHOOOOOOS!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "A horrifying double eye-socket mouth opens on Kaito's cheek as Ryomen the Phantom Lord smiles mockingly from inside.",
            charName: "Ryomen the Phantom",
            dialogueEn: "Hahaha! What a pathetic brat! You struggle so hard just to delay your inevitable slaughter.",
            dialogueHi: "हाहाहा! कितना अशक्त मूर्ख बालक हो! तुम केवल अपनी अपरिहार्य मृत्यु को टालने के लिए इतना संघर्ष कर रहे हो।",
            onomatopoeia: "CHUCKLE!",
            soundColor: "text-rose-450",
            backgroundGradient: "from-[#220505] via-[#120202] to-slate-950 border-red-500/15"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Super spectacular action battle framing. Kaito strikes a double-fist core punch against a massive biological curse, unleashing black lightning sparks that shatter the frame.",
            charName: "Kaito Jin",
            dialogueEn: "Black Flash! Feel the weight of eighteen million human regrets!",
            dialogueHi: "ब्लैक फ्लैश! एक करोड़ अस्सी लाख इंसानी पछतावे का भार महसूस करो!",
            onomatopoeia: "KARR-RUMBLE!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-purple-950/45 via-slate-950 to-slate-950 border-purple-500/20"
          }
        ]
      };
    } else if (isSciFi) {
      return {
        world: {
          name: "The Constellation Array of Orion",
          geography: "Floating solar sails, majestic asteroid rings, and copper-plated pressurized deep space stations.",
          powerSystem: "Anti-Gravity stellar core grids; harnessing gravity waves of nearby stars for warping and energy gates.",
          atmosphere: "Luminescent blue space particles, endless starry horizon, absolute high-tech quietness."
        },
        characters: [
          {
            id: "bchar-1",
            name: "Leo Vance",
            role: "Protagonist",
            description: "A brilliant space hacker and scavenger trying to navigate the dangerous starry asteroid belts.",
            personality: "Adventurous, hyper-rational, carrying a deep yearning for the stars.",
            backstory: "Grew up in the pressurized slums of Orion, hunting for parts of ancient deep-space warp engines.",
            tone: "Sharp, rapid, tech-oriented with constant use of astrogational vocabulary."
          },
          {
            id: "bchar-2",
            name: "Admiral Aris",
            role: "Antagonist",
            description: "The absolute tyrant commander of the Orion Constellation fleet who monopolizes all warp fuel.",
            personality: "Coldly mechanical, fully calculating, viewing star-salvagers as system debris to be purged.",
            backstory: "A military veteran who claims total centralization of fuel is the only way to avoid stellar collapse.",
            tone: "Chillingly formal and rhythmic, speaking with administrative finality."
          },
          {
            id: "bchar-3",
            name: "Dr. Evelyn Soto",
            role: "Supporting Ally",
            description: "A cybernetic space archaeologist who deciphers ancient alien star-gate signatures.",
            personality: "Curious, witty, possessing high-level mechanical repair skills.",
            backstory: "Expelled from the Council for defending the rights of asteroid belt miners.",
            tone: "Wry, fast, combining scientific jargon with warm encouragement."
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "Act I: Signal in the Asteroid Core", description: "Leo captures a strange coordinates beacon from an ancient star-gate hidden inside an icy asteroid core.", tension: 25, goal: "Secure the drive before the planetary grid scans the signal", emotional_progression: "Tranquility to immense excitement" },
          { id: "barc-2", title: "Act II: Constellation Chase", description: "Admiral Aris's elite space interceptors lock onto Leo's vessel, forcing a high-octane run through floating solar debris.", tension: 55, goal: "Navigate the solar drift storm and evade interceptors", emotional_progression: "Extreme panic to tactical sync with Evelyn" },
          { id: "barc-3", title: "Act III: Gate Infiltration", description: "Leo and Evelyn land on the ancient star-gate structure, trying to sync the anti-gravity engine matrix.", tension: 85, goal: "Crack the main system override under siege", emotional_progression: "High suspense to focus" },
          { id: "barc-4", title: "Act IV: The Warp Gateway", description: "Leo completes the star warp bypass, unlocking the path to the cybernetic paradise planet as Aris's fleet watches in awe.", tension: 98, goal: "Warp the vessel and complete the odyssey", emotional_progression: "Serene wonder and ultimate relief" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Leo Vance sits looks out the massive glass cockpit of his salvage vessel at a glowing constellation of nebulae. Mechanical controls surround him. Futuristic space design.",
            charName: "Leo Vance",
            dialogueEn: "They locked us under this artificial sky... but the universe is finally calling.",
            dialogueHi: "उन्होंने हमें इस बनावटी आसमान के नीचे बंद कर दिया... लेकिन ब्रह्मांड आखिरकार पुकार रहा है।",
            onomatopoeia: "SHOOOOOM!",
            soundColor: "text-rose-400",
            backgroundGradient: "from-sky-950/40 via-[#0d1527]/80 to-slate-950 border-sky-500/25"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Evelyn Soto adjusting virtual holographic terminal charts, while Leo maneuvers manual flight levers. Star dust sparkles.",
            charName: "Dr. Evelyn Soto",
            dialogueEn: "The coordinates are shifting! Leo, we have only forty seconds before the fleet locks their target cannons!",
            dialogueHi: "निर्देशांक बदल रहे हैं! लियो, इससे पहले कि बेड़ा उनके तोपों को लॉक करे, हमारे पास केवल चालीस सेकंड बचे हैं!",
            onomatopoeia: "CLANG!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Close up on Leo Vance's visor reflecting a stellar blue wormhole opening. Tears reflect in his eyes.",
            charName: "Leo Vance",
            dialogueEn: "We did it... the gate is opening after fifty years of silence.",
            dialogueHi: "हमने यह कर दिखाया... पचास वर्षों की खामोशी के बाद आकाशीय द्वार खुल रहा है।",
            onomatopoeia: "HUMMMM!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-purple-950/40 via-[#120722]/85 to-slate-950 border-purple-500/20"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Epic solar warp frame. Leo's ship shoots forward inside a dramatic wormhole tunnel of light speed lines, leaving Admiral Aris's flagship behind in a burst of energy sparks.",
            charName: "Admiral Aris",
            dialogueEn: "Insolent scavengers! They breached the celestial firewall... they are entering the stars!",
            dialogueHi: "गुस्ताख कचरा बीनने वाले! उन्होंने आकाशीय फ़ायरवॉल को तोड़ दिया... वे तारों में प्रवेश कर रहे हैं!",
            onomatopoeia: "KABOOOM!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25"
          }
        ]
      };
    } else {
      // Default English Steampunk Fallback
      return {
        world: {
          name: `Elysium of ${title}`,
          geography: "Towering copper-sheathed architectures and hovering iron platforms amidst endless sulfur mist.",
          powerSystem: "Memory liquefaction; extracting emotional narratives into electric-fluid power generators.",
          atmosphere: "Sepia-toned, rain-slicked, industrial grandeur with an underlying sense of tragic romance."
        },
        characters: [
          {
            id: "bchar-1",
            name: "Julian Vance",
            role: "Protagonist",
            description: "A brilliant, low-tier gearsman of the furnace who lost his younger sister to the city's mandatory 'tithe of memory.'",
            personality: "Melancholic, extremely protective of relics, driven by quiet but unstoppable resolve.",
            backstory: "Exiled from high-tier society as a teenager, he survived by repairing banned acoustic memory capsules.",
            tone: "Melancholic and blunt, often trailed by heavy sighs or quiet, muttered pauses."
          },
          {
            id: "bchar-2",
            name: "Magister Kaelen",
            role: "Antagonist",
            description: "The Grand Overseer of the Furnace who believes that humanity's pain is the price for Aloria's endless industrial survival.",
            personality: "Chillingly rational, calculating, completely detached from common human empathy yet fiercely polite.",
            backstory: "He originally weaponized memory extraction to save the city from a dark cosmic collision eighty years ago.",
            tone: "Soft-spoken, chillingly formal, using precise administrative jargon and mock politeness."
          },
          {
            id: "bchar-3",
            name: "Clara Soto",
            role: "Supporting Ally",
            description: "A high-society defector and skilled codebreaker who leads the Whisperers resistance network.",
            personality: "Witty, brave, possessing a sharp intellect and a hidden sorrow that she refuses to give up.",
            backstory: "Discovered that her own beloved grandfather's memories were stolen and placed inside Kaelen's private archive.",
            tone: "Wry and fast-paced, blending cynical humor with fiercely loyal commands."
          }
        ],
        storyArcs: [
          { id: "barc-1", title: "Act I: Banned Resonance", description: "Julian discovers a shattered memory-relic containing his sister's final whispered dream, lighting an illegal fire of rebellion inside him.", tension: 25, goal: "Acquire the forbidden capsule decoder", emotional_progression: "Comfort in sorrow to blinding curiosity" },
          { id: "barc-2", title: "Act II: The Whispering Factions", description: "Julian forms an uneasy alliance with Clara and her rebels, but an elite squad of Overseer hounds raids their hideout.", tension: 55, goal: "Escape the sewers and save the code logs", emotional_progression: "Paranoia giving way to active camaraderie" },
          { id: "barc-3", title: "Act III: Vault of the Forgotten", description: "Julian infiltrates Kaelen's high vault, only to realize that restoring the city's memories will collapse the electric grid keeping them alive.", tension: 85, goal: "Decide between individual salvation and collective light", emotional_progression: "Deep psychological torment and resolve" },
          { id: "barc-4", title: "Act IV: The Rain of Reminiscence", description: "Julian destroys the core extractor in a climactic struggle against Kaelen. Stolen feelings rain down as golden dew upon the crying slums.", tension: 98, goal: "Dismantle the furnace and forgive the past", emotional_progression: "Cathartic climax and serene release" }
        ],
        mangaPanels: [
          {
            id: "manga-p1",
            panelNum: 1,
            layout: "splash",
            illustrationPrompt: "Epic opening wide angle frame. Julian Vance stands over the precipice of the furnace vents, clutching his sister's relic capsule. Giant copper pipes and smoke behind him.",
            charName: "Julian Vance",
            dialogueEn: "They thought they could lock down our souls inside this Elysium patch... Let me rewrite the codes!",
            dialogueHi: "उन्हें लगा कि वे हमारी आत्माओं को इस एलीसियम सर्वर के अंदर कैद कर देंगे... मुझे सोर्स कोड फिर से लिखने दो!",
            onomatopoeia: "SHOOOOM!",
            soundColor: "text-rose-400",
            backgroundGradient: "from-sky-950/40 via-[#0d1527]/80 to-slate-950 border-sky-500/25"
          },
          {
            id: "manga-p2",
            panelNum: 2,
            layout: "twoGrid",
            illustrationPrompt: "Split screen of Julian decoding forbidden codes next to Clara Soto grinning with dual wire cutters ready to strike.",
            charName: "Clara Soto",
            dialogueEn: "The code logs are clear, coder! Let's shut off the overseer sweep and take back the memories.",
            dialogueHi: "कोडिंग लॉग साफ़ है, कोडर! चलो सुरक्षा स्वीप को बंद करें और लोगों की यादें वापस लें।",
            onomatopoeia: "CLANG!",
            soundColor: "text-cyan-400",
            backgroundGradient: "from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20"
          },
          {
            id: "manga-p3",
            panelNum: 3,
            layout: "closeUp",
            illustrationPrompt: "Deep introspective close-up on Julian Vance walking alone inside the misty industrial alleys in the quiet rain.",
            charName: "Julian Vance",
            dialogueEn: "How much of ourselves have we lost just to survive another day under this artificial sky?",
            dialogueHi: "इस बनावटी आसमान के नीचे केवल जीवित रहने के लिए हमने अपनी कला और यादों का कितना हिस्सा खो दिया?",
            onomatopoeia: "WHOOSH!",
            soundColor: "text-purple-400",
            backgroundGradient: "from-purple-950/40 via-[#120722]/85 to-slate-950 border-purple-500/20"
          },
          {
            id: "manga-p4",
            panelNum: 4,
            layout: "actionFocus",
            illustrationPrompt: "Super dramatic action frame showing Julian crashing the steam valves onto Magister Kaelen. Heavy energy glow.",
            charName: "Magister Kaelen",
            dialogueEn: "Do you really believe you can survive the truth of the system, gearsman?!",
            dialogueHi: "क्या तुम्हें सचमुच लगता है कि तुम इस जटिल प्रणाली के सत्य से बच पाओगे, कारीगर?!",
            onomatopoeia: "KABOOOM!",
            soundColor: "text-amber-400",
            backgroundGradient: "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25"
          }
        ]
      };
    }
  }
}

app.post("/api/wizard/blueprint", async (req, res) => {
  const { title, genre, tone, logline, worldDescription, theme, language = "English" } = req.body;
  const ai = getGeminiClient();
  const isHindi = language.toLowerCase().includes("hindi") || language.includes("हिंदी") || language.toLowerCase().includes("hinglish");

  if (!ai) {
    const blueprint = generateBlueprintFallback(title, genre, tone, logline, worldDescription, theme, isHindi);
    return res.json({
      success: true,
      blueprint,
      isDemo: true
    });
  }

  try {
    const prompt = `Develop a detailed, high-fidelity story architecture blueprint based on this selected concept:
Title: "${title}"
Genre: "${genre}"
Tone: "${tone}"
Logline: "${logline}"
World Settings: "${worldDescription}"
Theme: "${theme}"

The entire narrative must read with the emotional depth and intellectual weight of an acclaimed human storyteller.
Target Language of the output: ${language || "English"}.

Incorporate the structural genius of the greatest modern manga creators:
1. Character Design: Build characters with Eiichiro Oda's trademark eccentric quirks paired with deep emotional tragedies, Koyoharu Gotouge's profound trauma and intense empathy (for both hero and antagonist characters), and Tatsuya Endo's dual-identity secrets (where they must hide their true self or mission from allies).
2. Storyboard Arcs & Pacing: Ensure the 4 storyboard beats reflect Naoki Urasawa's meticulous, clue-filled suspense build-ups, combined with Tatsuki Fujimoto's sudden cinematic emotional shifts and Akira Toriyama & Yuto Suzuki's high-octane kinetic climax peaks that leave audiences breathless. Each arc must represent a magnificent, high-tension masterpiece scene.
3. Manga Panels: Formulate exactly 4 dramatic manga panels where each panel corresponds sequentially to the story arc beats (Panel 1 depicts Beat 1, Panel 2 depicts Beat 2, etc.). Create cinematic black-and-white ink illustration prompts, custom quotes matching their personalities in both English and Hindi, unique expressive sound FX onomatopoeia, dynamic camera layouts, and thematic background color frames.

Please generate:
1. World Details: A structured object detailing Name, Geography, Power/Laws, and Atmosphere.
2. Characters: Exactly 3 fully realized actors (1 Protagonist, 1 Antagonist, 1 Supporting Ally) with Name, Role, Description, Personality, Backstory, and a unique speech Tone/mannerism (dialogue dialect/speech style).
3. Story Arcs: Exactly 4 sequential, beautifully tension-rated storyboard beats.
4. Manga Panels: Exactly 4 sequential manga panels corresponding directly to these 4 story arcs.

Return your response strictly in JSON format matching this schema (do not include any conversational wrappers, just the JSON string):
{
  "world": {
    "name": "...",
    "geography": "...",
    "powerSystem": "...",
    "atmosphere": "..."
  },
  "characters": [
    {
      "id": "...",
      "name": "...",
      "role": "Protagonist / Antagonist / Supporting Ally",
      "description": "...",
      "personality": "...",
      "backstory": "...",
      "tone": "Unique dialogue speech pattern, linguistic mannerism, or dialect (e.g. Speaks in brief polite fragments or uses gritty slangs)"
    }
  ],
  "storyArcs": [
    {
      "id": "...",
      "title": "...",
      "description": "...",
      "tension": 40,
      "goal": "...",
      "emotional_progression": "..."
    }
  ],
  "mangaPanels": [
    {
      "id": "...",
      "panelNum": 1,
      "layout": "wide / closeUp / splash / twoGrid / actionFocus",
      "illustrationPrompt": "Detailed black-and-white classic manga ink style outline drawing description",
      "charName": "...",
      "dialogueEn": "...",
      "dialogueHi": "...",
      "onomatopoeia": "...",
      "soundColor": "Tailwind color class like 'text-cyan-400' or 'text-rose-400'",
      "backgroundGradient": "Tailwind dark ambient frame color like 'from-sky-950/40 via-[#0d1527]/80 to-slate-950 border-sky-500/25'"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            world: {
              type: "OBJECT",
              properties: {
                name: { type: "STRING" },
                geography: { type: "STRING" },
                powerSystem: { type: "STRING" },
                atmosphere: { type: "STRING" }
              },
              required: ["name", "geography", "powerSystem", "atmosphere"]
            },
            characters: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  name: { type: "STRING" },
                  role: { type: "STRING" },
                  description: { type: "STRING" },
                  personality: { type: "STRING" },
                  backstory: { type: "STRING" },
                  tone: { type: "STRING" }
                },
                required: ["id", "name", "role", "description", "personality", "backstory", "tone"]
              }
            },
            storyArcs: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  title: { type: "STRING" },
                  description: { type: "STRING" },
                  tension: { type: "INTEGER" },
                  goal: { type: "STRING" },
                  emotional_progression: { type: "STRING" }
                },
                required: ["id", "title", "description", "tension", "goal", "emotional_progression"]
              }
            },
            mangaPanels: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  panelNum: { type: "INTEGER" },
                  layout: { type: "STRING" },
                  illustrationPrompt: { type: "STRING" },
                  charName: { type: "STRING" },
                  dialogueEn: { type: "STRING" },
                  dialogueHi: { type: "STRING" },
                  onomatopoeia: { type: "STRING" },
                  soundColor: { type: "STRING" },
                  backgroundGradient: { type: "STRING" }
                },
                required: ["id", "panelNum", "layout", "illustrationPrompt", "charName", "dialogueEn", "dialogueHi", "onomatopoeia", "soundColor", "backgroundGradient"]
              }
            }
          },
          required: ["world", "characters", "storyArcs", "mangaPanels"]
        }
      }
    });

    const blueprint = JSON.parse(response.text || "{}");
    res.json({ success: true, blueprint, isDemo: false });
  } catch (err: any) {
    console.error("Blueprint API Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Explicit API route to regenerate manga storyboard frames directly synced to custom characters and story arcs
app.post("/api/wizard/manga-panels", async (req, res) => {
  const { title, genre, tone, characters, world, storyArcs, language = "English" } = req.body;
  const ai = getGeminiClient();
  const isHindi = language.toLowerCase().includes("hindi") || language.includes("हिंदी") || language.toLowerCase().includes("hinglish");

  if (!ai) {
    const c1 = characters?.[0]?.name || (isHindi ? "नायक" : "Protagonist");
    const c2 = characters?.[1]?.name || (isHindi ? "प्रतिद्वंद्वी" : "Rival");
    const c3 = characters?.[2]?.name || (isHindi ? "सहयोगी" : "Ally");

    const arc1 = storyArcs?.[0] || { title: isHindi ? "आरम्भ" : "Introduction", description: "" };
    const arc2 = storyArcs?.[1] || { title: isHindi ? "संघर्ष" : "Conflict", description: "" };
    const arc3 = storyArcs?.[2] || { title: isHindi ? "चिंतन" : "Reflection", description: "" };
    const arc4 = storyArcs?.[3] || { title: isHindi ? "चरम सीमा" : "Climax", description: "" };

    const demoPanels = [
      {
        id: `m-p-${Date.now()}-1`,
        panelNum: 1,
        layout: "splash",
        illustrationPrompt: `Epic opening splash chapter intro of the realm "${world?.name || 'Story Universe'}". ${c1} is showcased stand-alone, staring into the dark machinery of the world. Heavy hand-inked lineart, deep screentones.`,
        charName: c1,
        dialogueEn: `The core mechanism is reacting to ${arc1.title}... The script has begun!`,
        dialogueHi: `${arc1.title} की शुरुआत हो चुकी है... इस दुनिया की नियति बदलने का समय आ गया है!`,
        onomatopoeia: isHindi ? "गड़गड़गड़!" : "RUMMMBLE!",
        soundColor: "text-amber-400",
        backgroundGradient: "from-slate-950 via-amber-950/20 to-slate-950 border-amber-500/20"
      },
      {
        id: `m-p-${Date.now()}-2`,
        panelNum: 2,
        layout: "twoGrid",
        illustrationPrompt: `Duo-shaded split columns. Left Side: ${c1} holding an ancient decryption relic tight. Right Side: ${c3} nodding with a fierce confident grin. Cinematic manga framing focus.`,
        charName: c3,
        dialogueEn: `According to ${arc2.title || 'the plot'}, our alliance is secret. Don't trigger the security grid alarms!`,
        dialogueHi: `विद्रोह गुप्त रहना चाहिए। ${arc2.title || 'योजना'} के अनुसार सेंसर ग्रिड को हमारे ठिकानों का पता नहीं चलना चाहिए!`,
        onomatopoeia: isHindi ? "खटाक!" : "SHINGG!",
        soundColor: "text-cyan-400",
        backgroundGradient: "from-sky-950/40 via-blue-950/25 to-slate-950 border-sky-500/25"
      },
      {
        id: `m-p-${Date.now()}-3`,
        panelNum: 3,
        layout: "closeUp",
        illustrationPrompt: `Profound emotional close-up on ${c1}'s eyes showing sweat beads, lit by golden light. Meditative rain drops splash on the brass grid outside. Perfect silent focus.`,
        charName: c1,
        dialogueEn: `Is it truly worth rewriting everything... even if we lose our own identities in the process?`,
        dialogueHi: `क्या यह सच में पूरी प्रणाली को बदलने लायक है... भले ही हम इस युद्ध में स्वयं को खो दें?`,
        onomatopoeia: isHindi ? "टप टप!" : "PITTER-PATTER...",
        soundColor: "text-purple-400",
        backgroundGradient: "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25"
      },
      {
        id: `m-p-${Date.now()}-4`,
        panelNum: 4,
        layout: "actionFocus",
        illustrationPrompt: `Extreme dramatic action speedlines. ${c1} and ${c2} clash directly, sending shockwaves across the core of the engine. Debris flying. Severe stakes visible.`,
        charName: c2,
        dialogueEn: `Your rebellion ends here at the reactor core! Witness my ultimate form!`,
        dialogueHi: `तुम्हारा यह विद्रोह यहीं समाप्त होता है! मेरे इस अंतिम प्रहार का सामना करो!`,
        onomatopoeia: isHindi ? "धमाका!!" : "KABOOOOOM!!!",
        soundColor: "text-rose-400",
        backgroundGradient: "from-rose-950/40 via-purple-950/65 to-slate-950 border-rose-500/35"
      }
    ];

    return res.json({ success: true, mangaPanels: demoPanels, isDemo: true });
  }

  try {
    const prompt = `Formulate a spectacular 4-frame high-fidelity manga storyboard outline sequence based on this actual story plot and user characters:
Title: "${title}"
Genre: "${genre}"
Tone: "${tone}"
World Object: ${JSON.stringify(world || {})}
Characters: ${JSON.stringify(characters || [])}
Story Arcs Beats: ${JSON.stringify(storyArcs || [])}

Establish incredible emotional/human-like depth. Ensure each manga panel relates directly to the sequence of events of the story arcs (Beat 1 matches Panel 1, Beat 2 matches Panel 2, etc.) so that it tells a coherent, gorgeous human-like graphic story.
Linguistic guidelines: Create dialogues both in English and in native Hindi characters (for dialogueHi) matching the tone/mannerisms of the characters.
Return your response strictly in JSON format as an object containing a "mangaPanels" array matching this exact schema:
{
  "mangaPanels": [
    {
      "id": "...",
      "panelNum": 1,
      "layout": "wide or closeUp or splash or twoGrid or actionFocus",
      "illustrationPrompt": "Highly descriptive black & white hand-drawn comic ink art style illustration prompt detailing character stances, facial expressions, and dynamic framing",
      "charName": "The name of the character speaking in this frame",
      "dialogueEn": "Intimate dialogue line in English matching character personality",
      "dialogueHi": "Intimate dialogue line in Hindi matching character personality",
      "onomatopoeia": "A dramatic comics sound FX word (e.g. WHOOSH! / CRASH! / THUD!)",
      "soundColor": "Tailwind color class for the font, e.g., 'text-cyan-400' or 'text-amber-400' or 'text-rose-400'",
      "backgroundGradient": "Tailwind gradient combination for the panel frame color, e.g. 'from-teal-950/40 via-[#071325]/75 to-slate-950 border-cyan-500/20'"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            mangaPanels: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  panelNum: { type: "INTEGER" },
                  layout: { type: "STRING" },
                  illustrationPrompt: { type: "STRING" },
                  charName: { type: "STRING" },
                  dialogueEn: { type: "STRING" },
                  dialogueHi: { type: "STRING" },
                  onomatopoeia: { type: "STRING" },
                  soundColor: { type: "STRING" },
                  backgroundGradient: { type: "STRING" }
                },
                required: ["id", "panelNum", "layout", "illustrationPrompt", "charName", "dialogueEn", "dialogueHi", "onomatopoeia", "soundColor", "backgroundGradient"]
              }
            }
          },
          required: ["mangaPanels"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({ success: true, mangaPanels: parsed.mangaPanels || [], isDemo: false });
  } catch (err: any) {
    console.error("Manga generation API error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/wizard/masterclass-storyboard", async (req, res) => {
  const { title, genre, tone, logline, worldDescription, theme, characters, world, language = "English" } = req.body;
  const ai = getGeminiClient();
  const isHindi = language.toLowerCase().includes("hindi") || language.includes("हिंदी") || language.toLowerCase().includes("hinglish");

  if (!ai) {
    if (isHindi) {
      return res.json({
        success: true,
        storyArcs: [
          { "id": "beat-1", "title": "पहला चरण: रहस्यमयी सुगबुगाहट", "description": "मुख्य पात्र को पिता के बायोमेट्रिक लॉक से बंद एक पुरानी धातु की बेलनाकार नली मिलती है। इसके भीतर एक गुप्त रिकॉर्डिंग विश्व के सबसे काले रहस्य को उजागर करती है—एक ऐतिहासिक साजिश जिसने तैरते हुए शहर की सुरक्षा के लिए झुग्गी-झोपड़ियों के बच्चों की यादों को निचोड़ लिया था।", "tension": 30, "goal": "डिक्रिप्शन कोड प्राप्त करना", "emotional_progression": "शांत उदासी से तीव्र मानसिक व्याकुलता और भयानक रहस्योदय" },
          { "id": "beat-2", "title": "दूसरा चरण: छद्म-गठबंधन", "description": "मुख्य पात्र नकली अमीर कुलीन बनकर स्वर्ण क्षेत्र में प्रवेश करता है, जबकि दिन में वह एक सामान्य भट्टी मजदूर होने का नाटक करता है। वह विद्रोहियों के साथ एक गहरा परंतु संदेहास्पद गठबंधन बनाता है, जिसका पारिवारिक रहस्य इस तिजोरी से सीधे जुड़ा है।", "tension": 55, "goal": "सुरक्षा सेंसरों के बीच दोनों नकली पहचानों को संभाले रखना", "emotional_progression": "घेराबंदी की घबराहट से गहरे आपसी रक्षात्मक संवाद की ओर" },
          { "id": "beat-3", "title": "तीसरा चरण: मौन आत्ममंथन", "description": "पीतल के गर्डरों के नीचे बारिश से भीगी एक खामोश रात। कारखानों का शोर थम जाता है। मुख्य पात्र इस भारी मनोवैज्ञानिक बोझ पर विचार करता है कि क्या छीनी गई मासूम रूहों को आज़ाद कराने के लिए उस कृत्रिम आसमान को तबाह करना जायज़ है जो पूरी बस्ती को गरमी दे रहा है।", "tension": 45, "goal": "बलिदान और अस्तित्व के गहरे सत्य के बीच सामंजस्य बैठाना", "emotional_progression": "नैतिक अनिश्चितता से दृढ और अटल संकल्प की प्राप्ति" },
          { "id": "beat-4", "title": "चौथा चरण: बिखरा हुआ सच", "description": "विद्रोहियों के गुप्त अड्डे पर बिना किसी चेतावनी के भयानक छापा। मुख्य प्रतिद्वंद्वी खुलासा करता है कि उसके सबसे करीबी साथी को शुरू से ही मुख्य पात्र को बहलाने के लिए भेजा गया था। अचानक उपजे इस गहरे विश्वासघात के बीच सारा भरोसा टूट जाता है।", "tension": 88, "goal": "अचानक बिछाए गए सामरिक जाल से जीवित निकलना", "emotional_progression": "गहन आत्मिक आघात और विश्वासघात से केवल जीवित बचने की जिद" },
          { "id": "beat-5", "title": "पांचवा चरण: यादों की सुनहरी बारिश", "description": "मुख्य पात्र सीधे संवेदी रिएक्टर कोर में मुख्य प्रतिद्वंद्वी का मुकाबला करता है। गंभीर चोटों के बीच प्रतिद्वंद्वी की अपनी दुखद कहानी सामने आती है। अंततः रिएक्टर नष्ट हो जाता है और खोए हुए सुनहरे पल पूरी बस्ती पर वर्षा बनकर बरस पड़ते हैं।", "tension": 99, "goal": "शत्रु को क्षमा कर कोर को तबाह करना", "emotional_progression": "भीषण युद्ध की उत्तेजना से गहरी परम शांति और मुक्ति का अनुभव" }
        ],
        isDemo: true
      });
    } else {
      return res.json({
        success: true,
        storyArcs: [
          { "id": "beat-1", "title": "Beat 1: The Inciting Whisper", "description": "The protagonist uncovers a rusted cylinder encoded with their father's biometric lock. Within, a classified recording details 'Project Elysium'—the historical conspiracy that drained the slums' collective childhood memories to secure the floating city's energy. A dark detective hunt begins.", "tension": 30, "goal": "Extract the decryption cipher", "emotional_progression": "Comforting melancholy to sharp, paranoid dread" },
          { "id": "beat-2", "title": "Beat 2: The Double Alliance", "description": "The protagonist integrates into the upper-reaches of the city as a double agent under a false aristocratic name, maintaining their warm furnace workshop identity by day. They build a high-tension partnership with an ally whose family secret is directly tied to the memory vault.", "tension": 55, "goal": "Maintain dual identity under security sweep", "emotional_progression": "Anxious warmth to intense tactical companionship" },
          { "id": "beat-3", "title": "Beat 3: Silent Introspection", "description": "A quiet, rainy night under the copper girders. The machinery stops for maintenance. In absolute silence, the protagonist reflects on the psychological burden of holding stolen souls, and wonders if the truth is worth tearing down the artificial sky keeping them all warm.", "tension": 45, "goal": "Reconcile sacrifice with existential truth", "emotional_progression": "Moral paralysis to unbreakable resolve" },
          { "id": "beat-4", "title": "Beat 4: The Shattered Frame", "description": "A sudden, chaotic raid on the rebel safehouse. Secrets are exposed: the antagonist Kaelen reveals the closest ally was sent to manipulate the protagonist from the beginning. In an unpredictable, frame-by-frame chase, the trust collapses, leaving them cornered by the city's hounds.", "tension": 88, "goal": "Survive the sudden tactical trap", "emotional_progression": "Devastating betrayal to raw survival instinct" },
          { "id": "beat-5", "title": "Beat 5: Rain of Reminiscence", "description": "The protagonist battles Kaelen inside the power-reactor core. As both sustain life-threatening trauma, Kaelen's tragic reasons are revealed. The reactor shatters, raining down lost dreams upon the crying city.", "tension": 99, "goal": "Forgive the oppressor and shatter the core", "emotional_progression": "Furious kinetic confrontation to serene catharsis" }
        ],
        isDemo: true
      });
    }
  }

  try {
    const prompt = `Synthesize a magnificent, highly detailed, sequential 5-beat storyboard arc sequence for this creative concept:
Title: "${title || "Elysium Furnace"}"
Genre: "${genre || "Sci-fi Fantasy"}"
Tone: "${tone || "Melancholic Suspense"}"
Theme: "${theme || "Interconnected Memories"}"
World Specs: "${worldDescription || ""}"
World Object: ${JSON.stringify(world || {})}
Characters: ${JSON.stringify(characters || [])}

You MUST compose EXACTLY 5 sequential storyboard beats using specific styling and structural pacing inspired by these cinematic masterminds:
1. Beat 1 (Eiichiro Oda & Naoki Urasawa inspired): Present a startling clue to a grand historical mystery and a slow-burn detective discovery containing hidden linkages.
2. Beat 2 (Tatsuya Endo inspired): Introduce a high-stakes tactical secret where characters balance dual-identities and double-lives with sweet human closeness.
3. Beat 3 (Takehiko Inoue inspired): A slow, silent, deeply realistic meditative beat. Quiet rain, tiredness, internal introspection, and philosophical character weights.
4. Beat 4 (Tatsuki Fujimoto inspired): Sudden, unpredictable, cinematic, raw emotional shift, shattering betrayal, tragic cost, or high-octane frantic crisis.
5. Beat 5 (Gege Akutami & Koyoharu Gotouge inspired): Kinetic battle aftermath or confrontation with high mechanical stakes, ending with profound tragedy, empathy for the fallen antagonist, and cathartic peace.

Target Language for the storyboard content: ${language}.
Return your response strictly in JSON format as an object containing a "storyArcs" array of exactly 5 elements matching this schema:
{
  "storyArcs": [
    {
      "id": "beat-1",
      "title": "...",
      "description": "...",
      "tension": 30,
      "goal": "...",
      "emotional_progression": "..."
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            storyArcs: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  title: { type: "STRING" },
                  description: { type: "STRING" },
                  tension: { type: "INTEGER" },
                  goal: { type: "STRING" },
                  emotional_progression: { type: "STRING" }
                },
                required: ["id", "title", "description", "tension", "goal", "emotional_progression"]
              }
            }
          },
          required: ["storyArcs"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({ success: true, storyArcs: parsed.storyArcs || [], isDemo: false });
  } catch (err: any) {
    console.error("Masterclass storyboard API error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/wizard/chapter", async (req, res) => {
  const { 
    blueprint, 
    chapterNum, 
    totalChapters, 
    title, 
    language = "English", 
    customGuidance = "",
    stylePreset = "Masterclass Blend",
    chaosMeter = 0.85,
    dialectFlavor = "Classic Literary Prose"
  } = req.body;
  const ai = getGeminiClient();
  const isHindi = language.toLowerCase().includes("hindi") || language.includes("हिंदी") || language.toLowerCase().includes("hinglish");

  if (!ai) {
    // Elegant fallback simulation with immersive literary content so the app runs offline instantly
    if (isHindi) {
      return res.json({
        success: true,
        chapterText: `यह अध्याय ${chapterNum} है (कुल ${totalChapters} अध्यायों में से) जो कि कृति "${title || "महागाथा"}" को सुंदर गति प्रदान करता है।

[प्रणाली नोट: स्थानीय अनुकरण मोड क्रियाशील है]
- चयनित साहित्य शैली (Style Preset): ${stylePreset}
- स्थानीय भाषा शैली/लहजा (Dialect/Vibe Flavor): ${dialectFlavor}
- रचनात्मक तापमान सूचकांक (Chaos Meter Temp): ${chaosMeter}

हवा में तांबे की तीखी गंध और भारी वाष्प का अजीब मिश्रण तैर रहा था। देवव्रत ने ऊँची मीनार की खिड़की से बाहर देखा, जहाँ धुंध के पार पीतल की विशाल चिमनियाँ रात के अंधकार को चीरती हुई धुआं उगल रही थीं। शहर के नीचे बसी झुग्गियों में एक अजीब-सा सन्नाटा पसरा हुआ था—यह वह सन्नाटा नहीं था जो शांति लाता है, बल्कि वह भयावह खामोशी थी जो किसी बड़े तूफान से पहले समुद्र को घेर लेती है।

वह भली-भांति जानता था कि इस यांत्रिक साम्राज्य में सपनों को बचाए रखना मौत को सीधे आमंत्रण देने के बराबर था। उसके हाथ में रखी धातु की प्राचीन कुंजी आज थोड़ी अधिक गर्म महसूस हो रही थी। तभी अचानक पीछे से दरवाजा खुला और वैदेही ने दबे कदमों से प्रवेश किया।

"अर्कस के सैनिकों ने दक्षिणी जिले की घेराबंदी शुरू कर दी है," वैदेही के स्वर में घबराहट से ज्यादा एक अडिग संकल्प की गूंज थी। "वे किसी ऐसे युवक की तलाश कर रहे हैं जो गियर्स की भाषा पढ़ सकता हो।"

देवव्रत ने गहरी सांस ली और अपनी धड़कनों को शांत करने का प्रयास किया। उसे पता था कि इतिहास बदलने का समय आ गया है। इस जंग में या तो यादों की सुंदर वर्षा होगी या वे हमेशा के लिए तांबे के बेजान पुर्जे बनकर इतिहास के पन्नों में दब जाएंगे...`,
        isDemo: true
      });
    } else {
      return res.json({
        success: true,
        chapterText: `This is Chapter ${chapterNum} of ${totalChapters} for the master novel blueprint: "${title || "The Obsidian Vault"}" written in the grand literary style of "${stylePreset}".

[SYSTEM NOTE: Offline Simulation Sandbox active]
- Selected Style Preset: ${stylePreset}
- Dialect / Vernacular Atmosphere: ${dialectFlavor}
- Spark Creativity Index (Chaos Meter Temp): ${chaosMeter}

The scent of pressurized oil and copper filings hung heavily in the evening air, a familiar suffocating warmth that Julian had lived with his entire life. From his window, the furnace chimneys of Aloria stabbed at the bruised, twilight-slashed sky like rusty daggers. Down below in the cobblestone alleys of the Low-Quarters, the sound of standard sirens screamed in the distance—a mechanical hunting call that meant the Overseer’s hunters were reclaiming another citizen’s dreams.

Julian's fingertips traced the cold grooves of the forbidden brass capsule tucked safely within his leather sleeve. It was a fragment of the past. It hummed—or perhaps that was just his heart beating with a dangerous, illegal hope.

The heavy oak door of his workshop creaked, and Clara stepped through the threshold, slipping off her copper defector-visor. There was a smear of dark chimney soot across her cheek, but her eyes held a brilliant, fierce focus.

"They're burning the records in District Six, Julian," she whispered, her voice carrying the heavy weight of an impending dawn. "Kaelen knows someone decoded the acoustic archives. He’s looking for the technician who touched the relic."

Julian looked down at the copper blueprints spread across his bench, illuminated by the dying yellow bulb. He knew there was no turning back now. To live in a world where memories were harvested was not to live at all. It was time to pull the master lever...`,
        isDemo: true
      });
    }
  }

  try {
    const locationsPrompt = blueprint?.world_building?.locations?.length 
      ? (blueprint.world_building.locations || []).map((l: any) => `    - Name: ${l.name}. Description: ${l.description}. Climate/Vibe: ${l.climate || "N/A"}. Sensory Details: ${l.sensory || "N/A"}. Primary Faction: ${l.faction || "N/A"}`).join("\n")
      : "    - None custom-defined.";
    const timelinePrompt = blueprint?.world_building?.timeline?.length 
      ? (blueprint.world_building.timeline || []).map((t: any) => `    - Era/Year: ${t.year}. Event: ${t.event}. Key Figures: ${t.figures || "N/A"}. Description/Consequences: ${t.description}`).join("\n")
      : "    - None custom-defined.";
    const culturePrompt = blueprint?.world_building?.culture?.length 
      ? (blueprint.world_building.culture || []).map((c: any) => `    - Tradition/Belief: ${c.tradition}. Societal Beliefs/Dialect: ${c.dialect || "N/A"}. Customs/Taboos: ${c.customs}`).join("\n")
      : "    - None custom-defined.";
    const artifactsPrompt = blueprint?.world_building?.artifacts?.length 
      ? (blueprint.world_building.artifacts || []).map((art: any) => `    - Name: ${art.name}. Description: ${art.description}. Power/Significance: ${art.significance}. Current Owner: ${art.owner || "N/A"}`).join("\n")
      : "    - None custom-defined.";

    const prompt = `Write a substantial, complete, and stunningly immersive chapter of a novel.
This is Chapter ${chapterNum} of ${totalChapters} for the novel titled "${title}".
Story Language: ${language}.

Here is the master storyboard blueprint of the narrative:
- World Atmosphere & Lore: Name is ${blueprint?.world?.name}. Geography is ${blueprint?.world?.geography}. Laws/Power systems: ${blueprint?.world?.powerSystem}. Atmosphere: ${blueprint?.world?.atmosphere}.
- Active Characters Dossier:
${(blueprint?.characters || []).map((c: any) => `  * ${c.name} (${c.role}): Biography: ${c.description}. Personality: ${c.personality}. Backstory: ${c.backstory}.${c.tone ? ` Unique Dialogue Tone / Speech Pattern / Dialect manners: ${c.tone}` : ""}`).join("\n")}
- Key Storyboard Arc & Tension Beats:
${(blueprint?.storyArcs || []).map((a: any) => `  * Beat: ${a.title} (Target Tension: ${a.tension}%). Description: ${a.description}. Emotional path: ${a.emotional_progression}`).join("\n")}

- Detailed CUSTOM World Building Database (Use these key aspects in your writing to maintain perfect world consistency and sprinkle realistic context):
  * Locations / Critical Settings:
${locationsPrompt}
  * Historical Timeline:
${timelinePrompt}
  * Cultural Details & Social Systems:
${culturePrompt}
  * Important Artifacts & Relics:
${artifactsPrompt}

${customGuidance ? `SPECIFIC CHAPTER DIRECTIVES & FOCUS GUIDELINES (Crucial):
- Incorporate this custom storyline direction: "${customGuidance}"` : ""}

IMPORTANT MASTERCLASS DIALOGUE & PROSE STYLE RULES (EMULATING REQUESTED THEMES):
1. **Curated Style Preset**: You MUST write using the core literary style parameters of "${stylePreset}".
   - If "Hollywood Novel & Showrunner Creator" is selected, function as a World-Class Human Author and Showrunner. Blend the epic political lore, deep mythology, and family factions of "Game of Thrones" / "The Witcher" with the high-stakes ticking-clock structural suspense of "Money Heist". Characters must have the dark, highly magnetic psychological charisma and heavy subtextual dialogue of Hannibal Lecter or Bruce Wayne, combined with the unstoppable raw agency of Jack Reacher and the hard systemic rules and logic lines of "Inception".
   - If a specific author name is in this preset, prioritize their trademark style mechanics (e.g. Haruki Murakami's magical realism, George Orwell's chilling prose, Naoki Urasawa's forensic suspense, etc.).
2. **Local Dialect & Dialect Flavor**: Infuse subtle elements of the "${dialectFlavor}" vernacular, atmosphere, slangs, or sensory descriptions to reflect this specific flavor vividly.
3. **Speech Tone & Dialogue Consistency (Crucial)**: Keep the dialogue lines of each character completely consistent with their prescribed speech pattern/mannerisms/dialect specified in the "Active Characters Dossier". If a character speaks formal, academic, cryptic, coarse, lazy, fast, or melancholic, every single line spoken by them must reflect this style.

GENERIC NARRATIVE MASTERCLASSES (Incorporate specific influences from iconic creators):
1. **Eiichiro Oda (World Mystery & Foreshadowing)**: Build immense world grandeur, hidden historical connections, and grand scales. Embed small, subtle clues, historical echoes, and rich callbacks. Side characters must have eccentric traits but carry deep parallel dreams of their own.
2. **Naoki Urasawa (Suspense & Psychological Interconnectedness)**: Build heavy, slow-burn atmospheric tension. Weave random encounters or secondary characters' small tragic diaries into a massive, interconnected puzzle of morally complex questions.
3. **Takehiko Inoue (Philosophical Silence & Realism)**: Let the characters breathe. Integrate brief, quiet moments of absolute silence, physical fatigue, and intense internal introspection that feels raw, physical, and profoundly human.
4. **Tatsuki Fujimoto (Cinematic Raw Vulnerability)**: Introduce unpredictable, highly cinematic frame-by-frame pacing. Contrast intense tragic sorrow or terrifying realities with quiet, raw, human interactions that show genuine emotional vulnerability.
5. **Akira Toriyama & Yuto Suzuki (Kinetic Action & Flow)**: Deliver physical sequences or confrontations with unparalleled kinetic weight, spatial awareness, and dynamic speed, letting characters use environmental settings actively.
6. **Gege Akutami & Koyoharu Gotouge (Tactical Rules & Tragic Empathy)**: If powers or mechanical laws exist, enforce strict rules and heavy costs for failure. Give even supporting allies or tragic antagonists rich background notes of grief that humanize their struggle.
7. **Tatsuya Endo (Dual Identity Tension)**: Highlight the psychological friction of characters holding double lives or secret missions, contrasting quiet, warm, domestic bonding moments with cold, high-stakes isolation.
8. **Structure & Prose**: Write completely in prose. Do not include headers like "Chapter ${chapterNum}" or introduction wrappers. Start writing the master novel instantly, pacing the scene beautifully using clean, high-contrast, atmospheric paragraphs translated perfectly into ${language}.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an elite, world-class bestselling novelist who writes with the combined narrative masterclasses of Akira Toriyama, Eiichiro Oda, Tatsuki Fujimoto, Naoki Urasawa, Takehiko Inoue, Gege Akutami, Koyoharu Gotouge, Tatsuya Endo, and Yuto Suzuki. You craft incredibly immersive prose containing rich human introspection, visceral kinetic flow, deep interconnected mysteries, rules-based high consequences, and heart-wrenching tragic realism.",
        temperature: Number(chaosMeter) ? Math.min(Math.max(Number(chaosMeter), 0.1), 1.2) : 0.85,
        topP: 0.95
      }
    });

    const chapterText = response.text || "No response received from model.";
    res.json({ success: true, chapterText, isDemo: false });
  } catch (err: any) {
    console.error("Chapter Generator API Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/wizard/side-character", async (req, res) => {
  const { genre, tone, worldName, prompt: userPrompt, language = "English" } = req.body;
  const ai = getGeminiClient();
  const isHindi = language.toLowerCase().includes("hindi") || language.includes("हिंदी") || language.toLowerCase().includes("hinglish");

  if (!ai) {
    const id = "char-sc-" + Date.now();
    if (isHindi) {
      return res.json({
        success: true,
        character: {
          id,
          name: "कबीर (Kabir)",
          role: "Side Character",
          description: "एक रहस्यमयी कबाड़ी जो गली के कोने में पुरानी घड़ियाँ सुधारता है और खोई हुई स्मृतियों का नक्शा बेचता है।",
          personality: "चंचल, हास्यप्रिय लेकिन आँखों में एक छुपा हुआ दुःख; हमेशा एक पुराना तांबे का पेंडुलम हिलाता रहता है।",
          backstory: "अर्कस के पहले हमले में उसका परिवार बिछड़ गया था। तब से वह चोरी-छिपे बच्चों की भूली हुई स्मृतियों के टुकड़े इकठ्ठा कर उन्हें मिलाने की कोशिश कर रहा है।",
          tone: "धीमा और थोड़ा रुक-रुककर बोलना, अक्सर पुरानी कहावतें और कहावुरूप पहेलियों का उपयोग करता है।"
        },
        isDemo: true
      });
    } else {
      return res.json({
        success: true,
        character: {
          id,
          name: "Thorne Beckett",
          role: "Side Character",
          description: "An eccentric gear-scavenger and clockmaker who runs a dusty stall under the low bridge, hoarding forgotten key-keys and ancient copper logs.",
          personality: "Amiable but prone to paranoid mumbling; constantly balances gears on their fingertips and acts humorous to hide their deep sorrow.",
          backstory: "Formerly Kaelen's lead mechanic, they defected after refusing to witness the forced extraction of childrens' childhood dreams, losing their left hand in their survival run.",
          tone: "Fast-paced, whispering, often pausing to giggle nervously or check over their shoulders for imaginary security drones."
        },
        isDemo: true
      });
    }
  }

  try {
    const prompt = `Synthesize a highly distinctive, multi-layered comic/manga-style Side Character (or Supporting Role) who feels deeply human and fits into this narrative:
World Name: "${worldName || "Unknown Realm"}"
Genre: "${genre || "Fantasy/Sci-Fi"}"
Tone: "${tone || "Melancholic"}"
User Custom Core Concept Request: "${userPrompt || "An interesting citizen with a secret role"}"

Guidelines:
1. Eiichiro Oda's Flair: Give them a highly unique visual / behavioral quirk or bizarre hobby that makes them unforgettable, but pair it with a genuine, heavy emotional core.
2. Koyoharu Gotouge's Empathy: Ground their background in a sincere past trauma/grief or a sacrificial struggle that is deeply moving.
3. Tatsuya Endo's Friction: Give them a dual identity or an critical secret they must hide from the world (e.g. they act like a lazy cook but are the exiled general of a fallen regime).
4. Speech Pattern: Define a unique, highly specific linguistic rhythm, tone, dialect, or mannerism for their dialogues.

Target output language (English or Hindi/Hinglish depending on context): ${language}. Ensure names and traits translate beautifully with literary weight.

Return your response strictly in JSON format as an object containing a "character" sub-object (no markdown, no wrappers, just raw JSON string):
{
  "character": {
    "name": "...",
    "role": "Side Character",
    "description": "Short vivid description including visual quirk / attire",
    "personality": "Eccentric traits and core emotional drives",
    "backstory": "Deep tragedy, trauma or secret background history",
    "tone": "Linguistic tone mannerism guideline (e.g., Speaks in polite old-world poetry or uses street slang)"
  }
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            character: {
              type: "OBJECT",
              properties: {
                name: { type: "STRING" },
                role: { type: "STRING" },
                description: { type: "STRING" },
                personality: { type: "STRING" },
                backstory: { type: "STRING" },
                tone: { type: "STRING" }
              },
              required: ["name", "role", "description", "personality", "backstory", "tone"]
            }
          },
          required: ["character"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    const id = "char-sc-" + Date.now();
    const character = {
      id,
      ...parsed.character
    };
    res.json({ success: true, character, isDemo: false });
  } catch (err: any) {
    console.error("Side character generator API error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// A. Health check and configurations check
app.get("/api/config", (req, res) => {
  res.json({
    hasApiKey: !!process.env.GEMINI_API_KEY,
    appUrl: process.env.APP_URL || "http://localhost:3000"
  });
});

// B. AI Generation endpoint
app.post("/api/generate", async (req, res) => {
  const {
    prompt,
    chapterText = "",
    characters = [],
    lore = [],
    genre = "Fiction",
    tone = "Lyrical",
    mode = "continue", // continue, rewrite, outline, brainstorm
    
    // Additional schema attributes
    theme = "",
    world_type = "",
    power_system = "",
    romance_level = "",
    psychological_depth = "",
    ending_type = "",
    arc_style = "",
    writing_mode = "",
    language = "English"
  } = req.body;

  // 1. Check for Gemini Client
  const ai = getGeminiClient();

  // 2. Local context matching matching details if the text contains keywords
  const combinedTextForAnalysis = `${prompt} ${chapterText}`;
  const { activeCharacters, activeLore } = matchStoryContext(combinedTextForAnalysis, characters, lore);

  if (!ai) {
    // Elegant fallback simulation so the application works seamlessly without configuration
    let fallbackText = `[SYSTEM: Running in Offline Demo Mode. Please set your GEMINI_API_KEY in Settings > Secrets to enable live generation!]\n\n`;
    if (language && (language.toLowerCase().includes("hindi") || language.includes("हिंदी"))) {
      fallbackText += `यहाँ इस श्रृंखला के लिए एक सुंदर गद्य प्रारूप (simulated draft) प्रस्तुत है:\n\n`;
      fallbackText += `तभी अचानक ${activeCharacters.map(c => c.name).join(", ") || "एक रहस्यमयी साये"} ने अपनी दिशा बदली। `;
      fallbackText += `${activeLore.map(l => l.title).join(", ") || "उस प्राचीन दुनिया"} की अनकही रहस्यमयी लहरें पूरे कक्ष में गूंज उठती हैं, जैसे सदियों पुराने इतिहास को जगा रही हों। `;
      fallbackText += `उन्होंने सांस रोकी, क्योंकि वे भली-भांति जानते थे कि इस नई दुनिया के कठोर नियमों के अंतर्गत हर छोटी-सी हरकत भी निर्णायक साबित हो सकती थी।\n\n`;
      fallbackText += `प्राप्त इनपुट निर्देश: "${prompt}"\n`;
      fallbackText += `प्रकार (Genre): ${genre} | स्वर (Tone): ${tone}\n`;
      if (theme) fallbackText += `मुख्य विषय (Theme): ${theme}\n`;
      if (power_system) fallbackText += `शक्ति प्रणाली (Power System): ${power_system}\n`;
      if (writing_mode) fallbackText += `लेखन शैली (Writing Style): ${writing_mode}\n`;
      fallbackText += `भाषा (Language): ${language}\n`;
    } else {
      fallbackText += `Here is a drafted response simulated for this sequence:\n\n`;
      fallbackText += `With ${activeCharacters.map(c => c.name).join(", ") || "a swift motion"}, the scene shifted. `;
      fallbackText += `The shadow of ${activeLore.map(l => l.title).join(", ") || "the mysterious setting"} loomed over them like an ancient titan. `;
      fallbackText += `He adjusted his stance, knowing that in a world governed by such secrets, every breath counted.\n\n`;
      fallbackText += `Prompt received: "${prompt}"\n`;
      fallbackText += `Mode: ${mode}\n`;
      fallbackText += `Tone: ${tone} | Genre: ${genre}\n`;
      if (theme) fallbackText += `Theme: ${theme}\n`;
      if (power_system) fallbackText += `Power System: ${power_system}\n`;
      if (writing_mode) fallbackText += `Writing Style Mode: ${writing_mode}\n`;
      if (language) fallbackText += `Language: ${language}\n`;
    }

    return res.json({
      success: true,
      text: fallbackText,
      aiMemoryLogs: {
        activeCharacters: activeCharacters.map(c => ({ id: c.id, name: c.name, role: c.role })),
        activeLore: activeLore.map(l => ({ id: l.id, title: l.title, category: l.category }))
      },
      isDemo: true
    });
  }

  try {
    // 3. Construct pristine system instruction and context
    let systemInstruction = `You are NovelForge AI, an elite literary co-writer. You write highly immersive, premium-quality prose that reads like an acclaimed best-selling book.
Genre: ${genre}
Tone and Style: ${tone}
Language: Write the story strictly in ${language || 'English'}.

IMPORTANT OVERALL NOVEL ARCHITECTURE & SETTINGS:
`;
    if (theme) systemInstruction += `- Main Theme: ${theme}\n`;
    if (world_type) systemInstruction += `- World Type/Setting: ${world_type}\n`;
    if (power_system) systemInstruction += `- Power System / Rules of Universe: ${power_system}\n`;
    if (romance_level) systemInstruction += `- Romance Level: ${romance_level}\n`;
    if (psychological_depth) systemInstruction += `- Psychological Depth: ${psychological_depth}\n`;
    if (ending_type) systemInstruction += `- Target Ending Type: ${ending_type}\n`;
    if (arc_style) systemInstruction += `- Arc Style / Structural Design: ${arc_style}\n`;
    if (writing_mode) systemInstruction += `- Writing Blueprint Mode: ${writing_mode} (e.g., stylized like hollywood, manga, grand drama, etc.)\n`;

    systemInstruction += `
IMPORTANT STYLE DIRECTIVES:
- Write strictly in character-driven, highly immersive narrative prose.
- Never output meta-commentary, introductory remarks ("Sure, here is your chapter:"), or summary sentences at the end. Output only the literary story content requested.
- Use show-don't-tell techniques. Maximize sensory detail and active voice.
`;

    // Augment with matched character memories
    if (activeCharacters.length > 0) {
      systemInstruction += `\nACTIVE CHARACTER PROFILES AND MEMORY (Matched in current prompt/session):\n`;
      for (const char of activeCharacters) {
        systemInstruction += `- ${char.name} (${char.role}): ${char.description}\n`;
      }
    }

    // Augment with matched world-building lore
    if (activeLore.length > 0) {
      systemInstruction += `\nACTIVE WORLD LORE & SETTING DATABASE (Matched in current prompt/session):\n`;
      for (const item of activeLore) {
        systemInstruction += `- ${item.title} (${item.category}): ${item.description}\n`;
      }
    }

    let contents = "";
    if (mode === "continue") {
      contents = `Given the preceding chapter draft so far:
"""
${chapterText}
"""

Focus Prompt / Instruction for the next scene or paragraph:
"${prompt}"

WRITE THE CONTINUATION PROSE IMMEDIATELY:`;
    } else if (mode === "rewrite") {
      contents = `Given this story segment:
"""
${chapterText}
"""

Rewrite it based on this instruction:
"${prompt}"

WRITE ONLY THE REWRITTEN PROSE:`;
    } else if (mode === "outline") {
      contents = `Help me structure a narrative outline for this novel concept:
"${prompt}"

Genre: ${genre}
Primary Tone: ${tone}

Provide a structured novel outline including:
1. Act Structure (Act I, II, III Setup)
2. Primary Dramatic Conflict
3. Key character plot milestones
Output in beautifully formatted markdown.`;
    } else if (mode === "brainstorm") {
      contents = `Brainstorm 5 detailed, highly creative scene ideas, plot twists, or character actions based on this outline and request:
"${prompt}"

Preceding draft context:
"${chapterText}"

Output as standard narrative options.`;
    }

    // Call Google GenAI models
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.8,
        topP: 0.95,
      }
    });

    const generatedText = response.text || "No response received from model.";

    res.json({
      success: true,
      text: generatedText,
      aiMemoryLogs: {
        activeCharacters: activeCharacters.map(c => ({ id: c.id, name: c.name, role: c.role })),
        activeLore: activeLore.map(l => ({ id: l.id, title: l.title, category: l.category }))
      },
      isDemo: false
    });

  } catch (error: any) {
    console.error("Gemini Generation Error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "An error occurred during content generation."
    });
  }
});

// C. AI Outline generator for Arc mapping
app.post("/api/storyboards/arc", async (req, res) => {
  const { title, genre, synopsis, arcBeatsCount = 5 } = req.body;
  const ai = getGeminiClient();

  if (!ai) {
    return res.json({
      success: true,
      beats: [
        { id: "1", title: "The Inciting Incident", description: "The status quo is disrupted. The protagonist is called to adventure.", tension: 30, offsetPercent: 15 },
        { id: "2", title: "Crossing the Threshold", description: "Committing fully to the journey, entering the unfamiliar realm.", tension: 45, offsetPercent: 35 },
        { id: "3", title: "The Midpoint Shift", description: "Uncovering a devastating secret. The stakes are raised drastically.", tension: 70, offsetPercent: 55 },
        { id: "4", title: "The Dark Night of the Soul", description: "All is lost. The protagonist must tap into internal hidden reserves.", tension: 90, offsetPercent: 75 },
        { id: "5", title: "Climax & Resolution", description: "The final battle of wills. Order is restored in a transformed state.", tension: 50, offsetPercent: 95 }
      ],
      isDemo: true
    });
  }

  try {
    const prompt = `Create a tension-mapped storyboard with exactly ${arcBeatsCount} sequential narrative beats for a ${genre} novel.
Title: "${title}"
Synopsis: "${synopsis}"

For each beat, provide:
- A descriptive Title.
- A concise summary (what happens).
- A structural tension rating (from 0 to 100).

Return your response strictly in JSON format as an array containing objects with the following structure:
[
  { "title": "...", "description": "...", "tension": 60 }
]`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              title: { type: "STRING" },
              description: { type: "STRING" },
              tension: { type: "INTEGER" }
            },
            required: ["title", "description", "tension"]
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || "[]");
    
    // Map to include offsetPercent for visual layouts
    const beats = parsedData.map((beat: any, idx: number) => ({
      id: String(idx + 1),
      title: beat.title,
      description: beat.description,
      tension: beat.tension,
      offsetPercent: Math.round(((idx + 0.5) / arcBeatsCount) * 100)
    }));

    res.json({
      success: true,
      beats,
      isDemo: false
    });
  } catch (error: any) {
    console.error("Vite/Gemini Arc Gen Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// C2. Chapter-wise, Page-by-Page Colorful Manga Studio Generator
app.post("/api/workshop/manga-storyboard", async (req, res) => {
  const { chapterText, chapterNum, colorStyle = "Vibrant Anime Color", language = "English" } = req.body;
  const ai = getGeminiClient();
  const isHindi = language.toLowerCase().includes("hindi") || language.includes("हिंदी") || language.toLowerCase().includes("hinglish");

  if (!chapterText || chapterText.trim().length === 0) {
    return res.status(400).json({ success: false, error: "Chapter text is required for storyboard synthesis" });
  }

  // Get style prompts based on chosen coloring style
  let computedStyleContext = "vibrant digital anime art, highly colored, beautiful cel shading, masterclass manga graphic novel coloring";
  if (colorStyle === "Sunset Retro Pastel") {
    computedStyleContext = "vintage warm pastel tones, golden hour lighting, retro 90s celluloid anime aesthetic, hand-painted texture";
  } else if (colorStyle === "Cyberpunk Synthwave Neon") {
    computedStyleContext = "heavy neon pink and violet glows, dark cyber synthwave illustration, glowing high energy strokes, high contrast shadows";
  } else if (colorStyle === "Ethereal Watercolor") {
    computedStyleContext = "dreamy translucent watercolor textures, soft pastel washes, fine dynamic ink lines, magical realism atmosphere";
  } else if (colorStyle === "Crimson Noir") {
    computedStyleContext = "high-contrast monochrome ink shadowing with sharp splashes of vivid crimson red, dark thriller theme";
  }

  if (!ai) {
    // Elegant fallback simulation representing sequential pages of the chapter
    const fallbackPanels = [
      {
        id: `ch-m-${chapterNum}-p1-${Date.now()}`,
        panelNum: 1,
        layout: "splash",
        illustrationPrompt: `A gorgeous dynamic splash page depicting the opening of Chapter ${chapterNum}. Rendered in ${computedStyleContext}. Character standing alert near a shimmering control terminal under rain.`,
        charName: isHindi ? "देव" : "Dev",
        dialogueEn: `The atmosphere feels heavier here... Chapter ${chapterNum} has begun.`,
        dialogueHi: `यहाँ हवा में भारी दबाव महसूस हो रहा है... अध्याय ${chapterNum} की शुरुआत हो चुकी है।`,
        onomatopoeia: isHindi ? "सूं सूं...!" : "WHOOOOSH...",
        soundColor: "text-amber-400",
        backgroundGradient: "from-slate-950 via-amber-950/20 to-slate-950 border-amber-500/20",
        colorStyle
      },
      {
        id: `ch-m-${chapterNum}-p2-${Date.now()}`,
        panelNum: 2,
        layout: "twoGrid",
        illustrationPrompt: `Two vertical panels side-by-side in ${computedStyleContext}. Left: close up on a mysterious digital watch flickering. Right: Dev turning back with an expression of alarm.`,
        charName: isHindi ? "देव" : "Dev",
        dialogueEn: `Someone is watching from the shadows! Did you hear that click?`,
        dialogueHi: `परछाइयों में से कोई देख रहा है! क्या तुमने वह आवाज़ सुनी?`,
        onomatopoeia: isHindi ? "खट!" : "CLICK!",
        soundColor: "text-cyan-400",
        backgroundGradient: "from-sky-950/40 via-blue-950/25 to-slate-950 border-sky-500/25",
        colorStyle
      },
      {
        id: `ch-m-${chapterNum}-p3-${Date.now()}`,
        panelNum: 3,
        layout: "closeUp",
        illustrationPrompt: `Extreme atmospheric close-up in ${computedStyleContext}. Soft focus on eyes showing great resolve, reflecting neon sparks. Heavy dramatic shadows.`,
        charName: isHindi ? "मित्र" : "Ally",
        dialogueEn: `Hold your ground. The gear mechanisms are about to sync!`,
        dialogueHi: `अपनी जगह डटे रहो। गियर तंत्र बस सिंक होने ही वाले हैं!`,
        onomatopoeia: isHindi ? "गड़गड़गड़" : "RUMBLE...",
        soundColor: "text-purple-400",
        backgroundGradient: "from-[#0a1128] via-[#050c1f] to-slate-950 border-sky-500/25",
        colorStyle
      },
      {
        id: `ch-m-${chapterNum}-p4-${Date.now()}`,
        panelNum: 4,
        layout: "actionFocus",
        illustrationPrompt: `A dynamic fight focus panel in ${computedStyleContext}. Flash of crimson light as Dev leaps over the leaking pipeline structure, swinging a glowing energy conductor.`,
        charName: isHindi ? "देव" : "Dev",
        dialogueEn: `No turning back! This is our only exit route!`,
        dialogueHi: `अब पीछे मुड़ने का कोई रास्ता नहीं है! यही हमारा एकमात्र निकास मार्ग है!`,
        onomatopoeia: isHindi ? "धड़ाम!!" : "HLASHHH!!!",
        soundColor: "text-rose-400",
        backgroundGradient: "from-rose-950/40 via-purple-950/65 to-slate-950 border-rose-500/35",
        colorStyle
      }
    ];

    return res.json({ success: true, mangaPanels: fallbackPanels, isDemo: true });
  }

  try {
    const prompt = `You are a legendary Manga Studio Director and storyboard master artist.
Analyze the following prose text for Chapter ${chapterNum} and parse it into an extremely coherent, page-by-page 4-frame COLOR manga storyboard sequence that captures the narrative's climax, suspense, and character interactions perfectly.

Chapter ${chapterNum} Prose Text:
"${chapterText}"

Required Color Style Aesthetic:
- Style Name: ${colorStyle}
- Aesthetic Guideline: Ensure all illustration prompts are highly descriptive and explicitly integrate "${computedStyleContext}" as their main visual medium.

Linguistic Guidelines:
- Character dialogues should match their personality. Give both authentic English line (dialogueEn) and native Hindi characters line (dialogueHi).
- Provide a dramatic comic book sound effect (onomatopoeia) such as "FWOOSH!", "CRASH!", etc.

Return your response strictly in JSON format as an object containing a "mangaPanels" array of 4 objects matching this exact schema:
{
  "mangaPanels": [
    {
      "id": "A unique string ID, e.g. ch-${chapterNum}-p1",
      "panelNum": 1,
      "layout": "wide" or "closeUp" or "splash" or "twoGrid" or "actionFocus",
      "illustrationPrompt": "Detailed scene and character illustration prompt with the color style: ${computedStyleContext}. Do not include text, word balloons, or captions in the prompt.",
      "charName": "The name of the character speaking or narrating",
      "dialogueEn": "Their dialgoue or inner thought in English",
      "dialogueHi": "Their dialgoue or inner thought in Hindi",
      "onomatopoeia": "The sound FX word",
      "soundColor": "Tailwind color class for text, like text-cyan-400 or text-amber-400 or text-rose-400",
      "backgroundGradient": "Tailwind gradient combination for panel card container, e.g. from-sky-950/40 via-blue-950/25 to-slate-950 border-sky-500/25"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            mangaPanels: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  panelNum: { type: "INTEGER" },
                  layout: { type: "STRING" },
                  illustrationPrompt: { type: "STRING" },
                  charName: { type: "STRING" },
                  dialogueEn: { type: "STRING" },
                  dialogueHi: { type: "STRING" },
                  onomatopoeia: { type: "STRING" },
                  soundColor: { type: "STRING" },
                  backgroundGradient: { type: "STRING" }
                },
                required: ["id", "panelNum", "layout", "illustrationPrompt", "charName", "dialogueEn", "dialogueHi", "onomatopoeia", "soundColor", "backgroundGradient"]
              }
            }
          },
          required: ["mangaPanels"]
        },
        systemInstruction: "You are the ultimate manga production assistant who crafts professional, highly cinematic manga page layouts with vibrant color directives and narrative flow.",
        temperature: 0.8
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    const enhancedPanels = (parsed.mangaPanels || []).map((p: any) => ({
      ...p,
      colorStyle // Attach the selected coloring style metadata
    }));

    res.json({ success: true, mangaPanels: enhancedPanels, isDemo: false });
  } catch (error: any) {
    console.error("Chapter Manga Studio generation error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// D. AI Literary Masterclass Workshop (Show, Don't Tell, Subtext & Pacing Mentor)
app.post("/api/workshop/refine", async (req, res) => {
  const { text, mode, stylePreset = "Masterclass Blend", language = "English" } = req.body;
  const ai = getGeminiClient();
  const isHindi = language.toLowerCase().includes("hindi") || language.includes("हिंदी") || language.toLowerCase().includes("hinglish");

  if (!text || text.trim().length === 0) {
    return res.status(400).json({ success: false, error: "Text is required" });
  }

  if (!ai) {
    // Elegant fallback simulation matching selected mode and language
    let polishedText = "";
    let feedback = "";

    if (mode === "showDontTell") {
      if (isHindi) {
        polishedText = `कमरे में एक भारी दबाव का साया था, जहाँ पुराने कागजात और नम पीतल के गियर्स की तीखी गंध हवा में जमी हुई थी। देव का हाथ प्राचीन लीवर के ठीक ऊपर ठहरा हुआ था, उसकी कलाई की धड़कन किसी पिंजरे में बंद तितली की तरह थरथरा रही थी। उसने आँखें बंद कर लीं ताकी लोहे की उस तीव्र शीतलता को अपनी उंगलियों के पोरों में समाहित कर सके।`;
        feedback = `मैंने "देव बहुत डरा हुआ और घबराया हुआ था" वाले सीधे बयान को संवेदी अनुभवों (tactile sensations) से बदल दिया। कमरे के भारी दबाव और देव की कलाई की तीव्र धड़कनों के जरिए डर को सीधे बताने (tell) के बजाय उसे दिखाकर (show) वातावरण में तनाव पैदा किया है।`;
      } else {
        polishedText = `The room hummed with a low, oppressive pressure, the sharp scent of parched parchment and damp brass filings hanging like a heavy wet wool coat. Dev's hand hovered a mere inch above the cold levers, his pulse tapping against his thin leather sleeve like a trapped insect. He closed his eyes, letting the absolute freeze of the metal seep into his fingertips.`;
        feedback = `Replaced the passive declaration 'Dev was extremely nervous and scared' with visceral physical cues. By highlighting the dense atmosphere, the scent of wet copper, and the rapid butterfly flutter of his pulse, we build heavy suspense without explicitly stating any emotion.`;
      }
    } else if (mode === "dialogueSubtext") {
      if (isHindi) {
        polishedText = `"दक्षिणी जिलों में रात की गाड़ियां हमेशा दस मिनट देर से पहुँचती हैं," राहुल ने चुपचाप अपनी घड़ी के घिसे हुए शीशे को अंगूठे से दबाते हुए कहा। (छिपा अर्थ: पहरेदार बदल चुके हैं, हमारे पास भागने के लिए बहुत कम समय बचा है।) 
क्लारा ने उसकी तरफ देखा तक नहीं, उसने बस अपने भारी कोट के बटन कसे। "हवा का रुख आज रात थोड़ा ज्यादा ही तीखा है।" (छिपा अर्थ: सावधान रहो, जासूस चारों तरफ फैले हुए हैं।)`;
        feedback = `मैंने सीधी बातचीत को ऐसी अनकही बातों (subtext) में बदला जहाँ पात्र अपनी असली योजनाओं को मौसम और रेलगाड़ी के बयानों के पीछे छुपाते हैं। यह नाओकी उरासावा की थ्रिलर शैली की तरह गहरा रहस्य पैदा करता है।`;
      } else {
        polishedText = `"The southern district trains are always ten minutes late on rainy nights," Julian murmured, his thumb rubbing the heavily scratched glass bezel of his pocket watch.
Clara didn't lock eyes. Instead, she slowly turned up the collar of her oil-stained wool trenchcoat. "The wind has a sharper tooth tonight than I remember."`;
        feedback = `Transformed plain informative dialogue into double-meaning subtext. Julian and Clara discuss mundane schedules and weather, but their underlying gestures (pocket watch rubbing, collar raising) communicate high-stakes operational dread and mutual surveillance fear, mirroring elite espionage tension.`;
      }
    } else if (mode === "kineticFlow") {
      if (isHindi) {
        polishedText = `अचानक एक भयानक दरार फर्श के तख्तों को चीरती हुई निकली। देव तीव्र गति से बाईं ओर उछला, हवा में उड़ते पीतल के मलबे ने उसके गाल को छील दिया क्योंकि एक परछाई ने टिमटिमाते पीले बल्ब को झटककर तोड़ डाला था। उसने सांस रोक ली; उसका दाहिना हाथ ठंडी यांत्रिक वाल्व पर वज्र की तरह पड़ा, और उसने एक ही झटके में पूरी ताकत झोंकते हुए उसे नीचे घुमा दिया।`;
        feedback = `मैंने वाक्य गति (pacing) को "देव भागा और मशीन रोकी" से ऊपर उठाकर सिनेमाई गतिशीलता (kinetic velocity) दी है। छोटे वाक्यों, तत्काल क्रियाओं और टूटते कांच के टुकड़ों का वर्णन दृश्य को अत्यंत तेज और रोमांचकारी बनाता है।`;
      } else {
        polishedText = `A sudden fracture split the dry floorboards with a rifle-crack. Julian lunged hard to the left, the metallic dust scraping his raw cheek as a rushing shadow severed the yellow bulb overhead. He didn't breathe. His fingers clamped onto the cold iron valve, twisting it down in a fluid, desperate arc just as blinding white steam sprayed the copper joints.`;
        feedback = `Injected high-velocity verbs and structural sentence friction. Replaced 'Julian escaped and stopped the machine' with rapid physical actions, immediate consequences, and sensory environment clashes (the crack of wood, spraying steam) for maximum cinematic acceleration.`;
      }
    } else { // surrealPhilosophy
      if (isHindi) {
        polishedText = `ऐसे खामोश कमरों में समय कभी बहता नहीं है; वह बस कोनों में किसी टूटी बाल्टी पर रिसते पानी की तरह धीरे-धीरे जमा होता रहता है। टेबल पर रखी काली चाय ठंडी कोहरे में तब्दील हो चुकी थी, लेकिन हम दोनों में से कोई अपनी जगह से नहीं हिला। जैसे हिलने मात्र से हम दोनों के समानांतर अकेलेपन को ढके रखने वाला वह अदृश्य और नाजुक कांच का गुंबद टूटकर बिखर जाएगा।`;
        feedback = `इसमें हारुकी मुराकामी की जादुई यथार्थवादी (Surrealism) शैली के दर्शन हैं। यहाँ पात्रों की बातचीत के बजाय खामोशी के सन्नाटे, ठंडी चाय और तैरते समय की कल्पना का उपयोग कर गहरे मानवीय अकेलेपन को दर्शाया गया है।`;
      } else {
        polishedText = `Time didn't flow inside rooms of this sort; instead, it pooled in the corners like rain leaking into an old zinc bucket. The black tea on the wooden table had grown completely cold, but neither of us stirred, as if a single stray movement would shatter the fragile, invisible glass dome that kept our parallel solitudes from collapsing into each other.`;
        feedback = `Adopted a contemplative, magical realist style similar to Haruki Murakami. We capture profound emotional isolation by giving abstract concepts (Time) physical characteristics (leaking rain, cold tea, glass dome) to elevate the depth of human introspection.`;
      }
    }

    return res.json({
      success: true,
      originalText: text,
      polishedText,
      feedback,
      isDemo: true
    });
  }

  try {
    let modeGuideline = "";
    if (mode === "showDontTell") {
      modeGuideline = `Apply the "Show, Don't Tell" methodology. Replace flat sentences, passive observations, and emotional names (like "he was sad", "she felt terrified", "the room was cozy") with concrete action, physiological signals, physical gestures, environmental shifts, body languages, and raw tactile or sensory details.`;
    } else if (mode === "dialogueSubtext") {
      modeGuideline = `Apply "Dialogue Subtext & Double-Agendas". Avoid characters speaking their minds directly or explaining plots. Make characters talk about ordinary, metaphorical and mundane things (food, rain, schedules, steam gears) but embed deep, high-stakes dual-meanings, hidden psychological alarms, subtle tension cues, or unspoken pacts. Include non-verbal cues (e.g., clenching a pocketwatch, adjusting a coat collar, smoothing out cuffs).`;
    } else if (mode === "kineticFlow") {
      modeGuideline = `Apply "Kinetic Velocity and Spatial Flow". Make physics feel heavy, fast-paced, and cinematic. Use strong kinetic verbs, immediate cause-and-effect transitions, environmental clashes, spatial layouts, and dynamic pacing that reads like a high-end combat panel or intense ticking clocks sequence.`;
    } else {
      modeGuideline = `Apply "Surreal Philosophy & Deep Introspection". Embed a beautiful, dream-like, slow magical realism or deep psychological internal monologue. Focus on quiet silences, heavy philosophical metaphors, abstract concepts coming alive physically, and core human vulnerabilities.`;
    }

    const prompt = `You are a legendary literary editor and masterclass prose strategist.
Your task is to take the following raw "Draft Text" from a writer and completely refine, polish, and synthesize it into professional, bestselling-author-grade prose.

Draft Text to Refine:
"${text}"

Target Language for prose and feedback: ${language}
Selected Author/Trademarks Preset: ${stylePreset}

Refinement Directives:
1. ${modeGuideline}
2. Prioritize writing styles corresponding to "${stylePreset}" (e.g. if Naoki Urasawa is chosen, add psychological forensics & tension; if Takehiko Inoue is chosen, add deep quiet realism & physical fatigue; if Haruki Murakami is chosen, add surrealism & magical nostalgia).
3. Do not shorten or summarize the text. Expand it slightly and pace it beautifully into 1-2 gorgeous, highly immersive prose paragraphs. Do not write script files, stage plays, or markdown bullet points; write pure prose narrative.
4. Provide a highly professional, constructive 2-3 sentence educational feedback (called "feedback") in ${language} explaining exactly which sensory or narrative techniques you used (such as tactile mapping, dialogue masking, kinetic verbs, abstract personification) and how it makes the scene compete on a global bestseller level.

Return your response strictly in JSON format matching this schema:
{
  "polishedText": "The fully refined, polished literary masterpiece text in prose",
  "feedback": "Your elite educational critique and explanation of the craft secrets used"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            polishedText: { type: "STRING" },
            feedback: { type: "STRING" }
          },
          required: ["polishedText", "feedback"]
        },
        systemInstruction: "You are the ultimate literary coach and editor who transforms amateur text into award-winning, professional, highly evocative prose mirroring the craftsmanship of legendary novelists.",
        temperature: 0.85
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({
      success: true,
      originalText: text,
      polishedText: parsed.polishedText || "",
      feedback: parsed.feedback || "",
      isDemo: false
    });
  } catch (error: any) {
    console.error("Masterclass workshop refine error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Serve frontend assets in production or delegate to Vite in dev
async function handleViteMiddlewares() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = http.createServer(app);
  setupWebSocketServer(server);

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`NovelForge server running on http://0.0.0.0:${PORT}`);
  });
}

handleViteMiddlewares();
