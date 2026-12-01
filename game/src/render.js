// The canvas painter: the garden beds and their crops at every growth stage,
// the gardener with the watering can in hand, the seed and harvest inventories,
// the shop, the well, and the season calendar — all drawn from the world state,
// so what the screenshots show is what the player sees.

import {
  BEDS, CROPS, CROP_ORDER, DAY_SECONDS, DAYS_PER_SEASON, FIELD, FONT,
  GRID, PALETTE, SEASONS, TOOLS, WATER,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_OVER = 'over';

/** Right-hand panel layout, shared with the click hit-tests. */
export const PANEL = { x: 872, y: 96, w: 368, h: 548 };
export const SHOP_ROWS = { y: 236, h: 36 };
export const TOOL_ROWS = { y: 486, h: 24 };
export const WELL_BUTTON = { x: 892, y: 612, w: 168, h: 28 };
export const END_DAY_BUTTON = { x: 1072, y: 612, w: 168, h: 28 };

function bedRect(col, row) {
  return {
    x: BEDS.x + col * BEDS.cell,
    y: BEDS.y + row * BEDS.cell,
    w: BEDS.bedW,
    h: BEDS.bedH,
  };
}

/** Which bed (or null) a logical point falls on. */
export function bedAtPoint(x, y) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const r = bedRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row };
    }
  }
  return null;
}

/** Which shop row (crop id) a logical point falls on, or null. */
export function shopRowAtPoint(x, y) {
  if (x < PANEL.x + 12 || x > PANEL.x + PANEL.w - 12) return null;
  const index = Math.floor((y - SHOP_ROWS.y) / SHOP_ROWS.h);
  if (index < 0 || index >= CROP_ORDER.length) return null;
  return CROP_ORDER[index];
}

/** Which tool row a logical point falls on (0-4), or null. */
export function toolRowAtPoint(x, y) {
  if (x < PANEL.x + 12 || x > PANEL.x + PANEL.w - 12) return null;
  const index = Math.floor((y - TOOL_ROWS.y) / TOOL_ROWS.h);
  if (index < 0 || index >= TOOLS.length) return null;
  return index;
}

function pointIn(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function wellAtPoint(x, y) {
  return pointIn(WELL_BUTTON, x, y);
}

export function endDayAtPoint(x, y) {
  return pointIn(END_DAY_BUTTON, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function roundRect(x, y, w, h, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align = 'left', weight = '600') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawSky(state) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    if (state.weather === 'rain') {
      gradient.addColorStop(0, '#7d9bb5');
      gradient.addColorStop(1, '#b9c9c9');
    } else if (state.weather === 'cloudy') {
      gradient.addColorStop(0, '#a8c8d8');
      gradient.addColorStop(1, '#e8efe0');
    } else {
      gradient.addColorStop(0, PALETTE.skyTop);
      gradient.addColorStop(1, PALETTE.skyBottom);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun or rain clouds, by the weather.
    if (state.weather !== 'rain') {
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(1180, 52, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[220, 44, 1], [520, 30, 0.7], [820, 52, 0.85]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass under the garden and the panel.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 96, FIELD.width, FIELD.height - 96);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = 20 + ((i * 173) % 1240);
      const gy = 660 + ((i * 97) % 48);
      ctx.fillRect(gx, gy, 3, 7);
    }
  }

  function drawCrop(bed, rect) {
    const crop = CROPS[bed.crop];
    const cx = rect.x + rect.w / 2;
    const baseY = rect.y + rect.h - 14;
    const grow = bed.stage / (crop.stages - 1);
    const ready = bed.stage >= crop.stages - 1;
    // Moisture tint: wet soil is dark.
    ctx.fillStyle = bed.moisture > 25 ? PALETTE.soilWet : PALETTE.soil;
    ctx.fillRect(rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8);
    // Ripe crops get a soft golden glow so they read at a glance.
    if (ready) {
      ctx.fillStyle = 'rgba(255,212,59,0.35)';
      ctx.fillRect(rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8);
    }
    if (bed.stage === 0) {
      // Seeds: three small dots in a row.
      ctx.fillStyle = '#e9d8a6';
      for (const dx of [-24, 0, 24]) {
        ctx.beginPath();
        ctx.arc(cx + dx, baseY - 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const height = 12 + grow * 42;
    // Stem.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - height);
    ctx.stroke();
    // Leaves, bigger as the plant grows.
    ctx.fillStyle = crop.leaf;
    const leafR = 6 + grow * 8;
    ctx.beginPath();
    ctx.ellipse(cx - 12, baseY - height * 0.55, leafR, leafR * 0.55, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 12, baseY - height * 0.7, leafR, leafR * 0.55, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Fruit, only on a mature plant.
    if (ready) {
      ctx.fillStyle = crop.fruit;
      if (crop.fruitShape === 'flower') {
        for (let p = 0; p < 8; p += 1) {
          const a = (p / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 13, baseY - height - 6 + Math.sin(a) * 13, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#8d5a2b';
        ctx.beginPath();
        ctx.arc(cx, baseY - height - 6, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.fruitShape === 'cone') {
        ctx.beginPath();
        ctx.moveTo(cx - 9, baseY - height + 4);
        ctx.lineTo(cx + 9, baseY - height + 4);
        ctx.lineTo(cx, baseY - 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = crop.leaf;
        ctx.fillRect(cx - 8, baseY - height - 2, 16, 5);
      } else {
        const r = crop.id === 'pumpkin' ? 15 : 10;
        ctx.beginPath();
        ctx.arc(cx, baseY - height - 2, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(cx - r * 0.3, baseY - height - 2 - r * 0.3, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Water drops on a freshly watered bed.
    if (bed.moisture > 70) {
      ctx.fillStyle = PALETTE.water;
      for (const [dx, dy] of [[-30, -14], [30, -20], [0, -26]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, rect.y + rect.h + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawBeds(state) {
    // Wooden fence around the garden.
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(BEDS.x - 14, BEDS.y - 14, GRID.cols * BEDS.cell + 6, 10);
    ctx.fillRect(BEDS.x - 14, BEDS.y + GRID.rows * BEDS.cell - 8, GRID.cols * BEDS.cell + 6, 10);
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) {
        const rect = bedRect(col, row);
        const bed = state.beds[row * GRID.cols + col];
        ctx.fillStyle = PALETTE.bedEdge;
        roundRect(rect.x, rect.y, rect.w, rect.h, 10);
        ctx.fill();
        if (bed.crop === null) {
          ctx.fillStyle = PALETTE.soil;
          ctx.fillRect(rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8);
          ctx.fillStyle = 'rgba(0,0,0,0.15)';
          for (let i = 0; i < 3; i += 1) ctx.fillRect(rect.x + 14, rect.y + 18 + i * 26, rect.w - 28, 3);
        } else {
          drawCrop(bed, rect);
        }
        // Moisture bar along the bed's foot.
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(rect.x + 8, rect.y + rect.h - 8, rect.w - 16, 4);
        ctx.fillStyle = PALETTE.water;
        ctx.fillRect(rect.x + 8, rect.y + rect.h - 8, (rect.w - 16) * (bed.moisture / 100), 4);
        // Cursor ring on the gardener's bed.
        if (state.cursor.col === col && state.cursor.row === row) {
          ctx.strokeStyle = PALETTE.highlight;
          ctx.lineWidth = 4;
          roundRect(rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 12);
          ctx.stroke();
        }
      }
    }
  }

  /** The gardener, standing at the cursor bed's near-left corner with the watering can in hand. */
  function drawGardener(state) {
    const rect = bedRect(state.cursor.col, state.cursor.row);
    const x = rect.x + 26;
    const y = rect.y + rect.h - 2;
    const s = 0.8;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 34, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs and green overalls.
    ctx.fillStyle = '#2f6b3a';
    ctx.fillRect(-13, 12, 10, 22);
    ctx.fillRect(3, 12, 10, 22);
    ctx.fillStyle = '#40916c';
    roundRect(-16, -8, 32, 22, 6);
    ctx.fill();
    // Arms: the right one reaches forward holding the can.
    ctx.strokeStyle = '#f1c27d';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(-24, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(30, 2);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(0, -20, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath();
    ctx.ellipse(0, -28, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-11, -38, 22, 11);
    ctx.fillStyle = '#bc6c25';
    ctx.fillRect(-11, -30, 22, 3);
    // The watering can, always in hand.
    ctx.fillStyle = '#4dabf7';
    roundRect(28, -6, 26, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#1971c2';
    ctx.fillRect(28, -10, 26, 5);
    ctx.strokeStyle = '#1971c2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, 2);
    ctx.lineTo(14, -8);
    ctx.stroke();
    ctx.fillStyle = '#a5d8ff';
    ctx.beginPath();
    ctx.arc(13, -9, 4, 0, Math.PI * 2);
    ctx.fill();
    // Water drops when the can is the selected tool.
    if (state.tool === 'can') {
      ctx.fillStyle = PALETTE.water;
      for (const [dx, dy] of [[0, 0], [6, 8], [-4, 10]]) {
        ctx.beginPath();
        ctx.arc(10 + dx, 2 + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(43,33,24,0.85)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    text('🌻 Sunnypatch Garden', 24, 33, 26, '#fff8e7', 'left', '800');
    // Coins.
    ctx.fillStyle = PALETTE.coin;
    ctx.beginPath();
    ctx.arc(400, 32, 13, 0, Math.PI * 2);
    ctx.fill();
    text('¢', 400, 33, 16, '#7a5b00', 'center', '800');
    text(`${state.coins} coins`, 420, 33, 22, '#fff8e7');
    // Season calendar: season name, day dots, and the day clock.
    const calX = 560;
    text(`${SEASONS[state.season]}  Day ${state.dayInSeason}/${DAYS_PER_SEASON}`, calX, 22, 17, '#ffd43b', 'left', '700');
    for (let i = 0; i < DAYS_PER_SEASON; i += 1) {
      const dx = calX + i * 24;
      ctx.fillStyle = i < state.dayInSeason ? '#ffd43b' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(dx + 8, 46, 7, 0, Math.PI * 2);
      ctx.fill();
      if (i === state.dayInSeason - 1) {
        ctx.strokeStyle = '#fff8e7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx + 8, 46, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    text(`Year day ${state.day}/40`, calX + 250, 33, 16, '#fff8e7');
    // Weather and the day clock.
    const weatherIcon = state.weather === 'rain' ? '🌧 Rain' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny';
    text(weatherIcon, 1010, 22, 16, '#fff8e7');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(1010, 38, 150, 10);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(1010, 38, 150 * (state.timeLeft / DAY_SECONDS), 10);
    text(`Day ends in ${Math.ceil(state.timeLeft)}s`, 1165, 43, 13, '#fff8e7');
  }

  function drawPanel(state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
    ctx.stroke();
    text('🧺 Seed Shop — click to buy', PANEL.x + 16, PANEL.y + 22, 18, PALETTE.text, 'left', '700');
    text('Seeds', PANEL.x + 16, SHOP_ROWS.y - 14, 14, PALETTE.muted);
    text('Price', PANEL.x + 236, SHOP_ROWS.y - 14, 14, PALETTE.muted);
    text('Owned', PANEL.x + 306, SHOP_ROWS.y - 14, 14, PALETTE.muted);
    CROP_ORDER.forEach((id, index) => {
      const crop = CROPS[id];
      const y = SHOP_ROWS.y + index * SHOP_ROWS.h;
      ctx.fillStyle = index % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0)';
      ctx.fillRect(PANEL.x + 12, y, PANEL.w - 24, SHOP_ROWS.h - 4);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(PANEL.x + 30, y + 20, 9, 0, Math.PI * 2);
      ctx.fill();
      text(crop.name, PANEL.x + 48, y + 20, 16, PALETTE.text);
      text(`${crop.cost}¢`, PANEL.x + 236, y + 20, 16, PALETTE.text);
      text(`${state.seeds[id]}`, PANEL.x + 306, y + 20, 16, PALETTE.text, 'left', '800');
    });
    // Harvest basket.
    const hy = SHOP_ROWS.y + CROP_ORDER.length * SHOP_ROWS.h + 8;
    text('🧺 Harvest Basket', PANEL.x + 16, hy, 18, PALETTE.text, 'left', '700');
    text(`Tomato ×${state.harvest.tomato}    Carrot ×${state.harvest.carrot}`, PANEL.x + 16, hy + 24, 15, PALETTE.text);
    text(`Pumpkin ×${state.harvest.pumpkin}    Sunflower ×${state.harvest.sunflower}`, PANEL.x + 16, hy + 44, 15, PALETTE.text);
    text(`Earned total: ${state.earnedTotal}¢`, PANEL.x + 16, hy + 64, 15, PALETTE.muted);
    // Tool picker.
    text('🛠 Tools — keys 1-5', PANEL.x + 16, TOOL_ROWS.y - 8, 18, PALETTE.text, 'left', '700');
    TOOLS.forEach((tool, index) => {
      const y = TOOL_ROWS.y + index * TOOL_ROWS.h;
      const selected = state.tool === tool;
      ctx.fillStyle = selected ? PALETTE.button : 'rgba(0,0,0,0.05)';
      roundRect(PANEL.x + 12, y, PANEL.w - 24, TOOL_ROWS.h - 4, 6);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.buttonEdge;
        ctx.lineWidth = 2;
        roundRect(PANEL.x + 12, y, PANEL.w - 24, TOOL_ROWS.h - 4, 6);
        ctx.stroke();
      }
      const label = tool === 'can' ? '💧 Watering Can' : `🌱 ${CROPS[tool].name} Seed`;
      text(`${index + 1}  ${label}`, PANEL.x + 24, y + 13, 15, PALETTE.text);
      if (tool === 'can') text(`water ${state.water}/${WATER.max}`, PANEL.x + PANEL.w - 24, y + 13, 14, PALETTE.muted, 'right');
      else text(`×${state.seeds[tool]}`, PANEL.x + PANEL.w - 24, y + 13, 14, PALETTE.muted, 'right');
    });
    // Well and End Day buttons.
    ctx.fillStyle = PALETTE.button;
    roundRect(WELL_BUTTON.x, WELL_BUTTON.y, WELL_BUTTON.w, WELL_BUTTON.h, 8);
    ctx.fill();
    text('⛲ Well — refill can', WELL_BUTTON.x + WELL_BUTTON.w / 2, WELL_BUTTON.y + 15, 15, PALETTE.text, 'center', '700');
    ctx.fillStyle = '#e599f7';
    roundRect(END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 8);
    ctx.fill();
    text('🌙 End Day (E)', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 15, 15, PALETTE.text, 'center', '700');
  }

  function drawBottomBar(state) {
    ctx.fillStyle = 'rgba(43,33,24,0.85)';
    ctx.fillRect(0, 656, FIELD.width, 64);
    text('Arrows/WASD move  •  1-5 tools  •  Space plant / water / harvest  •  Click a bed to use the tool  •  F refill can  •  E end day  •  P pause', 24, 678, 15, '#fff8e7');
    text(state.message, 24, 702, 15, '#ffd43b');
  }

  function drawOverlay(title, lines, hint) {
    ctx.fillStyle = 'rgba(20,16,10,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(340, 150, 600, 380, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(340, 150, 600, 380, 18);
    ctx.stroke();
    text(title, 640, 200, 34, PALETTE.text, 'center', '800');
    lines.forEach((line, index) => {
      text(line, 640, 258 + index * 34, 19, PALETTE.text, 'center');
    });
    text(hint, 640, 258 + lines.length * 34 + 30, 16, PALETTE.muted, 'center');
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(state);
    drawTopBar(state);
    drawBeds(state);
    drawGardener(state);
    drawPanel(state);
    drawBottomBar(state);

    if (screen === SCREEN_TITLE) {
      drawOverlay('🌻 Sunnypatch Garden', [
        'Plant seeds, water them with your can,',
        'and harvest ripe crops for coins.',
        'Four seasons, four crops —',
        'tomatoes pay fast, pumpkins pay big.',
        '',
        `Best year so far: ${best} coins`,
      ], 'Press Space or click to start  •  Arrows move, 1-5 pick a tool');
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('Paused', ['The garden waits for you.'], 'Press P or Space to keep gardening');
    } else if (screen === SCREEN_SUMMARY && state.lastDaySummary) {
      const s = state.lastDaySummary;
      drawOverlay(`Day ${s.day} done — ${s.season}`, [
        `🌱 Planted: ${s.planted}    🧺 Harvested: ${s.harvested}`,
        `💰 Earned today: ${s.earned} coins`,
        `🪙 Coins in pocket: ${s.coins}`,
        '',
        s.season === 'Winter' && s.day >= 40 ? 'The year is nearly over…' : 'A new day dawns in the garden.',
      ], 'Press Space or click to start the next day');
    } else if (screen === SCREEN_OVER) {
      drawOverlay('🌻 The year is over!', [
        `You earned ${state.earnedTotal} coins this year.`,
        `Harvested: ${CROP_ORDER.map((id) => `${CROPS[id].name} ×${state.harvest[id]}`).join(', ')}`,
        '',
        `Best year so far: ${best} coins`,
      ], 'Press R to plant a new year');
    }
  }

  return { draw };
}
