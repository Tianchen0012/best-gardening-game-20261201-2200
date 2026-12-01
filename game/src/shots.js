// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the
// real rules forward from a fresh world with a simple autopilot — plant empty
// beds in rotation, water the driest, harvest what is ripe, refill at the well —
// so the frame is what a short game really looks like and the same seed always
// gives the same frame.

import { STEP } from './config.js';
import { EVENT_DAY_END, EVENT_YEAR_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SUMMARY } from './render.js';

const START_SECONDS = 10;
const PLAY_SECONDS = 34;
const HARVEST_SECONDS = 58;
/** One autopilot action a second, so beds are planted in waves and the frame shows several growth stages at once. */
const ACTION_EVERY_STEPS = 60;

const ROTATION = ['tomato', 'carrot', 'pumpkin', 'sunflower', 'tomato', 'sunflower', 'carrot', 'pumpkin'];

/**
 * One autopilot action, in priority order: harvest a ripe bed (only while
 * harvesting is allowed), water a bed whose soil is drying out, plant an
 * empty bed, else water the driest bed.
 */
function autopilotAction(world, rotationIndex, allowHarvest) {
  const state = world.state;
  if (allowHarvest) {
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        const bed = world.bedAt(col, row);
        if (bed && bed.crop !== null && world.isReady(bed)) {
          world.harvestAt(col, row);
          state.cursor = { col, row };
          return rotationIndex;
        }
      }
    }
  }
  let driest = null;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const bed = world.bedAt(col, row);
      if (bed && bed.crop !== null && !world.isReady(bed) && (driest === null || bed.moisture < driest.bed.moisture)) {
        driest = { col, row, bed };
      }
    }
  }
  if (driest && driest.bed.moisture < 35) {
    if (state.water <= 0) world.refillCan();
    world.waterAt(driest.col, driest.row);
    state.cursor = { col: driest.col, row: driest.row };
    return rotationIndex;
  }
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const bed = world.bedAt(col, row);
      if (bed && bed.crop === null) {
        const cropId = ROTATION[rotationIndex % ROTATION.length];
        if (state.seeds[cropId] <= 0) world.buySeed(cropId);
        if (world.plantAt(col, row, cropId)) {
          state.cursor = { col, row };
          return rotationIndex + 1;
        }
      }
    }
  }
  if (driest) {
    if (state.water <= 0) world.refillCan();
    world.waterAt(driest.col, driest.row);
    state.cursor = { col: driest.col, row: driest.row };
  }
  return rotationIndex;
}

/**
 * Run the world forward for `seconds` of game time, one autopilot action per
 * second. Harvesting runs only for the first `harvestUntil` seconds, so a
 * scene can end with ripe crops still standing in the beds.
 */
function playForward(world, seconds, harvestUntil) {
  let rotationIndex = 0;
  let event = 0;
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const elapsed = index * STEP;
    if (index % ACTION_EVERY_STEPS === 0) rotationIndex = autopilotAction(world, rotationIndex, elapsed < harvestUntil);
    event = world.tick(STEP);
    if (event & (EVENT_DAY_END | EVENT_YEAR_OVER)) break;
  }
  return event;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. start: the first morning, seeds in and sprouting.
 * play: a busy mid-game garden at several growth stages. harvest: a garden
 * full of ripe crops with the basket filling. end: the first day's summary.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'end') {
    playForward(world, 200, 999);
    return { screen: SCREEN_SUMMARY, best: 0 };
  }
  if (name === 'harvest') {
    playForward(world, HARVEST_SECONDS, 40);
    world.state.tool = 'can';
    return { screen: SCREEN_PLAY, best: world.state.earnedTotal };
  }
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, 0);
    world.state.tool = 'can';
    return { screen: SCREEN_PLAY, best: world.state.earnedTotal };
  }
  playForward(world, START_SECONDS, 0);
  world.state.tool = 'tomato';
  return { screen: SCREEN_PLAY, best: 0 };
}
