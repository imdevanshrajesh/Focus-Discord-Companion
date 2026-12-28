import type { AnimePreset, Mode, PersistedState, PresenceButton } from "./types";

export const DCRP_VERIFIED_BADGE =
  "https://media.tenor.com/WQ67K3ynhV0AAAAM/verified.gif";

export const DCRP_MIKU_LARGE_IMAGE =
  "https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExM3N4eTJ2NWtnMnRjcTVsenpyNnlpMGNkaTQzbnFmZzVna3A2aWhpeSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/WT8HsfAgXNWqA/200.webp";

export interface DcrpActivityPreset {
  id: string;
  label: string;
  details: string;
  state: string;
  largeImage?: string;
  largeText?: string;
}

export const DCRP_MIKU_PRESETS: DcrpActivityPreset[] = [
  {
    id: "miku-watching-anime",
    label: "Watching anime",
    details: "Watching anime with Miku",
    state: "Anime time",
  },
  {
    id: "miku-studying",
    label: "Studying",
    details: "Studying with Miku",
    state: "Focused and learning",
  },
  {
    id: "miku-gaming",
    label: "Gaming",
    details: "Gaming with Miku",
    state: "In a game session",
  },
  {
    id: "miku-just-online",
    label: "Just online",
    details: "Just online with Miku",
    state: "Online and active",
  },
  {
    id: "miku-coding",
    label: "Coding",
    details: "Coding with Miku",
    state: "Writing code",
  },
  {
    id: "miku-recording",
    label: "Recording",
    details: "Recording with Miku",
    state: "Capturing something cool",
  },
  {
    id: "miku-just-miku",
    label: "Just Miku",
    details: "Just Miku",
    state: "Miku vibes",
  },
];

export const DCRP_GAME_PRESETS: DcrpActivityPreset[] = [
  {
    id: "game-genshin",
    label: "Genshin Impact",
    details: "Exploring Teyvat",
    state: "Playing Genshin Impact",
    largeImage:
      "https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExNGVvYm8zNXN6cjh5dTU2OGQ2cnZnczNzcmx0bWVqaTd4bWllcTl0ZSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/ywEVNoyrWhXqDU44zG/200.webp",
    largeText: "Genshin Impact",
  },
  {
    id: "game-rocket-league",
    label: "Rocket League",
    details: "Hitting trickshots",
    state: "Playing Rocket League",
    largeImage:
      "https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExdDIzYnpmdHZpOGYzdDVqcWNvZXJpaHV4MHc1em1mb2lyMnZ3cWMxZyZlcD12MV9naWZzX3NlYXJjaCZjdD1n/M6v9InwhuPxx3ivtHX/200.webp",
    largeText: "Rocket League",
  },
  {
    id: "game-other",
    label: "Other Game",
    details: "Random Game",
    state: "Playing Games",
    largeImage:
      "https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExaWhwOXJzZWlzODNwenEzYnZ1bWJzbTg2b3o4a2RnaXF1ODJ3MjJxMSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/2x4b4X7yUnmww/200.webp",
    largeText: "Gaming",
  },
];

const ANIME_BUTTONS: PresenceButton[] = [
  {
    label: "My Watchlist",
    url: "https://www.notion.so/Anime-Tracker-2c54710d874e80d1a9aaefeb0ab8e97f?source=copy_link",
  },
  { label: "AniList", url: "https://anilist.co/" },
];

const STUDYING_BUTTONS: PresenceButton[] = [
  {
    label: "Playlist",
    url: "https://open.spotify.com/playlist/6hM3FDwbUv7arK4vlITHxW?si=e0f0445532fa4524",
  },
  {
    label: "Like Physics?",
    url: "https://en.wikipedia.org/wiki/Physics",
  },
];

const GAMING_BUTTONS: PresenceButton[] = [
  {
    label: "Genshin Impact",
    url: "https://genshin.hoyoverse.com/en/home?af_adset=1",
  },
  { label: "osu!", url: "https://osu.ppy.sh" },
];

const JUST_ONLINE_BUTTONS: PresenceButton[] = [
  {
    label: "Playlist",
    url: "https://open.spotify.com/playlist/5o1HH2BjFQZPTsKe5l1pAc?si=02fd87d23d854eb5",
  },
  { label: "X", url: "https://x.com/noyuehere" },
];

const CODING_BUTTONS: PresenceButton[] = [
  { label: "GitHub", url: "https://github.com/urnotdeva" },
  { label: "Portfolio", url: "https://urnotdeva.com/" },
];

const RECORDING_BUTTONS: PresenceButton[] = [
  { label: "月", url: "https://youtube.com/@noyuehere" },
  { label: "月 likes アニメ", url: "https://youtube.com/yuelikesanime" },
];

const MIKU_BUTTONS: PresenceButton[] = [
  {
    label: "Miku Wiki",
    url: "https://en.wikipedia.org/wiki/Hatsune_Miku",
  },
  {
    label: "Miku Song",
    url: "https://youtu.be/_-2dIuV34cs",
  },
];

export function createDcrpProfiles(): Mode[] {
  return [
    {
      id: "dcrp-watching-anime",
      label: "Watching anime",
      color: "#6c4a9e",
      activityType: "watching",
      gifUrl:
        "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExc3FobXpkOWM4ajI0NW9zYnplcnEyZWYzYTB6MDU1eDNnNzZ2eDNoNiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/riAnEhoDPDs9gwZ6bm/giphy.webp",
      clientId: "1509458903233073333",
      defaultDetails: "Watching anime",
      defaultState: "Just chilling and online",
      largeText: "Chilling...",
      smallImage: DCRP_VERIFIED_BADGE,
      smallText: "Verified Status",
      buttons: ANIME_BUTTONS.map((b) => ({ ...b })),
    },
    {
      id: "dcrp-miku",
      label: "Miku",
      color: "#38858a",
      activityType: "playing",
      gifUrl: DCRP_MIKU_LARGE_IMAGE,
      clientId: "1510294618808389742",
      defaultDetails: "Hatsune Miku",
      defaultState: "Just chilling and online",
      largeText: "Miku",
      smallImage: DCRP_VERIFIED_BADGE,
      smallText: "Verified Status",
      buttons: MIKU_BUTTONS.map((b) => ({ ...b })),
      presetGroup: "miku",
    },
    {
      id: "dcrp-studying",
      label: "Studying",
      color: "#ba4949",
      activityType: "playing",
      gifUrl:
        "https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExZDZkeHpxd3RkODVpOHk3dmU1ZTc3NzZjZDNwdG9yazhodzh3OWVwMiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/fhAwk4DnqNgw8/giphy.webp",
      clientId: "1509459074868318300",
      defaultDetails: "Focusing hard",
      defaultState: "Studying / Do Not Disturb",
      largeText: "Grinding",
      smallImage: DCRP_VERIFIED_BADGE,
      smallText: "Verified Status",
      buttons: STUDYING_BUTTONS.map((b) => ({ ...b })),
    },
    {
      id: "dcrp-gaming",
      label: "Gaming",
      color: "#c47b30",
      activityType: "playing",
      gifUrl:
        "https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExaWhwOXJzZWlzODNwenEzYnZ1bWJzbTg2b3o4a2RnaXF1ODJ3MjJxMSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/2x4b4X7yUnmww/200.webp",
      clientId: "1509459420730359829",
      defaultDetails: "Gaming time",
      defaultState: "Playing Games",
      largeText: "Gaming",
      smallImage: DCRP_VERIFIED_BADGE,
      smallText: "Verified Status",
      buttons: GAMING_BUTTONS.map((b) => ({ ...b })),
      presetGroup: "gaming",
    },
    {
      id: "dcrp-just-online",
      label: "Just online",
      color: "#3b4252",
      activityType: "playing",
      gifUrl:
        "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExYTN1emVtdmg1N2ZveDB4NXE1Mm1tZHY1NHN0MnJhN2YxMGN4enpuOSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/n9j743yPQ5pg4/200.webp",
      clientId: "1509459231881953320",
      defaultDetails: "Just chilling and online",
      defaultState: "Active / Idle",
      largeText: "Online",
      smallImage: DCRP_VERIFIED_BADGE,
      smallText: "Verified Status",
      buttons: JUST_ONLINE_BUTTONS.map((b) => ({ ...b })),
    },
    {
      id: "dcrp-coding",
      label: "Coding",
      color: "#3d5a80",
      activityType: "playing",
      gifUrl:
        "https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExbW1sZzBtcG1uNXRmY3JyaGxod3l0b2p1bDFlNnR5M3p6NnZ1czV6aiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/13HgwGsXF0aiGY/200.webp",
      clientId: "1509459568671854652",
      defaultDetails: "Writing code",
      defaultState: "Focused on a project",
      largeText: "Coding",
      smallImage: DCRP_VERIFIED_BADGE,
      smallText: "Verified Status",
      buttons: CODING_BUTTONS.map((b) => ({ ...b })),
    },
    {
      id: "dcrp-recording",
      label: "Recording",
      color: "#9b3b64",
      activityType: "playing",
      gifUrl:
        "https://media1.giphy.com/media/v1.Y2lkPTZjMDliOTUyNXcyeWdkOHEzdmdzN2cxamNrd2kwNXMxdWpybjZzcmExN2U4cWptYSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/hEFAf3C5wniZEqRtbx/200.gif",
      clientId: "1509505922664370186",
      defaultDetails: "Recording",
      defaultState: "Recording video",
      largeText: "Recording",
      smallImage: DCRP_VERIFIED_BADGE,
      smallText: "Verified Status",
      buttons: RECORDING_BUTTONS.map((b) => ({ ...b })),
    },
  ];
}

export function createDcrpAnimePresets(): AnimePreset[] {
  return [
    {
      id: "dcrp-one-piece",
      name: "One Piece",
      coverUrl:
        "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExN2Z2bWh3bWZnbW4wbDNuZ3Jza2J5MmV4c2w3a2J0Y2ZvaW1kZG4zaiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/1yMvhR4M47Okw4n8tt/giphy.webp",
      gifUrl:
        "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExN2Z2bWh3bWZnbW4wbDNuZ3Jza2J5MmV4c2w3a2J0Y2ZvaW1kZG4zaiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/1yMvhR4M47Okw4n8tt/giphy.webp",
      wikiUrl: "https://en.wikipedia.org/wiki/One_Piece",
      trailerUrl: "",
      note: "Pirates and adventure",
    },
    {
      id: "dcrp-naruto",
      name: "Naruto",
      coverUrl:
        "https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExZ2VnMmZ0ODBydGx0c2F5dDNhZmd5a2Rzd3VvZ2VqN3d3aDExb3l1NSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l0MYt5jPR6QX5pnqM/giphy.webp",
      gifUrl:
        "https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExZ2VnMmZ0ODBydGx0c2F5dDNhZmd5a2Rzd3VvZ2VqN3d3aDExb3l1NSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l0MYt5jPR6QX5pnqM/giphy.webp",
      wikiUrl: "https://en.wikipedia.org/wiki/Naruto",
      trailerUrl: "",
      note: "Shinobi time",
    },
    {
      id: "dcrp-default-anime",
      name: "Anime",
      coverUrl:
        "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExc3FobXpkOWM4ajI0NW9zYnplcnEyZWYzYTB6MDU1eDNnNzZ2eDNoNiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/riAnEhoDPDs9gwZ6bm/giphy.webp",
      gifUrl:
        "https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExc3FobXpkOWM4ajI0NW9zYnplcnEyZWYzYTB6MDU1eDNnNzZ2eDNoNiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/riAnEhoDPDs9gwZ6bm/giphy.webp",
      wikiUrl: "",
      trailerUrl: "",
      note: "Just chilling and online",
    },
  ];
}

export function mergeDcrpIntoPersisted(state: PersistedState): PersistedState {
  const incomingModes = createDcrpProfiles();
  const existingModeIds = new Set(state.modes.map((m) => m.id));
  const modes = [
    ...state.modes,
    ...incomingModes.filter((m) => !existingModeIds.has(m.id)),
  ];

  const incomingAnime = createDcrpAnimePresets();
  const existingAnimeIds = new Set(state.anime.map((a) => a.id));
  const anime = [
    ...state.anime,
    ...incomingAnime.filter((a) => !existingAnimeIds.has(a.id)),
  ];

  const currentModeId =
    state.currentModeId && modes.some((m) => m.id === state.currentModeId)
      ? state.currentModeId
      : (modes[0]?.id ?? "");

  return {
    ...state,
    setupComplete: modes.length > 0,
    modes,
    anime,
    currentModeId,
  };
}

export function mergeDcrpAnimeIntoPersisted(state: PersistedState): PersistedState {
  const incomingAnime = createDcrpAnimePresets();
  const existingAnimeIds = new Set(state.anime.map((a) => a.id));
  const anime = [
    ...state.anime,
    ...incomingAnime.filter((a) => !existingAnimeIds.has(a.id)),
  ];
  return { ...state, anime };
}
