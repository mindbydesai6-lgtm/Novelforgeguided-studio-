export enum StoryGenre {
  FANTASY = "High Fantasy",
  SCI_FI = "Science Fiction",
  THRILLER = "Techno-Thriller",
  MYSTERY = "Noir Mystery",
  ROMANCE = "Contemporary Romance",
  HISTORICAL = "Historical Drama"
}

export enum StoryTone {
  LYRICAL = "Lyrical & Immersive",
  DARK = "Dark & Gritty",
  SUSPENSEFUL = "Suspenseful & Tense",
  HUMOROUS = "Witty & Lighthearted",
  EPIC = "Epic & Grandiloquent",
  MINIMAL = "Minimalist & Direct"
}

export interface Character {
  id: string;
  name: string;
  role: string; // e.g., "protagonist", "side_character", "villain"
  description: string;
  personality?: string;  // Matches proposed SQL schema
  backstory?: string;    // Matches proposed SQL schema
  relationship?: string; // e.g. "Rival", "Love interest", "Ally", or JSONB string in schema
  visual_image_url?: string; // Matches proposed SQL schema
  tags: string[];
}

export interface LoreItem {
  id: string;
  title: string;
  category: string; // e.g. "rules_of_universe", "kingdom", "faction", "race", "lore", "history", "power_hierarchy"
  description: string;
  map_image_url?: string; // Matches proposed SQL schema
  tags: string[];
}

export interface Chapter {
  id: string;
  order: number;
  title: string;
  content: string;
  wordCount: number;
  isCompleted: boolean;
  plot_points?: string[]; // Matches proposed JSONB schema
  timeline_events?: string[]; // Matches proposed JSONB schema
}

export interface ArcBeat {
  id: string;
  title: string;
  description: string;
  tension: number; // 0 to 100
  offsetPercent: number; // Position on SVG relative X-axis
  goal?: string; // Matches proposed SQL schema
  emotional_progression?: string; // Matches proposed SQL schema
}

export interface Novel {
  id: string;
  title: string;
  synopsis: string; // story_idea in proposed schema
  genre: StoryGenre;
  theme?: string; // Matches proposed SQL schema
  world_type?: string; // Matches proposed SQL schema
  power_system?: string; // Matches proposed SQL schema
  tone: StoryTone; // story_tone in proposed schema
  romance_level?: string; // Matches proposed SQL schema
  psychological_depth?: string; // Matches proposed SQL schema
  ending_type?: string; // Matches proposed SQL schema
  arc_style?: string; // Matches proposed SQL schema
  writing_mode?: string; // Matches proposed SQL schema, e.g., "Hollywood", "Anime", "Manga"
  language?: string; // Matches proposed SQL schema, defaults to 'English'
  wordCount: number;
  targetWordCount: number;
  lastEdited: string;
  coverSeed?: string;
  cover_image_url?: string; // Matches proposed SQL schema
  characters: Character[];
  lore: LoreItem[];
  chapters: Chapter[];
  arcs: ArcBeat[];
}

export interface AIPromptLog {
  id: string;
  mode: "continue" | "rewrite" | "outline" | "brainstorm";
  promptText: string;
  resultText: string;
  timestamp: string;
  activeMemories?: {
    characters: { id: string; name: string; role: string }[];
    lore: { id: string; title: string; category: string }[];
  };
}

