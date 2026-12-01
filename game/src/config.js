// Every tuning number and colour for Sunnypatch Garden in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One in-game day lasts this long in real seconds. */
export const DAY_SECONDS = 75;

/** Days in each season; a full year is four seasons of ten days. */
export const DAYS_PER_SEASON = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** Growth speed multiplier per season: winter is slow, spring is kind. */
export const SEASON_GROWTH = [1.25, 1.0, 0.8, 0.45];

/** The garden bed grid. */
export const GRID = { cols: 6, rows: 4 };
/** Where the beds sit in the logical playfield. */
export const BEDS = { x: 48, y: 118, cell: 132, gap: 10, bedW: 122, bedH: 96 };

export const WATER = { max: 10, refillCost: 0, start: 10 };
export const MOISTURE = { plant: 55, watered: 100, drainPerSecond: 3.5, rainPerSecond: 12 };

export const START_COINS = 20;
export const START_SEEDS = { tomato: 3, carrot: 3, pumpkin: 1, sunflower: 3 };

/**
 * The four crops. stages is how many visible growth stages the crop passes
 * through (seed, sprout, growing... mature); secondsPerStage is the time a
 * watered bed needs per stage at Summer speed; sell is the coins a harvest
 * pays; cost is the shop price of one seed.
 */
export const CROPS = {
  tomato: {
    id: 'tomato', name: 'Tomato', cost: 3, sell: 8, stages: 4, secondsPerStage: 9,
    leaf: '#2f9e44', fruit: '#e03131', fruitShape: 'round',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', cost: 2, sell: 5, stages: 3, secondsPerStage: 7,
    leaf: '#40a02c', fruit: '#f76707', fruitShape: 'cone',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', cost: 5, sell: 15, stages: 5, secondsPerStage: 11,
    leaf: '#2b8a3e', fruit: '#f08c00', fruitShape: 'round',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', cost: 2, sell: 6, stages: 4, secondsPerStage: 8,
    leaf: '#37b24d', fruit: '#ffd43b', fruitShape: 'flower',
  },
};
export const CROP_ORDER = ['tomato', 'carrot', 'pumpkin', 'sunflower'];

/** Tool ids: the four seeds plus the watering can. Number keys 1-5 select them. */
export const TOOLS = ['tomato', 'carrot', 'pumpkin', 'sunflower', 'can'];

export const WEATHERS = ['sunny', 'cloudy', 'rain'];

export const PALETTE = {
  skyTop: '#8ecae6',
  skyBottom: '#d8f3dc',
  grass: '#74c69d',
  grassDark: '#52b788',
  fence: '#8d6b4a',
  soil: '#7b4b2a',
  soilDark: '#5f3a20',
  soilWet: '#4e2e18',
  bedEdge: '#a4713f',
  panel: '#fff8e7',
  panelEdge: '#d9b380',
  text: '#2b2118',
  muted: '#7a6a58',
  coin: '#f2c94c',
  water: '#4dabf7',
  highlight: '#ffd43b',
  danger: '#e03131',
  button: '#95d5b2',
  buttonEdge: '#40916c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest (most coins earned in one year) is kept between visits. */
export const BEST_KEY = 'sunnypatch-garden.best-coins';
