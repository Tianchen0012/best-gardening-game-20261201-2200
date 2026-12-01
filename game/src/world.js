// The garden simulation: beds, crops, water, seasons and days. Nothing here
// draws anything; the renderer paints this state, and input (or the shot
// autopilot) calls these same functions, so a screenshot stages the real rules.

import {
  CROPS, CROP_ORDER, DAY_SECONDS, DAYS_PER_SEASON, GRID, MOISTURE,
  SEASON_GROWTH, SEASONS, START_COINS, START_SEEDS, WATER, WEATHERS,
} from './config.js';

export const EVENT_DAY_END = 1;
export const EVENT_YEAR_OVER = 2;

/** A fresh empty bed: no crop, dry soil. */
function emptyBed() {
  return { crop: null, stage: 0, progress: 0, moisture: 0 };
}

export function createWorld(random) {
  const state = {
    day: 1,
    dayInSeason: 1,
    season: 0,
    weather: 'sunny',
    timeLeft: DAY_SECONDS,
    coins: START_COINS,
    earnedTotal: 0,
    earnedToday: 0,
    harvestedToday: 0,
    plantedToday: 0,
    water: WATER.start,
    seeds: { ...START_SEEDS },
    harvest: { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0 },
    beds: [],
    cursor: { col: 2, row: 1 },
    tool: 'tomato',
    message: 'Welcome to Sunnypatch! Plant seeds, water them, harvest for coins.',
    lastDaySummary: null,
    yearOver: false,
  };

  /** Pick today's weather from the seeded random: mostly sunny, sometimes rain. */
  function rollWeather() {
    const roll = random();
    state.weather = roll < 0.18 ? 'rain' : roll < 0.45 ? 'cloudy' : 'sunny';
  }

  function reset() {
    state.day = 1;
    state.dayInSeason = 1;
    state.season = 0;
    state.timeLeft = DAY_SECONDS;
    state.coins = START_COINS;
    state.earnedTotal = 0;
    state.earnedToday = 0;
    state.harvestedToday = 0;
    state.plantedToday = 0;
    state.water = WATER.start;
    state.seeds = { ...START_SEEDS };
    state.harvest = { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0 };
    state.beds = Array.from({ length: GRID.cols * GRID.rows }, emptyBed);
    state.cursor = { col: 2, row: 1 };
    state.tool = 'tomato';
    state.message = 'Welcome to Sunnypatch! Plant seeds, water them, harvest for coins.';
    state.lastDaySummary = null;
    state.yearOver = false;
    rollWeather();
  }

  function bedAt(col, row) {
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
    return state.beds[row * GRID.cols + col];
  }

  function seasonName() {
    return SEASONS[state.season];
  }

  function isReady(bed) {
    return bed.crop !== null && bed.stage >= CROPS[bed.crop].stages - 1;
  }

  /** Plant the selected seed in a bed: needs an empty bed and a seed to spare. */
  function plantAt(col, row, cropId) {
    const bed = bedAt(col, row);
    const crop = CROPS[cropId];
    if (!bed || !crop) return false;
    if (bed.crop !== null) {
      state.message = 'That bed is already planted.';
      return false;
    }
    if (state.seeds[cropId] <= 0) {
      state.message = `No ${crop.name} seeds left — buy more in the shop!`;
      return false;
    }
    state.seeds[cropId] -= 1;
    bed.crop = cropId;
    bed.stage = 0;
    bed.progress = 0;
    bed.moisture = MOISTURE.plant;
    state.plantedToday += 1;
    state.message = `Planted a ${crop.name} seed. Water it to help it grow!`;
    return true;
  }

  /** Pour one unit of water on a bed: needs water in the can and a planted crop. */
  function waterAt(col, row) {
    const bed = bedAt(col, row);
    if (!bed) return false;
    if (bed.crop === null) {
      state.message = 'Nothing planted here to water.';
      return false;
    }
    if (state.water <= 0) {
      state.message = 'The can is empty! Click the well to refill it.';
      return false;
    }
    state.water -= 1;
    bed.moisture = MOISTURE.watered;
    state.message = `Watered the ${CROPS[bed.crop].name}.`;
    return true;
  }

  /** Harvest a mature crop: it pays its sell price in coins at once. */
  function harvestAt(col, row) {
    const bed = bedAt(col, row);
    if (!bed || bed.crop === null) return false;
    if (!isReady(bed)) {
      state.message = `The ${CROPS[bed.crop].name} is not ripe yet — keep watering it.`;
      return false;
    }
    const crop = CROPS[bed.crop];
    state.coins += crop.sell;
    state.earnedTotal += crop.sell;
    state.earnedToday += crop.sell;
    state.harvestedToday += 1;
    state.harvest[bed.crop] += 1;
    state.message = `Harvested a ${crop.name} for ${crop.sell} coins!`;
    bed.crop = null;
    bed.stage = 0;
    bed.progress = 0;
    bed.moisture = 0;
    return true;
  }

  /** Use the selected tool on the cursor bed (or a clicked bed): seeds plant, the can waters, and a ripe crop is always harvested first. */
  function useToolAt(col, row) {
    const bed = bedAt(col, row);
    if (!bed) return 'none';
    if (bed.crop !== null && isReady(bed)) {
      return harvestAt(col, row) ? 'harvest' : 'none';
    }
    if (state.tool === 'can') return waterAt(col, row) ? 'water' : 'none';
    return plantAt(col, row, state.tool) ? 'plant' : 'none';
  }

  /** Buy one seed of a crop from the shop, if the coins cover it. */
  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (!crop) return false;
    if (state.coins < crop.cost) {
      state.message = `Not enough coins for ${crop.name} seeds (${crop.cost} coins).`;
      return false;
    }
    state.coins -= crop.cost;
    state.seeds[cropId] += 1;
    state.message = `Bought a ${crop.name} seed for ${crop.cost} coins.`;
    return true;
  }

  /** Refill the watering can at the well: free, and instant. */
  function refillCan() {
    if (state.water >= WATER.max) {
      state.message = 'The can is already full.';
      return false;
    }
    state.water = WATER.max;
    state.message = 'Refilled the watering can at the well.';
    return true;
  }

  /** Move the gardener's cursor one bed in a direction, staying inside the garden. */
  function moveCursor(dCol, dRow) {
    state.cursor.col = Math.min(GRID.cols - 1, Math.max(0, state.cursor.col + dCol));
    state.cursor.row = Math.min(GRID.rows - 1, Math.max(0, state.cursor.row + dRow));
  }

  /** Close the day: bank the summary, advance the calendar, start a fresh day. */
  function endDay() {
    state.lastDaySummary = {
      day: state.day,
      season: seasonName(),
      earned: state.earnedToday,
      harvested: state.harvestedToday,
      planted: state.plantedToday,
      coins: state.coins,
    };
    state.earnedToday = 0;
    state.harvestedToday = 0;
    state.plantedToday = 0;
    state.day += 1;
    state.dayInSeason += 1;
    if (state.dayInSeason > DAYS_PER_SEASON) {
      state.dayInSeason = 1;
      state.season += 1;
    }
    if (state.season >= SEASONS.length) {
      state.yearOver = true;
      state.message = 'The year is over! What a harvest.';
      return EVENT_YEAR_OVER;
    }
    state.timeLeft = DAY_SECONDS;
    rollWeather();
    state.message = `${seasonName()}, day ${state.dayInSeason} — a ${state.weather} day.`;
    return EVENT_DAY_END;
  }

  /**
   * Advance the world by dt seconds: crops grow on moist soil (faster in kind
   * seasons, slower in winter), soil dries, rain waters every bed, and the
   * day clock runs down to the day-end event.
   */
  function tick(dt) {
    if (state.yearOver) return 0;
    const growth = SEASON_GROWTH[state.season];
    for (const bed of state.beds) {
      if (bed.crop === null) continue;
      if (state.weather === 'rain') bed.moisture = Math.min(100, bed.moisture + MOISTURE.rainPerSecond * dt);
      if (bed.moisture > 0) {
        const crop = CROPS[bed.crop];
        bed.progress += dt * growth;
        bed.moisture = Math.max(0, bed.moisture - MOISTURE.drainPerSecond * dt);
        if (bed.progress >= crop.secondsPerStage && bed.stage < crop.stages - 1) {
          bed.stage += 1;
          bed.progress = 0;
        }
      }
    }
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      return endDay();
    }
    return 0;
  }

  reset();

  return {
    state,
    reset,
    bedAt,
    seasonName,
    isReady,
    plantAt,
    waterAt,
    harvestAt,
    useToolAt,
    buySeed,
    refillCan,
    moveCursor,
    endDay,
    tick,
    cropList: CROP_ORDER.map((id) => CROPS[id]),
  };
}
