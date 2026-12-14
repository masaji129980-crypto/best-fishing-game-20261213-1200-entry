// The renderer: everything the player sees is drawn here on one canvas.
// The sky changes with the time of day, the water shimmers, the angler
// stands on the pier, and the line, bobber and fish are drawn from the
// world's state — so a screenshot is always a true frame of the game.

import { DAY_SECONDS, PIER, SPOTS, VIEW, WATER_Y, timeOfDay } from './config.js';
import { PHASE } from './world.js';

const TAU = Math.PI * 2;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = dpr;
    this.canvas.width = VIEW.width * dpr;
    this.canvas.height = VIEW.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  draw(world) {
    const ctx = this.ctx;
    const time = timeOfDay(world.elapsed);
    this.drawSky(ctx, world, time);
    this.drawWater(ctx, world, time);
    this.drawDistantBoats(ctx, world);
    this.drawPier(ctx, world);
    this.drawAmbientFish(ctx, world);
    this.drawBiter(ctx, world);
    this.drawAnglerAndLine(ctx, world);
    this.drawSplashes(ctx, world);
    this.drawHud(ctx, world, time);
    if (world.phase === PHASE.TITLE) this.drawTitle(ctx, world);
    if (world.phase === PHASE.SHOP) this.drawShop(ctx, world);
    if (world.phase === PHASE.CAUGHT) this.drawCaughtCard(ctx, world);
    if (world.phase === PHASE.DAYOVER) this.drawDayOver(ctx, world);
    if (world.phase === PHASE.CASTING) this.drawCastMeter(ctx, world);
  }

  // --- scenery -------------------------------------------------------------
  drawSky(ctx, world, time) {
    const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    g.addColorStop(0, time.skyTop);
    g.addColorStop(0.55, time.skyMid);
    g.addColorStop(1, time.skyBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, WATER_Y + 2);
    // Sun or moon, low over the bay.
    const sunX = 1020;
    const sunY = time.id === 'dusk' ? 210 : 96;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 110);
    glow.addColorStop(0, time.sun);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 120, sunY - 120, 240, 240);
    ctx.fillStyle = time.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, time.id === 'dusk' ? 34 : 30, 0, TAU);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + world.time * 6 * (i + 1)) % 1500) - 120;
      const cy = 46 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 66, 16, 0, 0, TAU);
      ctx.ellipse(cx + 44, cy + 6, 44, 12, 0, 0, TAU);
      ctx.fill();
    }
    // Hills on the far shore.
    ctx.fillStyle = time.id === 'dusk' ? '#4a3560' : '#5d8a6a';
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.quadraticCurveTo(300, WATER_Y - 78, 640, WATER_Y - 18);
    ctx.quadraticCurveTo(980, WATER_Y - 64, 1280, WATER_Y - 8);
    ctx.lineTo(1280, WATER_Y);
    ctx.closePath();
    ctx.fill();
  }

  drawWater(ctx, world, time) {
    const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW.height);
    const deep = time.id === 'dusk' ? '#1d2f52' : '#14507e';
    const shallow = time.id === 'dusk' ? '#3f6d8f' : '#2f8fc4';
    g.addColorStop(0, shallow);
    g.addColorStop(1, deep);
    ctx.fillStyle = g;
    ctx.fillRect(0, WATER_Y, VIEW.width, VIEW.height - WATER_Y);
    // Sun glitter on the water.
    ctx.fillStyle = 'rgba(255,240,180,0.25)';
    for (let i = 0; i < 26; i += 1) {
      const x = 880 + Math.sin(world.time * 0.7 + i * 1.7) * 150 + i * 9;
      const y = WATER_Y + 14 + ((i * 37) % 130);
      const w = 26 + Math.sin(world.time * 2 + i) * 12;
      ctx.fillRect(x, y, w, 2);
    }
    // Rolling wave lines.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row += 1) {
      const y = WATER_Y + 34 + row * 72;
      ctx.beginPath();
      for (let x = 0; x <= VIEW.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + world.time * 1.4 + row * 2.1) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Ripples.
    for (const r of world.ripples) {
      ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.life * 0.7)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, TAU);
      ctx.stroke();
    }
  }

  drawDistantBoats(ctx, world) {
    ctx.fillStyle = '#2c3e50';
    for (let i = 0; i < 2; i += 1) {
      const bx = 700 + i * 260 + Math.sin(world.time * 0.1 + i) * 8;
      const by = WATER_Y + 8 + i * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 26, by);
      ctx.lineTo(bx + 26, by);
      ctx.lineTo(bx + 18, by + 10);
      ctx.lineTo(bx - 18, by + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(bx - 2, by - 26, 3, 26);
      ctx.fillStyle = '#e8e4d8';
      ctx.beginPath();
      ctx.moveTo(bx, by - 26);
      ctx.lineTo(bx + 20, by - 6);
      ctx.lineTo(bx, by - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2c3e50';
    }
  }

  drawPier(ctx, world) {
    // Wooden pier the angler stands on, jutting from the left.
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(0, WATER_Y - 4, PIER.x + PIER.deck, 12);
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(0, WATER_Y - 4, PIER.x + PIER.deck, 4);
    ctx.fillStyle = '#5a3d24';
    for (let i = 0; i < 5; i += 1) {
      const px = 18 + i * 56;
      ctx.fillRect(px, WATER_Y + 6, 10, 60);
    }
    // A bucket and a tackle box on the pier.
    ctx.fillStyle = '#b03a2e';
    ctx.beginPath();
    ctx.moveTo(238, WATER_Y - 4);
    ctx.lineTo(262, WATER_Y - 4);
    ctx.lineTo(258, WATER_Y + 22);
    ctx.lineTo(242, WATER_Y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e6b34';
    ctx.fillRect(286, WATER_Y - 18, 34, 14);
  }

  // --- fish ----------------------------------------------------------------
  drawFishShape(ctx, x, y, size, color, belly, dir, wobble, jumping = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.rotate(Math.sin(wobble) * 0.08 + (jumping ? -0.4 : 0));
    const len = size;
    const h = size * 0.34;
    // Tail.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(-len * 0.62, -h * 0.7);
    ctx.lineTo(-len * 0.62, h * 0.7);
    ctx.closePath();
    ctx.fill();
    // Body.
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.5, h, 0, 0, TAU);
    ctx.fill();
    // Belly.
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(len * 0.04, h * 0.32, len * 0.36, h * 0.5, 0, 0, TAU);
    ctx.fill();
    // Dorsal fin.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.1, -h * 0.8);
    ctx.lineTo(len * 0.16, -h * 0.8);
    ctx.lineTo(len * 0.02, -h * 1.25);
    ctx.closePath();
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#10202e';
    ctx.beginPath();
    ctx.arc(len * 0.3, -h * 0.18, Math.max(2, size * 0.045), 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(len * 0.3 + 1.5, -h * 0.18 - 1.5, Math.max(1, size * 0.02), 0, TAU);
    ctx.fill();
    // Gill line.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(len * 0.18, 0, h * 0.62, -1.1, 1.1);
    ctx.stroke();
    ctx.restore();
  }

  drawAmbientFish(ctx, world) {
    for (const f of world.fish) {
      this.drawFishShape(ctx, f.x, f.y, f.size, f.species.color, f.species.belly, f.dir, f.wobble);
    }
  }

  drawBiter(ctx, world) {
    const b = world.biter;
    if (!b) return;
    if (world.phase !== PHASE.NIBBLING && world.phase !== PHASE.BITING) return;
    const dir = b.x < world.hook.x ? 1 : -1;
    this.drawFishShape(ctx, b.x, b.y, b.species.length, b.species.color, b.species.belly, dir, world.time * 6);
    if (world.phase === PHASE.BITING) {
      // The bite reads in the frame: a big red "!" over the bobber.
      ctx.save();
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffdf3d';
      ctx.strokeStyle = '#a33c00';
      ctx.lineWidth = 7;
      const bx = world.bobber.x;
      const by = WATER_Y - 66 + Math.sin(world.time * 10) * 4;
      ctx.strokeText('!', bx, by);
      ctx.fillText('!', bx, by);
      ctx.restore();
    }
  }

  // --- angler, rod and line -------------------------------------------------
  drawAnglerAndLine(ctx, world) {
    const ax = 210;
    const ay = WATER_Y - 4;
    // Angler: a patient figure in a yellow raincoat and hat.
    ctx.save();
    ctx.translate(ax, ay);
    // Legs.
    ctx.strokeStyle = '#3b3b4d';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(-8, 0);
    ctx.moveTo(0, -52);
    ctx.lineTo(10, 0);
    ctx.stroke();
    // Body: raincoat.
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.moveTo(-16, -52);
    ctx.quadraticCurveTo(0, -62, 16, -52);
    ctx.lineTo(20, -96);
    ctx.quadraticCurveTo(0, -104, -20, -96);
    ctx.closePath();
    ctx.fill();
    // Head and hat.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(0, -112, 13, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2e6b34';
    ctx.beginPath();
    ctx.ellipse(0, -120, 22, 7, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(-9, -138, 18, 20);
    // Arms holding the rod.
    const rodAngle = this.rodAngle(world);
    const handX = Math.cos(rodAngle) * 26;
    const handY = -88 + Math.sin(rodAngle) * 26;
    ctx.strokeStyle = '#f2c230';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -92);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.restore();

    // Rod: from the hands out over the water.
    const hx = ax + Math.cos(rodAngle) * 26;
    const hy = ay - 88 + Math.sin(rodAngle) * 26;
    const tipX = ax + Math.cos(rodAngle) * 150;
    const tipY = ay - 88 + Math.sin(rodAngle) * 150;
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy + 8);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.arc(hx - 6, hy + 2, 6, 0, TAU);
    ctx.fill();

    // Line: from the rod tip down to the hook or bobber.
    const active = [PHASE.SINKING, PHASE.NIBBLING, PHASE.BITING, PHASE.FIGHTING].includes(world.phase);
    if (active || world.phase === PHASE.CASTING) {
      const endX = world.phase === PHASE.FIGHTING && world.fightFish ? world.fightFish.x : world.hook.x;
      const endY = world.phase === PHASE.FIGHTING && world.fightFish ? world.fightFish.y : world.hook.y;
      const midX = (tipX + endX) / 2;
      const sag = world.phase === PHASE.FIGHTING ? 8 + world.tension * 30 : 26;
      const midY = Math.max(tipY, (tipY + endY) / 2) + sag;
      // Tension colours the line: pale when slack, red when it is about to snap.
      const t = world.phase === PHASE.FIGHTING ? world.tension : 0.2;
      ctx.strokeStyle = t > 0.85 ? '#ff4d3d' : t > 0.62 ? '#ffb13d' : 'rgba(240,244,248,0.9)';
      ctx.lineWidth = world.phase === PHASE.FIGHTING ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(midX, midY, endX, endY);
      ctx.stroke();
      // Bobber, bobbing on the surface.
      if (world.phase !== PHASE.FIGHTING) {
        const bx = world.bobber.x || endX;
        const dip = world.bobber.dip || 0;
        ctx.fillStyle = '#ff5a3c';
        ctx.beginPath();
        ctx.arc(bx, WATER_Y + 2 - dip * 10, 9, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, WATER_Y - 4 - dip * 10, 9, Math.PI, 0);
        ctx.fill();
      }
      // The hooked fish, on the end of the line.
      if (world.phase === PHASE.FIGHTING && world.fightFish) {
        const f = world.fightFish;
        const jumping = f.jumpTimer > 5.4;
        const fy = jumping ? WATER_Y - 30 : f.y;
        const dir = Math.sin(world.time * 2.2) > 0 ? 1 : -1;
        this.drawFishShape(ctx, f.x, fy, f.species.length * 1.15, f.species.color, f.species.belly, dir, world.time * 8, jumping);
      }
    }
  }

  rodAngle(world) {
    if (world.phase === PHASE.FIGHTING) return -0.9 - world.tension * 0.25;
    if (world.phase === PHASE.CASTING) return -1.1 - world.castPower * 0.5;
    return -0.75;
  }

  drawSplashes(ctx, world) {
    for (const s of world.splashes) {
      ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, s.life)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s.x, s.y - 4, s.r * 0.6, Math.PI, 0);
      ctx.stroke();
    }
  }

  // --- HUD ------------------------------------------------------------------
  panel(ctx, x, y, w, h, alpha = 0.82) {
    ctx.fillStyle = `rgba(12,26,40,${alpha})`;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawHud(ctx, world, time) {
    // Top bar: day, time, clock, coins, catches.
    this.panel(ctx, 12, 12, 560, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🎣 Golden Bay  ·  Day ${world.day}`, 28, 38);
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(`${time.label}`, 300, 38);
    const left = Math.max(0, Math.ceil(DAY_SECONDS - world.elapsed));
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(`⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, 420, 38);
    // Coins and catches, top right.
    this.panel(ctx, VIEW.width - 268, 12, 256, 52);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`🪙 ${world.coins}`, VIEW.width - 252, 38);
    ctx.fillStyle = '#8dff9e';
    ctx.fillText(`🐟 ${world.catches}/${12}`, VIEW.width - 128, 38);

    // Day progress bar.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(12, 70, 560, 6);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(12, 70, 560 * world.timeFraction, 6);

    // Catch log: the day's worth, on the right.
    const lx = VIEW.width - 268;
    const ly = 76;
    this.panel(ctx, lx, ly, 256, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('📋 Catch Log', lx + 14, ly + 22);
    ctx.font = '15px system-ui, sans-serif';
    if (world.log.length === 0) {
      ctx.fillStyle = '#9fb6c9';
      ctx.fillText('No fish yet — cast a line!', lx + 14, ly + 52);
      ctx.fillText('Hold SPACE or click to', lx + 14, ly + 76);
      ctx.fillText('charge the cast.', lx + 14, ly + 98);
    } else {
      world.log.slice(0, 6).forEach((c, i) => {
        const y = ly + 50 + i * 26;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${c.species.name}`, lx + 14, y);
        ctx.fillStyle = '#ffd94d';
        ctx.textAlign = 'right';
        ctx.fillText(`${c.kg.toFixed(2)} kg · ${c.value}c`, lx + 242, y);
        ctx.textAlign = 'left';
      });
      if (world.log.length > 6) {
        ctx.fillStyle = '#9fb6c9';
        ctx.fillText(`…and ${world.log.length - 6} more`, lx + 14, ly + 50 + 6 * 26);
      }
    }
    // Day total at the bottom of the log.
    ctx.fillStyle = '#8dff9e';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`Day's worth: ${world.dayCoins} coins`, lx + 14, ly + 226);
    if (world.bestCatch) {
      ctx.fillStyle = '#ffd98a';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`Best: ${world.bestCatch.species.name} ${world.bestCatch.kg.toFixed(2)} kg`, lx + 14, ly + 206);
    }

    // Spot picker, bottom left.
    const sy = VIEW.height - 96;
    SPOTS.forEach((s, i) => {
      const x = 12 + i * 168;
      const active = world.spot.id === s.id;
      ctx.fillStyle = active ? 'rgba(255,217,77,0.92)' : 'rgba(12,26,40,0.82)';
      ctx.beginPath();
      ctx.roundRect(x, sy, 158, 84, 10);
      ctx.fill();
      ctx.fillStyle = active ? '#1c2b3a' : '#ffffff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(`[${s.key}] ${s.name}`, x + 12, sy + 22);
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = active ? '#3a2c00' : '#b8ccd9';
      const words = s.blurb.split(' ');
      ctx.fillText(words.slice(0, 3).join(' '), x + 12, sy + 44);
      ctx.fillText(words.slice(3).join(' '), x + 12, sy + 62);
    });

    // Hints, bottom centre.
    ctx.fillStyle = 'rgba(12,26,40,0.72)';
    ctx.beginPath();
    ctx.roundRect(528, VIEW.height - 44, 460, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#dfe9f2';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.hintFor(world), 758, VIEW.height - 27);
    ctx.textAlign = 'left';

    // Fight meter: tension, right over the water.
    if (world.phase === PHASE.FIGHTING && world.fightFish) {
      const f = world.fightFish;
      const mx = VIEW.width / 2 - 190;
      const my = 92;
      this.panel(ctx, mx, my, 380, 88);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`${f.species.name} · ${f.kg.toFixed(2)} kg`, mx + 14, my + 20);
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillStyle = '#9fd8ff';
      ctx.fillText(`Distance ${Math.ceil(f.distance)} m — hold SPACE / mouse to reel`, mx + 14, my + 42);
      const barX = mx + 14;
      const barY = my + 52;
      const barW = 352;
      const zone = world.safeZone;
      ctx.fillStyle = '#333';
      ctx.fillRect(barX, barY, barW, 12);
      ctx.fillStyle = '#37b24d';
      ctx.fillRect(barX + barW * zone.low, barY, barW * (zone.high - zone.low), 12);
      ctx.fillStyle = '#ff4d3d';
      ctx.fillRect(barX + barW * 0.85, barY, barW * 0.15, 12);
      const tx = barX + barW * Math.min(1, world.tension);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(tx, barY - 4);
      ctx.lineTo(tx - 6, barY - 12);
      ctx.lineTo(tx + 6, barY - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = world.tension > 0.85 ? '#ff6b5e' : '#ffffff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(world.tension > 0.85 ? 'TOO TIGHT — LET GO!' : world.tension < zone.low ? 'Too slack — reel!' : 'In the green — keep reeling!', mx + 14, my + 80);
    }

    // Bite prompt.
    if (world.phase === PHASE.BITING) {
      ctx.save();
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffdf3d';
      ctx.strokeStyle = '#7a2d00';
      ctx.lineWidth = 8;
      ctx.strokeText('STRIKE!  Press SPACE / CLICK', VIEW.width / 2, 150);
      ctx.fillText('STRIKE!  Press SPACE / CLICK', VIEW.width / 2, 150);
      ctx.restore();
    }
    if (world.phase === PHASE.NIBBLING) {
      ctx.save();
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Something is nibbling… wait for the bite!', VIEW.width / 2, 150);
      ctx.restore();
    }
  }

  hintFor(world) {
    switch (world.phase) {
      case PHASE.IDLE: return 'SPACE / click: cast  ·  1/2/3: spot  ·  S: shop  ·  M: mute';
      case PHASE.CASTING: return 'Release to cast — fuller bar, farther cast!';
      case PHASE.SINKING: return 'The hook is sinking… a fish will come.';
      case PHASE.NIBBLING: return 'Wait… do not strike on a nibble!';
      case PHASE.BITING: return 'NOW! Strike before it swims off!';
      case PHASE.FIGHTING: return 'Hold to reel, release to ease the line.';
      case PHASE.SHOP: return 'Buy gear, then press S or ESC to fish on.';
      default: return '';
    }
  }

  drawCastMeter(ctx, world) {
    const mx = VIEW.width / 2 - 180;
    const my = VIEW.height - 150;
    this.panel(ctx, mx, my, 360, 30);
    ctx.fillStyle = '#333';
    ctx.fillRect(mx + 10, my + 9, 340, 12);
    const g = ctx.createLinearGradient(mx + 10, 0, mx + 350, 0);
    g.addColorStop(0, '#7fd4ff');
    g.addColorStop(0.6, '#ffd94d');
    g.addColorStop(1, '#ff7a3d');
    ctx.fillStyle = g;
    ctx.fillRect(mx + 10, my + 9, 340 * world.castPower, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAST POWER — release to throw the line', VIEW.width / 2, my - 10);
    ctx.textAlign = 'left';
  }

  // --- overlays -------------------------------------------------------------
  drawTitle(ctx, world) {
    ctx.fillStyle = 'rgba(8,18,32,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('🎣 GOLDEN BAY', VIEW.width / 2, 190);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('Hook & Tide', VIEW.width / 2, 236);
    ctx.fillStyle = '#eaf3fa';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('One day, one rod, and the biggest fish in the bay.', VIEW.width / 2, 288);
    ctx.fillText('Cast far, read the bite, and mind the line — too tight and it snaps,', VIEW.width / 2, 318);
    ctx.fillText('too slack and the fish slips away. Sell your catch, buy better gear.', VIEW.width / 2, 344);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press SPACE or CLICK to start fishing', VIEW.width / 2, 420);
    ctx.fillStyle = '#b8ccd9';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('1 / 2 / 3 pick a spot · S opens the tackle shop · M mutes the sound', VIEW.width / 2, 460);
    ctx.restore();
  }

  drawShop(ctx, world) {
    ctx.fillStyle = 'rgba(8,18,32,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const x = VIEW.width / 2 - 330;
    const y = 110;
    this.panel(ctx, x, y, 660, 460, 0.96);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🛒 Tackle Shop', VIEW.width / 2, y + 44);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`Your coins: ${world.coins}   ·   Day's catch: ${world.dayCoins} coins`, VIEW.width / 2, y + 74);
    ctx.textAlign = 'left';
    const gear = [
      { id: 'rod', def: 0 }, { id: 'line', def: 1 }, { id: 'bait', def: 2 },
    ];
    const names = [
      ['Bamboo Rod', 'Fibreglass Rod', 'Carbon Pro Rod'],
      ['Cotton Line', 'Braided Line', 'Titanium Line'],
      ['Plain Bait', 'Glow Grubs', 'Golden Lure'],
    ];
    const blurbs = [
      'Longer casts, deeper water.',
      'A wider safe zone while reeling.',
      'Rarer fish come to investigate.',
    ];
    const costs = [[40, 120], [35, 100], [30, 90]];
    const keys = ['4', '5', '6'];
    gear.forEach((g, i) => {
      const gy = y + 108 + i * 104;
      const level = world.gear[g.id];
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.roundRect(x + 20, gy, 620, 88, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillText(`[${keys[i]}] ${names[i][level]}${level < 2 ? `  →  ${names[i][level + 1]}` : '  ★ MAX'}`, x + 38, gy + 30);
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillStyle = '#b8ccd9';
      ctx.fillText(blurbs[i], x + 38, gy + 56);
      ctx.fillStyle = level < 2 ? '#ffd94d' : '#8dff9e';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(level < 2 ? `${costs[i][level]} coins` : 'Owned', x + 640, gy + 30);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = world.shopMessage ? '#ffd94d' : '#b8ccd9';
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.shopMessage || 'Press 4 / 5 / 6 to buy · S or ESC to go back to the water', VIEW.width / 2, y + 428);
    ctx.textAlign = 'left';
  }

  drawCaughtCard(ctx, world) {
    const c = world.caughtFish;
    if (!c) return;
    const x = VIEW.width / 2 - 260;
    const y = 120;
    this.panel(ctx, x, y, 520, 210, 0.94);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8dff9e';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('🎉 CAUGHT!', VIEW.width / 2, y + 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(c.species.name, VIEW.width / 2, y + 88);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = '#dfe9f2';
    ctx.fillText(`${c.kg.toFixed(2)} kg  ·  ${c.spot}  ·  ${c.time}`, VIEW.width / 2, y + 120);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`+${c.value} coins`, VIEW.width / 2, y + 158);
    ctx.fillStyle = '#b8ccd9';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Day total: ${world.dayCoins} coins from ${world.catches} fish`, VIEW.width / 2, y + 188);
    ctx.restore();
    // The fish itself, leaping beside the card.
    this.drawFishShape(ctx, x + 560, y + 90, c.species.length * 1.4, c.species.color, c.species.belly, 1, world.time * 4, true);
  }

  drawDayOver(ctx, world) {
    ctx.fillStyle = 'rgba(8,18,32,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const x = VIEW.width / 2 - 320;
    const y = 100;
    this.panel(ctx, x, y, 640, 460, 0.96);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('🌅 The Day Is Done', VIEW.width / 2, y + 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(world.dayMessage, VIEW.width / 2, y + 92);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`🐟 ${world.catches} fish caught    🪙 ${world.dayCoins} coins earned`, VIEW.width / 2, y + 136);
    if (world.bestCatch) {
      ctx.fillStyle = '#8dff9e';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`Best catch: ${world.bestCatch.species.name}, ${world.bestCatch.kg.toFixed(2)} kg (+${world.bestCatch.value} coins)`, VIEW.width / 2, y + 170);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('— Catch Log —', VIEW.width / 2, y + 208);
    ctx.font = '15px system-ui, sans-serif';
    world.log.slice(0, 6).forEach((c, i) => {
      ctx.fillStyle = '#dfe9f2';
      ctx.fillText(`${c.species.name} — ${c.kg.toFixed(2)} kg — ${c.value} coins — ${c.spot}`, VIEW.width / 2, y + 238 + i * 24);
    });
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press SPACE to fish another day', VIEW.width / 2, y + 424);
    ctx.restore();
  }
}
