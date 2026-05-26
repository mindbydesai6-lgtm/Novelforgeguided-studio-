export interface ThemeTemplate {
  id: string;
  emoji: string;
  folderColor: string;
  nameEn: string;
  nameHi: string;
  genreEn: string;
  genreHi: string;
  taglineEn: string;
  taglineHi: string;
  ideaEn: string;
  ideaHi: string;
  descEn: string;
  descHi: string;
}

export interface MangaPanel {
  id: string;
  panelNum: number;
  layout: "wide" | "closeUp" | "splash" | "twoGrid" | "actionFocus";
  illustrationPrompt: string;
  charName: string;
  dialogueEn: string;
  dialogueHi: string;
  onomatopoeia: string;
  soundColor: string;
  backgroundGradient: string;
  sketchStatus: "none" | "rendering" | "completed";
  renderedImage?: string;
}

export const THEME_TEMPLATES: ThemeTemplate[] = [
  {
    id: "mmorpg",
    emoji: "🎮",
    folderColor: "from-sky-500/10 via-sky-950/5 to-slate-950 border-sky-950/40 text-sky-400",
    nameEn: "MMORPG Gamer Reality",
    nameHi: "MMORPG गेम रियलिटी",
    genreEn: "Tech Game / LitRPG",
    genreHi: "साइंटिफिक लिट-आरपीजी गेम",
    taglineEn: "Soulbound login, rule-breaking NPCs, and hidden stats.",
    taglineHi: "अनंत गेम लॉग इन, शाश्वत नियम और छिपे हुए जादुई आँकड़े।",
    ideaEn: "In the ultimate VRMMO Elysium, a game glitch locks 10 million players' souls inside. Instead of fighting monsters, a low-level NPC healer begins to remember previous patch files and starts secretly warning rookie players about an upcoming world deletion update.",
    ideaHi: "एक विशाल वर्चुअल रियलिटी गेम 'एलीसियम' में एक प्रणाली खराबी के कारण लाखों खिलाड़ियों की आत्माएं गेम के अंदर बंध जाती हैं। लेकिन एक साधारण एनपीसी हीलर, पुराने अपडेट्स की भूल-भुलैया को याद रखने लगता है और नवजात खिलाड़ियों को गुप्त संदेश भेजकर सचेत करना शुरू करता है।",
    descEn: "Stuck in a virtual gaming universe where game parameters govern life, death, and levels. Ideal for heavy stat logs, screen windows, and system glitches.",
    descHi: "एक ऐसी आभासी खेल की दुनिया में जीवन की रचना जहाँ जीवन-मृत्यु, एचपी और लेवल ही सब कुछ हैं। गेमिंग की दुनिया के नियमों का गंभीर ताना-बाना।"
  },
  {
    id: "reincarnation",
    emoji: "🔄",
    folderColor: "from-pink-500/10 via-pink-950/5 to-slate-950 border-pink-950/40 text-pink-400",
    nameEn: "Reincarnation & Divine Isekai",
    nameHi: "पुनर्जन्म और परलोक (Isekai)",
    genreEn: "Tragic Fantasy / Isekai",
    genreHi: "अद्भुत पुनर्जन्म / जादुई फंतासी",
    taglineEn: "Reborn as a weak beast or monster, defying cosmic laws.",
    taglineHi: "एक तुच्छ जीव या राक्षस के रूप में पुनर्जन्म, अद्भुत शक्तियों की प्राप्ति।",
    ideaEn: "I was reincarnated as a tiny green glowing slime inside a dark high-level dungeon. However, I retain my memory as a master human coder, allowing me to rewrite the spell programming protocols of any beast I devour, quietly building an army to challenge the grand sky god.",
    ideaHi: "मेरा पुनर्जन्म एक अत्यंत भयानक कालकोठरी (डंगऑन) में एक छोटे चमकते हरे स्लाइम के रूप में हुआ है। लेकिन मानवीय यादों के कारण मैं अन्य प्राणियों की जादुई शक्तियों की प्रोग्रामिंग को पुनः लिख सकता हूँ, और चुपचाप एक विशाल गुप्त सेना का निर्माण कर रहा हूँ।",
    descEn: "A mortal dies in our world and awakens as a low-level creature or marginalized side character. Ideal for fast progression, evolution skills, and world mastery.",
    descHi: "संसार के चक्र में मृत्यु के पश्चात एक नई जादुई दुनिया में जन्म, जहाँ शुरू में कमजोर जीव बाद में ईश्वर को चुनौती देने जैसी असीम शक्तियां प्राप्त करता है।"
  },
  {
    id: "villainess",
    emoji: "👸",
    folderColor: "from-rose-500/10 via-rose-955/5 to-slate-955 border-rose-950/40 text-rose-400",
    nameEn: "Otome Villainess Redo",
    nameHi: "खलनायिका (Villainess) का बदला",
    genreEn: "Romantic Intrigue / Otome",
    genreHi: "महल और शाही नाटक / बदला व रोमांस",
    taglineEn: "Break the death flag, reject the crown, build a tea-shop.",
    taglineHi: "मृत्यु के योग से बचना, साम्राज्य के प्रस्तावों को त्यागना व नई शुरुआत।",
    ideaEn: "Reincarnated into the world of a fantasy romance novel as the cold, tragic step-sister doomed to execute. Refusing to play along with the story's script, she abandons her family, relocates to the quietest border outpost, and opens an aromatic tea shop—only to find that her first regular customer is the retired dark general.",
    ideaHi: "एक कल्पित शाही प्रेम उपन्यास में एक अभिशप्त घमंडी सौतेली बहन के रूप में पुनर्जन्म जिसकी अंततः मृत्यु निश्चित है। कहानी के अंत को बदलने के लिए वह अपनी धन-दौलत को छोड़कर दूर सीमा पर चाय की शांत दुकान खोलती है—जहाँ एक पूर्व सेनापति ग्राहक बनकर आता है।",
    descEn: "Overthrowing destiny and the strict death predictions written into a romance simulation script. Great for tea shops, royalty drama, and slow romance.",
    descHi: "प्रेम कहानी के पुराने इतिहास को बदलकर अपनी नई किस्मत स्वयं लिखना। महलों के भीतर की साज़िशों और एक संजीदा प्रेम कहानी का ताना-बाना।"
  },
  {
    id: "cultivation",
    emoji: "⚔️",
    folderColor: "from-amber-500/10 via-amber-955/5 to-slate-955 border-amber-950/40 text-amber-400",
    nameEn: "Ancient Xianxia Cultivation",
    nameHi: "प्राचीन पूर्वी साधना (Wuxia / Xianxia)",
    genreEn: "Eastern Cultivation / Martial Arts",
    genreHi: "साधना, मार्शल आर्ट्स और दिव्य शस्त्र",
    taglineEn: "Purifying contaminated Qi, broken jades, ascending levels.",
    taglineHi: "अध्यात्म की दूषित ऊर्जा (Qi) को शुद्ध करना, प्राचीन अध्यात्म का प्रकाश।",
    ideaEn: "A discarded outer disciple with damaged spiritual veins discovers a broken jade herbal pot. The pot doesn't generate pills—it purifies the corrupted demonic Qi of the environment into pristine starlight water. Armed with this infinite purity, they begin climbing the strict celestial levels of an uncaring world.",
    ideaHi: "एक उपेक्षित अनाथ शिष्य जिसके आध्यात्मिक अंग क्षतिग्रस्त हैं, उसे एक प्राचीन मिट्टी का वर्तन मिलता है जो संसार की विषाक्त नकारात्मक ऊर्जा को परम दिव्य औषधीय अमृत में बदल सकता है। अपनी शांत साधना से वह ब्रह्मांडीय शिखरों की ओर बढ़ता है।",
    descEn: "Traditional Chinese/Eastern fantasy themes featuring martial Dao, elixir refining, strict sects, qi breathing, and cosmic ascension.",
    descHi: "पूर्वी पौराणिक कथाओं और अध्यात्म साधना पर आधारित कहानी, जहाँ योगाग्नि, ध्यान, और खगोलीय अस्त्रों का रोमांचकारी खेल देखने को मिलता है।"
  },
  {
    id: "magic_academy",
    emoji: "🏫",
    folderColor: "from-[#a855f7]/10 via-[#a855f7]/5 to-slate-950 border-[#a855f7]/30 text-[#c084fc]",
    nameEn: "Arcane Magic Academy",
    nameHi: "जादुई विद्यापीठ और रहस्य",
    genreEn: "School Mystery / Spellcraft",
    genreHi: "विद्यापीठ के रहस्य और गुप्त कल्प",
    taglineEn: "Forbidden seal-carvings, janitor eyes, school-hour suspense.",
    taglineHi: "अकादमी के तहखानों के गुप्त रहस्य, साधारण रसोइया और प्राचीन मंत्र।",
    ideaEn: "In the royal magical academy of Solaria, an ordinary student assistant who cleans spell towers possesses unique vision. He can see spell ink bleed sideways—revealing dark, dangerous curse messages written by high-society professors hidden in ordinary homework logs.",
    ideaHi: "एक महान शाही जादू अकादमी 'सोलारिया' के पुस्तकालय का एक साधारण सेवक जिसके पास अदृश्य स्याही देखने की विशेष आंखें हैं। वह पाता है कि अकादमी के बड़े-बड़े प्रोफेसर्स ने छात्रों की कॉपियों में गुप्त काले जादू के विनाशकारी मंत्र छुपाए हैं।",
    descEn: "Mysterious spells, competitive spell battles, elite peer structures, and underground libraries. Great for student dynamic bonds and forensics.",
    descHi: "विशाल हवेलीनुमा जादुई स्कूल, जादुई मुकाबले, प्रतिबंधित अलमारियां और हॉगवर्ट्स जैसा रोमांचक माहौल जहाँ सामान्य छात्र असाधारण काम करते हैं।"
  },
  {
    id: "cyberpunk",
    emoji: "🦾",
    folderColor: "from-teal-500/10 via-teal-950/5 to-slate-950 border-teal-950/40 text-teal-400",
    nameEn: "Neon Cyberpunk Noir",
    nameHi: "नियॉन साइबरपंक डिटेक्टिव",
    genreEn: "Sci-Fi Noir / Transhumanism",
    genreHi: "नियॉन न्वार / भविष्यवादी विज्ञान",
    taglineEn: "Holographic rain, chrome cybernetics, and digital ghosts.",
    taglineHi: "कांच की बारिश, डिजिटल आत्माएं और कृत्रिम बुद्धिमत्ता का साम्राज्य।",
    ideaEn: "A rain-drenched cyberpunk megalopolis. A blind private detective gets artificial ocular implants that cannot register light, but can read the cached digital memory data left behind by the departed in the chrome items they touched just before disappearing.",
    ideaHi: "एक वर्षा-ग्रस्त साइबरपंक महानगर। एक अंधे डिटेक्टिव को ऐसी कृत्रिम इलेक्ट्रॉनिक आंखें मिलती हैं जो रोशनी तो नहीं देख सकतीं, लेकिन किसी मृत व्यक्ति द्वारा स्पर्श की गई धातुओं पर संग्रहीत उसके जीवन की अंतिम दस सेकंड की यादों को डिजिटल रूप से देख सकती हैं।",
    descEn: "High-tech, low-life aesthetic with rain-slicked neon avenues, cybernetic modifications, and deep philosophical questions of what it means to be human.",
    descHi: "चमकती नियॉन लाइटों से जगमगाता भविष्य का शहर, साइबरनेटिक अंग, सर्वव्यापी एआई का शासन और इंसानी वजूद के रहस्य की खोज।"
  }
];

export const LOCALIZATION = {
  English: {
    appTitle: "NovelForge Guided Studio",
    appSubtitle: "Step-by-step master storyboard builder & immersive human-grade novel writer.",
    statusActive: "Gemini Sync: Active",
    statusDemo: "Pristine Local Simulation Mode",
    activeStories: "Saved Manuscripts",
    languagePref: "App UI & Writing Language / भाषा विकल्प:",
    customIdeaHint: "Type your story premise in English, Hindi, or Hinglish!",
    suggestTitle: "Need a seed spark? Click to capture a premise:",
    seed1: "An ancient watchmaker who can rewind three seconds of time, but loses a childhood memory per tick.",
    seed2: "A silent deep-space colony ship orbiting a frozen star where physical time has stopped, but crew shadows still walk.",
    seed3: "Two childhood sweethearts separated by partition borders in 1947 communicating through marigold lamps on a river.",
    seed4: "A blind detective in a cyberpunk rain city who can solve crimes by touching the emotional resonance left on glass surfaces.",
    seedWizard: "A young wizard scholar who discovers that casting spells requires trading physical senses, attempting to solve an academy murder completely blind and deaf.",
    seedSakamoto: "A massive, retired legendary assassin who now happily operates an organic local grocery store, but must silently headbutt elite assassins to protect his bargain discount sales.",
    seedMagicMuscle: "A boy born with absolutely zero magical mana in a school of high sorcerers, who hides his secret by punching fireballs and physical-lifting gravity spells with sheer, biceps-bursting brute force.",
    seedJujutsu: "A dark modern Tokyo where sorcerers battle cursed specters born of human malice. A rogue high schooler absorbs a sealed finger of an ancient demon and runs against a count-down execution.",
    ideaPlaceholder: "e.g. Write your own heart-stirring premise here...",
    genOptionsBtn: "Find Story Potentials",
    generating: "Consulting literary models...",
    step1Title: "1. The Creative Spark",
    step1Subtitle: "Where everything begins. Pen down your absolute core story premise.",
    step2Title: "2. Story Design Options",
    step2Subtitle: "Based on your core idea, select the emotional framework that appeals to you most.",
    selectConcept: "Choose this Concept Direction",
    selectedConcept: "Selected Direction",
    genBlueprintBtn: "Generate Story Outline & Dossier",
    step3Title: "3. Storyboard Assembly (Folders)",
    step3Subtitle: "Your complete structural universe is organized below into dedicated folders.",
    tabWorld: "World & Laws",
    tabCharacters: "Character Codex",
    tabArcs: "Storyboard Arcs",
    worldName: "World Name",
    worldGeography: "Geography & Realms",
    worldPower: "Magic System & Physics Laws",
    worldAtmosphere: "Atmosphere & Tone",
    charRole: "Role Description",
    charPersonality: "Personality Profile",
    charBackstory: "Character Backstory",
    arcTension: "Tension Curve",
    arcGoal: "Timeline Goal",
    arcEmotional: "Emotional Path",
    proceedChapters: "Proceed to Book Writing Room",
    step4Title: "4. Direct Chapter Writing Room",
    step4Subtitle: "Construct your chapters in immersive parchment layout with true bestselling novelist depth.",
    chaptersCountLabel: "How many chapters would you like in your compiled manuscript?",
    chPrefix: "Chapter",
    generateChapterBtn: "Write Chapter with Gemini AI",
    reGenerateBtn: "Rewrite Chapter",
    chapterPromptPlaceholder: "Give custom guidance (e.g. Write Julian's confession scene...), or leave blank for automatic flow",
    readingParchment: "Reading Room",
    writingNotice: "Penning dialogue, sensory details, and emotional arcs...",
    backBtn: "Back",
    nextBtn: "Next",
    startAgain: "Start New Manuscript",
    exportMark: "Export Manuscript (.md)",
    wordGoalReached: "Compiled Word Count",
    charsCount: "Active characters synced",
    deleteConfirmation: "Are you sure you want to delete this manuscript?",
    promptError: "Please write about your story idea first!",
    downloadAppBtn: "Download App 📲",
    downloadAppTitle: "Download & Install NovelForge Studio App",
    downloadAppSubtitle: "Install our fully offline PWA companion app or download your current book work setup as a standalone portable software!",
    downloadOption1Title: "💾 Download Standalone Portable App Reader",
    downloadOption1Desc: "Instantly packages your full novels, custom structures, character dossiers, and illustrated colorful manga storyboard frames into a single offline-executable HTML reader app file. Open and run this file completely offline anytime on any laptop or phone!",
    downloadOption2Title: "📲 Native PWA App Installation",
    downloadOption2Desc: "Install world-class NovelForge Studio directly onto your PC, Mac, Android, or iOS device as a sleek desktop app icon. Runs in a dedicated app frame with zero browser decorations.",
    downloadInstallBtn: "Natively Install Now",
    downloadCancel: "Close"
  },
  Hindi: {
    appTitle: "नवलफोर्ज निर्देशित कल्पनाकक्ष",
    appSubtitle: "बिल्कुल इंसानी लेखक की तरह गहन सोच, उतार-चढ़ाव और भावों के साथ सर्वश्रेष्ठ रचनाएँ लिखें।",
    statusActive: "जेमिनी एआई सक्रिय: सिंक्रोनाइज़्ड",
    statusDemo: "स्थानीय अनुकरण मोड (डेमो)",
    activeStories: "मेरे सहेजे गए उपन्यास",
    languagePref: "प्रणाली भाषा और सृजन भाषा / App Language:",
    customIdeaHint: "अपनी कहानी का मुख्य विचार हिंदी, अंग्रेजी या हिंग्लिश में दर्ज करें!",
    suggestTitle: "प्रेरणा चाहिए? किसी एक सुंदर कल्पित विचार पर क्लिक करें:",
    seed1: "एक प्राचीन घड़ीसाज़ जो तीन सेकंड समय पीछे घुमा सकता है, लेकिन हर घुमाव पर उसकी बचपन की एक अनमोल याद मिट जाती है।",
    seed2: "एक बर्फीले तारे की परिक्रमा करता गहरे अंतरिक्ष का लावारिस जहाज जहाँ वास्तविक समय ठहर गया है, पर चालक दल की परछाइयां जीवित हैं।",
    seed3: "1947 के भारत-विभाजन में बिछड़े दो प्रेमी जो एक पवित्र नदी में बहते गेंदे के दीपों में गुप्त नक्शे छुपाकर संदेश भेजते हैं।",
    seed4: "साइबरपंक शहर का एक अंधा जासूस जो कांच के शीशों पर छोड़े गए भावनाओं के कंपन को छूकर गुप्त अपराधों को हल करता है।",
    seedWizard: "जादू अकादमी का एक छात्र जिसे पता चलता है कि मंत्र फूंकने के लिए मानवीय अंगों का बलिदान देना पड़ता है; वह बिना सुने और देखे एक बड़े हत्याकांड की गुत्थी सुलझाने निकलता है।",
    seedSakamoto: "एक भारी-भरकम, संन्यास ले चुका पौराणिक पेशेवर हत्यारा जो अब एक साधारण किराना दुकान चलाता है, लेकिन अपने ग्राहकों और सपरिवार रक्षा के लिए बिना खून बहाए बड़े-बड़े अपराधियों को धूल चटाता है (सकमोटो कल्ट)।",
    seedMagicMuscle: "जादूगरों के एक कुलीन स्कूल में शून्य जादुई शक्ति के साथ जन्मा एक लड़का, जो केवल अपनी शारीरिक बाइसेप्स की ताकत से आग के गोलों को फुटबॉल की तरह लात मारता है (मार्शल और मसल्स स्टाइल)।",
    seedJujutsu: "आधुनिक टोक्यो जहाँ इंसानी नफरत से पैदा हुए भूत-पिशाचों से मुकाबला करने के लिए प्राचीन झाड़-फूंक और अभिशप्त शक्तियों (cursed energy) का महायुद्ध छिड़ा है (जुजुत्सु जैसे तंत्र)।",
    ideaPlaceholder: "उदा. अपने दिल की उमंग या कोई दिलचस्प कहानी का ढांचा यहाँ विस्तार से लिखें...",
    genOptionsBtn: "कहानी के विकल्प खोजें",
    generating: "साहित्यिक मॉडल्स गहरा विचार-विमर्श कर रहे हैं...",
    step1Title: "1. कहानी का कल्पित बीज",
    step1Subtitle: "जहाँ से सब शुरू होता है। अपने मन का कहानी का विचार या ढांचा लिखें।",
    step2Title: "2. सर्वश्रेष्ठ कहानी विकल्प का चयन",
    step2Subtitle: "आपके मूल विचार के आधार पर, वह विकल्प चुनें जो आपके दिल को सबसे ज्यादा लुभाए।",
    selectConcept: "इस कहानी विचार को चुनें",
    selectedConcept: "चुना हुआ सर्वश्रेष्ठ विचार",
    genBlueprintBtn: "सम्पूर्ण कहानी प्लॉट विकसित करें",
    step3Title: "3. कहानी का नक्शा और फोलियो (सेक्शन-वाइज)",
    step3Subtitle: "आपकी कहानी का संपूर्ण ताना-बाना, पात्रों की जीवनी और दुनिया के नियम अलग-अलग फ़ोल्डरों में व्यवस्थित हैं।",
    tabWorld: "दुनिया और नियम",
    tabCharacters: "पात्रों की जीवनी (Codex)",
    tabArcs: "कहानी के मुख्य मोड़",
    worldName: "दुनिया का नाम",
    worldGeography: "भौगोलिक स्थिति और क्षेत्र",
    worldPower: "शक्तियां और भौतिकी के नियम",
    worldAtmosphere: "वातावरण और स्वर",
    charRole: "पात्र की मुख्य भूमिका",
    charPersonality: "व्यक्तित्व के लक्षण",
    charBackstory: "पात्र का पुराना अतीत",
    arcTension: "तनाव का उतार-चढ़ाव स्तर",
    arcGoal: "इस काल का मुख्य ध्येय",
    arcEmotional: "भावनाओं का उतार-चढ़ाव",
    proceedChapters: "अध्यायों के सृजन की ओर बढ़ें",
    step4Title: "4. उपन्यासी अध्याय सृजन कक्ष",
    step4Subtitle: "अध्यायों की संख्या चुनें और अपनी कहानी को उत्कृष्ट मानवीय साहित्यिक शैली में जीवंत होते देखें।",
    chaptersCountLabel: "आप इस पूरे उपन्यास में कुल कितने अध्याय संकलित करना चाहते हैं?",
    chPrefix: "अध्याय",
    generateChapterBtn: "जेमिनी एआई से अध्याय लिखवाएं",
    reGenerateBtn: "अध्याय पुनः लिखें",
    chapterPromptPlaceholder: "अध्याय के लिए कोई विशेष भाव कहें (उदा. देवव्रत के पश्चाताप पर ध्यान दें...), या स्वचालित प्रवाह के लिए खाली छोड़ें",
    readingParchment: "पठन कक्ष (पर्चमेंट)",
    writingNotice: "गहन मानवीय संवेदनाओं, संवाद और बारीकियों के साथ कहानी लिखी जा रही है...",
    backBtn: "पीछे",
    nextBtn: "आगे",
    startAgain: "नई रचना शुरू करें",
    exportMark: "उपन्यास मार्कडाउन (.md) डाउनलोड करें",
    wordGoalReached: "सफल संकलित शब्द संख्या",
    charsCount: "सक्रिय पात्रों का सुचारू समन्वय",
    deleteConfirmation: "क्या आप वाकई इस रचना को हटाना चाहते हैं?",
    promptError: "कृपया पहले चरण में अपनी कहानी का आइडिया लिखें!",
    downloadAppBtn: "ऐप डाउनलोड करें 📲",
    downloadAppTitle: "नॉवेलफोर्ज स्टूडियो ऐप डाउनलोड करें",
    downloadAppSubtitle: "हमारे पूरी तरह ऑफ़लाइन PWA साथी ऐप को स्थापित करें या अपनी वर्तमान उपन्यास रचना को एक स्वतंत्र पोर्टेबल सॉफ़्टवेयर के रूप में डाउनलोड करें!",
    downloadOption1Title: "💾 पोर्टेबल ऑफलाइन रीडर ऐप डाउनलोड करें",
    downloadOption1Desc: "आपके सभी लिखित अध्यायों, कैरेक्टर फाइलों, और रंगीन मंगा चित्रों को एक एकल स्वतंत्र HTML रीडर फ़ाइल में संकलित कर देता है। आप इस फ़ाइल को पूरी तरह ऑफ़लाइन बिना इंटरनेट के किसी भी लैपटॉप या मोबाइल पर खोलकर पढ़ सकते हैं!",
    downloadOption2Title: "📲 PWA ऐप इंस्टॉल करें",
    downloadOption2Desc: "अपने लैपटॉप, पीसी, एंड्रॉइड या आईफोन पर सीधे होम स्क्रीन शॉर्टकट के रूप में एक स्वतंत्र लाइटिंग-फास्ट ऐप की तरह इंस्टॉल करें।",
    downloadInstallBtn: "अभी इंस्टॉल करें",
    downloadCancel: "बंद करें"
  }
};

export interface StoryOption {
  id: string;
  title: string;
  genre: string;
  tone: string;
  logline: string;
  theme: string;
  worldDescription: string;
}

export interface Character {
  id: string;
  name: string;
  role: string;
  description: string;
  personality: string;
  backstory: string;
  avatarUrl?: string;
  tone?: string;
  gender?: string;
}

export interface StoryArc {
  id: string;
  title: string;
  description: string;
  tension: number;
  goal: string;
  emotional_progression: string;
}

export interface LocationItem {
  id: string;
  name: string;
  description: string;
  climate: string;
  sensory: string;
  faction: string;
}

export interface TimelineEvent {
  id: string;
  year: string;
  event: string;
  figures: string;
  description: string;
}

export interface CulturalDetail {
  id: string;
  tradition: string;
  dialect: string;
  customs: string;
}

export interface ArtifactItem {
  id: string;
  name: string;
  description: string;
  significance: string;
  owner: string;
}

export interface WorldBuildingData {
  locations: LocationItem[];
  timeline: TimelineEvent[];
  culture: CulturalDetail[];
  artifacts: ArtifactItem[];
}

export interface StoryBlueprint {
  world: {
    name: string;
    geography: string;
    powerSystem: string;
    atmosphere: string;
  };
  characters: Character[];
  storyArcs: StoryArc[];
  world_building?: WorldBuildingData;
  mangaPanels?: MangaPanel[];
}

export interface GuidedManuscript {
  id: string;
  premise: string;
  selectedOption: StoryOption | null;
  blueprint: StoryBlueprint | null;
  chaptersCount: number;
  chaptersContent: { [key: number]: string };
  language: "English" | "Hindi";
  lastUpdated: string;
}
