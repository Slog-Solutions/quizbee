export const CORE_SESSION_MODES = [
  'live_instructor',
  'live_participant',
  'async_assignment',
  'team_challenge',
  'test',
] as const;

export const PLAYGROUND_GAME_MODES = [
  'classic',
  'hive_climb',
  'honeycomb_board',
  'sting_arena',
  'tug_of_war',
  'code_crackers',
] as const;

export type SessionMode = (typeof CORE_SESSION_MODES)[number];
export type GameMode = (typeof PLAYGROUND_GAME_MODES)[number];

export const GAME_MODE_META: Record<
  GameMode,
  { id: GameMode; name: string; tagline: string; requiresPlayerDevices: boolean }
> = {
  classic: {
    id: 'classic',
    name: 'Classic Sprint',
    tagline: 'Fast-paced individual speed & accuracy leaderboard',
    requiresPlayerDevices: true,
  },
  hive_climb: {
    id: 'hive_climb',
    name: 'Hive Climb',
    tagline: 'Correct answers propel your bee up the golden hive tower',
    requiresPlayerDevices: true,
  },
  honeycomb_board: {
    id: 'honeycomb_board',
    name: 'Honeycomb Board',
    tagline: 'Device-free classroom hex board controlled on the front screen',
    requiresPlayerDevices: false,
  },
  sting_arena: {
    id: 'sting_arena',
    name: 'Sting Arena',
    tagline: 'Squad battles earning energy for attack, shield, or heal',
    requiresPlayerDevices: true,
  },
  tug_of_war: {
    id: 'tug_of_war',
    name: 'Tug of War',
    tagline: 'Two teams pull the rope based on net correct answers',
    requiresPlayerDevices: true,
  },
  code_crackers: {
    id: 'code_crackers',
    name: 'Code Crackers',
    tagline: 'Correct answers unlock clues to crack the rival team vault',
    requiresPlayerDevices: true,
  },
};
