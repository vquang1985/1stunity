export type ElementType = 'Fire' | 'Wood' | 'Water' | 'Light' | 'Dark' | 'Heart' | 'None';

export type SpecialGemType = 'None' | 'LineH' | 'LineV' | 'Bomb3x3' | 'Rainbow';

export type ObstacleType = 'None' | 'WoodCrate' | 'CrackedEarth' | 'Fog' | 'Ice' | 'CountdownBarrel';

export type WeatherType = 'None' | 'SoutheastWind';

export type PortraitPosition = 'Left' | 'Center' | 'Right';

export type HeroRole = 'Warrior' | 'Strategist';

export type BossArchetype = 'None' | 'LuBo' | 'DongTrac' | 'OSao' | 'XichBich';

export interface Coord {
  row: number;
  col: number;
}

export interface TileData {
  id: string;
  row: number;
  col: number;
  gem: ElementType;
  special: SpecialGemType;
  obstacle: ObstacleType;
  obstacleHp: number;
  countdown: number;
}

export interface ClassBranch {
  id: string;
  name: string;
  role: HeroRole;
  description: string;
  atkBonusPct: number;
  intBonusPct: number;
  defBonusPct: number;
  hpBonusPct: number;
  passiveKey: 'FollowUpCombo4' | 'ObstacleShield' | 'ExtraBomb' | 'ShareMana20';
}

export type FactionType = 'Thuc' | 'Nguy' | 'Ngo' | 'DongTrac' | 'KhanVang';

export type HeadgearStyle =
  | 'dragonHelm'
  | 'strategistHat'
  | 'phoenixCrown'
  | 'emperorCrown'
  | 'hairpin'
  | 'yellowTurban'
  | 'ironHelm'
  | 'tyrantCrown'
  | 'bandana';

export type BeardStyle = 'none' | 'goatee' | 'longBeard' | 'wildBeard' | 'mustache';

export type WeaponStyle = 'spear' | 'fan' | 'halberd' | 'guandao' | 'sword' | 'bow' | 'staff' | 'ribbon' | 'axe';

export interface HeroAvatarVisual {
  headgear: HeadgearStyle;
  beard: BeardStyle;
  weapon: WeaponStyle;
  skinTone: string;
  hairColor: string;
  armorPrimary: string;
  armorAccent: string;
  bgFrom: string;
  bgTo: string;
  eyepatch?: boolean;
  feminine?: boolean;
}

export interface HeroSkill {
  id: string;
  name: string;
  description: string;
  skillKey: 'TrieuVan' | 'GiaCatLuong' | 'LuBo' | 'ChuDu' | 'DieuThuyen';
}

export interface HeroData {
  id: string;
  name: string;
  title: string;
  faction: FactionType;
  role: HeroRole;
  element: Exclude<ElementType, 'Heart' | 'None'>;
  baseRarity: 3 | 4 | 5;
  baseAtk: number;
  baseInt: number;
  baseDef: number;
  baseHp: number;
  baseSpd: number; // 80..160 (max 2x slowest)
  baseMaxMana: number;
  activeSkill: HeroSkill;
  passiveName: string;
  passiveDescription: string;
  classBranches: [ClassBranch, ClassBranch];
  portraitColor: string;
  monogram: string;
  avatar: HeroAvatarVisual;
}

export interface HeroInstance {
  heroId: string;
  level: number;
  stars: number; // 1..6
  shards: number;
  selectedBranchId: string | null;
  affinity: number;
}

export interface HeroRuntimeState {
  heroId: string;
  data: HeroData;
  instance: HeroInstance;
  atk: number;
  int: number;
  def: number;
  spd: number; // 80..160 (clamped max 2x slowest)
  maxHp: number;
  currentHp: number;
  maxMana: number;
  currentMana: number;
  atbProgress: number; // 0..100 real-time attack gauge
  atbSpeed: number; // % per second proportional to spd
  activeBranch: ClassBranch | null;
}

export interface EnemyConfig {
  id: string;
  name: string;
  title: string;
  element: Exclude<ElementType, 'Heart' | 'None'>;
  isBoss: boolean;
  bossArchetype: BossArchetype;
  maxHp: number;
  atk: number;
  def: number;
  spd: number; // 80..160 (max 2x slowest)
  attackInterval: number;
  centerCol: number;
  colWidth: number;
}

export interface EnemyRuntimeState {
  config: EnemyConfig;
  currentHp: number;
  spd: number; // 80..160
  turnsUntilAttack: number;
  turnsElapsed: number;
  atbProgress: number; // 0..100 real-time attack gauge
  atbSpeed: number; // % per second proportional to spd
  halfHpTriggered: boolean;
  burnTurns: number;
  burnDamage: number;
  charmTurns: number;
}

export interface InitialObstacleConfig {
  row: number;
  col: number;
  obstacle: ObstacleType;
  obstacleHp: number;
  countdown?: number;
}

export interface StageConfig {
  id: string;
  chapter: number;
  year: number;
  name: string;
  subtitle: string;
  turnLimit: number;
  weather: WeatherType;
  bgGradient: string;
  initialObstacles: InitialObstacleConfig[];
  enemies: EnemyConfig[];
  preBattleDialogueId: string;
  midBattleDialogueId: string;
  postBattleDialogueId: string;
  rewardHeroId?: string;
  unlockFeature?: string;
}

export interface DialogueChoice {
  label: string;
  affinityHeroId?: string;
  affinityDelta?: number;
  nextLineIndex?: number;
}

export interface DialogueLine {
  speaker: string;
  portraitId: string;
  position: PortraitPosition;
  text: string;
  vfx?: 'ScreenShake' | 'FlashWhite' | 'RedFlash' | 'GlitchEffect' | 'FireStorm_FullScreen' | 'FogSpread' | 'StarUpAura' | '';
  sfx?: string;
  triggerGameplay?: string;
  choices?: DialogueChoice[];
}

export interface DialogueSceneData {
  sceneId: string;
  backgroundId: string;
  lines: DialogueLine[];
}

export interface PlayerResources {
  gold: number;
  strategyBooks: number;
  breakthroughGems: number;
  promotionSeals: number;
  recruitScrolls: number;
}

export interface SaveStateData {
  highestUnlockedChapter: number;
  clearedStageIds: string[];
  unlockedFeatures: string[];
  resources: PlayerResources;
  heroes: Record<string, HeroInstance>;
  teamIds: string[];
  soundEnabled: boolean;
}

export interface FloatingDamage {
  id: string;
  targetEnemyId: string | 'TEAM';
  text: string;
  color: string;
}
