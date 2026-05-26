import React, { useState, useEffect } from "react";
import { Sparkles, Heart, Smile, MessageCircle, HelpCircle, Flame, Coffee, HelpCircle as HelpIcon } from "lucide-react";

interface LovableCompanionProps {
  activeStep: number;
  isLoading: boolean;
  lang: "English" | "Hindi";
  totalWordsWritten: number;
  onGiveInspiration: (sparkText: string) => void;
  className?: string;
  activeTheme?: string;
  selectedThemeId?: string;
}

export function LovableCompanion({
  activeStep,
  isLoading,
  lang,
  totalWordsWritten,
  onGiveInspiration,
  className = "",
  activeTheme = "mystic-indigo",
  selectedThemeId = "mmorpg"
}: LovableCompanionProps) {
  const [mood, setMood] = useState<"happy" | "thinking" | "excited" | "inspired" | "sleepy">("happy");
  const [bubbleText, setBubbleText] = useState<string>("");
  const [hearts, setHearts] = useState<{ id: number; left: number }[]>([]);

  // Companion expressions based on state
  const expressionEmojis = {
    happy: "（＾▽＾）✨",
    thinking: "（・⊝・）?💭",
    excited: "٩(◕‿◕)۶ 🔥",
    inspired: "(* 💖 ▽ 💖 *) ✦",
    sleepy: "(-ω-`_) Zzz"
  };

  const expressionAvatar = {
    happy: "🌸",
    thinking: "🧐",
    excited: "✨",
    inspired: "🚀",
    sleepy: "☕"
  };

  // Generate encouraging bubbles based on app events
  useEffect(() => {
    if (isLoading) {
      setMood("thinking");
      setBubbleText(
        lang === "English"
          ? "Ooo! I sense the quantum literary patterns aligning! Gemini is sketching some master strokes. Hold tight!"
          : "ओह! मैं साहित्यिक तरंगों को महसूस कर रहा हूँ! जेमिनी जादू बिखेर रहा है। बस कुछ ही क्षण!"
      );
      return;
    }

    if (totalWordsWritten > 1000) {
      setMood("excited");
      setBubbleText(
        lang === "English"
          ? `Incredible! We have crossed ${totalWordsWritten} words! We are literally building a bestseller book! Keep writing! 🔥`
          : `अद्भुत! हमने ${totalWordsWritten} शब्दों को पार कर लिया है! हम एक उत्कृष्ट कृति लिख रहे हैं! 🔥`
      );
      return;
    }

    switch (activeStep) {
      case 0:
        setMood("happy");
        setBubbleText(
          lang === "English"
            ? "Hello there, human partner! I'm Aki-kun, your AI Manga companion! 🌸 Let's draft a masterpiece. Try a preset below or type a wild dream!"
            : "नमस्ते, मानव साथी! मैं अकी-कुन हूँ, आपका मंगा साथी! 🌸 आइए मिलकर एक नया ब्रह्मांड रचें। नीचे दिए बीजों को चुनें या अपना विचार लिखें!"
        );
        break;
      case 1:
        setMood("inspired");
        setBubbleText(
          lang === "English"
            ? "Look at these storylines! Each is full of Naoki Urasawa suspense and Eiichiro Oda grandeur. Which one feels magical to you?"
            : "इन अद्भुत कहानी ढांचों को देखिये! प्रत्येक में उरासावा का रहस्य और ओडा की भव्यता भरी है। आपकी आत्मा किस ओर खिंच रही है?"
        );
        break;
      case 2:
        setMood("excited");
        setBubbleText(
          lang === "English"
            ? "We have generated the World Dossier & Cast! 📂 Click that 'Synthesize 5 Master Beats' button under Storyboard Arcs for an absolute cinematic experience!"
            : "दुनिया का नक्शा और पात्र तैयार हैं! 📂 मंगा जैसी मास्टरक्लास बीट्स के लिए '5 मास्टर बीट्स' पर क्लिक करें!"
        );
        break;
      case 3:
        setMood("happy");
        setBubbleText(
          lang === "English"
            ? "The Writing Room! 🖋️ Custom guide me on how the scene unfolds, or click 'Write Chapter' to let the words flow onto the parchment!"
            : "लेखन कक्ष! 🖋️ आप जो भी अध्यायों में निर्देशित करना चाहें यहाँ लिख सकते हैं, जेमिनी उसे स्वर्णिम शब्दों में ढाल देगा!"
        );
        break;
      default:
        setMood("happy");
        setBubbleText(
          lang === "English"
            ? "I am always here beside you, rooting for your creative fire! Let's forge legends together!"
            : "मैं हमेशा आपके साथ हूँ, आपकी रचनात्मकता को सलाम! आइये मिलकर इतिहास लिखते हैं!"
        );
    }
  }, [activeStep, isLoading, lang, totalWordsWritten]);

  // Trigger reactive cute feedback to workspace theme switching
  useEffect(() => {
    if (!activeTheme) return;
    if (activeTheme === "sakura-blossom") {
      setMood("inspired");
      setBubbleText(
        lang === "English"
          ? "🌸 Sakura Blossom active! Absolute beauty! Time to draft a warm, heartfelt masterpiece of feelings!"
          : "🌸 चेरी ब्लॉसम थीम सक्रिय! प्राकृतिक सौंदर्य! अब कोमल भावनाओं और प्रेम से युक्त अध्याय लिखने का समय है!"
      );
    } else if (activeTheme === "cyber-ocean") {
      setMood("excited");
      setBubbleText(
        lang === "English"
          ? "🧪 Cyber Ocean gears activated! High-voltage dual cores connected. Let's draft a sci-fi thriller!"
          : "🧪 साइबर ओशन गियर्स सक्रिय! सुपर कंप्यूटर न्यूरॉन्स से लैस! चलिए कुछ रोमांचकारी डार्क साइंस फिक्शन लिखते हैं!"
      );
    } else {
      setMood("happy");
      setBubbleText(
        lang === "English"
          ? "🌌 Mystic Indigo space cozy mode! Warm space sparkles activated. Let's compose cozy chronicles!"
          : "🌌 रहस्यमयी लैवेंडर मोड सक्रिय! ब्रह्मांडीय तरंगें स्थिर! आइये मधुर कथाओं की रचना आरम्भ करें!"
      );
    }
  }, [activeTheme, lang]);

  // Trigger reactive cute feedback when selected anime trope folder changes
  useEffect(() => {
    if (activeStep !== 0) return;
    switch (selectedThemeId) {
      case "mmorpg":
        setMood("excited");
        setBubbleText(
          lang === "English"
            ? "🎮 MMORPG Mode! Infinite dungeons, stat boards, and glitching healing codes! Let's hack some magic!"
            : "🎮 MMORPG गेम मोड! जादुई डंगऑन, गेम स्टैट्स और जादुई हीलिंग प्रणाली! चलिए अद्भुत गेमिंग दुनिया रचें!"
        );
        break;
      case "reincarnation":
        setMood("inspired");
        setBubbleText(
          lang === "English"
            ? "🔄 Reincarnation active! Reborn as a glowing slime with supreme devouring stats. Time to evolve!"
            : "🔄 पुनर्जन्म मोड सक्रिय! एक नन्हे स्लाइम के रूप में पुनर्जन्म पर रहस्यमयी कोडिंग क्षमता! कमाल है!"
        );
        break;
      case "villainess":
        setMood("happy");
        setBubbleText(
          lang === "English"
            ? "👸 Villainess tea shop path! Say no to imperial assassinations, say yes to warm chamomile brew!"
            : "👸 विलेन राजकुमारी मोड! महली षड्यंत्रों को खारिज कर चाय की दुकान खोलना बेहद सुरुचिपूर्ण और शांत विकल्प है!"
        );
        break;
      case "cultivation":
        setMood("inspired");
        setBubbleText(
          lang === "English"
            ? "⚔️ Deep Qi refining! Ancient broken jade pot will purify the demonic toxicity. Master standard Dao paths!"
            : "⚔️ गहरी आध्यात्मिक साधना! प्राचीन मिट्टी का वर्तन संसार की नकारात्मक ऊर्जा को दिव्य अमृत में बदल देगा!"
        );
        break;
      case "magic_academy":
        setMood("thinking");
        setBubbleText(
          lang === "English"
            ? "🏫 Solaria Academy secrets! Decipher the forbidden curse-markings written on professor homework keys!"
            : "🏫 सोलेरिया जादू विद्यालय! गुरुओं की डायरियों पर लिखे छिपे हुए काले जादू के मंत्रों को ढूंढें!"
        );
        break;
      case "cyberpunk":
        setMood("excited");
        setBubbleText(
          lang === "English"
            ? "🦾 Neon Cyber Resonance Noir! Transhuman mechanical lenses reading chrome touch data in neon rain."
            : "🦾 भविष्य की नियॉन दुनिया! धातु और साइबरनेटिक आंखों से अतीत की डिजिटल यादों को पढ़ना। कमाल का न्वार विचार!"
        );
        break;
    }
  }, [selectedThemeId, activeStep, lang]);

  const triggerHeartShower = () => {
    setMood("inspired");
    const id = Date.now();
    const left = Math.floor(Math.random() * 80) + 10;
    setHearts((prev) => [...prev, { id, left }]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== id));
    }, 1500);

    const sweetDialoguesEn = [
      "Aww, thank you for the love! My virtual heart is beating at 3000 Hz! 💖",
      "Yay! Let's conquer the literary world together!",
      "I believe in your storytelling fire! Never forget that!",
      "Writing is hard, but with you, every line is a glorious adventure!",
      "Coffee power unlocked! Let's write another page! ☕"
    ];

    const sweetDialoguesHi = [
      "अरे वाह, दुलार के लिए धन्यवाद! मेरा वर्चुअल हृदय खिल उठा है! 💖",
      "ये हुई न बात! हम मिलकर इतिहास रचेंगे!",
      "मुझे आपकी रचनाधर्मिता पर अटूट विश्वास है!",
      "लिखना कठिन है, पर आपके साथ हर पंक्ति एक सुहाना सफर है!",
      "आइये, एक और नया अध्याय रचें! ☕"
    ];

    const pool = lang === "English" ? sweetDialoguesEn : sweetDialoguesHi;
    const randomMsg = pool[Math.floor(Math.random() * pool.length)];
    setBubbleText(randomMsg);
  };

  const offerInspirationSpark = () => {
    setMood("excited");
    const sparksEn = [
      "A secondary companion reveals a secret tattoo matching the ancient world maps.",
      "A heavy silence blankets the scene as raindrops tap gently on key blueprints.",
      "The main rival suddenly shows absolute empathy, sharing their tragic family bread crust.",
      "A hidden cipher within a clock tower begins ticking in reverse. Time is slipping away!",
      "The protagonist discovers they must hold a double life as a simple baker while fighting lords."
    ];

    const sparksHi = [
      "एक सहायक साथी के शरीर पर एक गुप्त टैटू मिलता है जो प्राचीन दुनिया के नक्शे से मेल खाता है।",
      "दृश्य में एक भारी सन्नाटा छा जाता है, और बारिश की बूंदें मुख्य नक्शा फ़ाइलों पर गिरने लगती हैं।",
      "मुख्य प्रतिद्वंद्वी अचानक अपनी संवेदनशील भावनाएं दिखाता है, अपनी दुखद कहानी साझा करता है।",
      "एक घंटाघर की घड़ी अचानक उल्टी दिशा में टिक-टिक करने लगती है। समय फिसल रहा है!",
      "मुख्य पात्र को पता चलता है कि उसे एक साधारण बेकर बनकर गुप्त रूप से जासूसी करनी होगी।"
    ];

    const pool = lang === "English" ? sparksEn : sparksHi;
    const item = pool[Math.floor(Math.random() * pool.length)];
    onGiveInspiration(item);

    setBubbleText(
      lang === "English"
        ? `Here's a sparks guidance snippet! " ${item} " Want to try appending this to your premises or chapter guides? ✨`
        : `यहाँ एक नया कहानी मोड़ है! " ${item} " क्या आप इसे अपने अगले अध्याय के संकेत में जोड़ना चाहेंगे? ✨`
    );
  };

  return (
    <div className={`bg-[#090e21] border border-pink-500/10 hover:border-pink-500/25 rounded-2xl p-4 shadow-sm flex flex-col gap-3 relative overflow-hidden transition-all duration-300 bg-gradient-to-br from-[#090e21] via-[#0d0716] to-[#040810] ${className}`}>
      
      {/* Visual background ambient glow */}
      <span className="absolute -top-12 -right-12 w-24 h-24 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />
      <span className="absolute -bottom-12 -left-12 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

      {/* Heart shower animations */}
      {hearts.map((h) => (
        <span
          key={h.id}
          className="absolute text-pink-400 text-lg animate-bounce pointer-events-none"
          style={{
            left: `${h.left}%`,
            bottom: "20px",
            animation: "fadeOutUp 1.5s ease-in-out forwards"
          }}
        >
          ❤️
        </span>
      ))}

      {/* Aki companion header banner */}
      <div className="flex items-center gap-3.5 relative">
        <div className="relative shrink-0">
          <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-pink-500 via-indigo-500 to-cyan-400 p-0.5 shadow-md flex items-center justify-center animate-pulse">
            <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center text-xl overflow-hidden">
              {expressionAvatar[mood]}
            </div>
          </div>
          <span className="absolute -bottom-1 -right-1 bg-emerald-500 border border-slate-950 w-3 h-3 rounded-full" />
        </div>

        <div className="text-left">
          <div className="flex items-center gap-1.5">
            <h4 className="text-xs font-bold text-white tracking-wide">
              {lang === "English" ? "Aki-kun (Manga Companion)" : "अकी-कुन (मंगा मित्र)"}
            </h4>
            <span className="text-[9px] bg-pink-500/20 text-pink-400 border border-pink-500/20 px-1 py-0.2 rounded font-mono">
              AI Muse
            </span>
          </div>
          <p className="text-[10px] text-pink-400/80 font-mono">
            {expressionEmojis[mood]}
          </p>
        </div>
      </div>

      {/* Speech bubbles dialogue block */}
      <div className="bg-slate-950/80 border border-pink-500/10 p-3 rounded-xl relative text-left">
        <span className="absolute top-2.5 -left-1.5 w-3 h-3 bg-slate-505 rotate-45 border-l border-b border-pink-500/10 bg-slate-950" />
        <p className="text-[11px] text-slate-200 leading-relaxed relative z-10 font-sans">
          {bubbleText}
        </p>
      </div>

      {/* Interactive controls */}
      <div className="flex items-center gap-2 mt-1 shrink-0 z-10 w-full">
        <button
          onClick={triggerHeartShower}
          className="flex-1 bg-pink-950/45 hover:bg-pink-900/40 border border-pink-500/30 hover:border-pink-500 text-pink-200 text-[10px] font-bold py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
        >
          <Heart size={11} className="fill-pink-400/20 text-pink-400" />
          <span>{lang === "English" ? "Give Love" : "दुलार दें"}</span>
        </button>

        <button
          onClick={offerInspirationSpark}
          className="flex-1 bg-indigo-950/45 hover:bg-indigo-900/40 border border-indigo-505/30 hover:border-indigo-400 text-indigo-200 text-[10px] font-bold py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
        >
          <Sparkles size={11} className="text-indigo-400 animate-spin" />
          <span>{lang === "English" ? "Spark Twist" : "प्लॉट मोड़ें"}</span>
        </button>
      </div>

      {/* Global CSS Inject for fadeOutUp animation */}
      <style>{`
        @keyframes fadeOutUp {
          0% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateY(-40px) scale(0.8);
          }
        }
      `}</style>

    </div>
  );
}
