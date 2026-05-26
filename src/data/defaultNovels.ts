import { Novel, StoryGenre, StoryTone } from "../types";

export const INITIAL_NOVELS: Novel[] = [
  {
    id: "nebula-crucible",
    title: "The Nebula Crucible",
    genre: StoryGenre.SCI_FI,
    tone: StoryTone.SUSPENSEFUL,
    synopsis: "In the expanding silence of the Orion Void, a rogue scavenger crew unearths an ancient starfarer's engine. When activated, it doesn't navigate space—it rearranges gravity itself, drawing the attention of rival star empires.",
    theme: "The dangerous cost of cosmic breakthroughs and family bonds in a declining empire.",
    world_type: "The Orion Void: A derelict galactic rim populated by scavengers and military holdouts.",
    power_system: "Singularity Drives: Gravitational distortion field tech capable of folding spatial distance.",
    romance_level: "Subtle / Slow-Burn Academic Rivalry",
    psychological_depth: "Traumatic survival stakes & synthetic consciousness angst",
    ending_type: "Open-Ended Escape into uncharted dimensions",
    arc_style: "Space Chase / High Tension Escapade",
    writing_mode: "Epic Hollywood Space Opera",
    language: "English",
    wordCount: 1840,
    targetWordCount: 50000,
    lastEdited: "2026-05-24T03:15:00Z",
    coverSeed: "scifi_nebula_engine",
    characters: [
      {
        id: "aria-vance",
        name: "Aria Vance",
        role: "protagonist",
        description: "A pragmatic mechanical scavenger whose wits are faster than her ship's shields. Former pilot for the central academies, she dropped out to find her missing brother.",
        personality: "Resolute, slightly pessimistic, fiercely loyal under a cynical exterior.",
        backstory: "Abandoned her pilot commission in the central sovereign space after they classified her brother's orbital collapse incident.",
        relationship: "Captain of the Pelican V",
        visual_image_url: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=300&q=80",
        tags: ["Scavenger", "Aria", "Pilot"]
      },
      {
        id: "kaelen-vex",
        name: "Commander Vex",
        role: "villain",
        description: "A high-ranking Sovereign officer with sharp silver cybernetics. Ruthless, patient, and desperate to acquire gravity tech to save his star system from collapsing.",
        personality: "Calculated, cold, driven by utilitarian survival of his caste.",
        backstory: "A combat elite who lost his squad to an unstable black hole sector. Now obsessed with controlling gravity vectors.",
        relationship: "Nemesis, former academy instructor",
        tags: ["Sovereign", "Vex", "Commander"]
      },
      {
        id: "milo",
        name: "Milo",
        role: "side_character",
        description: "A brilliant, anxiety-ridden synthetic intelligence specialist who handles system-overrides. Secretly fears what the singularity core is capable of.",
        personality: "Neurotic, highly verbal, hyper-reactive to sudden hull stress.",
        backstory: "A runaway bio-engineered engineer who was rescued from trash-grates by Aria.",
        relationship: "Aria's mechanical surrogate brother",
        tags: ["Synthetic", "Milo", "Hacker"]
      }
    ],
    lore: [
      {
        id: "singularity-drive",
        title: "Singularity Drive",
        category: "rules_of_universe",
        description: "An ancient dark metal sphere that does not reflect artificial light. When powered, it emits grav-pulses that fold space-time, warping nearby electronic communications.",
        tags: ["Drive", "Gravity", "Pulses"]
      },
      {
        id: "orion-void",
        title: "Orion Void",
        category: "kingdom",
        description: "A vast, silent expanse of space thick with star dust and progenitor orbital debris. Dead systems with unstable gravitational wells.",
        tags: ["Void", "Dust", "Progenitors"]
      },
      {
        id: "sovereign-fleet",
        title: "Sovereign Fleet",
        category: "faction",
        description: "An isolated armada governed by a strict military tribunal. Their home worlds suffer from gravitational collapsing due to a dying sun.",
        tags: ["Sovereign", "Armada", "Fleet"]
      }
    ],
    chapters: [
      {
        id: "chapter-1",
        order: 1,
        title: "The Core of the Crucible",
        content: "The light inside the primary hold was the color of a bruised plum. Aria Vance squeezed her knuckles beneath her heavy magnetic gloves, grease-stained and warm from the ship's reactor exhaust. 'We have three minutes,' she muttered into the comm channel.\n\nAt the center of the bay sat the sphere—silent, ribbed with dark cobalt lines that didn't reflect the workspace lamps. Milo was balanced on a hovering gantry above it, his lenses ticking as they zoomed in. 'The grav-sensor is redlining, Aria. It isn't dead. It's sleeping.'\n\n'Then wake it gently,' Aria said, keeping one eye on the rear scope dashboard. Across the coordinate plane, three crimson spikes were burning through the shielding of the Orion Void. Vex had found them.",
        wordCount: 1220,
        isCompleted: true,
        plot_points: ["Aria uncovers the Sphere in Orion Void", "Milo analyzes unstable gravity waves", "Sovereign trackers isolate their location"],
        timeline_events: ["03:00 - Uncovering the device", "03:12 - Gravity spike detected", "03:15 - Fleet alarms sounds"]
      },
      {
        id: "chapter-2",
        order: 2,
        title: "Sub-Space Blockade",
        content: "A low hum reverberated through Aria's boots, vibrating up her spine with a slow, grinding rhythm. It was a secondary grav-pulse, heavier than the first. It rattled her display panel, scattering tiny gold status vectors across the terminal.\n\n'Shields are down sixty percent,' Milo sputtered, sliding down the gantry ladder with reckless speed. 'The Sovereign capital ship has pulled alongside. Aria, they are casting a spatial net. We can't jump.'\n\nShe looked back at the sphere. For the first time, a pulse of cold, sapphire light surged along its cobalt ribbing. Space-time seemed to stretch for a brief microsecond, making the hold look twice as long as it actually was. Aria caught her breath. 'It's not sleeping anymore.'",
        wordCount: 620,
        isCompleted: false,
        plot_points: ["Sovereign Fleet deploys intercept nets", "Singularity Drive charges dynamically", "Aria prepares for raw space jump"]
      }
    ],
    arcs: [
      { id: "beat-1", title: "Discovery in the Orion Void", description: "The salvage crew unearths the sphere inside a dead star vessel.", tension: 25, offsetPercent: 12, goal: "Secure the drive before decay cascades", emotional_progression: "Awe turning into immediate dread" },
      { id: "beat-2", title: "Sovereign Blockade", description: "Vex's dreadnought forces intercept Aria, blockading their exit sub-lane.", tension: 50, offsetPercent: 32, goal: "Keep Vex negotiating to buy calibration time", emotional_progression: "Claustrophobic anxiety" },
      { id: "beat-3", title: "Singularity Pulse", description: "The Core self-activates, folding space, tearing through Vex's interceptors.", tension: 78, offsetPercent: 55, goal: "Survive the immense gravity shear inside Pelican V", emotional_progression: "Shattered status quo, absolute fear" },
      { id: "beat-4", title: "Aria's Capture Flight", description: "To escape, Aria must manually redirect the gravity well directly inside the ship.", tension: 93, offsetPercent: 78, goal: "Anchor the core power output to the engines", emotional_progression: "Adrenaline-fueled triumph" },
      { id: "beat-5", title: "Jump to Hyperslip", description: "The ship slips through a gravity slipstream, leaving the fleet behind in orbit.", tension: 45, offsetPercent: 94, goal: "Calibrate systems in unknown dark sectors", emotional_progression: "Vigilant Exhaustion" }
    ]
  },
  {
    id: "citadel-shadows",
    title: "Shadows of the Citadel",
    genre: StoryGenre.FANTASY,
    tone: StoryTone.DARK,
    synopsis: "In a medieval metropolis where shadows can be forged into legal currencies, an elite thief discovers a government conspiracy to mint a shadow so dense it could plunge the entire kingdom into unending twilight.",
    theme: "The commodification of light and human spirits, under strict city-state laws.",
    world_type: "Lorne: A gothic, vertical sovereign metropolis where light is sunlight-taxed and dark is mined.",
    power_system: "Umbra-Forging: Slicing memory states from physical shadows to forge solid carbon currencies.",
    romance_level: "None",
    psychological_depth: "Deep exploration of trauma, social decay, and sacrifice",
    ending_type: "Bittersweet Rebellion success with moral compromises",
    arc_style: "Heist plot pacing",
    writing_mode: "Atmospheric Grimdark Light Novel",
    language: "English",
    wordCount: 880,
    targetWordCount: 80000,
    lastEdited: "2026-05-23T20:45:00Z",
    coverSeed: "fantasy_shadow_coin",
    characters: [
      {
        id: "garrick",
        name: "Garrick",
        role: "protagonist",
        description: "A veteran shadow-smith and thief with scars up his forearms from cold-shadow forge burns. Speaks in quiet, deliberate sentences.",
        personality: "Stoic, protective, morally gray, carrying silent guilt.",
        backstory: "Accidentally forge-forged his own sister's memory out of panic when she was captured. Ever since, he has aimed to dismantle the shadow vaults.",
        relationship: "Master Thief",
        tags: ["Garrick", "Thief", "Shadows"]
      }
    ],
    lore: [
      {
        id: "umbra-currency",
        title: "Umbra Coinage",
        category: "lore",
        description: "Coins minted by slicing physical shadows off convicts. They carry an ambient chill and dissolve if left in high noon sunlight for too long.",
        tags: ["Coin", "Umbra", "Currency"]
      }
    ],
    chapters: [
      {
        id: "chapter-1",
        order: 1,
        title: "The Cold Slice",
        content: "Garrick blew on his fingertips. The forge was cold, but the shadow resting on the iron anvil was colder. It lay there like a pool of spilled ink, writhing slightly at the edges where the candle-flame caught it. 'A slice of this size will purchase three guards,' Garrick whispered to his apprentice. 'Or it will freeze your hands down to the marrow.'",
        wordCount: 880,
        isCompleted: true,
        plot_points: ["Anvil forge cooling", "First slicing of high shadow", "Briefing the apprentice on vault infiltration"],
        timeline_events: ["12:00 PM - Shadow harvest", "11:59 PM - Furnace lighting"]
      }
    ],
    arcs: [
      { id: "beat-1", title: "The Theft of High Vaults", description: "Garrick sneaks into the grand shadow treasury.", tension: 35, offsetPercent: 15, goal: "Infiltrate high vault 4", emotional_progression: "Quiet focus" },
      { id: "beat-2", title: "The Sovereign Forge", description: "Discovers the deep underground furnace where convicts' spirits are warped.", tension: 65, offsetPercent: 45, goal: "Witness the core creation machines", emotional_progression: "Horrified awakening" },
      { id: "beat-3", title: "The Great Inversion", description: "The sky darkens mid-day as shadows are channeled uphill.", tension: 95, offsetPercent: 80, goal: "Sabotage the main siphon line", emotional_progression: "Frantic active survival" }
    ]
  }
];
