// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, day summary and year over.
//
// ?seed=N fixes the weather. ?shot=start|play|harvest|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_DAY_END, EVENT_YEAR_OVER } from './world.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE,
  bedAtPoint, createRenderer, endDayAtPoint, shopRowAtPoint, toolRowAtPoint,
  wellAtPoint,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = 1280;
canvas.height = 720;
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Convert a point inside the canvas element to logical 1280x720 coordinates. */
function toLogical(clientX, clientY, rectWidth, rectHeight) {
  return {
    x: (clientX / rectWidth) * 1280,
    y: (clientY / rectHeight) * 720,
  };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toLogical);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest for coins.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (world.state.earnedTotal > best) {
      best = world.state.earnedTotal;
      saveBest(best);
    }
    announce(`The year is over. You earned ${world.state.earnedTotal} coins.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const toolIndex = input.takeTool(actions);
    if (toolIndex >= 0) {
      world.state.tool = TOOLS[toolIndex];
      announce(`${TOOLS[toolIndex] === 'can' ? 'Watering can' : TOOLS[toolIndex]} selected.`);
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PAUSED)) startGame();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_SUMMARY) {
      if (actions & ACTION_CONFIRM) {
        if (world.state.yearOver) endYear();
        else {
          screen = SCREEN_PLAY;
          announce('A new day in the garden.');
        }
      }
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_END_DAY) {
      world.endDay();
      audio.dayEnd();
      screen = world.state.yearOver ? SCREEN_OVER : SCREEN_SUMMARY;
      if (world.state.yearOver) endYear();
      return;
    }
    if (actions & 512) {
      if (world.refillCan()) audio.water();
      return;
    }
    const move = input.takeMove();
    if (move[0] !== 0 || move[1] !== 0) world.moveCursor(move[0], move[1]);
    if (actions & ACTION_CONFIRM) {
      const used = world.useToolAt(world.state.cursor.col, world.state.cursor.row);
      if (used === 'plant') audio.plant();
      else if (used === 'water') audio.water();
      else if (used === 'harvest') audio.harvest();
      else audio.error();
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_SUMMARY) {
      if (world.state.yearOver) endYear();
      else screen = SCREEN_PLAY;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const bed = bedAtPoint(click.x, click.y);
    if (bed) {
      world.state.cursor = { col: bed.col, row: bed.row };
      const used = world.useToolAt(bed.col, bed.row);
      if (used === 'plant') audio.plant();
      else if (used === 'water') audio.water();
      else if (used === 'harvest') audio.harvest();
      else audio.error();
      return;
    }
    const shopCrop = shopRowAtPoint(click.x, click.y);
    if (shopCrop) {
      if (world.buySeed(shopCrop)) audio.buy();
      else audio.error();
      return;
    }
    const toolIndex = toolRowAtPoint(click.x, click.y);
    if (toolIndex !== null && toolIndex >= 0) {
      world.state.tool = TOOLS[toolIndex];
      return;
    }
    if (wellAtPoint(click.x, click.y)) {
      if (world.refillCan()) audio.water();
      return;
    }
    if (endDayAtPoint(click.x, click.y)) {
      world.endDay();
      audio.dayEnd();
      screen = world.state.yearOver ? SCREEN_OVER : SCREEN_SUMMARY;
      if (world.state.yearOver) endYear();
    }
  }

  function step() {
    const event = world.tick(STEP);
    if (event & EVENT_DAY_END) {
      audio.dayEnd();
      screen = SCREEN_SUMMARY;
      announce(`Day over. Earned ${world.state.lastDaySummary.earned} coins today.`);
    } else if (event & EVENT_YEAR_OVER) {
      endYear();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunnypatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
