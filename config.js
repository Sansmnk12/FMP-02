// 1) Put your Supabase project URL + anon key here
//    Get them from Supabase Dashboard → Project Settings → API
export const SUPABASE_URL = "PASTE_SUPABASE_URL_HERE";
export const SUPABASE_ANON_KEY = "PASTE_SUPABASE_ANON_KEY_HERE";

// 2) Capacity per session
export const SESSION_CAPACITY = 20;

// 3) Tracks (bilingual label shown in UI)
export const TRACKS = [
  { value: "Resource Sustainability", label: "Resource Sustainability", ar: "استدامة الموارد" },
  { value: "Smart Technology", label: "Smart Technology", ar: "التقنية الذكية" },
  { value: "Safety & Security", label: "Safety & Security", ar: "السلامة والأمن" },
];

// 4) Workshops + days + time slots
export const DAYS = [
  { value: "Day 1", label: "Day 1", ar: "اليوم 1" },
  { value: "Day 2", label: "Day 2", ar: "اليوم 2" },
  { value: "Day 3", label: "Day 3", ar: "اليوم 3" },
];

export const WORKSHOPS = [
  { value: "Workshop 1", label: "Workshop 1", ar: "ورشة 1" },
  { value: "Workshop 2", label: "Workshop 2", ar: "ورشة 2" },
  { value: "Workshop 3", label: "Workshop 3", ar: "ورشة 3" },
];

// Match the time slots from your screenshots (edit if needed)
export const TIME_SLOTS = [
  { value: "10:00–11:00", label: "10:00–11:00" },
  { value: "12:00–13:00", label: "12:00–13:00" },
  { value: "14:00–15:00", label: "14:00–15:00" },
  { value: "16:00–17:00", label: "16:00–17:00" },
];
