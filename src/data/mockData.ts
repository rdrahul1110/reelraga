// Typed mock layer. Shapes mirror the future database tables (videos, niche_plans)
// so this file can be swapped for real queries without touching the screens.

export type Genre = "bollywood" | "indian-indie" | "sufi-ghazal" | "punjabi" | "semi-classical";
export type SubStyle =
  | "unplugged"
  | "romantic"
  | "sad"
  | "retro"
  | "mashup"
  | "classical-twist"
  | "a-cappella";
export type TimeWindow = "latest" | "7d" | "30d" | "90d";
export type Saturation = "opportunity" | "rising" | "crowded";
export type SetupType = "phone" | "mic";
/** Main instrument / backing heard in a Reel (future `video_tags`). */
export type Instrument = "guitar" | "harmonium" | "keys" | "karaoke" | "a-cappella" | "other";
export type ThumbKey =
  | "bedroom-guitar"
  | "home-studio"
  | "harmonium"
  | "window-light"
  | "rooftop"
  | "car-night"
  | "sofa-duo"
  | "punjabi-field";

export interface Video {
  id: string;
  handle: string;
  song: string;
  creator_followers: number;
  views: number;
  creator_usual_views: number;
  outlier_score: number;
  duration_sec: number;
  posted_days_ago: number;
  genre: Genre;
  sub_styles: SubStyle[];
  instrument: Instrument;
  setup_type: SetupType;
  saturation_status: Saturation;
  twist_tip: string | null;
  hook_pattern: string;
  format_summary: string;
  emotional_angle: string;
  caption_snippet: string;
  permalink: string;
  thumbnail: ThumbKey;
}

export interface HookOption {
  id: string;
  letter: "A" | "B" | "C";
  name: string;
  how: string;
  example_video_id: string;
}

export interface TwistOption {
  id: string;
  title: string;
  why: string;
  badge: string;
}

export interface NichePlan {
  genre: Genre;
  hooks: HookOption[];
  twists: TwistOption[];
  execution_blueprint: {
    framing_phone: string;
    framing_mic: string;
    caption_starter: string;
    base_hashtags: string[];
    hashtag_prefix: string;
    posting_window: string;
  };
  readiness_proofs: string[];
  reference_video_ids: string[];
}

export const GENRES: { id: Genre; label: string }[] = [
  { id: "bollywood", label: "Bollywood" },
  { id: "indian-indie", label: "Indian Indie" },
  { id: "sufi-ghazal", label: "Sufi & Ghazal" },
  { id: "punjabi", label: "Punjabi" },
  { id: "semi-classical", label: "Semi-Classical" },
];

export const SUB_STYLES: { id: SubStyle; label: string; short: string; tag: string }[] = [
  { id: "unplugged", label: "Unplugged / Acoustic", short: "Unplugged", tag: "unplugged" },
  { id: "romantic", label: "Romantic", short: "Romantic", tag: "romantic" },
  { id: "sad", label: "Sad / Heartbreak", short: "Sad", tag: "sadsongs" },
  { id: "retro", label: "Retro (60s–90s)", short: "Retro", tag: "retro" },
  { id: "mashup", label: "Mashup / Medley", short: "Mashup", tag: "mashup" },
  { id: "classical-twist", label: "Classical / Raag Twist", short: "Raag Twist", tag: "raag" },
  { id: "a-cappella", label: "A Cappella", short: "A Cappella", tag: "acappella" },
];

export const INSTRUMENTS: { id: Instrument; label: string; noun: string }[] = [
  { id: "guitar", label: "Guitar", noun: "guitar" },
  { id: "harmonium", label: "Harmonium", noun: "harmonium" },
  { id: "keys", label: "Keys", noun: "piano" },
  { id: "karaoke", label: "Karaoke track", noun: "karaoke-track" },
  { id: "a-cappella", label: "A cappella", noun: "a cappella" },
  { id: "other", label: "Other", noun: "" },
];

export const TIME_WINDOWS: { id: TimeWindow; label: string; short: string; days: number }[] = [
  { id: "latest", label: "Latest", short: "3D", days: 3 },
  { id: "7d", label: "7 Days", short: "7D", days: 7 },
  { id: "30d", label: "30 Days", short: "30D", days: 30 },
  { id: "90d", label: "90 Days", short: "90D", days: 90 },
];

/** 30-day growth (%) of each sub-style inside each genre. */
export const TREND_PULSE: Record<Genre, Record<SubStyle, number>> = {
  bollywood: { unplugged: 120, romantic: 100, sad: 64, retro: 82, mashup: 18, "classical-twist": 140, "a-cappella": 76 },
  "indian-indie": { unplugged: 92, romantic: 70, sad: 88, retro: 40, mashup: 12, "classical-twist": 55, "a-cappella": 60 },
  "sufi-ghazal": { unplugged: 74, romantic: 58, sad: 66, retro: 48, mashup: 22, "classical-twist": 130, "a-cappella": 52 },
  punjabi: { unplugged: 86, romantic: 62, sad: 70, retro: 30, mashup: 26, "classical-twist": 44, "a-cappella": 58 },
  "semi-classical": { unplugged: 50, romantic: 72, sad: 40, retro: 64, mashup: 15, "classical-twist": 150, "a-cappella": 46 },
};

const tagUrl = (tag: string) => `https://www.instagram.com/explore/tags/${tag}/`;

function v(
  data: Omit<Video, "outlier_score" | "permalink"> & { tag: string },
): Video {
  const { tag, ...rest } = data;
  return {
    ...rest,
    outlier_score: Math.round((rest.views / rest.creator_usual_views) * 10) / 10,
    permalink: tagUrl(tag),
  };
}

export const VIDEOS: Video[] = [
  // ── Bollywood ──────────────────────────────────────────────
  v({
    id: "b1", handle: "meera.sings", song: "Tum Se Hi", creator_followers: 8200, views: 27000,
    creator_usual_views: 1900, duration_sec: 21, posted_days_ago: 4, genre: "bollywood",
    sub_styles: ["unplugged", "romantic"], instrument: "guitar", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Started mid-chorus with zero intro",
    format_summary: "21s raw bedroom phone take, eye-level", emotional_angle: "Late-night nostalgia caption",
    caption_snippet: "the song I play when the city goes quiet 🌙", thumbnail: "bedroom-guitar", tag: "bollywoodunplugged",
  }),
  v({
    id: "b2", handle: "arjun.acoustic", song: "Pehla Nasha", creator_followers: 24000, views: 84000,
    creator_usual_views: 6000, duration_sec: 23, posted_days_ago: 6, genre: "bollywood",
    sub_styles: ["unplugged", "romantic", "retro"], instrument: "guitar", setup_type: "phone", saturation_status: "crowded",
    twist_tip: "Most use full chorus — top outlier spoke 1 line before singing",
    hook_pattern: "Spoke one line to camera, then hit the first high note",
    format_summary: "23s rooftop take at dusk, phone on a ledge", emotional_angle: "First-crush memory",
    caption_snippet: "tag the person this was always about", thumbnail: "rooftop", tag: "pehlanasha",
  }),
  v({
    id: "b3", handle: "tanvi.raag", song: "Tum Hi Ho (Yaman touch)", creator_followers: 3100, views: 11400,
    creator_usual_views: 900, duration_sec: 18, posted_days_ago: 2, genre: "bollywood",
    sub_styles: ["unplugged", "romantic", "classical-twist"], instrument: "keys", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Opened on a soft aalaap, no lyrics for 2s",
    format_summary: "18s window-light close-up, eyes closed", emotional_angle: "Quiet devotion",
    caption_snippet: "what if Tum Hi Ho was sung in raag Yaman?", thumbnail: "window-light", tag: "bollywoodcover",
  }),
  v({
    id: "b4", handle: "rohan.mic", song: "Kesariya × Raataan Lambiyan", creator_followers: 62000, views: 96000,
    creator_usual_views: 18000, duration_sec: 28, posted_days_ago: 12, genre: "bollywood",
    sub_styles: ["romantic", "mashup"], instrument: "keys", setup_type: "mic", saturation_status: "crowded",
    twist_tip: "Most stack 4+ songs — the winner switched just once, on a key change",
    hook_pattern: "Started on the mashup switch point, not song one",
    format_summary: "28s studio mic take, headphones on", emotional_angle: "Two love stories, one voice",
    caption_snippet: "which half hit harder? 👇", thumbnail: "home-studio", tag: "bollywoodmashup",
  }),
  v({
    id: "b5", handle: "ishq.diaries", song: "Channa Mereya", creator_followers: 14000, views: 38000,
    creator_usual_views: 3200, duration_sec: 19, posted_days_ago: 9, genre: "bollywood",
    sub_styles: ["unplugged", "sad"], instrument: "guitar", setup_type: "phone", saturation_status: "rising",
    twist_tip: null, hook_pattern: "Text on screen first, voice enters on the 'Channa' hit",
    format_summary: "19s car-at-night take, dashboard phone", emotional_angle: "Goodbye you never said",
    caption_snippet: "sang this in the car outside their old house", thumbnail: "car-night", tag: "channamereya",
  }),
  v({
    id: "b6", handle: "kavya.retro", song: "Lag Ja Gale", creator_followers: 5600, views: 9800,
    creator_usual_views: 1400, duration_sec: 24, posted_days_ago: 22, genre: "bollywood",
    sub_styles: ["retro", "romantic", "unplugged"], instrument: "harmonium", setup_type: "phone", saturation_status: "rising",
    twist_tip: null, hook_pattern: "Hummed the intro melody before the first line",
    format_summary: "24s golden-hour window take, phone on books", emotional_angle: "Grandmother's favourite song",
    caption_snippet: "nani's song, my voice 🤍", thumbnail: "window-light", tag: "lagjagale",
  }),
  v({
    id: "b7", handle: "the.sofa.sessions", song: "90s Love Medley", creator_followers: 41000, views: 72000,
    creator_usual_views: 9000, duration_sec: 34, posted_days_ago: 18, genre: "bollywood",
    sub_styles: ["mashup", "unplugged"], instrument: "guitar", setup_type: "phone", saturation_status: "crowded",
    twist_tip: "Most do solo medleys — the outlier added a friend on cajon for one switch",
    hook_pattern: "Laughed, counted in, and dropped straight into the chorus",
    format_summary: "34s living-room duo, phone on a stack of cushions", emotional_angle: "Friends-jam warmth",
    caption_snippet: "we tried 4 songs in 30 seconds 😅", thumbnail: "sofa-duo", tag: "bollywoodmedley",
  }),
  v({
    id: "b8", handle: "noor.acappella", song: "Raabta", creator_followers: 2400, views: 6300,
    creator_usual_views: 700, duration_sec: 15, posted_days_ago: 5, genre: "bollywood",
    sub_styles: ["a-cappella", "romantic"], instrument: "a-cappella", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Voice-only, first word lands on frame one",
    format_summary: "15s bedside phone take, no instrument", emotional_angle: "Shy confession",
    caption_snippet: "no music. just this.", thumbnail: "bedroom-guitar", tag: "acappellacover",
  }),
  v({
    id: "b9", handle: "dev.studio.takes", song: "Agar Tum Saath Ho", creator_followers: 140000, views: 210000,
    creator_usual_views: 45000, duration_sec: 30, posted_days_ago: 27, genre: "bollywood",
    sub_styles: ["romantic", "sad"], instrument: "karaoke", setup_type: "mic", saturation_status: "crowded",
    twist_tip: "Most open on the bridge — the top take opened on a whispered first line",
    hook_pattern: "Whispered the first line, then full voice",
    format_summary: "30s studio take with soft piano bed", emotional_angle: "Love that had to end",
    caption_snippet: "this song still undoes me", thumbnail: "home-studio", tag: "agartumsaathho",
  }),
  v({
    id: "b10", handle: "arnav.unplugged", song: "Raataan Lambiyan", creator_followers: 4800, views: 13000,
    creator_usual_views: 1100, duration_sec: 20, posted_days_ago: 1, genre: "bollywood",
    sub_styles: ["unplugged", "romantic"], instrument: "guitar", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Started mid-lyric while parked, rain on the glass",
    format_summary: "20s car take, phone on dashboard mount", emotional_angle: "Long-distance missing",
    caption_snippet: "for the 2am drive back home", thumbnail: "car-night", tag: "raataanlambiyan",
  }),

  // ── Indian Indie ───────────────────────────────────────────
  v({
    id: "i1", handle: "lofi.lakshya", song: "Baarishein", creator_followers: 11000, views: 31000,
    creator_usual_views: 2600, duration_sec: 22, posted_days_ago: 3, genre: "indian-indie",
    sub_styles: ["unplugged", "sad"], instrument: "guitar", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Opened on the last line of the chorus",
    format_summary: "22s car-at-night take, rain ambience left in", emotional_angle: "Monsoon heartbreak",
    caption_snippet: "rain + this song = done for", thumbnail: "car-night", tag: "indieindia",
  }),
  v({
    id: "i2", handle: "mehr.indie", song: "Choo Lo", creator_followers: 32000, views: 58000,
    creator_usual_views: 7500, duration_sec: 25, posted_days_ago: 8, genre: "indian-indie",
    sub_styles: ["unplugged", "romantic"], instrument: "guitar", setup_type: "phone", saturation_status: "rising",
    twist_tip: null, hook_pattern: "Single guitar strum, 1s pause, then the hook line",
    format_summary: "25s bedroom take under fairy lights", emotional_angle: "Soft new love",
    caption_snippet: "the local train playlist song 🚃", thumbnail: "bedroom-guitar", tag: "indiecover",
  }),
  v({
    id: "i3", handle: "kabir.rooftop", song: "Kasoor", creator_followers: 6800, views: 19000,
    creator_usual_views: 1600, duration_sec: 20, posted_days_ago: 5, genre: "indian-indie",
    sub_styles: ["unplugged", "romantic"], instrument: "guitar", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Started on the falsetto line with city sounds",
    format_summary: "20s rooftop ukulele take at sunset", emotional_angle: "Golden-hour longing",
    caption_snippet: "Mumbai sunsets deserve this song", thumbnail: "rooftop", tag: "kasoor",
  }),
  v({
    id: "i4", handle: "anushka.loops", song: "Indie Anthems Loop Medley", creator_followers: 48000, views: 61000,
    creator_usual_views: 12000, duration_sec: 32, posted_days_ago: 14, genre: "indian-indie",
    sub_styles: ["mashup", "a-cappella"], instrument: "a-cappella", setup_type: "mic", saturation_status: "crowded",
    twist_tip: "Most build loops for 10s — the winner showed the finished loop first, then the build",
    hook_pattern: "Showed the finished layered loop in second one",
    format_summary: "32s loop-pedal studio take", emotional_angle: "Satisfying build-up",
    caption_snippet: "7 layers. 1 voice. no instruments.", thumbnail: "home-studio", tag: "loopstation",
  }),
  v({
    id: "i5", handle: "neel.basement", song: "Aaoge Jab Tum", creator_followers: 21000, views: 26000,
    creator_usual_views: 5000, duration_sec: 27, posted_days_ago: 60, genre: "indian-indie",
    sub_styles: ["romantic", "retro"], instrument: "keys", setup_type: "mic", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Opened on a vintage-filtered first line",
    format_summary: "27s basement mic take, warm lamp", emotional_angle: "Old-school waiting",
    caption_snippet: "an old song for a new heart", thumbnail: "home-studio", tag: "retroindie",
  }),

  // ── Sufi & Ghazal ──────────────────────────────────────────
  v({
    id: "s1", handle: "ustaad.ayaan", song: "Kun Faya Kun", creator_followers: 27000, views: 64000,
    creator_usual_views: 6000, duration_sec: 29, posted_days_ago: 7, genre: "sufi-ghazal",
    sub_styles: ["classical-twist", "sad"], instrument: "harmonium", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Two seconds of silent harmonium, then the aalaap",
    format_summary: "29s floor-seated harmonium take, daylight", emotional_angle: "Surrender and peace",
    caption_snippet: "sang this before Fajr. stay till the end.", thumbnail: "harmonium", tag: "sufimusic",
  }),
  v({
    id: "s2", handle: "ghazal.ghar", song: "Aaj Jaane Ki Zid Na Karo", creator_followers: 4400, views: 13000,
    creator_usual_views: 1200, duration_sec: 24, posted_days_ago: 4, genre: "sufi-ghazal",
    sub_styles: ["unplugged", "romantic", "classical-twist"], instrument: "harmonium", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Spoke the sher first, then sang it",
    format_summary: "24s window-light take, harmonium off-frame", emotional_angle: "Please don't leave tonight",
    caption_snippet: "one sher. one evening. stay.", thumbnail: "window-light", tag: "ghazal",
  }),
  v({
    id: "s3", handle: "sufi.saba", song: "Tere Bin Nahi Lagda", creator_followers: 13000, views: 21000,
    creator_usual_views: 3000, duration_sec: 26, posted_days_ago: 19, genre: "sufi-ghazal",
    sub_styles: ["sad", "unplugged"], instrument: "guitar", setup_type: "phone", saturation_status: "rising",
    twist_tip: null, hook_pattern: "Started on the highest note of the antara",
    format_summary: "26s bedroom take, fairy lights, guitar", emotional_angle: "Missing someone gone",
    caption_snippet: "for the ones who stayed in our duas", thumbnail: "bedroom-guitar", tag: "nusratfatehalikhan",
  }),
  v({
    id: "s4", handle: "qawwali.nights", song: "Qawwali Medley", creator_followers: 88000, views: 99000,
    creator_usual_views: 22000, duration_sec: 35, posted_days_ago: 11, genre: "sufi-ghazal",
    sub_styles: ["mashup", "classical-twist"], instrument: "harmonium", setup_type: "mic", saturation_status: "crowded",
    twist_tip: "Most open with full tabla — the winner opened with a solo aalaap",
    hook_pattern: "Clapping rhythm first, voices join on beat 3",
    format_summary: "35s group studio take, 2 mics", emotional_angle: "Mehfil energy",
    caption_snippet: "mehfil mode on 🕯️", thumbnail: "sofa-duo", tag: "qawwali",
  }),
  v({
    id: "s5", handle: "zara.ghazals", song: "Ranjish Hi Sahi", creator_followers: 2900, views: 5100,
    creator_usual_views: 800, duration_sec: 19, posted_days_ago: 28, genre: "sufi-ghazal",
    sub_styles: ["romantic", "a-cappella", "retro"], instrument: "a-cappella", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Voice-only, opened on 'Ranjish' with eyes to lens",
    format_summary: "19s voice-only phone take by a window", emotional_angle: "Come back, even to hurt me",
    caption_snippet: "Mehdi Hassan sahab, forgive me 🙏", thumbnail: "window-light", tag: "ghazalsinger",
  }),

  // ── Punjabi ───────────────────────────────────────────────
  v({
    id: "p1", handle: "jassi.akhara", song: "Qismat", creator_followers: 36000, views: 51000,
    creator_usual_views: 8000, duration_sec: 23, posted_days_ago: 6, genre: "punjabi",
    sub_styles: ["unplugged", "romantic"], instrument: "guitar", setup_type: "phone", saturation_status: "rising",
    twist_tip: null, hook_pattern: "Started mid-line walking into frame",
    format_summary: "23s mustard-field take at sunset", emotional_angle: "Pind love story",
    caption_snippet: "sarson de khet te Qismat 🌼", thumbnail: "punjabi-field", tag: "punjabicover",
  }),
  v({
    id: "p2", handle: "gurleen.vibes", song: "Ishq Bulleya", creator_followers: 7500, views: 12000,
    creator_usual_views: 1900, duration_sec: 21, posted_days_ago: 15, genre: "punjabi",
    sub_styles: ["sad", "a-cappella"], instrument: "a-cappella", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Voice-only, held the first note for 3 seconds",
    format_summary: "21s window-light voice-only take", emotional_angle: "Bulleh Shah longing",
    caption_snippet: "no beat, just Bulleh Shah", thumbnail: "window-light", tag: "punjabisinger",
  }),

  // ── Semi-Classical ─────────────────────────────────────────
  v({
    id: "c1", handle: "raagini.room", song: "Albela Sajan", creator_followers: 5200, views: 16000,
    creator_usual_views: 1300, duration_sec: 25, posted_days_ago: 9, genre: "semi-classical",
    sub_styles: ["classical-twist", "romantic"], instrument: "harmonium", setup_type: "phone", saturation_status: "opportunity",
    twist_tip: null, hook_pattern: "Opened on a fast taan, then slowed to the bandish",
    format_summary: "25s window-light riyaz take", emotional_angle: "Morning riyaz calm",
    caption_snippet: "6am riyaz, unedited", thumbnail: "window-light", tag: "riyaz",
  }),
  v({
    id: "c2", handle: "pt.taal.tales", song: "Piya Basanti", creator_followers: 70000, views: 88000,
    creator_usual_views: 19000, duration_sec: 33, posted_days_ago: 20, genre: "semi-classical",
    sub_styles: ["classical-twist", "retro"], instrument: "harmonium", setup_type: "mic", saturation_status: "rising",
    twist_tip: null, hook_pattern: "Harmonium drone first, then a single sargam phrase",
    format_summary: "33s harmonium + mic take, seated", emotional_angle: "Spring and longing",
    caption_snippet: "an old favourite, in Yaman", thumbnail: "harmonium", tag: "semiclassical",
  }),
];

const hooks = (genre: Genre, ids: [string, string, string], c: string): HookOption[] => [
  {
    id: `${genre}-hook-a`, letter: "A", name: "Mid-Lyric Ambush",
    how: "Hit record and start singing mid-line, on the most famous word. No hello, no intro.",
    example_video_id: ids[0],
  },
  {
    id: `${genre}-hook-b`, letter: "B", name: "1-Line Spoken Setup",
    how: "Say one personal line to the lens (\"this one's for…\"), then sing immediately.",
    example_video_id: ids[1],
  },
  {
    id: `${genre}-hook-c`, letter: "C", name: c,
    how: "Hold a 1–2 second still moment, then let the first note land. The pause makes people stay.",
    example_video_id: ids[2],
  },
];

export const NICHE_PLANS: Record<Genre, NichePlan> = {
  bollywood: {
    genre: "bollywood",
    hooks: hooks("bollywood", ["b10", "b2", "b3"], "Silent Strum Pause"),
    twists: [
      { id: "bw-voice", title: "Pure Voice-Only Strip-Back", why: "Drop the guitar for the first line — only 2 of 10 top Reels did this.", badge: "Rare this month" },
      { id: "bw-story", title: "1-Line Personal Story Caption", why: "A real one-line memory in the caption pulls replies.", badge: "2× more comments" },
      { id: "bw-raag", title: "Raag Touch on a Film Song", why: "A 2-second aalaap before a famous chorus stands out instantly.", badge: "+140% growth" },
    ],
    execution_blueprint: {
      framing_phone: "Sit facing a window for soft light. Phone at eye level, chest-up framing, 1 arm's length away. Use the raw phone mic — no earphones.",
      framing_mic: "Mic just below the chin, out of the face line. Chest-up framing, warm lamp behind the camera, keep the mic and pop filter visible.",
      caption_starter: "This one's for everyone who ______ 🌙 ({song}, my version)",
      base_hashtags: ["#bollywoodcovers", "#singersofinstagram", "#indianmusicians"],
      hashtag_prefix: "bollywood",
      posting_window: "Thu–Sun · 7:00 PM – 9:30 PM",
    },
    readiness_proofs: [],
    reference_video_ids: ["b1", "b2", "b10"],
  },
  "indian-indie": {
    genre: "indian-indie",
    hooks: hooks("indian-indie", ["i3", "i1", "i2"], "Silent Strum Pause"),
    twists: [
      { id: "in-city", title: "Leave the City Sound In", why: "Rain, traffic or train sounds make it feel real — few are doing it.", badge: "Rare this month" },
      { id: "in-lyric", title: "Lyric-on-Screen Line", why: "One lyric line as on-screen text keeps silent scrollers watching.", badge: "+38% watch time" },
      { id: "in-original", title: "Tease 1 Original Line", why: "End your cover with one line of your own song.", badge: "2× more follows" },
    ],
    execution_blueprint: {
      framing_phone: "Find a spot with natural ambience (window, rooftop, car). Phone at eye level, slightly off-centre. Raw phone mic, keep the room sound.",
      framing_mic: "Mic slightly off-axis, warm lamp in frame. Chest-up, leave space on one side for on-screen lyrics.",
      caption_starter: "______ + this song = done for. ({song}, unplugged)",
      base_hashtags: ["#indieindia", "#indiecovers", "#singersofinstagram"],
      hashtag_prefix: "indie",
      posting_window: "Wed–Sat · 8:00 PM – 10:30 PM",
    },
    readiness_proofs: [],
    reference_video_ids: ["i1", "i3", "i2"],
  },
  "sufi-ghazal": {
    genre: "sufi-ghazal",
    hooks: hooks("sufi-ghazal", ["s3", "s2", "s1"], "Silent Harmonium Pause"),
    twists: [
      { id: "sg-sher", title: "Speak the Sher First", why: "Recite the couplet, then sing it — listeners love the meaning first.", badge: "Rare this month" },
      { id: "sg-aalaap", title: "Solo Aalaap Opening", why: "Skip the tabla intro; start with your voice alone.", badge: "+130% growth" },
      { id: "sg-meaning", title: "1-Line Translation Caption", why: "Translate one Urdu line in the caption for new listeners.", badge: "2× more saves" },
    ],
    execution_blueprint: {
      framing_phone: "Sit on the floor or a low seat by a window. Phone slightly below eye level, show hands on the harmonium. Raw phone mic, quiet room.",
      framing_mic: "Mic between voice and harmonium, angled up. Wide-chest framing so the instrument shows. Soft daylight or one warm lamp.",
      caption_starter: "______ — sang this before the world woke up. ({song})",
      base_hashtags: ["#sufimusic", "#ghazal", "#urdupoetry"],
      hashtag_prefix: "sufi",
      posting_window: "Thu–Fri · 9:00 PM – 11:00 PM",
    },
    readiness_proofs: [],
    reference_video_ids: ["s1", "s2", "s3"],
  },
  punjabi: {
    genre: "punjabi",
    hooks: hooks("punjabi", ["p1", "p1", "p2"], "Silent Note Hold"),
    twists: [
      { id: "pj-outdoor", title: "Outdoor Pind Setting", why: "Fields or a terrace instantly signal Punjabi — and few covers use it.", badge: "Rare this month" },
      { id: "pj-voice", title: "Voice-Only Folk Line", why: "One unaccompanied folk line before the beat-less chorus.", badge: "+58% growth" },
      { id: "pj-story", title: "1-Line Pind Memory Caption", why: "A one-line memory from home pulls comments.", badge: "2× more comments" },
    ],
    execution_blueprint: {
      framing_phone: "Go outdoors in golden hour. Phone at eye level, mid-shot so the setting shows. Raw phone mic, stand away from wind.",
      framing_mic: "Lavalier or mic just out of frame. Mid-shot with background visible. Shoot in the last hour of sunlight.",
      caption_starter: "______ di yaad aa gayi 🌼 ({song}, cover)",
      base_hashtags: ["#punjabicover", "#punjabisinger", "#punjabimusic"],
      hashtag_prefix: "punjabi",
      posting_window: "Fri–Sun · 6:30 PM – 9:00 PM",
    },
    readiness_proofs: [],
    reference_video_ids: ["p1", "p2"],
  },
  "semi-classical": {
    genre: "semi-classical",
    hooks: hooks("semi-classical", ["c1", "c1", "c2"], "Silent Tanpura Pause"),
    twists: [
      { id: "sc-riyaz", title: "Unedited Riyaz Moment", why: "Raw practice clips feel honest — and are rare in feeds.", badge: "Rare this month" },
      { id: "sc-film", title: "Raag Name the Film Song", why: "Tell viewers which raag a famous film song is in.", badge: "+150% growth" },
      { id: "sc-taan", title: "Fast Taan Opener", why: "Open with a 2-second taan, then slow down.", badge: "2× more shares" },
    ],
    execution_blueprint: {
      framing_phone: "Sit by morning window light. Phone at eye level, chest-up. Keep a tanpura app softly in the background. Raw phone mic.",
      framing_mic: "Mic angled to the voice, harmonium in frame. Seated, chest-up, soft daylight.",
      caption_starter: "6am riyaz: ______ ({song})",
      base_hashtags: ["#semiclassical", "#riyaz", "#indianclassicalmusic"],
      hashtag_prefix: "classical",
      posting_window: "Sat–Sun · 8:00 AM – 10:00 AM",
    },
    readiness_proofs: [],
    reference_video_ids: ["c1", "c2"],
  },
};
