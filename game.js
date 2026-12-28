(() => {
  "use strict";

  const STARTING_CASH = 100_000;
  const GAME_DURATION_SECONDS = 120; // 2-minute market sprint
  const OPTION_TERM_SECONDS = 30;
  const MAX_HISTORY_POINTS = 90;
  const HIGH_SCORE_KEY = "bartosz_stonks_high_score_v3";

  const NAME_PREFIXES = [
    "Nova", "Aether", "Stratos", "Velo", "Helio", "Kinetix", "Lumen", "Nordic",
    "Solis", "Quant", "Apex", "Cobalt", "Orbis", "Veridian", "Pulse", "Zeno",
    "Meridian", "Hyper", "Atlas", "Vortex", "Prism", "Boreal", "Crest", "Cinder"
  ];

  const NAME_SUFFIXES = [
    "Capital", "Dynamics", "Labs", "Robotics", "Energy", "Bio", "Cloud", "Aero",
    "Systems", "Semis", "Motors", "Ventures", "Grid", "Health", "Compute", "Holdings"
  ];

  const SECTORS = ["FinTech", "Tech", "Energy", "Biotech", "Aero", "Robotics", "Cloud"];

  const NEWS_TEMPLATES = {
    bull: [
      { badge: "STONKS ALERT", text: "{name} ({sym}) smashes quarterly earnings — buyers stepping in!" },
      { badge: "MEGA DEAL", text: "{name} ({sym}) signs landmark institutional contract!" },
      { badge: "UPGRADE", text: "Analysts lift target on {name} ({sym}) after strong demand." },
      { badge: "BULL WAVE", text: "Momentum inflows lift {sector} leader {name} ({sym})." }
    ],
    bear: [
      { badge: "DIP ALERT", text: "{name} ({sym}) trims guidance — sharp pullback underway." },
      { badge: "SELL-OFF", text: "Profit-taking triggers red candles across {name} ({sym})." },
      { badge: "DELAY", text: "{name} ({sym}) flags short-term supply bottleneck." },
      { badge: "DOWNGRADE", text: "Desk cuts rating on {name} ({sym}) amid margin pressure." }
    ]
  };

  // DOM References
  const el = {
    scrollProgressFill: document.getElementById("scroll-progress-fill"),
    bullRunStrip: document.getElementById("bull-run-strip"),
    bullRunCanvas: document.getElementById("bull-run-canvas"),
    rocketSkyStage: document.getElementById("rocket-sky-stage"),
    rocketSkyCanvas: document.getElementById("rocket-sky-canvas"),
    copyEmailBtn: document.getElementById("copy-email-btn"),
    copyEmailText: document.getElementById("copy-email-text"),
    copyEmailHint: document.getElementById("copy-email-hint"),

    stage: document.getElementById("game-stage"),
    idleLayer: document.getElementById("game-idle-layer"),
    activeLayer: document.getElementById("game-active-layer"),
    idleCanvas: document.getElementById("idle-canvas"),
    idleTickerStrip: document.getElementById("idle-ticker-strip"),
    idleHighScore: document.getElementById("idle-high-score"),

    btnPlay: document.getElementById("btn-play-game"),
    btnMute: document.getElementById("btn-mute"),
    btnSpeed: document.getElementById("btn-speed"),
    btnPause: document.getElementById("btn-pause"),
    btnFinish: document.getElementById("btn-finish"),
    btnExit: document.getElementById("btn-exit"),
    countdownBanner: document.getElementById("countdown-banner"),

    hudTimer: document.getElementById("hud-timer"),
    hudTimerBar: document.getElementById("hud-timer-bar"),
    hudNetWorth: document.getElementById("hud-net-worth"),
    hudReturn: document.getElementById("hud-return"),
    hudCash: document.getElementById("hud-cash"),
    hudHoldingsValue: document.getElementById("hud-holdings-value"),

    newsBadge: document.getElementById("news-ticker-badge"),
    newsText: document.getElementById("news-ticker-text"),
    btnNewsJump: document.getElementById("btn-news-jump"),

    stockList: document.getElementById("stock-list"),

    selectedTicker: document.getElementById("selected-ticker"),
    selectedSector: document.getElementById("selected-sector"),
    selectedSignal: document.getElementById("selected-signal"),
    selectedName: document.getElementById("selected-name"),
    selectedPrice: document.getElementById("selected-price"),
    selectedChange: document.getElementById("selected-change"),

    chartWrapper: document.getElementById("chart-wrapper"),
    stockChart: document.getElementById("stock-chart"),
    chartTooltip: document.getElementById("chart-tooltip"),

    posShares: document.getElementById("pos-shares"),
    posAvgCost: document.getElementById("pos-avg-cost"),
    posValue: document.getElementById("pos-value"),
    posPnl: document.getElementById("pos-pnl"),

    stonksMiniCanvas: document.getElementById("stonks-mini-canvas"),
    stonksMoodBadge: document.getElementById("stonks-mood-badge"),
    stonksMoodLine: document.getElementById("stonks-mood-line"),

    buyPowerHint: document.getElementById("buy-power-hint"),
    sellPowerHint: document.getElementById("sell-power-hint"),
    optionStrikeHint: document.getElementById("option-strike-hint"),
    tradeFeedback: document.getElementById("trade-feedback"),

    tabHoldings: document.getElementById("tab-holdings"),
    tabHistory: document.getElementById("tab-history"),
    holdingsList: document.getElementById("holdings-list"),
    historyList: document.getElementById("history-list"),

    resultsOverlay: document.getElementById("game-results-overlay"),
    resRank: document.getElementById("res-rank"),
    resPercentile: document.getElementById("res-percentile"),
    resVerdictSub: document.getElementById("res-verdict-sub"),
    resLeaderboard: document.getElementById("res-leaderboard"),
    resFinalWorth: document.getElementById("res-final-worth"),
    resProfit: document.getElementById("res-profit"),
    resTradeCount: document.getElementById("res-trade-count"),
    resHighScore: document.getElementById("res-high-score"),
    resQuantLesson: document.getElementById("res-quant-lesson"),
    btnPlayAgain: document.getElementById("btn-play-again"),
    btnResultsClose: document.getElementById("btn-results-close"),

    // Offline Hand-Crafted Pixel-Art Viewer (switches on right hobby hover)
    hobbiesSection: document.getElementById("hobbies"),
    offlinePs2Canvas: document.getElementById("offline-ps2-canvas"),
    sceneStatusBar: document.getElementById("scene-status-bar"),
    sceneStatusTag: document.getElementById("scene-status-tag"),
    sceneStatusText: document.getElementById("scene-status-text"),
    guitarChordBar: document.getElementById("guitar-chord-bar"),
    btnGuitarJam: document.getElementById("btn-guitar-jam")
  };

  // ==========================================================================
  // Scroll Progress, Galloping "Bull Run!" Divider & Non-Invasive Rocket Stage
  // ==========================================================================

  let scrollBoostEnergy = 0;
  let lastScrollY = window.scrollY || 0;

  function updateScrollProgress() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const curY = window.scrollY;
    const ratio = Math.min(1, Math.max(0, curY / maxScroll));

    const dy = Math.abs(curY - lastScrollY);
    lastScrollY = curY;
    scrollBoostEnergy = Math.min(1.4, scrollBoostEnergy + dy * 0.004);

    if (el.scrollProgressFill) {
      el.scrollProgressFill.style.transform = `scaleX(${ratio})`;
    }
  }

  // --- 1. ENERGETIC PIXEL "BULL RUN!" ALONG THE CHAPTER 01 -> 02 DIVIDER ---
  // Gallops across the 3px black chapter divider line (ZERO text overlap!),
  // kicking up emerald/gold sparks, snorting steam & spawning green candlesticks!
  const bullSprite = new Image();
  let bullSpriteReady = false;
  bullSprite.onload = () => {
    bullSpriteReady = true;
  };
  bullSprite.src = "bull-green.png";

  const bullRun = {
    inView: false,
    rafId: null,
    lastTs: 0,
    phase: "charge", // "charge" | "fade"
    x: -120,
    stride: 0,
    fadeTimer: 0,
    lastCandleX: -999,
    lastPopX: -999,
    lastSnortStep: -1,
    candles: [],
    sparks: [],
    snorts: [],
    pops: []
  };

  const BULL_POP_LABELS = ["+14% ▲", "+28% ▲", "ATH ▲", "+46% ▲", "BULL RUN!"];

  function resetBullCharge() {
    bullRun.phase = "charge";
    bullRun.x = -115;
    bullRun.stride = 0;
    bullRun.fadeTimer = 0;
    bullRun.lastCandleX = -999;
    bullRun.lastPopX = -999;
    bullRun.lastSnortStep = -1;
    bullRun.candles = [];
    bullRun.sparks = [];
    bullRun.snorts = [];
    bullRun.pops = [];
  }

  function stepBullRun(ts) {
    if (!bullRun.inView || !el.bullRunCanvas) {
      bullRun.rafId = null;
      bullRun.lastTs = 0;
      return;
    }

    const dt = bullRun.lastTs ? Math.min(0.05, (ts - bullRun.lastTs) / 1000) : 0.016;
    bullRun.lastTs = ts;
    scrollBoostEnergy = Math.max(0, scrollBoostEnergy - dt * 1.8);

    const canvas = el.bullRunCanvas;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.round(rect.width));
    const h = Math.max(70, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    const groundY = h - 2;
    const bullW = w < 640 ? 84 : 106;
    const bullH = Math.round(bullW * (145 / 210));
    const speed = (w / 4.2) * (1 + scrollBoostEnergy * 0.45);

    if (bullRun.phase === "charge") {
      bullRun.x += speed * dt;
      bullRun.stride += dt * (13.5 + scrollBoostEnergy * 4.5);

      const sinS = Math.sin(bullRun.stride);
      const hoofImpact = Math.abs(sinS) < 0.25;
      const snortStep = Math.floor(bullRun.stride / (Math.PI * 1.6));

      // Spawn rising green pixel candlesticks cleanly behind his back hooves!
      const tailX = bullRun.x - bullW * 0.36;
      if (tailX > 18 && tailX < w - 18 && tailX - bullRun.lastCandleX >= 30) {
        bullRun.lastCandleX = tailX;
        const progress = Math.max(0, Math.min(1, tailX / w));
        const targetH = Math.round(11 + progress * 24 + Math.random() * 10);
        bullRun.candles.push({
          x: Math.round(tailX),
          h: 2,
          targetH,
          wick: 5 + Math.floor(Math.random() * 6),
          alpha: 1
        });
      }

      // Spawn floating mini green ticker callouts every ~230px
      if (tailX > 65 && tailX < w - 95 && tailX - bullRun.lastPopX >= 230) {
        bullRun.lastPopX = tailX;
        const label = BULL_POP_LABELS[bullRun.pops.length % BULL_POP_LABELS.length];
        bullRun.pops.push({
          x: tailX,
          y: groundY - 34,
          vy: -16,
          text: label,
          life: 1.45,
          maxLife: 1.45
        });
      }

      // Kick up emerald & gold hoof sparks on ground contact!
      if (hoofImpact && bullRun.x > -20 && bullRun.x < w + 20) {
        for (let i = 0; i < 2; i++) {
          bullRun.sparks.push({
            x: bullRun.x - bullW * 0.28 + (Math.random() - 0.5) * 18,
            y: groundY - 3,
            vx: -45 - Math.random() * 55,
            vy: -22 - Math.random() * 38,
            size: i === 0 ? 4 : 3,
            color: i === 0 ? "#00D26A" : "#FFE500",
            life: 0.42,
            maxLife: 0.42
          });
        }
      }

      // Puff pixel steam out of his nostrils every stride!
      if (snortStep !== bullRun.lastSnortStep && bullRun.x > 0 && bullRun.x < w) {
        bullRun.lastSnortStep = snortStep;
        for (let i = 0; i < 3; i++) {
          bullRun.snorts.push({
            x: bullRun.x + bullW * 0.44,
            y: groundY - bullH * 0.56 + (Math.random() - 0.5) * 4,
            vx: 36 + Math.random() * 28,
            vy: -14 - Math.random() * 18,
            size: 4 + (i % 2) * 2,
            life: 0.48,
            maxLife: 0.48
          });
        }
      }

      if (bullRun.x > w + bullW + 30) {
        bullRun.phase = "fade";
        bullRun.fadeTimer = 2.0;
      }
    } else {
      bullRun.fadeTimer -= dt;
      if (bullRun.fadeTimer <= 0) {
        resetBullCharge();
      }
    }

    const trailAlpha = bullRun.phase === "fade" ? Math.max(0, bullRun.fadeTimer / 2.0) : 1;

    // Draw rising green pixel market trendline + candlesticks left in the bull's wake!
    if (bullRun.candles.length > 0 && trailAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = trailAlpha * 0.92;

      // Dashed rising trend polyline connecting candle tops
      if (bullRun.candles.length >= 2) {
        ctx.strokeStyle = "rgba(0, 210, 106, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        bullRun.candles.forEach((c, idx) => {
          const cy = groundY - c.h - 2;
          if (idx === 0) ctx.moveTo(c.x + 5, cy);
          else ctx.lineTo(c.x + 5, cy);
        });
        ctx.stroke();
      }

      for (const c of bullRun.candles) {
        c.h += (c.targetH - c.h) * Math.min(1, dt * 11);
        const bh = Math.max(4, Math.round(c.h));
        const top = groundY - bh;
        // Wick
        ctx.fillStyle = "#0A0A0A";
        ctx.fillRect(c.x + 4, top - c.wick, 2, bh + c.wick);
        // Candle shadow + bright green body + crisp border
        ctx.fillStyle = "#0A0A0A";
        ctx.fillRect(c.x + 1, top + 1, 10, bh);
        ctx.fillStyle = "#00D26A";
        ctx.fillRect(c.x, top, 9, bh);
        ctx.strokeStyle = "#0A0A0A";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(c.x, top, 9, bh);
      }
      ctx.restore();
    }

    // Update & draw hoof sparks
    for (let i = bullRun.sparks.length - 1; i >= 0; i--) {
      const sp = bullRun.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 120 * dt;
      sp.life -= dt;
      if (sp.life <= 0) {
        bullRun.sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, (sp.life / sp.maxLife) * 1.2);
      ctx.fillStyle = "#0A0A0A";
      ctx.fillRect(Math.round(sp.x) + 1, Math.round(sp.y) + 1, sp.size, sp.size);
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      ctx.globalAlpha = 1;
    }

    // Update & draw nostril steam puffs
    for (let i = bullRun.snorts.length - 1; i >= 0; i--) {
      const sn = bullRun.snorts[i];
      sn.x += sn.vx * dt;
      sn.y += sn.vy * dt;
      sn.life -= dt;
      if (sn.life <= 0) {
        bullRun.snorts.splice(i, 1);
        continue;
      }
      const a = (sn.life / sn.maxLife) * 0.85;
      ctx.fillStyle = `rgba(10, 10, 10, ${(a * 0.45).toFixed(2)})`;
      ctx.fillRect(Math.round(sn.x) + 1, Math.round(sn.y) + 1, sn.size, sn.size);
      ctx.fillStyle = `rgba(250, 250, 248, ${a.toFixed(2)})`;
      ctx.fillRect(Math.round(sn.x), Math.round(sn.y), sn.size, sn.size);
    }

    // Draw the galloping green pixel bull + pixel speed lines + bouncing BULL RUN! tag
    if (bullRun.phase === "charge" && bullSpriteReady) {
      const sinS = Math.sin(bullRun.stride);
      const leap = Math.pow(Math.abs(sinS), 1.35) * 12;
      const pitch = Math.sin(bullRun.stride - 0.55) * 0.13; // dynamic gallop rock!
      const impact = Math.max(0, 1 - Math.abs(sinS) * 2.2);
      const scaleX = 1 + impact * 0.055;
      const scaleY = 1 - impact * 0.055;
      const cx = Math.round(bullRun.x);
      const cy = Math.round(groundY - bullH * 0.48 - leap);

      // Ground contact shadow shrinking slightly when airborne!
      const shW = Math.round((bullW * 0.42) * (1 - leap * 0.018));
      ctx.fillStyle = "rgba(10, 10, 10, 0.22)";
      ctx.fillRect(cx - shW, groundY - 4, shW * 2, 4);

      // Crisp pixel speed lines streaking behind the charging bull!
      ctx.fillStyle = "#00D26A";
      for (let ln = 0; ln < 3; ln++) {
        const lx = cx - bullW * 0.58 - ln * 12 - ((bullRun.stride * 10) % 10);
        const ly = cy - 12 + ln * 11;
        ctx.fillRect(Math.round(lx), Math.round(ly), 18 - ln * 3, 2);
      }

      // Galloping Bull sprite
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(pitch);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(bullSprite, -Math.round(bullW / 2), -Math.round(bullH / 2), bullW, bullH);
      ctx.restore();

      // Bouncing crisp yellow pixel "BULL RUN!" sticker right above his back
      const tagX = Math.round(cx - 28);
      const tagY = Math.max(4, Math.round(cy - bullH * 0.52 - 17));
      ctx.fillStyle = "#0A0A0A";
      ctx.fillRect(tagX + 2, tagY + 2, 72, 16);
      ctx.fillStyle = "#FFE500";
      ctx.fillRect(tagX, tagY, 72, 16);
      ctx.strokeStyle = "#0A0A0A";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tagX, tagY, 72, 16);
      ctx.font = '700 8px "Silkscreen", monospace';
      ctx.fillStyle = "#0A0A0A";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BULL RUN!", tagX + 36, tagY + 8);
    }

    // Update & draw floating mini green ticker callouts (+28% ▲, ATH ▲)
    for (let i = bullRun.pops.length - 1; i >= 0; i--) {
      const pop = bullRun.pops[i];
      pop.y += pop.vy * dt;
      pop.life -= dt;
      if (pop.life <= 0) {
        bullRun.pops.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4) * trailAlpha;
      ctx.font = '700 10px "Ubuntu Sans Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#0A0A0A";
      ctx.fillText(pop.text, Math.round(pop.x) + 1, Math.round(pop.y) + 1);
      ctx.fillStyle = "#00A854";
      ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
      ctx.restore();
    }

    bullRun.rafId = requestAnimationFrame(stepBullRun);
  }

  function initBullRun() {
    if (!el.bullRunStrip || !el.bullRunCanvas) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    el.bullRunStrip.addEventListener("click", () => {
      resetBullCharge();
      if (!bullRun.rafId) {
        bullRun.inView = true;
        bullRun.rafId = requestAnimationFrame(stepBullRun);
      }
    });

    if (typeof IntersectionObserver === "undefined") {
      bullRun.inView = true;
      resetBullCharge();
      bullRun.rafId = requestAnimationFrame(stepBullRun);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const visible = entry.isIntersecting;
          if (visible && !bullRun.inView) {
            bullRun.inView = true;
            if (bullRun.phase === "fade" || bullRun.x < -100) resetBullCharge();
            if (!bullRun.rafId) bullRun.rafId = requestAnimationFrame(stepBullRun);
          } else if (!visible) {
            bullRun.inView = false;
          }
        });
      },
      { threshold: 0.05 }
    );
    obs.observe(el.bullRunStrip);
  }

  // --- 2. NON-INVASIVE COOL STONK ROCKET STAGE (Inside 03 Selected Projects Header) ---
  // Contained cleanly inside the open upper-right sky of #projects (NEVER blocks text!)
  // Slow creep -> parabolic green surge -> tiny "to the moon" apex -> red crash dive!
  const rocketSprite = new Image();
  let rocketSpriteReady = false;
  rocketSprite.onload = () => {
    rocketSpriteReady = true;
  };
  rocketSprite.src = "rocket.png";

  const rocketStage = {
    inView: false,
    rafId: null,
    lastTs: 0,
    cycleTime: 0,
    trail: [],
    sparks: [],
    crashPuffed: false
  };

  function sampleHeaderRocketPath(u) {
    if (u < 0.32) {
      const t = u / 0.32;
      const nx = 0.05 + t * 0.28;
      const ny = 0.80 - t * 0.09 + Math.sin(t * Math.PI * 3) * 0.025;
      return { nx, ny, phase: "slow" };
    }
    if (u < 0.62) {
      const t = (u - 0.32) / 0.30;
      const eased = t * t * (3 - 2 * t);
      const nx = 0.33 + eased * 0.33;
      const ny = 0.71 - Math.pow(t, 1.35) * 0.49;
      return { nx, ny, phase: "surge" };
    }
    if (u < 0.76) {
      const t = (u - 0.62) / 0.14;
      const nx = 0.66 + t * 0.10;
      const ny = 0.22 - Math.sin(t * Math.PI) * 0.04;
      return { nx, ny, phase: "moon" };
    }
    const t = (u - 0.76) / 0.24;
    const nx = 0.76 + t * 0.17;
    const ny = 0.22 + t * t * 0.64;
    return { nx, ny, phase: "fall" };
  }

  function resetRocketStageCycle() {
    rocketStage.cycleTime = 0;
    rocketStage.trail = [];
    rocketStage.sparks = [];
    rocketStage.crashPuffed = false;
  }

  function stepRocketSkyStage(ts) {
    if (!rocketStage.inView || !el.rocketSkyCanvas) {
      rocketStage.rafId = null;
      rocketStage.lastTs = 0;
      return;
    }

    const dt = rocketStage.lastTs ? Math.min(0.05, (ts - rocketStage.lastTs) / 1000) : 0.016;
    rocketStage.lastTs = ts;
    rocketStage.cycleTime += dt;

    const FLIGHT_SEC = 5.6;
    const HOLD_FADE_SEC = 2.4;
    const TOTAL_SEC = FLIGHT_SEC + HOLD_FADE_SEC;
    if (rocketStage.cycleTime >= TOTAL_SEC) {
      resetRocketStageCycle();
    }

    const canvas = el.rocketSkyCanvas;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width));
    const h = Math.max(72, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    // Whisper-light subtle chart baseline & dotted guide (editorial, non-invasive!)
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(10, 10, 10, 0.11)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, Math.round(h * 0.86));
    ctx.lineTo(w - 8, Math.round(h * 0.86));
    ctx.moveTo(8, Math.round(h * 0.24));
    ctx.lineTo(w - 8, Math.round(h * 0.24));
    ctx.stroke();
    ctx.restore();

    const u = Math.min(1, rocketStage.cycleTime / FLIGHT_SEC);
    const fadeAlpha =
      rocketStage.cycleTime <= FLIGHT_SEC
        ? 0.92
        : Math.max(0, 1 - (rocketStage.cycleTime - FLIGHT_SEC) / HOLD_FADE_SEC);

    let activePt = null;
    let activeAngle = 0;

    if (rocketStage.cycleTime < FLIGHT_SEC) {
      const pt = sampleHeaderRocketPath(u);
      const ptNext = sampleHeaderRocketPath(Math.min(1, u + 0.012));
      const px = pt.nx * w;
      const py = pt.ny * h;
      const dx = (ptNext.nx - pt.nx) * w;
      const dy = (ptNext.ny - pt.ny) * h;
      activePt = { x: px, y: py, phase: pt.phase };
      activeAngle = Math.atan2(dy, dx) + Math.PI / 2;

      // Record sleek thin pixel trail dots
      const last = rocketStage.trail[rocketStage.trail.length - 1];
      if (!last || Math.hypot(px - last.x, py - last.y) >= 8) {
        rocketStage.trail.push({
          x: px,
          y: py,
          color: pt.phase === "fall" ? "#FF3B30" : "#00D26A"
        });
      }

      // Subtle thruster / smoke sparks behind rocket tail
      if (Math.random() < 0.55) {
        const tailDirX = -Math.sin(activeAngle);
        const tailDirY = Math.cos(activeAngle);
        rocketStage.sparks.push({
          x: px + tailDirX * 14,
          y: py + tailDirY * 14,
          vx: tailDirX * (20 + Math.random() * 24) + (Math.random() - 0.5) * 14,
          vy: tailDirY * (20 + Math.random() * 24) + (Math.random() - 0.5) * 14,
          size: pt.phase === "surge" ? 4 : 3,
          color: pt.phase === "fall" ? "#9CA3AF" : Math.random() > 0.45 ? "#FFE500" : "#FF6B2B",
          life: 0.35,
          maxLife: 0.35
        });
      }
    } else if (!rocketStage.crashPuffed && rocketStage.trail.length > 0) {
      rocketStage.crashPuffed = true;
      const endPt = rocketStage.trail[rocketStage.trail.length - 1];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        rocketStage.sparks.push({
          x: endPt.x,
          y: endPt.y,
          vx: Math.cos(ang) * (24 + Math.random() * 22),
          vy: Math.sin(ang) * (18 + Math.random() * 18) - 10,
          size: 4,
          color: i % 2 === 0 ? "#FF3B30" : "#FFE500",
          life: 0.55,
          maxLife: 0.55
        });
      }
    }

    // Draw crisp dotted stonk curve trail (thin & non-invasive!)
    if (rocketStage.trail.length > 0 && fadeAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      for (let i = 0; i < rocketStage.trail.length; i++) {
        const dot = rocketStage.trail[i];
        ctx.fillStyle = "#0A0A0A";
        ctx.fillRect(Math.round(dot.x) - 1, Math.round(dot.y) - 1, 5, 5);
        ctx.fillStyle = dot.color;
        ctx.fillRect(Math.round(dot.x) - 2, Math.round(dot.y) - 2, 4, 4);
      }
      ctx.restore();
    }

    // Update & draw thruster / crash sparks
    for (let i = rocketStage.sparks.length - 1; i >= 0; i--) {
      const sp = rocketStage.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) {
        rocketStage.sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, sp.life / sp.maxLife);
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      ctx.globalAlpha = 1;
    }

    // Draw sleek crisp pixel rocket + small "to the moon" apex badge
    if (activePt && rocketSpriteReady) {
      const rw = 24;
      const rh = 37;
      ctx.save();
      ctx.translate(Math.round(activePt.x), Math.round(activePt.y));
      ctx.rotate(activeAngle);
      ctx.drawImage(rocketSprite, -Math.round(rw / 2), -Math.round(rh / 2), rw, rh);
      ctx.restore();

      if (activePt.phase === "moon") {
        const lx = Math.min(w - 88, Math.max(8, Math.round(activePt.x - 42)));
        const ly = Math.max(2, Math.round(activePt.y - 34));
        ctx.fillStyle = "#0A0A0A";
        ctx.fillRect(lx + 2, ly + 2, 82, 16);
        ctx.fillStyle = "#FFF100";
        ctx.fillRect(lx, ly, 82, 16);
        ctx.strokeStyle = "#11131A";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(lx, ly, 82, 16);
        ctx.font = '700 8px "Silkscreen", monospace';
        ctx.fillStyle = "#11131A";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("to the moon", lx + 41, ly + 8);
      }
    }

    rocketStage.rafId = requestAnimationFrame(stepRocketSkyStage);
  }

  function initRocketScrollTrigger() {
    initBullRun();

    if (!el.rocketSkyStage || !el.rocketSkyCanvas) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    el.rocketSkyStage.addEventListener("click", () => {
      resetRocketStageCycle();
      if (!rocketStage.rafId) {
        rocketStage.inView = true;
        rocketStage.rafId = requestAnimationFrame(stepRocketSkyStage);
      }
    });

    if (typeof IntersectionObserver === "undefined") {
      rocketStage.inView = true;
      rocketStage.rafId = requestAnimationFrame(stepRocketSkyStage);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const visible = entry.isIntersecting;
          if (visible && !rocketStage.inView) {
            rocketStage.inView = true;
            if (!rocketStage.rafId) rocketStage.rafId = requestAnimationFrame(stepRocketSkyStage);
          } else if (!visible) {
            rocketStage.inView = false;
          }
        });
      },
      { threshold: 0.1 }
    );
    obs.observe(el.rocketSkyStage);
  }

  function initScrollReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (typeof IntersectionObserver === "undefined") {
      items.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    items.forEach((n) => observer.observe(n));
  }

  function initCopyEmail() {
    if (!el.copyEmailBtn) return;
    let resetTimer = null;

    el.copyEmailBtn.addEventListener("click", async () => {
      const value = el.copyEmailBtn.dataset.email || el.copyEmailText.textContent.trim();
      const origText = el.copyEmailText.textContent;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(value);
        }
      } catch {
        // Ignore clipboard denial
      }

      clearTimeout(resetTimer);
      el.copyEmailBtn.classList.add("is-copied");
      el.copyEmailText.textContent = "// copied to clipboard!";
      el.copyEmailHint.textContent = "ready to paste";

      resetTimer = setTimeout(() => {
        el.copyEmailBtn.classList.remove("is-copied");
        el.copyEmailText.textContent = origText;
        el.copyEmailHint.textContent = "click to copy profile link";
      }, 2100);
    });
  }

  // ==========================================================================
  // 8-Bit Chiptune Synthesizer (NES / Zelda / Mario Style via Web Audio API)
  // Dynamic tempo: 128 BPM -> 156 BPM @ 1:00 -> 188 BPM @ 0:30 + 10s Countdown!
  // ==========================================================================

  const chiptune = {
    ctx: null,
    muted: false,
    playing: false,
    timerId: null,
    stepIndex: 0,
    bpm: 128,
    transpose: 0,
    nextNoteTime: 0
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // 32-step (2-bar, 16th-note grid) heroic upbeat Mario/Zelda-inspired 8-bit loop
  // 0 = rest; MIDI note numbers in C major / A minor heroic progression
  const MELODY_SEQ = [
    76, 0, 79, 0, 84, 0, 83, 79,  76, 0, 74, 76, 79, 0, 0, 0,
    81, 0, 84, 0, 88, 0, 86, 84,  83, 0, 79, 81, 83, 0, 79, 0,
    76, 0, 79, 0, 84, 0, 86, 84,  81, 0, 77, 81, 84, 0, 0, 0,
    79, 0, 83, 86, 84, 0, 79, 76, 74, 0, 76, 79, 72, 0, 0, 0
  ];

  // Bouncy triangle-wave NES bassline (64 16th steps)
  const BASS_SEQ = [
    48, 0, 55, 0, 48, 0, 55, 0,  48, 0, 55, 0, 52, 0, 55, 0,
    53, 0, 60, 0, 53, 0, 60, 0,  55, 0, 62, 0, 55, 0, 59, 0,
    45, 0, 52, 0, 45, 0, 52, 0,  53, 0, 60, 0, 53, 0, 57, 0,
    55, 0, 62, 0, 55, 0, 59, 0,  48, 0, 55, 0, 48, 0, 0, 0
  ];

  // Sparkly pulse-wave arpeggio accompaniment
  const ARP_SEQ = [
    64, 67, 72, 67, 64, 67, 72, 67,  64, 67, 72, 67, 67, 71, 74, 71,
    65, 69, 72, 69, 65, 69, 72, 69,  67, 71, 74, 71, 67, 71, 74, 71,
    64, 69, 72, 69, 64, 69, 72, 69,  65, 69, 72, 69, 65, 69, 72, 69,
    67, 71, 74, 71, 67, 71, 74, 71,  64, 67, 72, 67, 60, 0, 0, 0
  ];

  function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!chiptune.ctx) {
      chiptune.ctx = new AudioCtx();
    }
    if (chiptune.ctx.state === "suspended") {
      chiptune.ctx.resume().catch(() => {});
    }
    return chiptune.ctx;
  }

  function runWithAudioContext(callback) {
    const ctx = ensureAudioContext();
    if (!ctx || chiptune.muted) return;
    if (ctx.state === "running") {
      callback(ctx);
    } else {
      ctx.resume()
        .then(() => {
          if (!chiptune.muted && ctx.state === "running") {
            callback(ctx);
          }
        })
        .catch(() => {});
    }
  }

  // Unlock Web Audio cleanly on first touch/click/keypress (required for iOS Safari & Android Chrome)
  ["pointerdown", "touchstart", "keydown"].forEach((evtName) => {
    window.addEventListener(
      evtName,
      () => {
        if (chiptune.ctx && chiptune.ctx.state === "suspended") {
          chiptune.ctx.resume().catch(() => {});
        }
      },
      { passive: true }
    );
  });

  function playTone(freq, startTime, duration, type = "square", volume = 0.06) {
    if (chiptune.muted || !chiptune.ctx || !freq) return;
    const ctx = chiptune.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  function playNoiseHat(startTime, volume = 0.022) {
    if (chiptune.muted || !chiptune.ctx) return;
    const ctx = chiptune.ctx;
    const bufferSize = Math.floor(ctx.sampleRate * 0.03);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 5200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.028);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(startTime);
    noise.stop(startTime + 0.032);
  }

  function scheduleMusicStep() {
    if (!chiptune.playing || !chiptune.ctx) return;
    const ctx = chiptune.ctx;
    const lookahead = 0.14;

    while (chiptune.nextNoteTime < ctx.currentTime + lookahead) {
      const idx = chiptune.stepIndex % MELODY_SEQ.length;
      const stepSec = 60 / chiptune.bpm / 4; // 16th note duration
      const t = chiptune.nextNoteTime;

      const mel = MELODY_SEQ[idx];
      const bass = BASS_SEQ[idx];
      const arp = ARP_SEQ[idx];

      if (mel > 0) {
        playTone(midiToFreq(mel + chiptune.transpose), t, stepSec * 1.45, "square", 0.052);
      }
      if (bass > 0) {
        playTone(midiToFreq(bass + chiptune.transpose), t, stepSec * 1.65, "triangle", 0.09);
      }
      if (arp > 0) {
        playTone(midiToFreq(arp + chiptune.transpose), t, stepSec * 0.72, "square", 0.022);
      }
      if (idx % 4 === 2) {
        playNoiseHat(t, 0.02);
      }

      chiptune.nextNoteTime += stepSec;
      chiptune.stepIndex += 1;
    }
  }

  function startChiptune() {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    stopChiptune();
    chiptune.playing = true;
    chiptune.bpm = 128;
    chiptune.transpose = 0;
    chiptune.stepIndex = 0;
    chiptune.nextNoteTime = ctx.currentTime + 0.05;
    chiptune.timerId = setInterval(scheduleMusicStep, 45);
  }

  function stopChiptune() {
    chiptune.playing = false;
    if (chiptune.timerId) {
      clearInterval(chiptune.timerId);
      chiptune.timerId = null;
    }
  }

  function pauseChiptune() {
    stopChiptune();
  }

  function resumeChiptune() {
    const ctx = ensureAudioContext();
    if (!ctx || chiptune.playing) return;
    chiptune.playing = true;
    chiptune.nextNoteTime = ctx.currentTime + 0.05;
    chiptune.timerId = setInterval(scheduleMusicStep, 45);
  }

  function playHurryUpJingle() {
    const ctx = ensureAudioContext();
    if (!ctx || chiptune.muted) return;
    const t = ctx.currentTime + 0.02;
    // Iconic quick rising 8-bit "hurry up!" cadence
    const notes = [72, 76, 79, 84, 79, 84];
    notes.forEach((n, i) => {
      playTone(midiToFreq(n), t + i * 0.065, 0.06, "square", 0.08);
    });
  }

  function playCountdownBeep(secondsLeft) {
    const ctx = ensureAudioContext();
    if (!ctx || chiptune.muted) return;
    const t = ctx.currentTime + 0.01;
    const midi = secondsLeft <= 3 ? 88 + (3 - secondsLeft) * 2 : 79;
    playTone(midiToFreq(midi), t, secondsLeft <= 3 ? 0.14 : 0.09, "square", 0.09);
  }

  function playTradeSfx(kind) {
    const ctx = ensureAudioContext();
    if (!ctx || chiptune.muted) return;
    const t = ctx.currentTime + 0.01;
    if (kind === "coin") {
      // Classic 8-bit coin ding (B5 -> E6)
      playTone(midiToFreq(83), t, 0.07, "square", 0.065);
      playTone(midiToFreq(88), t + 0.07, 0.16, "square", 0.065);
    } else if (kind === "option") {
      playTone(midiToFreq(76), t, 0.05, "square", 0.06);
      playTone(midiToFreq(83), t + 0.05, 0.05, "square", 0.06);
      playTone(midiToFreq(91), t + 0.1, 0.11, "square", 0.06);
    } else if (kind === "loss") {
      playTone(midiToFreq(69), t, 0.09, "sawtooth", 0.055);
      playTone(midiToFreq(64), t + 0.09, 0.15, "sawtooth", 0.055);
    } else if (kind === "win_fanfare") {
      const seq = [72, 76, 79, 84, 79, 84];
      seq.forEach((n, i) => playTone(midiToFreq(n), t + i * 0.095, i === seq.length - 1 ? 0.35 : 0.09, "square", 0.08));
    } else if (kind === "lose_fanfare") {
      const seq = [74, 73, 72, 67];
      seq.forEach((n, i) => playTone(midiToFreq(n), t + i * 0.14, i === seq.length - 1 ? 0.38 : 0.13, "sawtooth", 0.07));
    }
  }

  function toggleMute() {
    chiptune.muted = !chiptune.muted;
    el.btnMute.textContent = chiptune.muted ? "SFX: OFF" : "SFX: ON";
    el.btnMute.classList.toggle("is-muted", chiptune.muted);
  }

  // ==========================================================================
  // Formatting & Math Helpers
  // ==========================================================================

  const currencyFmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function formatMoney(v) {
    return currencyFmt.format(v);
  }

  function formatCompactCash(v) {
    if (v >= 1000) return `$${(v / 1000).toFixed(1)}k`;
    return `$${v.toFixed(0)}`;
  }

  function formatSignedMoney(v) {
    const prefix = v > 0 ? "+" : v < 0 ? "-" : "";
    return `${prefix}${currencyFmt.format(Math.abs(v))}`;
  }

  function formatPct(v) {
    const prefix = v > 0 ? "+" : "";
    return `${prefix}${v.toFixed(2)}%`;
  }

  function formatTimer(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function randBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function randomGaussian() {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  function getHighScore() {
    try {
      const val = Number(localStorage.getItem(HIGH_SCORE_KEY));
      return Number.isFinite(val) && val > 0 ? val : null;
    } catch {
      return null;
    }
  }

  function saveHighScore(score) {
    const current = getHighScore();
    const best = current ? Math.max(current, score) : score;
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(best));
    } catch {
      // Ignore restricted storage
    }
    updateIdleHighScoreBadge();
    return best;
  }

  function updateIdleHighScoreBadge() {
    const best = getHighScore();
    if (best) {
      el.idleHighScore.textContent = `BEST RUN: ${formatMoney(best)}`;
      el.idleHighScore.classList.remove("hidden");
    } else {
      el.idleHighScore.classList.add("hidden");
    }
  }

  // ==========================================================================
  // Authentic Pixel-Art "Stonks" Meme Sprite Renderer (Nearest-Neighbor Crisp)
  // ==========================================================================

  const stonksSprites = {
    up: new Image(),
    down: new Image(),
    upReady: false,
    downReady: false
  };

  stonksSprites.up.onload = () => {
    stonksSprites.upReady = true;
    if (game.active) syncStonksMoodFromPortfolio();
  };
  stonksSprites.down.onload = () => {
    stonksSprites.downReady = true;
    if (game.active) syncStonksMoodFromPortfolio();
  };
  stonksSprites.up.src = "stonks-up.png?v=3";
  stonksSprites.down.src = "stonks-down.png?v=5";

  function drawPixelStonksMan(ctx, x, y, drawWidth, mood = "up", label = null) {
    const isDown = mood === "down";
    const img = isDown && stonksSprites.downReady ? stonksSprites.down : stonksSprites.up;
    const ready = isDown ? stonksSprites.downReady || stonksSprites.upReady : stonksSprites.upReady;

    const aspect = ready && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 46 / 48;
    const drawHeight = Math.round(drawWidth * aspect);

    if (ready) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(x), Math.round(y), Math.round(drawWidth), drawHeight);
      ctx.restore();
    }

    if (label) {
      ctx.save();
      const fontSize = drawWidth < 120 ? 11 : 14;
      ctx.font = `700 ${fontSize}px "Silkscreen", monospace`;
      const textW = ctx.measureText(label).width;
      const padX = 11;
      const boxW = Math.round(textW + padX * 2);
      const boxH = fontSize + 15;
      const bx = Math.round(x + drawWidth * 0.45 - boxW / 2);
      const by = Math.round(y - boxH - 10);

      ctx.fillStyle = "#0A0A0A";
      ctx.fillRect(bx + 4, by + 4, boxW, boxH);
      ctx.fillStyle = isDown ? "#D92B3A" : "#FFF100";
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = "#0A0A0A";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = isDown ? "#FFFFFF" : "#0A0A0A";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + boxW / 2, by + boxH / 2 + 1);
      ctx.restore();
    }
  }

  function renderMiniStonksReactor(mood, badgeText, lineText) {
    el.stonksMoodBadge.textContent = badgeText;
    el.stonksMoodBadge.className = `pixel stonks-mood-badge ${mood === "up" ? "up" : mood === "down" ? "down" : ""}`;
    el.stonksMoodLine.textContent = lineText;

    const canvas = el.stonksMiniCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = mood === "down" ? "#211111" : mood === "up" ? "#0D2016" : "#151922";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const bars = mood === "down" ? [48, 42, 34, 24, 16, 12] : [14, 22, 20, 32, 42, 54];
    bars.forEach((bh, i) => {
      ctx.fillStyle = mood === "down" ? "rgba(255,59,48,0.38)" : "rgba(0,210,106,0.38)";
      ctx.fillRect(6 + i * 14, canvas.height - bh, 8, bh);
    });

    drawPixelStonksMan(ctx, 8, 6, 80, mood === "down" ? "down" : "up", null);
  }

  // ==========================================================================
  // Simplified Black-Scholes-Inspired Option Pricing (ATM Calls & Puts)
  // ==========================================================================

  function computeOptionUnitPrice(type, spot, strike, vol, remSeconds) {
    const intrinsic = type === "CALL" ? Math.max(0, spot - strike) : Math.max(0, strike - spot);
    if (remSeconds <= 0) return intrinsic;

    // Time value scales with sqrt(time remaining) & stock volatility (realistic theta decay!)
    const timeFrac = Math.max(0, remSeconds / OPTION_TERM_SECONDS);
    const moneynessDist = Math.abs(spot - strike) / Math.max(1, strike);
    const atmFactor = Math.exp(-moneynessDist * 18);
    const timeValue = strike * Math.max(0.012, vol * 2.1) * Math.sqrt(timeFrac) * (0.35 + 0.65 * atmFactor);
    return Math.max(0.05, Number((intrinsic + timeValue).toFixed(3)));
  }

  // ==========================================================================
  // Procedural Market Generator (Slower, Calmer, Realistic Volatility)
  // ==========================================================================

  function generateRandomMarket(count = 7) {
    const BLOCKED_SYMBOLS = new Set(["PUSY", "FUKK", "FUCK", "SHIT", "CUNT", "DICK", "COCK", "CLIT", "TITS", "ANAL", "PORN", "ASSY", "SLUT", "WHOR", "NAZI", "RAPE", "DAMN", "HELL", "CRAP", "PISS"]);
    const usedNames = new Set();
    const usedSymbols = new Set();
    const stocks = [];

    for (let i = 0; i < count; i++) {
      let prefix, suffix, name, symbol;
      let attempts = 0;

      do {
        prefix = NAME_PREFIXES[Math.floor(Math.random() * NAME_PREFIXES.length)];
        suffix = NAME_SUFFIXES[Math.floor(Math.random() * NAME_SUFFIXES.length)];
        name = `${prefix} ${suffix}`;
        const rawSym = (prefix.slice(0, 2) + suffix.slice(0, 2)).toUpperCase();
        symbol = usedSymbols.has(rawSym) || BLOCKED_SYMBOLS.has(rawSym)
          ? (prefix.slice(0, 3) + suffix.slice(0, 1)).toUpperCase()
          : rawSym;
        attempts++;
      } while ((usedNames.has(name) || usedSymbols.has(symbol) || BLOCKED_SYMBOLS.has(symbol)) && attempts < 40);

      usedNames.add(name);
      usedSymbols.add(symbol);

      const sector = SECTORS[i % SECTORS.length];
      const basePrice = Number(randBetween(30, 280).toFixed(2));
      // Gentler, smoother volatility per tick
      const volatility = randBetween(0.0065, 0.0155);
      // Slight positive equity market drift overall (realistic index tailwind)
      const drift = randBetween(-0.0002, 0.0014);

      const history = [];
      let p = basePrice * randBetween(0.96, 1.04);
      for (let t = 0; t < 24; t++) {
        const open = p;
        const shock = randomGaussian() * volatility * 0.65;
        const close = Math.max(4, Number((open * (1 + shock)).toFixed(2)));
        const high = Number((Math.max(open, close) * randBetween(1.001, 1.007)).toFixed(2));
        const low = Number((Math.min(open, close) * randBetween(0.993, 0.999)).toFixed(2));
        history.push({ open, close, high, low });
        p = close;
      }

      const openPrice = history[history.length - 1].close;

      stocks.push({
        id: `stk-${i}`,
        symbol,
        name,
        sector,
        openPrice,
        price: openPrice,
        prevPrice: openPrice,
        volatility,
        drift,
        momentum: 0,
        catalystTicks: 0,
        catalystBias: 0,
        history,
        sessionPrices: [openPrice] // full live path for end-of-game benchmark simulation
      });
    }

    return stocks;
  }

  // ==========================================================================
  // Idle Canvas Animation (Pixel Green/Red Candlesticks + Pop-Up Stonks Man)
  // ==========================================================================

  const idleState = {
    rafId: null,
    running: true,
    lastTs: 0,
    candles: [],
    scrollPx: 0,
    t: 0,
    popProgress: 0,
    popState: "hidden",
    popTimer: 1.25, // seconds (frame-rate independent!)
    popMood: "up",
    popLabel: "STONKS!",
    hoverPlay: false
  };

  function pushIdleCandle() {
    const prev = idleState.candles.length ? idleState.candles[idleState.candles.length - 1].close : 0.52;
    const pullToCenter = (0.5 - prev) * 0.14;
    const wave = Math.sin(idleState.t * 0.35) * 0.05;
    const delta = randomGaussian() * 0.075 + pullToCenter + wave;
    const close = Math.max(0.16, Math.min(0.84, prev + delta));
    const high = Math.min(0.92, Math.max(prev, close) + randBetween(0.02, 0.06));
    const low = Math.max(0.08, Math.min(prev, close) - randBetween(0.02, 0.06));
    idleState.candles.push({ open: prev, close, high, low });
    if (idleState.candles.length > 90) idleState.candles.shift();
  }

  function initIdlePreview() {
    const previewStocks = generateRandomMarket(7);
    const items = previewStocks.map((s) => {
      const pct = randBetween(-4.5, 6.8);
      const cls = pct >= 0 ? "up" : "down";
      return `
        <span class="ticker-chip mono">
          <span class="ticker-sym">${s.symbol}</span>
          <span class="ticker-price">${formatMoney(s.price)}</span>
          <span class="${cls}">${pct >= 0 ? "▲" : "▼"} ${formatPct(pct)}</span>
        </span>
      `;
    });
    el.idleTickerStrip.innerHTML = items.join("") + items.join("");

    idleState.candles = [];
    for (let i = 0; i < 64; i++) {
      idleState.t += 0.25;
      pushIdleCandle();
    }

    startIdleAnimation();
  }

  function resizeCanvasToDisplaySize(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(rect.width * dpr));
    const height = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    return { width: rect.width, height: rect.height, dpr };
  }

  function updateStonksPopupState(dt) {
    if (idleState.hoverPlay) {
      idleState.popMood = "up";
      idleState.popLabel = "PLAY STONKS!";
      idleState.popProgress = Math.min(1, idleState.popProgress + dt / 0.55);
      return;
    }

    if (idleState.popState === "hidden") {
      idleState.popTimer -= dt;
      if (idleState.popTimer <= 0) {
        const last = idleState.candles[idleState.candles.length - 1];
        const isUp = !last || last.close >= last.open;
        idleState.popMood = isUp ? "up" : "down";
        idleState.popLabel = isUp
          ? Math.random() > 0.35 ? "STONKS!" : "CALLS UP!"
          : "NOT STONKS";
        idleState.popState = "rising";
      }
    } else if (idleState.popState === "rising") {
      // Smooth, relaxed ~1.15s appearance so Stonks glides in calmly even on 120Hz+ screens
      idleState.popProgress = Math.min(1, idleState.popProgress + dt / 1.15);
      if (idleState.popProgress >= 1) {
        idleState.popState = "holding";
        idleState.popTimer = 3.2;
      }
    } else if (idleState.popState === "holding") {
      idleState.popTimer -= dt;
      if (idleState.popTimer <= 0) {
        idleState.popState = "falling";
      }
    } else if (idleState.popState === "falling") {
      idleState.popProgress = Math.max(0, idleState.popProgress - dt / 1.0);
      if (idleState.popProgress <= 0) {
        idleState.popState = "hidden";
        idleState.popTimer = 2.4;
      }
    }
  }

  function renderIdleFrame(ts) {
    if (!idleState.running) return;
    const dt = idleState.lastTs ? Math.min(0.05, Math.max(0.001, (ts - idleState.lastTs) / 1000)) : 0.016;
    idleState.lastTs = ts || performance.now();

    const canvas = el.idleCanvas;
    const { width, height, dpr } = resizeCanvasToDisplaySize(canvas);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Warm cream financial-chart paper breaks the white-on-white-on-white contrast cleanly
    ctx.fillStyle = "#F2EFE6";
    ctx.fillRect(0, 0, width, height);

    const stepW = 24;
    idleState.t += dt * 1.35;
    idleState.scrollPx += dt * 34;
    if (idleState.scrollPx >= stepW) {
      idleState.scrollPx -= stepW;
      pushIdleCandle();
    }

    ctx.strokeStyle = "rgba(10, 10, 10, 0.085)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -idleState.scrollPx; x < width; x += stepW * 2) {
      ctx.moveTo(Math.round(x), 0);
      ctx.lineTo(Math.round(x), height);
    }
    for (let y = 40; y < height; y += 44) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    const topPad = 76;
    const bottomPad = 56;
    const usableH = Math.max(100, height - topPad - bottomPad);
    const visibleCount = Math.ceil(width / stepW) + 3;
    const startIdx = Math.max(0, idleState.candles.length - visibleCount);
    const yFor = (norm) => Math.round(topPad + (1 - norm) * usableH);

    for (let i = startIdx; i < idleState.candles.length; i++) {
      const c = idleState.candles[i];
      const slot = i - startIdx;
      const x = Math.round(slot * stepW - idleState.scrollPx);
      const isGreen = c.close >= c.open;
      const color = isGreen ? "#1EB872" : "#D92B3A";

      const yOpen = yFor(c.open);
      const yClose = yFor(c.close);
      const yHigh = yFor(c.high);
      const yLow = yFor(c.low);
      const bodyTop = Math.min(yOpen, yClose);
      const bodyH = Math.max(8, Math.abs(yClose - yOpen));

      ctx.fillStyle = "#0A0A0A";
      ctx.fillRect(x + 7, yHigh, 4, Math.max(4, yLow - yHigh));
      ctx.fillRect(x + 3, bodyTop + 3, 14, bodyH);

      ctx.fillStyle = color;
      ctx.fillRect(x + 1, bodyTop, 14, bodyH);
      ctx.strokeStyle = "#0A0A0A";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, bodyTop, 14, bodyH);

      const volH = 8 + Math.min(34, Math.round(Math.abs(c.close - c.open) * 210));
      ctx.fillStyle = isGreen ? "rgba(30, 184, 114, 0.34)" : "rgba(217, 43, 58, 0.34)";
      ctx.fillRect(x + 3, height - bottomPad - volH + 8, 10, volH);
    }

    updateStonksPopupState(dt);
    if (idleState.popProgress > 0.01) {
      const eased = 1 - Math.pow(1 - idleState.popProgress, 3);
      const drawW = width < 520 ? 124 : width < 760 ? 156 : 240;
      const drawH = Math.round(drawW * (46 / 48));
      const targetX =
        width < 520
          ? Math.max(width - drawW - 10, width * 0.56)
          : Math.max(width - drawW - 36, width * 0.64);
      const tickerH = el.idleTickerStrip?.parentElement?.offsetHeight || 40;
      const hiddenY = height + 24;
      // Tuck Stonks's suit bottom cleanly behind the black ticker bar so no white gap ever shows on upward bob
      const shownY = height - tickerH - drawH + 14;
      const curY = hiddenY + (shownY - hiddenY) * eased;
      const bob = Math.sin(idleState.t * 2.1) * 2.5 * eased;

      drawPixelStonksMan(ctx, targetX, curY + bob, drawW, idleState.popMood, idleState.popLabel);
    }

    idleState.rafId = requestAnimationFrame(renderIdleFrame);
  }

  function startIdleAnimation() {
    if (idleState.rafId) cancelAnimationFrame(idleState.rafId);
    idleState.running = true;
    idleState.lastTs = 0;
    idleState.rafId = requestAnimationFrame(renderIdleFrame);
  }

  function stopIdleAnimation() {
    idleState.running = false;
    if (idleState.rafId) {
      cancelAnimationFrame(idleState.rafId);
      idleState.rafId = null;
    }
  }

  // ==========================================================================
  // Game State & Simulation Engine (2 Minutes, Slower Prices, Stocks + Options)
  // ==========================================================================

  const game = {
    active: false,
    paused: false,
    finished: false,
    speed: 1,
    timeLeft: GAME_DURATION_SECONDS,
    cash: STARTING_CASH,
    stocks: [],
    selectedId: null,
    lastNewsStockId: null,
    holdings: {}, // { [stockId]: { shares, totalCost } }
    options: [], // [{ id, stockId, symbol, type, strike, units, cost, expiresAtTimeLeft }]
    nextOptionId: 1,
    trades: [],
    activityTab: "holdings",
    marketLoop: null,
    clockLoop: null,
    ticksElapsed: 0,
    hoverIndex: null,
    feedbackTimeout: null
  };

  function getSelectedStock() {
    return game.stocks.find((s) => s.id === game.selectedId) || game.stocks[0] || null;
  }

  function getOptionMarkValue(opt) {
    const stock = game.stocks.find((s) => s.id === opt.stockId);
    if (!stock) return 0;
    const remSec = Math.max(0, game.timeLeft - opt.expiresAtTimeLeft);
    const unitVal = computeOptionUnitPrice(opt.type, stock.price, opt.strike, stock.volatility, remSec);
    return Number((unitVal * opt.units).toFixed(2));
  }

  function getHoldingsValue() {
    const stockVal = game.stocks.reduce((sum, stock) => {
      const pos = game.holdings[stock.id];
      return pos && pos.shares > 0 ? sum + pos.shares * stock.price : sum;
    }, 0);
    const optVal = game.options.reduce((sum, opt) => sum + getOptionMarkValue(opt), 0);
    return stockVal + optVal;
  }

  function getNetWorth() {
    return game.cash + getHoldingsValue();
  }

  function getStockSignal(stock) {
    if (stock.catalystTicks > 0) {
      return stock.catalystBias > 0
        ? { text: "NEWS PUMP ▲", cls: "is-pump" }
        : { text: "NEWS DIP ▼", cls: "is-dip" };
    }
    const len = stock.history.length;
    if (len >= 5) {
      const recentPct = ((stock.price - stock.history[len - 5].close) / stock.history[len - 5].close) * 100;
      if (recentPct >= 1.5) return { text: "HOT ▲", cls: "is-pump" };
      if (recentPct <= -1.5) return { text: "DIPPING ▼", cls: "is-dip" };
    }
    return { text: "STEADY", cls: "" };
  }

  function restartMarketLoop() {
    clearInterval(game.marketLoop);
    // Slower, calmer price ticks (1.4s at 1X, 0.7s at 2X)
    const interval = game.speed === 2 ? 700 : 1400;
    game.marketLoop = setInterval(onMarketTick, interval);
  }

  function startNewGame() {
    stopIdleAnimation();
    clearInterval(game.marketLoop);
    clearInterval(game.clockLoop);

    game.active = true;
    game.paused = false;
    game.finished = false;
    game.speed = 1;
    game.timeLeft = GAME_DURATION_SECONDS;
    game.cash = STARTING_CASH;
    game.stocks = generateRandomMarket(7);
    game.selectedId = game.stocks[0].id;
    game.lastNewsStockId = null;
    game.holdings = {};
    game.options = [];
    game.nextOptionId = 1;
    game.trades = [];
    game.activityTab = "holdings";
    game.ticksElapsed = 0;
    game.hoverIndex = null;

    el.stage.classList.remove("is-idle");
    el.stage.classList.add("is-expanded");
    el.idleLayer.classList.add("hidden");
    el.activeLayer.classList.remove("hidden");
    el.activeLayer.hidden = false;
    el.resultsOverlay.classList.add("hidden");

    el.btnSpeed.textContent = "1X";
    el.btnPause.textContent = "Pause";
    el.countdownBanner.classList.add("hidden");
    el.hudTimer.classList.remove("is-urgent-text");
    el.newsBadge.className = "news-badge pixel";
    el.newsBadge.textContent = "FLOOR OPEN";
    el.newsText.textContent = "2-minute sprint started! Trade shares or leveraged 30s Call & Put options on the right.";
    el.btnNewsJump.classList.add("hidden");

    setActivityTab("holdings");
    renderMiniStonksReactor("neutral", "READY TO TRADE", "Buy shares or bet on swings with Calls & Puts!");
    renderAll();

    el.stage.scrollIntoView({ behavior: "smooth", block: "start" });

    setTimeout(() => {
      if (game.active) renderMainChart();
    }, 580);

    startChiptune();
    restartMarketLoop();
    game.clockLoop = setInterval(onClockSecond, 1000);
  }

  function collapseToIdle() {
    stopChiptune();
    clearInterval(game.marketLoop);
    clearInterval(game.clockLoop);
    game.marketLoop = null;
    game.clockLoop = null;
    game.active = false;
    game.paused = false;

    el.countdownBanner.classList.add("hidden");
    el.resultsOverlay.classList.add("hidden");
    el.activeLayer.classList.add("hidden");
    el.activeLayer.hidden = true;
    el.idleLayer.classList.remove("hidden");
    el.stage.classList.remove("is-expanded");
    el.stage.classList.add("is-idle");

    updateIdleHighScoreBadge();
    startIdleAnimation();
  }

  function toggleSpeed() {
    if (!game.active || game.finished) return;
    game.speed = game.speed === 1 ? 2 : 1;
    el.btnSpeed.textContent = `${game.speed}X`;
    restartMarketLoop();
    showFeedback(`Market speed: ${game.speed}X`);
  }

  function togglePause() {
    if (!game.active || game.finished) return;
    game.paused = !game.paused;
    el.btnPause.textContent = game.paused ? "Resume" : "Pause";
    if (game.paused) pauseChiptune();
    else resumeChiptune();
    showFeedback(game.paused ? "// paused" : "// resumed");
  }

  function triggerMarketEvent() {
    const stock = game.stocks[Math.floor(Math.random() * game.stocks.length)];
    const isBull = Math.random() > 0.46;
    const pool = isBull ? NEWS_TEMPLATES.bull : NEWS_TEMPLATES.bear;
    const tpl = pool[Math.floor(Math.random() * pool.length)];

    stock.catalystTicks = Math.floor(randBetween(7, 13));
    stock.catalystBias = isBull ? randBetween(0.004, 0.0085) : -randBetween(0.004, 0.0085);
    game.lastNewsStockId = stock.id;

    const headline = tpl.text
      .replace("{name}", stock.name)
      .replace("{sym}", stock.symbol)
      .replace("{sector}", stock.sector);

    el.newsBadge.textContent = tpl.badge;
    el.newsBadge.className = `news-badge pixel ${isBull ? "is-bull" : "is-bear"}`;
    el.newsText.textContent = headline;
    el.btnNewsJump.textContent = `Trade ${stock.symbol} →`;
    el.btnNewsJump.classList.remove("hidden");
  }

  function settleExpiredOptions() {
    if (!game.options.length) return;
    const remaining = [];
    let settledAny = false;

    for (const opt of game.options) {
      if (game.timeLeft <= opt.expiresAtTimeLeft) {
        const stock = game.stocks.find((s) => s.id === opt.stockId);
        const intrinsicUnit = stock
          ? opt.type === "CALL"
            ? Math.max(0, stock.price - opt.strike)
            : Math.max(0, opt.strike - stock.price)
          : 0;
        const payout = Number((intrinsicUnit * opt.units).toFixed(2));
        const pnl = payout - opt.cost;

        game.cash = Number((game.cash + payout).toFixed(2));
        game.trades.unshift({
          type: "EXP",
          symbol: `${opt.symbol} ${opt.type}`,
          shares: opt.units,
          price: Number(intrinsicUnit.toFixed(2)),
          total: payout,
          time: formatTimer(game.timeLeft),
          pnl
        });

        if (pnl >= 0) {
          showFeedback(`${opt.symbol} ${opt.type} EXPIRED ITM (${formatSignedMoney(pnl)})!`);
          renderMiniStonksReactor("up", "OPTION PAYDAY!", `${opt.symbol} ${opt.type} settled for ${formatMoney(payout)} (${formatSignedMoney(pnl)})!`);
        } else {
          showFeedback(`${opt.symbol} ${opt.type} EXPIRED (${formatSignedMoney(pnl)})`, true);
          renderMiniStonksReactor("down", "THETA BURN!", `${opt.symbol} ${opt.type} expired for ${formatSignedMoney(pnl)}.`);
        }
        settledAny = true;
      } else {
        remaining.push(opt);
      }
    }

    if (settledAny) {
      game.options = remaining;
      renderAll();
    }
  }

  function onClockSecond() {
    if (!game.active || game.paused || game.finished) return;
    game.timeLeft = Math.max(0, game.timeLeft - 1);

    // Dynamic 8-bit chiptune tempo escalation:
    // 01:00 -> faster (156 BPM), 00:30 -> turbo (188 BPM), 00:10..00:01 -> countdown beeps + banner
    if (game.timeLeft === 60) {
      chiptune.bpm = 156;
      chiptune.transpose = 1;
      playHurryUpJingle();
      showFeedback("1 MINUTE LEFT — TEMPO UP!");
    } else if (game.timeLeft === 30) {
      chiptune.bpm = 188;
      chiptune.transpose = 2;
      playHurryUpJingle();
      showFeedback("30 SECONDS LEFT — FINAL SPRINT!");
    }

    if (game.timeLeft <= 10 && game.timeLeft >= 1) {
      playCountdownBeep(game.timeLeft);
      el.hudTimer.classList.add("is-urgent-text");
      el.countdownBanner.textContent = String(game.timeLeft);
      el.countdownBanner.classList.remove("hidden", "is-tick");
      void el.countdownBanner.offsetWidth; // restart pop animation cleanly
      el.countdownBanner.classList.add("is-tick");
    } else {
      el.countdownBanner.classList.add("hidden");
    }

    settleExpiredOptions();
    renderHUD();
    renderActivityLists();

    if (game.timeLeft <= 0) {
      finishGame();
    }
  }

  function onMarketTick() {
    if (!game.active || game.paused || game.finished) return;

    game.ticksElapsed += 1;
    const marketPulse = randomGaussian() * 0.002;

    for (const stock of game.stocks) {
      stock.prevPrice = stock.price;
      const open = stock.price;
      const ratioToOpen = stock.price / stock.openPrice;
      const meanReversion = (1 - ratioToOpen) * 0.0012;

      let catalyst = 0;
      if (stock.catalystTicks > 0) {
        catalyst = stock.catalystBias;
        stock.catalystTicks -= 1;
      }

      const noise = randomGaussian() * stock.volatility;
      stock.momentum = stock.momentum * 0.5 + noise * 0.22;

      const pctMove = stock.drift + marketPulse + meanReversion + catalyst + noise + stock.momentum;
      const clampedMove = Math.max(-0.055, Math.min(0.06, pctMove));
      const close = Math.max(2, Number((open * (1 + clampedMove)).toFixed(2)));
      const high = Number((Math.max(open, close) * randBetween(1.001, 1.007)).toFixed(2));
      const low = Number((Math.min(open, close) * randBetween(0.993, 0.999)).toFixed(2));

      stock.price = close;
      stock.history.push({ open, close, high, low });
      stock.sessionPrices.push(close);
      if (stock.history.length > MAX_HISTORY_POINTS) {
        stock.history.shift();
      }
    }

    if (game.ticksElapsed % 11 === 3) {
      triggerMarketEvent();
    }

    if (game.ticksElapsed % 3 === 0) {
      syncStonksMoodFromPortfolio();
    }

    renderAll();
  }

  function syncStonksMoodFromPortfolio() {
    const diff = getNetWorth() - STARTING_CASH;
    const pct = (diff / STARTING_CASH) * 100;

    if (pct >= 10) {
      renderMiniStonksReactor("up", "MEGA STONKS!", `Up ${formatPct(pct)}! Options & timing clicking.`);
    } else if (pct > 0.4) {
      renderMiniStonksReactor("up", "STONKS UP ↗", `You're up ${formatSignedMoney(diff)}.`);
    } else if (pct <= -8) {
      renderMiniStonksReactor("down", "NOT STONKS ↘", `Down ${formatPct(pct)}. Watch your downside!`);
    } else if (pct < -0.4) {
      renderMiniStonksReactor("down", "RED CANDLES", `Down ${formatSignedMoney(diff)}. Stay sharp.`);
    } else {
      renderMiniStonksReactor("neutral", "SCANNING...", "Trade shares or try 30s Call & Put options.");
    }
  }

  // ==========================================================================
  // Benchmark & Monte Carlo Ranking Engine (Runs Silently on Exact Same Market)
  // ==========================================================================

  function computeSessionBenchmarks(playerWorth) {
    const stocks = game.stocks;
    const steps = stocks[0]?.sessionPrices.length || 1;

    // 1. Equal-Weight Market Index (Buy & Hold from t=0, zero trades)
    const equalWeightReturn =
      stocks.reduce((sum, s) => sum + (s.price - s.openPrice) / s.openPrice, 0) / stocks.length;
    const indexWorth = STARTING_CASH * (1 + equalWeightReturn);

    // 2. Simple Systematic Quant Model (Inverse-Volatility + Positive Momentum Weighting, zero lookahead)
    let quantWorth = STARTING_CASH;
    if (steps > 2) {
      for (let t = 1; t < steps; t++) {
        const scores = stocks.map((s) => {
          const prev = s.sessionPrices[t - 1];
          const lookbackIdx = Math.max(0, t - 6);
          const mom = (prev - s.sessionPrices[lookbackIdx]) / s.sessionPrices[lookbackIdx];
          const invVol = 1 / Math.max(0.005, s.volatility);
          return Math.max(0.15, (1 + mom * 14) * invVol);
        });
        const totalScore = scores.reduce((a, b) => a + b, 0);
        let stepRet = 0;
        for (let i = 0; i < stocks.length; i++) {
          const w = scores[i] / totalScore;
          const r = (stocks[i].sessionPrices[t] - stocks[i].sessionPrices[t - 1]) / stocks[i].sessionPrices[t - 1];
          stepRet += w * r;
        }
        quantWorth *= 1 + stepRet;
      }
    }

    // 2.5. Insider Trading (Perfect Foresight on the exact same prices — knows every move in advance!)
    let insiderWorth = STARTING_CASH;
    if (steps > 1) {
      for (let t = 1; t < steps; t++) {
        let bestAbsMove = 0;
        for (let i = 0; i < stocks.length; i++) {
          const prev = stocks[i].sessionPrices[t - 1];
          const curr = stocks[i].sessionPrices[t];
          const move = Math.abs((curr - prev) / prev);
          if (move > bestAbsMove) bestAbsMove = move;
        }
        // Leveraged Call/Put on the exact biggest mover each tick (capped cleanly per tick)
        const insiderTickRet = Math.min(0.14, bestAbsMove * 1.45);
        insiderWorth *= 1 + insiderTickRet;
      }
    } else {
      insiderWorth = STARTING_CASH * 2.85;
    }
    // Ensure insider always visibly crushes the session even if user finishes after just a few seconds
    insiderWorth = Math.max(insiderWorth, Math.max(indexWorth, quantWorth, playerWorth) * 2.15);

    // 3. 250 Simulated Discretionary Chart-Pickers on the exact same prices
    // (models realistic overtrading, chasing green candles, panic selling dips & occasional option gambles)
    const simOutcomes = [];
    const simCount = 250;

    for (let k = 0; k < simCount; k++) {
      let cash = STARTING_CASH;
      let heldIdx = -1;
      let shares = 0;
      const friction = 0.0012; // tiny bid-ask slippage of frequent discretionary switching

      for (let t = 1; t < steps; t++) {
        // Every few ticks, discretionary trader reacts to recent candle moves
        if (Math.random() < 0.22) {
          if (heldIdx !== -1 && shares > 0) {
            cash += shares * stocks[heldIdx].sessionPrices[t] * (1 - friction);
            shares = 0;
            heldIdx = -1;
          }
          // Pick a stock biased slightly toward recent mover (classic chart-chasing)
          let pick = Math.floor(Math.random() * stocks.length);
          if (t >= 3 && Math.random() < 0.55) {
            let bestChg = -Infinity;
            for (let i = 0; i < stocks.length; i++) {
              const chg = (stocks[i].sessionPrices[t] - stocks[i].sessionPrices[t - 2]) / stocks[i].sessionPrices[t - 2];
              if (chg > bestChg) {
                bestChg = chg;
                pick = i;
              }
            }
          }
          const alloc = cash * randBetween(0.45, 0.95);
          const price = stocks[pick].sessionPrices[t];
          shares = alloc / (price * (1 + friction));
          cash -= alloc;
          heldIdx = pick;
        }
      }

      const finalVal = cash + (heldIdx !== -1 ? shares * stocks[heldIdx].sessionPrices[steps - 1] : 0);
      simOutcomes.push(finalVal);
    }

    simOutcomes.sort((a, b) => a - b);
    const medianTrader = simOutcomes[Math.floor(simOutcomes.length / 2)];

    const allCompetitors = [...simOutcomes, indexWorth, quantWorth, insiderWorth];
    const beatenBy = allCompetitors.filter((v) => v > playerWorth).length;
    const rank = beatenBy + 1;
    const totalPool = allCompetitors.length + 1;
    const topPct = Math.max(1, Math.round((rank / totalPool) * 100));

    return {
      indexWorth,
      quantWorth,
      insiderWorth,
      medianTrader,
      rank,
      totalPool,
      topPct
    };
  }

  function finishGame() {
    if (game.finished) return;
    game.finished = true;
    stopChiptune();
    el.countdownBanner.classList.add("hidden");
    clearInterval(game.marketLoop);
    clearInterval(game.clockLoop);
    game.marketLoop = null;
    game.clockLoop = null;

    // Mark all open options to market for final valuation
    const finalWorth = getNetWorth();
    const profit = finalWorth - STARTING_CASH;
    playTradeSfx(profit >= 0 ? "win_fanfare" : "lose_fanfare");
    const profitPct = (profit / STARTING_CASH) * 100;
    const bestScore = saveHighScore(finalWorth);

    const bench = computeSessionBenchmarks(finalWorth);

    el.resRank.textContent = `RANK #${bench.rank} / ${bench.totalPool}`;
    el.resPercentile.textContent = `TOP ${bench.topPct}%`;

    const beatIndex = finalWorth >= bench.indexWorth;
    const beatQuant = finalWorth >= bench.quantWorth;

    if (beatIndex && beatQuant) {
      el.resVerdictSub.textContent = `You beat the Index & Quant Model — only the Insider (illegal foresight 🚨) beat you!`;
      el.resQuantLesson.textContent =
        "Nice run — you landed in the upper tail of this 2-minute sample (still nowhere near illegal Insider Trading above 🚨). Every chart you just traded was driven by stochastic price shocks. Without a quantitative model, statistical edge, and disciplined risk sizing, discretionary chart-picking loses to systematic models and passive indexing over the long run.";
    } else if (beatIndex) {
      el.resVerdictSub.textContent = `You edged out the Passive Index, while the Quant Model & Insider stayed ahead.`;
      el.resQuantLesson.textContent =
        "Look at the leaderboard: unless you have illegal insider information (see #1 🚨), even a simple rule-based Quant Model (volatility scaling + systematic rebalancing) beats eyeballing candlesticks. Without a statistical model and disciplined risk management, chasing green/red candles turns into noise over time.";
    } else {
      el.resVerdictSub.textContent = `Simply holding the Passive Index (${formatMoney(bench.indexWorth)}) beat active chart picking.`;
      el.resQuantLesson.textContent =
        "Case in point: unless you're insider trading (see #1 🚨), staring at charts and stock picking by gut feel rarely beats the market. Every candle here followed stochastic drift + random shocks. Without a quantitative model, disciplined position sizing, and validated edge, active chart-picking underperforms passive indexing and systematic models.";
    }

    // Build sorted leaderboard rows (with log-scaled bar width so Insider towers at 100% without squishing others)
    const entries = [
      { label: "Insider Trading (Perfect Foresight)", value: bench.insiderWorth, isInsider: true, fillClass: "is-insider" },
      { label: "You (Discretionary Trading)", value: finalWorth, isPlayer: true, fillClass: "is-player" },
      { label: "Systematic Quant Model", value: bench.quantWorth, isModel: true, fillClass: "is-model" },
      { label: "Passive Market Index (Buy & Hold)", value: bench.indexWorth, fillClass: "" },
      { label: "Median Chart-Picker (250 Sims)", value: bench.medianTrader, fillClass: "" }
    ].sort((a, b) => b.value - a.value);

    const minVal = Math.min(...entries.map((e) => e.value), STARTING_CASH * 0.85);
    const maxVal = Math.max(...entries.map((e) => e.value), STARTING_CASH * 1.1);
    const logSpan = Math.max(0.05, Math.log1p(Math.max(1, maxVal - minVal)));

    el.resLeaderboard.innerHTML = entries
      .map((item, idx) => {
        const retPct = ((item.value - STARTING_CASH) / STARTING_CASH) * 100;
        const barPct = Math.max(10, Math.min(100, (Math.log1p(Math.max(0, item.value - minVal)) / logSpan) * 100));
        const retCls = retPct >= 0 ? "up" : "down";
        const barCls = item.fillClass || (retPct < 0 ? "is-loss" : "");
        const badgeHtml = item.isPlayer
          ? `<span class="lb-tag">YOU</span>`
          : item.isInsider
          ? `<span class="lb-tag lb-tag-insider">SEC ALERT 🚨</span>`
          : "";
        return `
          <div class="lb-row${item.isPlayer ? " is-player" : ""}">
            <div class="lb-top mono">
              <span class="lb-name">
                <span>#${idx + 1}</span>
                <span>${item.label}</span>
                ${badgeHtml}
              </span>
              <span>
                <strong>${formatMoney(item.value)}</strong>
                <span class="${retCls}">(${formatPct(retPct)})</span>
              </span>
            </div>
            <div class="lb-bar-track">
              <div class="lb-bar-fill ${barCls}" style="width: ${barPct.toFixed(1)}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    el.resFinalWorth.textContent = formatMoney(finalWorth);
    el.resProfit.textContent = `${formatPct(profitPct)}`;
    el.resProfit.className = profit > 0 ? "up" : profit < 0 ? "down" : "";
    el.resTradeCount.textContent = String(game.trades.length);
    el.resHighScore.textContent = formatMoney(bestScore);

    el.resultsOverlay.classList.remove("hidden");
  }

  // ==========================================================================
  // 1-Click Stock & Options Trading Actions
  // ==========================================================================

  function setActivityTab(tab) {
    game.activityTab = tab;
    const showHoldings = tab === "holdings";

    el.tabHoldings.classList.toggle("is-active", showHoldings);
    el.tabHoldings.setAttribute("aria-selected", String(showHoldings));
    el.tabHistory.classList.toggle("is-active", !showHoldings);
    el.tabHistory.setAttribute("aria-selected", String(!showHoldings));

    el.holdingsList.classList.toggle("hidden", !showHoldings);
    el.historyList.classList.toggle("hidden", showHoldings);
  }

  function showFeedback(message, isError = false) {
    clearTimeout(game.feedbackTimeout);
    el.tradeFeedback.textContent = message;
    el.tradeFeedback.className = `trade-feedback mono ${isError ? "down" : "up"}`;
    game.feedbackTimeout = setTimeout(() => {
      el.tradeFeedback.textContent = "";
      el.tradeFeedback.className = "trade-feedback mono";
    }, 2500);
  }

  function executeStockOrder(side, shares) {
    if (!game.active || game.finished) return;
    if (game.paused) {
      showFeedback("Resume to trade!", true);
      return;
    }

    const stock = getSelectedStock();
    if (!stock) return;

    const qty = Math.floor(shares);
    if (!Number.isFinite(qty) || qty <= 0) {
      showFeedback(side === "buy" ? "Not enough cash!" : "No shares to sell!", true);
      return;
    }

    const total = Number((qty * stock.price).toFixed(2));

    if (side === "buy") {
      if (total > game.cash + 0.01) {
        showFeedback("Not enough cash!", true);
        return;
      }
      game.cash = Math.max(0, Number((game.cash - total).toFixed(2)));
      const pos = game.holdings[stock.id] || { shares: 0, totalCost: 0 };
      pos.shares += qty;
      pos.totalCost = Number((pos.totalCost + total).toFixed(2));
      game.holdings[stock.id] = pos;

      game.trades.unshift({
        type: "BUY",
        symbol: stock.symbol,
        shares: qty,
        price: stock.price,
        total,
        time: formatTimer(game.timeLeft)
      });

      showFeedback(`BOUGHT ${qty} ${stock.symbol} (${formatMoney(total)})`);
      playTradeSfx("coin");
      renderMiniStonksReactor("up", "POSITION OPENED!", `Long ${qty} ${stock.symbol} @ ${formatMoney(stock.price)}`);
    } else {
      const pos = game.holdings[stock.id];
      if (!pos || pos.shares < qty) {
        showFeedback("Not enough shares!", true);
        return;
      }

      const avgCost = pos.totalCost / pos.shares;
      const realized = (stock.price - avgCost) * qty;

      pos.shares -= qty;
      pos.totalCost = pos.shares === 0 ? 0 : Number((pos.shares * avgCost).toFixed(2));
      if (pos.shares === 0) delete game.holdings[stock.id];

      game.cash = Number((game.cash + total).toFixed(2));

      game.trades.unshift({
        type: "SELL",
        symbol: stock.symbol,
        shares: qty,
        price: stock.price,
        total,
        time: formatTimer(game.timeLeft)
      });

      const pnlStr = formatSignedMoney(realized);
      showFeedback(`SOLD ${qty} ${stock.symbol} (${pnlStr})`, realized < 0);
      playTradeSfx(realized >= 0 ? "coin" : "loss");
      if (realized >= 0) {
        renderMiniStonksReactor("up", "PROFIT LOCKED!", `Banked ${pnlStr} on ${stock.symbol}!`);
      } else {
        renderMiniStonksReactor("down", "RED EXIT", `Closed ${stock.symbol} for ${pnlStr}.`);
      }
    }

    renderAll();
  }

  function buyOptionOrder(type, spendAmount) {
    if (!game.active || game.finished) return;
    if (game.paused) {
      showFeedback("Resume to trade options!", true);
      return;
    }

    const stock = getSelectedStock();
    if (!stock) return;

    const spend = Math.min(game.cash, spendAmount);
    if (spend < 250) {
      showFeedback("Not enough cash for options!", true);
      return;
    }

    const term = Math.min(OPTION_TERM_SECONDS, Math.max(5, game.timeLeft));
    const unitPremium = computeOptionUnitPrice(type, stock.price, stock.price, stock.volatility, term);
    const units = Math.max(1, Math.floor(spend / unitPremium));
    const actualCost = Number((units * unitPremium).toFixed(2));

    if (actualCost > game.cash + 0.01) {
      showFeedback("Not enough cash!", true);
      return;
    }

    game.cash = Math.max(0, Number((game.cash - actualCost).toFixed(2)));

    game.options.unshift({
      id: game.nextOptionId++,
      stockId: stock.id,
      symbol: stock.symbol,
      type,
      strike: stock.price,
      units,
      cost: actualCost,
      expiresAtTimeLeft: Math.max(0, game.timeLeft - term)
    });

    game.trades.unshift({
      type,
      symbol: `${stock.symbol} $${stock.price.toFixed(0)}`,
      shares: units,
      price: Number(unitPremium.toFixed(2)),
      total: actualCost,
      time: formatTimer(game.timeLeft)
    });

    showFeedback(`OPENED ${stock.symbol} ${type} (${formatMoney(actualCost)})`);
    playTradeSfx("option");
    renderMiniStonksReactor(
      type === "CALL" ? "up" : "down",
      type === "CALL" ? "CALLS LOADED ↑" : "PUTS LOADED ↓",
      `${stock.symbol} ${type} @ $${stock.price.toFixed(2)} (${term}s expiry)`
    );

    renderAll();
  }

  function closeOptionEarly(optionId) {
    if (!game.active || game.finished || game.paused) return;
    const idx = game.options.findIndex((o) => o.id === optionId);
    if (idx === -1) return;

    const opt = game.options[idx];
    const value = getOptionMarkValue(opt);
    const pnl = value - opt.cost;

    game.options.splice(idx, 1);
    game.cash = Number((game.cash + value).toFixed(2));

    game.trades.unshift({
      type: "CLOSE",
      symbol: `${opt.symbol} ${opt.type}`,
      shares: opt.units,
      price: Number((value / Math.max(1, opt.units)).toFixed(2)),
      total: value,
      time: formatTimer(game.timeLeft)
    });

    showFeedback(`CLOSED ${opt.symbol} ${opt.type} (${formatSignedMoney(pnl)})`, pnl < 0);
    renderMiniStonksReactor(
      pnl >= 0 ? "up" : "down",
      pnl >= 0 ? "OPTION STONKS!" : "OPTION CLOSED",
      `${opt.symbol} ${opt.type} closed for ${formatSignedMoney(pnl)}.`
    );

    renderAll();
  }

  function handleQuickButton(btn) {
    const stock = getSelectedStock();
    if (!stock) return;
    const action = btn.dataset.action;

    if (action === "buy") {
      const maxAffordable = Math.floor(game.cash / stock.price);
      if (btn.dataset.amount) {
        const dollars = Math.min(game.cash, Number(btn.dataset.amount));
        executeStockOrder("buy", Math.floor(dollars / stock.price));
      } else if (btn.dataset.pct) {
        const pct = Number(btn.dataset.pct);
        const qty = pct >= 1 ? maxAffordable : Math.max(1, Math.floor(maxAffordable * pct));
        executeStockOrder("buy", Math.min(maxAffordable, qty));
      }
    } else if (action === "sell") {
      const pos = game.holdings[stock.id];
      const owned = pos ? pos.shares : 0;
      const pct = Number(btn.dataset.pct);
      const qty = pct >= 1 ? owned : Math.max(1, Math.floor(owned * pct));
      executeStockOrder("sell", Math.min(owned, qty));
    }
  }

  // ==========================================================================
  // Rendering
  // ==========================================================================

  function renderAll() {
    renderHUD();
    renderWatchlist();
    renderSelectedHeaderAndPosition();
    renderMainChart();
    renderTradeHints();
    renderActivityLists();
  }

  function renderHUD() {
    const holdingsVal = getHoldingsValue();
    const netWorth = game.cash + holdingsVal;
    const diff = netWorth - STARTING_CASH;
    const diffPct = (diff / STARTING_CASH) * 100;

    el.hudTimer.textContent = formatTimer(game.timeLeft);
    const pctRemaining = (game.timeLeft / GAME_DURATION_SECONDS) * 100;
    el.hudTimerBar.style.width = `${pctRemaining}%`;
    el.hudTimerBar.classList.toggle("is-urgent", game.timeLeft <= 25);

    el.hudNetWorth.textContent = formatMoney(netWorth);
    el.hudCash.textContent = formatMoney(game.cash);
    el.hudHoldingsValue.textContent = formatMoney(holdingsVal);

    el.hudReturn.textContent = `${formatSignedMoney(diff)} (${formatPct(diffPct)})`;
    el.hudReturn.className = `hud-value mono ${diff > 0.005 ? "up" : diff < -0.005 ? "down" : "neutral"}`;
  }

  function renderWatchlist() {
    el.stockList.innerHTML = "";
    const fragment = document.createDocumentFragment();

    for (const stock of game.stocks) {
      const pct = ((stock.price - stock.openPrice) / stock.openPrice) * 100;
      const cls = pct > 0.005 ? "up" : pct < -0.005 ? "down" : "neutral";
      const pos = game.holdings[stock.id];
      const optCount = game.options.filter((o) => o.stockId === stock.id).length;
      const isSelected = stock.id === game.selectedId;
      const sig = getStockSignal(stock);

      const row = document.createElement("button");
      row.type = "button";
      row.className = `stock-row${isSelected ? " is-selected" : ""}`;
      row.addEventListener("click", () => {
        game.selectedId = stock.id;
        game.hoverIndex = null;
        renderAll();
      });

      const sigBadge =
        sig.cls === "is-pump"
          ? `<span class="row-signal up">▲</span>`
          : sig.cls === "is-dip"
          ? `<span class="row-signal down">▼</span>`
          : "";

      row.innerHTML = `
        <div class="stock-row-info">
          <div class="stock-row-top">
            <span class="stock-row-sym mono">${stock.symbol}</span>
            ${sigBadge}
            ${pos && pos.shares > 0 ? `<span class="owned-pill mono">${pos.shares}</span>` : ""}
            ${optCount > 0 ? `<span class="opt-pill mono">${optCount} OPT</span>` : ""}
          </div>
          <div class="stock-row-name">${stock.name}</div>
        </div>
        <canvas class="sparkline-canvas" width="108" height="48"></canvas>
        <div class="stock-row-price-col">
          <div class="stock-row-price mono">${formatMoney(stock.price)}</div>
          <div class="stock-row-chg mono ${cls}">${formatPct(pct)}</div>
        </div>
      `;

      const sparkCanvas = row.querySelector("canvas");
      drawSparkline(sparkCanvas, stock.history, pct >= 0 ? "#00D26A" : "#FF3B30");
      fragment.appendChild(row);
    }

    el.stockList.appendChild(fragment);
  }

  function drawSparkline(canvas, candles, color) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const slice = candles.slice(-24).map((c) => c.close);
    if (slice.length < 2) return;

    const min = Math.min(...slice);
    const max = Math.max(...slice);
    const range = max - min || 1;
    const pad = 4;

    ctx.beginPath();
    slice.forEach((val, idx) => {
      const x = Math.round((idx / (slice.length - 1)) * w);
      const y = Math.round(h - pad - ((val - min) / range) * (h - pad * 2));
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function renderSelectedHeaderAndPosition() {
    const stock = getSelectedStock();
    if (!stock) return;

    const diff = stock.price - stock.openPrice;
    const pct = (diff / stock.openPrice) * 100;
    const cls = diff > 0.005 ? "up" : diff < -0.005 ? "down" : "neutral";
    const sig = getStockSignal(stock);

    el.selectedTicker.textContent = stock.symbol;
    el.selectedSector.textContent = stock.sector;
    el.selectedSignal.textContent = sig.text;
    el.selectedSignal.className = `signal-chip mono ${sig.cls}`;
    el.selectedName.textContent = stock.name;
    el.selectedPrice.textContent = formatMoney(stock.price);
    el.selectedChange.textContent = `${formatSignedMoney(diff)} (${formatPct(pct)})`;
    el.selectedChange.className = `selected-change mono ${cls}`;

    const pos = game.holdings[stock.id];
    if (pos && pos.shares > 0) {
      const avgCost = pos.totalCost / pos.shares;
      const mktVal = pos.shares * stock.price;
      const unrealized = mktVal - pos.totalCost;
      const uCls = unrealized > 0.005 ? "up" : unrealized < -0.005 ? "down" : "neutral";

      el.posShares.textContent = String(pos.shares);
      el.posAvgCost.textContent = formatMoney(avgCost);
      el.posValue.textContent = formatMoney(mktVal);
      el.posPnl.textContent = formatSignedMoney(unrealized);
      el.posPnl.className = `pos-val mono ${uCls}`;
    } else {
      el.posShares.textContent = "0";
      el.posAvgCost.textContent = "—";
      el.posValue.textContent = "$0.00";
      el.posPnl.textContent = "$0.00";
      el.posPnl.className = "pos-val mono neutral";
    }
  }

  function renderTradeHints() {
    const stock = getSelectedStock();
    if (!stock) return;
    const maxBuy = Math.floor(game.cash / stock.price);
    const pos = game.holdings[stock.id];
    const owned = pos ? pos.shares : 0;

    el.buyPowerHint.textContent = `Cash: ${formatCompactCash(game.cash)} (${maxBuy} sh)`;
    el.sellPowerHint.textContent = `Owned: ${owned} sh`;
    el.optionStrikeHint.textContent = `Strike: ${formatMoney(stock.price)}`;
  }

  function renderMainChart() {
    const stock = getSelectedStock();
    if (!stock) return;

    const canvas = el.stockChart;
    const { width, height, dpr } = resizeCanvasToDisplaySize(canvas);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const candles = stock.history;
    if (candles.length < 2) return;

    const padLeft = 14;
    const padRight = 74;
    const padTop = 22;
    const padBottom = 24;
    const chartW = Math.max(40, width - padLeft - padRight);
    const chartH = Math.max(40, height - padTop - padBottom);

    const pos = game.holdings[stock.id];
    const avgCost = pos && pos.shares > 0 ? pos.totalCost / pos.shares : null;
    const stockOpts = game.options.filter((o) => o.stockId === stock.id);

    let minVal = Math.min(...candles.map((c) => c.low));
    let maxVal = Math.max(...candles.map((c) => c.high));
    if (avgCost !== null) {
      minVal = Math.min(minVal, avgCost);
      maxVal = Math.max(maxVal, avgCost);
    }
    for (const o of stockOpts) {
      minVal = Math.min(minVal, o.strike);
      maxVal = Math.max(maxVal, o.strike);
    }

    const rawRange = maxVal - minVal || stock.price * 0.04 || 1;
    const min = minVal - rawRange * 0.14;
    const max = maxVal + rawRange * 0.14;
    const range = max - min;

    const slotW = chartW / candles.length;
    const bodyW = Math.max(4, Math.min(14, Math.floor(slotW * 0.68)));
    const xFor = (i) => padLeft + (i + 0.5) * slotW;
    const yFor = (val) => padTop + (1 - (val - min) / range) * chartH;

    const gridLines = 4;
    ctx.font = '600 11px "Ubuntu Sans Mono", monospace';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    for (let g = 0; g <= gridLines; g++) {
      const ratio = g / gridLines;
      const y = Math.round(padTop + ratio * chartH);
      const priceVal = max - ratio * range;

      ctx.strokeStyle = "rgba(250, 250, 248, 0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + chartW, y);
      ctx.stroke();

      ctx.fillStyle = "rgba(250, 250, 248, 0.55)";
      ctx.fillText(`$${priceVal.toFixed(2)}`, padLeft + chartW + 8, y);
    }

    if (avgCost !== null) {
      const avgY = Math.round(yFor(avgCost));
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = "#FFE500";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padLeft, avgY);
      ctx.lineTo(padLeft + chartW, avgY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#FFE500";
      ctx.fillRect(padLeft + 4, Math.max(padTop + 2, avgY - 18), 96, 16);
      ctx.fillStyle = "#0A0A0A";
      ctx.fillText(`BUY $${avgCost.toFixed(2)}`, padLeft + 8, Math.max(padTop + 10, avgY - 10));
    }

    // Strike reference lines for active options on this stock
    stockOpts.slice(0, 2).forEach((opt) => {
      const sy = Math.round(yFor(opt.strike));
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = opt.type === "CALL" ? "#38BDF8" : "#FB7185";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, sy);
      ctx.lineTo(padLeft + chartW, sy);
      ctx.stroke();
      ctx.restore();
    });

    candles.forEach((c, idx) => {
      const cx = Math.round(xFor(idx));
      const yOpen = Math.round(yFor(c.open));
      const yClose = Math.round(yFor(c.close));
      const yHigh = Math.round(yFor(c.high));
      const yLow = Math.round(yFor(c.low));
      const isUp = c.close >= c.open;
      const color = isUp ? "#1EB872" : "#D92B3A";

      ctx.fillStyle = color;
      ctx.fillRect(cx - 1, yHigh, 2, Math.max(2, yLow - yHigh));

      const top = Math.min(yOpen, yClose);
      const bh = Math.max(3, Math.abs(yClose - yOpen));
      ctx.fillRect(Math.round(cx - bodyW / 2), top, bodyW, bh);
    });

    const lastY = Math.round(yFor(stock.price));
    const lastUp = stock.price >= stock.openPrice;
    ctx.fillStyle = lastUp ? "#00D26A" : "#FF3B30";
    ctx.fillRect(padLeft + chartW + 4, lastY - 9, 68, 18);
    ctx.fillStyle = lastUp ? "#0A0A0A" : "#FFFFFF";
    ctx.fillText(`$${stock.price.toFixed(2)}`, padLeft + chartW + 8, lastY);

    if (game.hoverIndex !== null && game.hoverIndex >= 0 && game.hoverIndex < candles.length) {
      const hx = Math.round(xFor(game.hoverIndex));
      const hy = Math.round(yFor(candles[game.hoverIndex].close));

      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "#FFE500";
      ctx.beginPath();
      ctx.moveTo(hx, padTop);
      ctx.lineTo(hx, padTop + chartH);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#FFE500";
      ctx.fillRect(hx - 4, hy - 4, 8, 8);
    }
  }

  function handleChartPointerMove(evt) {
    const stock = getSelectedStock();
    if (!stock || stock.history.length < 2) return;

    const rect = el.stockChart.getBoundingClientRect();
    const padLeft = 14;
    const padRight = 74;
    const chartW = Math.max(40, rect.width - padLeft - padRight);
    const relX = evt.clientX - rect.left - padLeft;

    if (relX < 0 || relX > chartW) {
      hideChartTooltip();
      return;
    }

    const idx = Math.floor((relX / chartW) * stock.history.length);
    game.hoverIndex = Math.max(0, Math.min(stock.history.length - 1, idx));
    const candle = stock.history[game.hoverIndex];
    const pct = ((candle.close - stock.openPrice) / stock.openPrice) * 100;

    el.chartTooltip.innerHTML = `
      <div class="mono"><strong>${formatMoney(candle.close)}</strong></div>
      <div class="mono ${pct >= 0 ? "up" : "down"}">${formatPct(pct)} vs open</div>
    `;
    el.chartTooltip.classList.remove("hidden");

    const tipX = Math.min(rect.width - 140, Math.max(12, evt.clientX - rect.left + 12));
    const tipY = Math.max(12, evt.clientY - rect.top - 54);
    el.chartTooltip.style.left = `${tipX}px`;
    el.chartTooltip.style.top = `${tipY}px`;

    renderMainChart();
  }

  function hideChartTooltip() {
    if (game.hoverIndex !== null) {
      game.hoverIndex = null;
      el.chartTooltip.classList.add("hidden");
      renderMainChart();
    }
  }

  function renderActivityLists() {
    const ownedEntries = game.stocks
      .map((stock) => ({ stock, pos: game.holdings[stock.id] }))
      .filter((entry) => entry.pos && entry.pos.shares > 0);

    if (ownedEntries.length === 0 && game.options.length === 0) {
      el.holdingsList.innerHTML = `<div class="activity-empty mono">// no open stocks or options yet.</div>`;
    } else {
      el.holdingsList.innerHTML = "";

      // Active Options First (with live countdown & 1-click CLOSE button)
      for (const opt of game.options) {
        const markVal = getOptionMarkValue(opt);
        const pnl = markVal - opt.cost;
        const cls = pnl > 0.01 ? "up" : pnl < -0.01 ? "down" : "neutral";
        const remSec = Math.max(0, game.timeLeft - opt.expiresAtTimeLeft);
        const typeCls = opt.type === "CALL" ? "up" : "down";

        const row = document.createElement("div");
        row.className = "activity-row";
        row.innerHTML = `
          <div class="activity-left">
            <span class="mono"><strong class="${typeCls}">${opt.type}</strong> ${opt.symbol} @ $${opt.strike.toFixed(1)}</span>
            <span class="activity-sub mono">${remSec}s left · <span class="${cls}">${formatSignedMoney(pnl)}</span></span>
          </div>
          <div class="activity-right">
            <span class="mono">${formatMoney(markVal)}</span>
            <button type="button" class="opt-close-btn">CLOSE</button>
          </div>
        `;
        row.querySelector(".opt-close-btn").addEventListener("click", (e) => {
          e.stopPropagation();
          closeOptionEarly(opt.id);
        });
        row.addEventListener("click", () => {
          game.selectedId = opt.stockId;
          renderAll();
        });
        el.holdingsList.appendChild(row);
      }

      // Open Stock Positions
      for (const { stock, pos } of ownedEntries) {
        const val = pos.shares * stock.price;
        const pnl = val - pos.totalCost;
        const cls = pnl > 0.005 ? "up" : pnl < -0.005 ? "down" : "neutral";

        const row = document.createElement("div");
        row.className = "activity-row is-clickable";
        row.innerHTML = `
          <div class="activity-left">
            <span class="mono"><strong>${stock.symbol}</strong> · ${pos.shares} sh</span>
            <span class="activity-sub mono">AVG ${formatMoney(pos.totalCost / pos.shares)}</span>
          </div>
          <div class="activity-right">
            <div>
              <div class="mono">${formatMoney(val)}</div>
              <div class="activity-sub mono ${cls}">${formatSignedMoney(pnl)}</div>
            </div>
          </div>
        `;
        row.addEventListener("click", () => {
          game.selectedId = stock.id;
          renderAll();
        });
        el.holdingsList.appendChild(row);
      }
    }

    if (game.trades.length === 0) {
      el.historyList.innerHTML = `<div class="activity-empty mono">// your trades will appear here.</div>`;
    } else {
      el.historyList.innerHTML = game.trades
        .slice(0, 30)
        .map((t) => {
          const isUpType = t.type === "BUY" || t.type === "CALL" || (t.pnl !== undefined && t.pnl >= 0);
          const cls = isUpType ? "up" : "down";
          return `
            <div class="activity-row">
              <div class="activity-left">
                <span class="mono"><strong class="${cls}">${t.type}</strong> ${t.symbol}</span>
                <span class="activity-sub mono">${t.shares} @ ${formatMoney(t.price)} · ${t.time}</span>
              </div>
              <div class="activity-right mono">${formatMoney(t.total)}</div>
            </div>
          `;
        })
        .join("");
    }
  }

  // ==========================================================================
  // Event Bindings & Bootstrap
  // ==========================================================================

  el.btnPlay.addEventListener("click", startNewGame);
  el.btnPlay.addEventListener("mouseenter", () => {
    idleState.hoverPlay = true;
  });
  el.btnPlay.addEventListener("mouseleave", () => {
    idleState.hoverPlay = false;
  });

  el.btnPlayAgain.addEventListener("click", startNewGame);
  el.btnMute.addEventListener("click", toggleMute);
  el.btnSpeed.addEventListener("click", toggleSpeed);
  el.btnPause.addEventListener("click", togglePause);
  el.btnFinish.addEventListener("click", finishGame);
  el.btnExit.addEventListener("click", collapseToIdle);
  el.btnResultsClose.addEventListener("click", collapseToIdle);

  el.btnNewsJump.addEventListener("click", () => {
    if (game.lastNewsStockId) {
      game.selectedId = game.lastNewsStockId;
      game.hoverIndex = null;
      renderAll();
    }
  });

  document.querySelectorAll(".trade-pill[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => handleQuickButton(btn));
  });

  document.querySelectorAll(".trade-pill[data-option]").forEach((btn) => {
    btn.addEventListener("click", () => {
      buyOptionOrder(btn.dataset.option, Number(btn.dataset.spend));
    });
  });

  el.tabHoldings.addEventListener("click", () => setActivityTab("holdings"));
  el.tabHistory.addEventListener("click", () => setActivityTab("history"));

  el.stockChart.addEventListener("mousemove", handleChartPointerMove);
  el.stockChart.addEventListener("mouseleave", hideChartTooltip);

  window.addEventListener("keydown", (evt) => {
    if (evt.key === "Escape" && game.active) {
      collapseToIdle();
    }
  });

  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("resize", () => {
    updateScrollProgress();
    if (game.active) renderMainChart();
  });

  if (typeof ResizeObserver !== "undefined") {
    const chartResizeObserver = new ResizeObserver(() => {
      if (game.active) renderMainChart();
    });
    chartResizeObserver.observe(el.chartWrapper);
  }

  // ==========================================================================
  // Offline Section: Minimalist Lineless Pixel-Art Showcase (639x426)
  // 4 Equal-Height Hover-Switched Hobbies with Subtle Crisp Pixel Animations:
  // - "hike": Diagonal alpine trail + dust & breeze flecks (hobby-hike.png)
  // - "guitar": Minimalist barstool B&W Stratocaster + live C-B chords & JAM (hobby-guitar.png)
  // - "builder": Isometric oak desk, dual screen + curling moka steam (hobby-builder.png)
  // - "gaming": Isometric CS2 Dust2/Mirage setup + muzzle pulse & cyan RGB (hobby-gaming.png)
  // ==========================================================================

  const SCENE_STATUS_META = {
    hike: { tag: "01 · HIKE" },
    builder: { tag: "03 · BUILD" },
    gaming: { tag: "04 · CS2 · AIM & CLICK" }
  };

  const SCENE_BG_COLORS = {
    hike: "#DCECE0",
    guitar: "#D5D1C6",
    builder: "#BBC9D4",
    gaming: "#465163"
  };

  const HOBBY_SPRITES = {};
  ["hike", "guitar", "builder", "gaming"].forEach((key) => {
    const img = new Image();
    img.src = key === "gaming" ? "hobby-gaming.png?v=4" : `hobby-${key}.png?v=2`;
    HOBBY_SPRITES[key] = img;
  });
  const HIKE_WALK_SHEET = new Image();
  HIKE_WALK_SHEET.src = "hobby-hike-walk.png?v=2";
  const GUITAR_ANIM_SHEET = new Image();
  GUITAR_ANIM_SHEET.src = "hobby-guitar-anim.png?v=1";

  const offlineState = {
    activeScene: "hike",
    rafId: null,
    lastFrameTs: 0,
    elapsedSec: 0.6,
    frameTick: 0
  };

  const CV_W = 639;
  const CV_H = 426;
  const PXS = 3; // Crisp 3x3 canvas pixel block unit matching artwork pixel grid!

  function drawSceneBase(ctx, key, ox = 0, oy = 0) {
    ctx.fillStyle = SCENE_BG_COLORS[key] || "#141418";
    ctx.fillRect(0, 0, CV_W, CV_H);
    const img = HOBBY_SPRITES[key];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(ox), Math.round(oy), CV_W, CV_H);
      ctx.restore();
      return true;
    }
    return false;
  }

  function snapPx(v) {
    return Math.round(v / PXS) * PXS;
  }

  // Subtle persistent particle pools for each scene
  const hikeAnim = {
    dust: Array.from({ length: 7 }, (_, i) => ({
      t: i * 0.16,
      life: 0.9 + (i % 3) * 0.2,
      vx: 24 + (i % 4) * 7,
      vyOff: -12 + (i % 3) * 7,
      col: i % 3 === 0 ? "#B87A50" : i % 3 === 1 ? "#CFA27A" : "#92A388"
    })),
    breeze: Array.from({ length: 4 }, (_, i) => ({
      x: 80 + i * 155,
      y: 66 + (i % 3) * 58,
      speed: 18 + (i % 2) * 9
    }))
  };

  const guitarIdleFlecks = Array.from({ length: 5 }, (_, i) => ({
    x: 344 + i * 16,
    y: 174 - (i % 3) * 14,
    phase: i * 1.35,
    speed: 12 + (i % 3) * 4,
    col: i % 2 === 0 ? "#DFA954" : "#E8C67D"
  }));

  const builderSteam = Array.from({ length: 5 }, (_, i) => ({
    originX: i % 2 === 0 ? 337 : 315,
    originY: i % 2 === 0 ? 223 : 214,
    y: 223 - i * 8,
    phase: i * 1.25,
    speed: 14 + (i % 2) * 4
  }));

  const gamingFlecks = Array.from({ length: 4 }, (_, i) => ({
    baseX: i < 2 ? 309 + i * 7 : 444 + (i - 2) * 6,
    baseY: i < 2 ? 124 + i * 24 : 164 + (i - 2) * 18,
    phase: i * 1.7,
    col: i % 2 === 0 ? "#67E8F9" : "#F6B56A"
  }));

  // Interactive CS2 Aim & Shoot state inside the tilted Dust2 monitor (x=328..424)
  const CS2_MONITOR = {
    xL: 329,
    xR: 423,
    topAt(x) {
      return 100 + (x - 329) * 0.252;
    },
    botAt(x) {
      return 163 + (x - 329) * 0.252;
    },
    barrelX: 386,
    barrelY: 157,
    doorX: 400,
    doorY: 139,
    doorW: 11,
    doorH: 21
  };

  const cs2State = {
    aimX: 404,
    aimY: 147,
    pointerInside: false,
    kills: 0,
    headshots: 0,
    shotTimer: 0,
    tracerToX: 404,
    tracerToY: 147,
    recoil: 0,
    hitMarkerTimer: 0,
    hitMarkerHS: false,
    killFeedTimer: 0,
    killFeedHS: false,
    mouseClickFlash: 0,
    sparks: [],
    enemy: {
      state: "hidden", // "hidden" | "peeking" | "hit"
      timer: 0.45,
      peekDuration: 2.3,
      peekProg: 0, // 0 = hidden inside shadow, 1 = fully peeking out
      peekOffsetX: 0, // 0..2 horizontal stance inside doorway
      enemyFlashTimer: 0
    }
  };

  function clampToCs2Screen(cx, cy) {
    const x = Math.max(CS2_MONITOR.xL + 2, Math.min(CS2_MONITOR.xR - 2, cx));
    const yMin = CS2_MONITOR.topAt(x) + 2;
    const yMax = CS2_MONITOR.botAt(x) - 2;
    const y = Math.max(yMin, Math.min(yMax, cy));
    return { x, y };
  }

  function updateCs2StatusTag() {
    if (offlineState.activeScene !== "gaming" || !el.sceneStatusTag) return;
    if (cs2State.kills > 0) {
      el.sceneStatusTag.textContent = `04 · CS2 · KILLS: ${cs2State.kills}`;
    } else {
      el.sceneStatusTag.textContent = SCENE_STATUS_META.gaming.tag;
    }
  }

  function playCs2Sound(isHit, isHeadshot) {
    runWithAudioContext((ctx) => {
      const now = ctx.currentTime + 0.004;

      // 1. Snappy retro AK-47 crack (bandpass noise burst + low punch)
      const dur = 0.095;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.2);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1150;
      filter.Q.value = 0.9;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);

      const punch = ctx.createOscillator();
      punch.type = "triangle";
      punch.frequency.setValueAtTime(165, now);
      punch.frequency.exponentialRampToValueAtTime(48, now + 0.07);
      const pGain = ctx.createGain();
      pGain.gain.setValueAtTime(0.18, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      punch.connect(pGain);
      pGain.connect(ctx.destination);
      punch.start(now);
      punch.stop(now + 0.08);

      // 2. Classic metallic CS2 headshot "dink" / body hit confirmation
      if (isHit) {
        const dink = ctx.createOscillator();
        dink.type = isHeadshot ? "triangle" : "sine";
        dink.frequency.setValueAtTime(isHeadshot ? 1680 : 620, now + 0.015);
        dink.frequency.exponentialRampToValueAtTime(isHeadshot ? 1040 : 340, now + 0.13);
        const dGain = ctx.createGain();
        dGain.gain.setValueAtTime(isHeadshot ? 0.2 : 0.13, now + 0.015);
        dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        dink.connect(dGain);
        dGain.connect(ctx.destination);
        dink.start(now + 0.015);
        dink.stop(now + 0.15);
      }
    });
  }

  function fireCs2Shot(cx, cy) {
    const clamped = clampToCs2Screen(cx, cy);
    cs2State.aimX = clamped.x;
    cs2State.aimY = clamped.y;
    cs2State.shotTimer = 0.12;
    cs2State.mouseClickFlash = 0.14;
    cs2State.tracerToX = clamped.x;
    cs2State.tracerToY = clamped.y;
    cs2State.recoil = 4.2;

    let isHit = false;
    let isHeadshot = false;
    const en = cs2State.enemy;

    if (en.state === "peeking" && en.peekProg > 0.2) {
      // Exact Terrorist world position inside the arched Dust2 doorway
      const tx = CS2_MONITOR.doorX + 2 + en.peekOffsetX + (1 - en.peekProg) * 5;
      const ty = CS2_MONITOR.doorY + 4;
      const headX = tx + 3;
      const headY = ty + 2;
      const bodyX = tx + 3;
      const bodyY = ty + 8;

      const dHead = Math.hypot(clamped.x - headX, clamped.y - headY);
      const dBody = Math.hypot(clamped.x - bodyX, clamped.y - bodyY);

      if (dHead <= 11 || dBody <= 15) {
        isHit = true;
        isHeadshot = dHead <= 10.5 || clamped.y <= ty + 5;
        en.state = "hit";
        en.timer = 0.52;
        cs2State.kills += 1;
        if (isHeadshot) cs2State.headshots += 1;
        cs2State.hitMarkerTimer = 0.28;
        cs2State.hitMarkerHS = isHeadshot;
        cs2State.killFeedTimer = 1.65;
        cs2State.killFeedHS = isHeadshot;
        updateCs2StatusTag();

        // Burst crisp red/gold pixel hit sparks from doorway
        for (let i = 0; i < 7; i++) {
          const ang = (Math.PI * 2 * i) / 7 + (Math.random() - 0.5) * 0.4;
          const spd = 16 + Math.random() * 24;
          cs2State.sparks.push({
            x: clamped.x,
            y: clamped.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 6,
            life: 0.32 + Math.random() * 0.14,
            col: isHeadshot && i % 2 === 0 ? "#FFE500" : "#FF3B30"
          });
        }
      }
    }

    if (!isHit) {
      // Tiny sandstone dust puffs where the bullet strikes the Dust2 wall
      for (let i = 0; i < 4; i++) {
        cs2State.sparks.push({
          x: clamped.x,
          y: clamped.y,
          vx: (Math.random() - 0.5) * 20,
          vy: -8 - Math.random() * 14,
          life: 0.22 + Math.random() * 0.1,
          col: i % 2 === 0 ? "#F2D7A8" : "#C9A574"
        });
      }
    }

    playCs2Sound(isHit, isHeadshot);
  }

  function renderPixelHikeFrame(ctx, dt) {
    const t = offlineState.elapsedSec;
    const SLOPE = 0.34;
    const scroll = t * 52; // Crisp forward uphill stride velocity matching 4-frame walk cadence!
    const hikerCenterX = 321;
    const trailCenterY = 279; // Trail center right under Bartosz's boots at x=321

    // 1. Clean minimalist pale greenish sage-mist sky
    ctx.fillStyle = "#DCECE0";
    ctx.fillRect(0, 0, CV_W, CV_H);

    // 2. Ultra-subtle minimalist distant alpine ridge silhouette (drifting very slowly!)
    const farShift = (t * 6.5) % CV_W;
    ctx.fillStyle = "#CBE0CF";
    for (let x = 0; x < CV_W; x += PXS) {
      const wx = x - farShift;
      const peakH =
        Math.max(0, 1 - Math.abs((((wx % 280) + 280) % 280) - 110) / 84) * 58 +
        Math.max(0, 1 - Math.abs(((((wx + 135) % 340) + 340) % 340) - 160) / 96) * 76;
      const ridgeY = snapPx(236 - peakH);
      ctx.fillRect(x, ridgeY, PXS, CV_H - ridgeY);
    }

    // 3. Crisp pixel-stepped diagonal Alpine green mountainside (lighter sage crest -> rich green -> darker pine green at bottom!)
    for (let x = 0; x < CV_W; x += PXS) {
      const wx = x - scroll;
      const trailY = snapPx(trailCenterY + (x - hikerCenterX) * SLOPE);
      const crestY = trailY - PXS * 3;

      // Light sunlit sage grass rim just above trail
      ctx.fillStyle = "#76A86E";
      ctx.fillRect(x, crestY, PXS, PXS * 3);

      // Subtle grass blade ticks scrolling smoothly along top edge
      const bladeHash = ((Math.round(wx / PXS) * 19) & 15);
      if (bladeHash === 2 || bladeHash === 9) {
        ctx.fillStyle = "#87BA7D";
        ctx.fillRect(x, crestY - PXS, PXS, PXS);
      }

      // Rich matte Alpine meadow green directly below trail
      ctx.fillStyle = "#4B7A50";
      ctx.fillRect(x, trailY + PXS * 4, PXS, PXS * 18);

      // Medium-dark pine green slope band
      ctx.fillStyle = "#365E3D";
      ctx.fillRect(x, trailY + PXS * 22, PXS, PXS * 24);

      // Deepest dark forest green at the bottom of the hillside
      ctx.fillStyle = "#26462E";
      ctx.fillRect(x, trailY + PXS * 46, PXS, CV_H - (trailY + PXS * 46));

      // Crisp 2-tone terracotta-earth diagonal trail ribbon
      ctx.fillStyle = "#B88559";
      ctx.fillRect(x, trailY - PXS, PXS, PXS * 3);
      ctx.fillStyle = "#9A6B43";
      ctx.fillRect(x, trailY + PXS * 2, PXS, PXS * 2);

      // Scrolling minimal pebbles & subtle alpine wildflowers on the hillside
      const hsh = ((Math.round(wx / PXS) * 37) & 63);
      if (hsh === 7) {
        ctx.fillStyle = "#D4A87E";
        ctx.fillRect(x, trailY, PXS * 2, PXS);
      } else if (hsh === 21) {
        ctx.fillStyle = "#82B578";
        ctx.fillRect(x, trailY + PXS * 10, PXS, PXS);
      } else if (hsh === 42) {
        ctx.fillStyle = "#F4F7E8"; // tiny crisp alpine daisy fleck
        ctx.fillRect(x, trailY + PXS * 8, PXS, PXS);
      } else if (hsh === 55) {
        ctx.fillStyle = "#2B4D33"; // subtle darker green meadow shadow tuft
        ctx.fillRect(x, trailY + PXS * 16, PXS * 2, PXS);
      }
    }

    // 4. Minimalist scrolling wooden CAI red-white-red trail marker post on the upper grass edge
    const postWrap = 760;
    const postX = snapPx(((140 + scroll) % postWrap) - 60);
    if (postX > -24 && postX < CV_W + 24) {
      const postBaseY = snapPx(trailCenterY + (postX - hikerCenterX) * SLOPE) - PXS * 2;
      ctx.fillStyle = "#593C27";
      ctx.fillRect(postX, postBaseY - PXS * 9, PXS * 2, PXS * 10);
      ctx.fillStyle = "#D63B32";
      ctx.fillRect(postX, postBaseY - PXS * 8, PXS * 2, PXS * 2);
      ctx.fillStyle = "#F5F5F0";
      ctx.fillRect(postX, postBaseY - PXS * 6, PXS * 2, PXS * 2);
      ctx.fillStyle = "#D63B32";
      ctx.fillRect(postX, postBaseY - PXS * 4, PXS * 2, PXS * 2);
    }

    // 5. Crisp diagonal ground shadow hugging the sloped trail cleanly under Bartosz's boots
    const frameIdx = Math.floor(t * 5.2) % 4;
    ctx.save();
    ctx.fillStyle = "rgba(42, 28, 16, 0.28)";
    const shHalf = frameIdx % 2 === 0 ? 36 : 24;
    for (let sx = -shHalf; sx <= shHalf; sx += PXS) {
      const gx = snapPx(hikerCenterX + sx + 2);
      const gy = snapPx(trailCenterY + (gx - hikerCenterX) * SLOPE + PXS);
      ctx.fillRect(gx, gy, PXS, PXS * 2);
    }
    ctx.restore();

    // 6. Kicking dust flecks behind his back hiking boot along the exact diagonal trail slope!
    for (const d of hikeAnim.dust) {
      d.t += dt;
      if (d.t >= d.life) {
        d.t = 0;
      }
      const p = d.t / d.life;
      const dx = d.vx * d.t;
      const dy = dx * SLOPE + d.vyOff * Math.sin(p * Math.PI);
      const px = snapPx(hikerCenterX + 26 + dx);
      const py = snapPx(trailCenterY + 6 + dy);
      const alpha = p < 0.2 ? p / 0.2 : Math.max(0, 1 - (p - 0.2) / 0.8);
      ctx.save();
      ctx.globalAlpha = Number((alpha * 0.72).toFixed(2));
      ctx.fillStyle = d.col;
      ctx.fillRect(px, py, PXS, PXS);
      ctx.restore();
    }

    // 7. 4-Frame Animated Minimalist Lineless Bartosz Walking Uphill!
    if (HIKE_WALK_SHEET.complete && HIKE_WALK_SHEET.naturalWidth > 0) {
      const fw = 160;
      const fh = 176;
      const drawX = Math.round(hikerCenterX - 80);
      const drawY = Math.round(trailCenterY - 158);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(HIKE_WALK_SHEET, frameIdx * fw, 0, fw, fh, drawX, drawY, fw, fh);
      ctx.restore();
    } else {
      drawSceneBase(ctx, "hike", 0, 0);
    }

    // 8. Delicate alpine breeze flecks drifting slowly through pale sage sky
    for (const b of hikeAnim.breeze) {
      b.x += b.speed * dt;
      b.y += b.speed * 0.14 * dt;
      if (b.x > CV_W + 12) {
        b.x = -8;
        b.y = 42 + ((b.y + 67) % 140);
      }
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = "#B8D0BF";
      ctx.fillRect(snapPx(b.x), snapPx(b.y + Math.sin(t * 1.8 + b.x * 0.02) * 4), PXS, PXS);
      ctx.restore();
    }
  }

  // ==========================================================================
  // SCENE 02: PIXEL-ART MILAN GUITAR STUDIO — BLACK & WHITE FENDER STRATOCASTER
  // ==========================================================================
  const GUITAR_CHORDS = {
    C: {
      name: "C MAJOR",
      color: "#FFE500",
      fretShift: 0,
      frets: [-1, 3, 2, 0, 1, 0],
      notes: [130.81, 164.81, 196.0, 261.63, 329.63]
    },
    G: {
      name: "G MAJOR",
      color: "#00D26A",
      fretShift: -2,
      frets: [3, 2, 0, 0, 0, 3],
      notes: [98.0, 123.47, 146.83, 196.0, 246.94, 392.0]
    },
    D: {
      name: "D MAJOR",
      color: "#38BDF8",
      fretShift: 3,
      frets: [-1, -1, 0, 2, 3, 2],
      notes: [146.83, 220.0, 293.66, 369.99]
    },
    E: {
      name: "E MAJOR",
      color: "#FF5A1F",
      fretShift: -4,
      frets: [0, 2, 2, 1, 0, 0],
      notes: [82.41, 123.47, 164.81, 207.65, 246.94, 329.63]
    },
    F: {
      name: "F MAJOR",
      color: "#A78BFA",
      fretShift: -3,
      frets: [1, 3, 3, 2, 1, 1],
      notes: [87.31, 130.81, 174.61, 220.0, 261.63, 349.23]
    },
    A: {
      name: "A MAJOR",
      color: "#FB7185",
      fretShift: 2,
      frets: [-1, 0, 2, 2, 2, 0],
      notes: [110.0, 164.81, 220.0, 277.18, 329.63]
    },
    B: {
      name: "B MAJOR",
      color: "#34D399",
      fretShift: 5,
      frets: [-1, 2, 4, 4, 4, 2],
      notes: [123.47, 185.0, 246.94, 311.13, 369.99]
    }
  };

  const guitarState = {
    lastChord: null,
    strumEnergy: 0,
    strumDir: 1,
    strumPhase: 0,
    fretOffset: 0,
    targetFretOffset: 0,
    stringVibe: [0, 0, 0, 0, 0, 0],
    floatingNotes: [],
    jamTimer: null,
    jamStep: 0,
    stringBufferCache: new Map(),
    ampBus: null,
    ampCtx: null,
    activeChordGain: null
  };

  function buildSpringReverbIR(ctx) {
    const sr = ctx.sampleRate;
    const dur = 1.25;
    const len = Math.floor(sr * dur);
    const ir = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Warm exponentially decaying room + spring shimmer
        const env = Math.pow(1 - t, 3.1) * (i < sr * 0.012 ? i / (sr * 0.012) : 1);
        const white = Math.random() * 2 - 1;
        lp = 0.24 * white + 0.76 * lp;
        data[i] = lp * env;
      }
    }
    return ir;
  }

  function getGuitarAmpBus(ctx) {
    if (guitarState.ampBus && guitarState.ampCtx === ctx) {
      return guitarState.ampBus;
    }

    // Classic Fender Twin Clean Amp Chain: warm body -> blackface mid-scoop -> 12" cab rolloff -> stereo spring reverb
    const input = ctx.createGain();
    input.gain.value = 1.0;

    const hpf = ctx.createBiquadFilter();
    hpf.type = "highpass";
    hpf.frequency.value = 72;

    const cabLow = ctx.createBiquadFilter();
    cabLow.type = "lowshelf";
    cabLow.frequency.value = 135;
    cabLow.gain.value = 2.6;

    const midScoop = ctx.createBiquadFilter();
    midScoop.type = "peaking";
    midScoop.frequency.value = 470;
    midScoop.Q.value = 0.9;
    midScoop.gain.value = -3.4;

    const sparkle = ctx.createBiquadFilter();
    sparkle.type = "peaking";
    sparkle.frequency.value = 1850;
    sparkle.Q.value = 1.0;
    sparkle.gain.value = 1.6;

    // 12" Jensen speaker cabinet lowpass removes ALL harsh synthetic digital buzz
    const cabLP = ctx.createBiquadFilter();
    cabLP.type = "lowpass";
    cabLP.frequency.value = 2750;
    cabLP.Q.value = 0.72;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.82;

    const convolver = ctx.createConvolver();
    convolver.buffer = buildSpringReverbIR(ctx);
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.26;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 12;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;

    const master = ctx.createGain();
    master.gain.value = 0.44;

    input.connect(hpf);
    hpf.connect(cabLow);
    cabLow.connect(midScoop);
    midScoop.connect(sparkle);
    sparkle.connect(cabLP);

    cabLP.connect(dryGain);
    cabLP.connect(convolver);
    convolver.connect(wetGain);

    dryGain.connect(comp);
    wetGain.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);

    guitarState.ampCtx = ctx;
    guitarState.ampBus = input;
    return input;
  }

  function getPluckedStringBuffer(ctx, freq) {
    const key = `${ctx.sampleRate}:${freq.toFixed(2)}`;
    if (guitarState.stringBufferCache.has(key)) {
      return guitarState.stringBufferCache.get(key);
    }
    const sr = ctx.sampleRate;
    const duration = 2.6;
    const len = Math.floor(sr * duration);
    const buffer = ctx.createBuffer(1, len, sr);
    const out = buffer.getChannelData(0);

    // Sub-sample exact delay length (compensating 0.5-sample group delay of the loop averaging filter)
    // Guarantees dead-on concert tuning (<0.2 cents error across all 6 strings!)
    const exactPeriod = Math.max(4, sr / freq - 0.5);
    const N = Math.floor(exactPeriod);
    const frac = exactPeriod - N;
    const seedLen = N + 2;

    // Warm celluloid-pick excitation burst (2-pole smoothed noise + Strat pick-position comb filter)
    const raw = new Float32Array(seedLen);
    let lp1 = 0;
    let lp2 = 0;
    for (let i = 0; i < seedLen; i++) {
      const white = Math.random() * 2 - 1;
      lp1 = 0.38 * white + 0.62 * lp1;
      lp2 = 0.42 * lp1 + 0.58 * lp2;
      raw[i] = lp2;
    }

    // Pick-position comb (~22% along string) creates hollow, bell-like Fender Stratocaster timbre
    const pickOff = Math.max(1, Math.round(N * 0.22));
    let mean = 0;
    for (let i = 0; i < seedLen; i++) {
      const delayed = i >= pickOff ? raw[i - pickOff] : 0;
      const v = raw[i] - 0.72 * delayed;
      out[i] = v;
      mean += v;
    }
    mean /= seedLen;
    let peakSeed = 0.001;
    for (let i = 0; i < seedLen; i++) {
      out[i] -= mean;
      const a = Math.abs(out[i]);
      if (a > peakSeed) peakSeed = a;
    }
    // Normalize excitation cleanly so every string has consistent musical level
    const normScale = 0.78 / peakSeed;
    for (let i = 0; i < seedLen; i++) {
      out[i] *= normScale;
    }

    // Frequency-balanced waveguide decay (warm bass sustain, silky treble bloom)
    const decay = freq < 130 ? 0.9968 : freq < 230 ? 0.9962 : 0.9954;
    // Slight brightness control: blend current & previous sample smoothly
    const smooth = freq > 260 ? 0.44 : 0.48;
    const attackSamples = Math.min(seedLen, Math.floor(sr * 0.0035));
    const fadeStart = Math.floor(len * 0.82);

    // Run fractional-delay Karplus-Strong waveguide
    let prevLoop = out[seedLen - 1];
    for (let i = seedLen; i < len; i++) {
      const idx0 = i - N;
      const idx1 = i - N - 1;
      const s = (1 - frac) * out[idx0] + frac * out[idx1];
      let sample = decay * ((1 - smooth) * s + smooth * prevLoop);
      prevLoop = s;
      if (i > fadeStart) {
        sample *= 1 - (i - fadeStart) / (len - fadeStart);
      }
      out[i] = Number.isFinite(sample) ? Math.max(-1, Math.min(1, sample)) : 0;
    }

    // Gentle 3.5ms pick-attack envelope eliminates any start click
    for (let i = 0; i < attackSamples; i++) {
      out[i] *= i / attackSamples;
    }

    guitarState.stringBufferCache.set(key, buffer);
    return buffer;
  }

  function stopGuitarJam() {
    if (guitarState.jamTimer) {
      clearTimeout(guitarState.jamTimer);
      guitarState.jamTimer = null;
    }
    if (el.btnGuitarJam) {
      el.btnGuitarJam.classList.remove("is-jamming");
      el.btnGuitarJam.textContent = "♪ JAM";
    }
  }

  function toggleGuitarJam() {
    if (guitarState.jamTimer) {
      stopGuitarJam();
      return;
    }
    setOfflineScene("guitar");

    // 100% diatonic G Major campfire / indie-rock groove (G -> D -> C -> C)
    // Authentic Down / Down-Up / Up-Down-Up strumming syncopation!
    const pattern = [
      { chord: "G", dir: 1, vel: 1.0, wait: 460 },
      { chord: "G", dir: 1, vel: 0.78, wait: 230 },
      { chord: "G", dir: -1, vel: 0.62, wait: 460 },
      { chord: "G", dir: -1, vel: 0.58, wait: 230 },
      { chord: "G", dir: 1, vel: 0.82, wait: 230 },
      { chord: "G", dir: -1, vel: 0.6, wait: 230 },

      { chord: "D", dir: 1, vel: 1.0, wait: 460 },
      { chord: "D", dir: 1, vel: 0.78, wait: 230 },
      { chord: "D", dir: -1, vel: 0.62, wait: 460 },
      { chord: "D", dir: -1, vel: 0.58, wait: 230 },
      { chord: "D", dir: 1, vel: 0.82, wait: 230 },
      { chord: "D", dir: -1, vel: 0.6, wait: 230 },

      { chord: "C", dir: 1, vel: 1.0, wait: 460 },
      { chord: "C", dir: 1, vel: 0.78, wait: 230 },
      { chord: "C", dir: -1, vel: 0.62, wait: 460 },
      { chord: "C", dir: -1, vel: 0.58, wait: 230 },
      { chord: "C", dir: 1, vel: 0.82, wait: 230 },
      { chord: "C", dir: -1, vel: 0.6, wait: 230 },

      { chord: "C", dir: 1, vel: 0.94, wait: 460 },
      { chord: "D", dir: 1, vel: 0.88, wait: 460 },
      { chord: "D", dir: -1, vel: 0.64, wait: 460 },
      { chord: "D", dir: 1, vel: 0.8, wait: 230 },
      { chord: "D", dir: -1, vel: 0.6, wait: 230 }
    ];

    guitarState.jamStep = 0;
    if (el.btnGuitarJam) {
      el.btnGuitarJam.classList.add("is-jamming");
      el.btnGuitarJam.textContent = "■ STOP";
    }

    const playNextBeat = () => {
      if (!guitarState.jamTimer && guitarState.jamStep > 0) return;
      if (offlineState.activeScene !== "guitar" || !isHobbiesInView()) {
        stopGuitarJam();
        return;
      }
      const step = pattern[guitarState.jamStep % pattern.length];
      guitarState.jamStep += 1;
      strumGuitarChord(step.chord, { dir: step.dir, velocity: step.vel });
      guitarState.jamTimer = setTimeout(playNextBeat, step.wait);
    };

    playNextBeat();
  }

  function strumGuitarChord(letter, opts = {}) {
    const key = String(letter || "").toUpperCase();
    const chord = GUITAR_CHORDS[key];
    if (!chord) return;

    const prevChord = guitarState.lastChord;
    guitarState.lastChord = key;
    const velocity = opts.velocity ?? 1.0;
    guitarState.strumEnergy = Math.max(0.65, velocity);
    guitarState.strumPhase = 1.0;
    guitarState.targetFretOffset = chord.fretShift;

    const isDown = opts.dir !== undefined ? opts.dir > 0 : guitarState.strumDir > 0;
    guitarState.strumDir = isDown ? -1 : 1;

    for (let s = 0; s < 6; s++) {
      guitarState.stringVibe[s] = chord.frets[s] >= 0 ? velocity : 0.0;
    }

    document.querySelectorAll(".chord-btn[data-chord]").forEach((btn) => {
      const match = btn.dataset.chord === key;
      btn.classList.toggle("is-active", match);
      if (match) {
        setTimeout(() => btn.classList.remove("is-active"), 240);
      }
    });

    const noteCount = velocity > 0.75 ? 3 : 2;
    for (let i = 0; i < noteCount; i++) {
      guitarState.floatingNotes.push({
        x: 348 + Math.random() * 58,
        y: 186 + (Math.random() - 0.5) * 16,
        vx: 10 + Math.random() * 18,
        vy: -44 - Math.random() * 24,
        life: 0.9,
        color: chord.color
      });
    }

    runWithAudioContext((ctx) => {
      const ampIn = getGuitarAmpBus(ctx);
      const now = ctx.currentTime + 0.006;

      // Natural fretting-hand damp: fade previous chord smoothly over 75ms when switching chords
      // (so rapid chord changes never clash into a muddy wash!)
      if (guitarState.activeChordGain && prevChord !== key) {
        try {
          const oldGain = guitarState.activeChordGain;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
          oldGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        } catch {
          // Ignore automation overlap
        }
      }

      const chordBus = ctx.createGain();
      chordBus.gain.setValueAtTime(velocity, now);
      chordBus.connect(ampIn);
      guitarState.activeChordGain = chordBus;

      // Up-strums naturally brush the top 4 treble strings softly; down-strums sweep the full chord
      const fullNotes = chord.notes;
      const playNotes = isDown
        ? fullNotes
        : fullNotes.slice(Math.max(0, fullNotes.length - 4)).reverse();

      const spacing = isDown ? 0.026 : 0.019;
      playNotes.forEach((freq, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = getPluckedStringBuffer(ctx, freq);
        const sGain = ctx.createGain();
        // Slight natural string-balance curve (strong root & top melody note, relaxed inner strings)
        const baseLevel = isDown
          ? idx === 0
            ? 0.92
            : idx === playNotes.length - 1
              ? 0.82
              : 0.72
          : 0.68 - idx * 0.05;
        sGain.gain.value = baseLevel / Math.sqrt(playNotes.length * 0.65);
        src.connect(sGain);
        sGain.connect(chordBus);
        // Subtle human wrist micro-jitter (±2ms) so it never sounds robotic
        const jitter = idx === 0 ? 0 : (Math.random() - 0.5) * 0.004;
        src.start(now + idx * spacing + Math.max(0, jitter));
      });
    });
  }

  function drawGuitarChordDiagram(ctx, letter, chord) {
    const x = 16;
    const y = 16;
    const w = 114;
    const h = 112;

    ctx.fillStyle = "#0A0A0A";
    ctx.fillRect(x + 4, y + 4, w, h);
    ctx.fillStyle = "rgba(18, 16, 20, 0.94)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = chord.color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = chord.color;
    ctx.fillRect(x, y, w, 24);
    ctx.font = '700 11px "Silkscreen", monospace';
    ctx.fillStyle = "#0A0A0A";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(chord.name, x + w / 2, y + 12);

    const gx = x + 19;
    const gy = y + 42;
    const sw = 15;
    const fh = 15;

    ctx.fillStyle = "#FAFAF8";
    ctx.fillRect(gx, gy - 2, sw * 5, 3);

    ctx.fillStyle = "rgba(250,250,248,0.28)";
    for (let f = 1; f <= 4; f++) {
      ctx.fillRect(gx, gy + f * fh, sw * 5, 1);
    }

    ctx.font = '700 9px "Ubuntu Sans Mono", monospace';
    for (let s = 0; s < 6; s++) {
      const sx = gx + s * sw;
      const fret = chord.frets[s];
      const vibrating = guitarState.stringVibe[s] > 0.1;

      ctx.fillStyle = vibrating ? chord.color : "rgba(250,250,248,0.45)";
      ctx.fillRect(sx, gy, 1.5, fh * 4);

      if (fret === -1) {
        ctx.fillStyle = "#FF3B30";
        ctx.fillText("x", sx, gy - 9);
      } else if (fret === 0) {
        ctx.fillStyle = "#00D26A";
        ctx.fillText("o", sx, gy - 9);
      } else {
        ctx.beginPath();
        ctx.arc(sx + 0.5, gy + (fret - 0.5) * fh, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = chord.color;
        ctx.fill();
        ctx.strokeStyle = "#0A0A0A";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  const CHORD_POSE_MAP = { C: 0, G: 0, E: 0, D: 1, A: 1, F: 2, B: 2 };

  function renderPixelGuitarFrame(ctx, dt) {
    const t = offlineState.elapsedSec;

    guitarState.strumEnergy = Math.max(0, guitarState.strumEnergy - dt * 1.4);
    guitarState.strumPhase = Math.max(0, guitarState.strumPhase - dt * 3.8);
    guitarState.fretOffset += (guitarState.targetFretOffset - guitarState.fretOffset) * Math.min(1, dt * 16);
    for (let s = 0; s < 6; s++) {
      guitarState.stringVibe[s] = Math.max(0, guitarState.stringVibe[s] - dt * 1.3);
    }

    const chordCfg = guitarState.lastChord ? GUITAR_CHORDS[guitarState.lastChord] : null;
    const activeColor = chordCfg ? chordCfg.color : "#E2AD52";
    const energy = guitarState.strumEnergy;

    // Live 3-Frame Chord-Switching & Strumming Animation:
    // - During active strum (strumPhase > 0.35): alternates energetic strum (Frame 2) & up-strum toe-tap (Frame 1)
    // - After strum attack: settles cleanly into that chord's fretting neck position (0=open, 1=mid-neck, 2=high-fret)
    // - While idle: relaxed gentle foot-tap & head-nod between Frame 0 and Frame 1!
    let frameIdx = 0;
    if (guitarState.strumPhase > 0.36) {
      frameIdx = guitarState.strumDir > 0 ? 2 : 1;
    } else if (chordCfg && energy > 0.08) {
      frameIdx = CHORD_POSE_MAP[guitarState.lastChord] ?? 0;
    } else {
      frameIdx = Math.sin(t * 2.5) > 0.58 ? 1 : 0;
    }

    ctx.fillStyle = SCENE_BG_COLORS.guitar;
    ctx.fillRect(0, 0, CV_W, CV_H);
    if (GUITAR_ANIM_SHEET.complete && GUITAR_ANIM_SHEET.naturalWidth >= CV_W * 3) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(GUITAR_ANIM_SHEET, frameIdx * CV_W, 0, CV_W, CV_H, 0, 0, CV_W, CV_H);
      ctx.restore();
    } else {
      drawSceneBase(ctx, "guitar", 0, 0);
    }

    // 1. Live vibrating Stratocaster pixel strings shimmering in the active chord's color!
    if (energy > 0.12) {
      const yStart = frameIdx === 2 ? 204 : 197;
      const yEnd = frameIdx === 2 ? 215 : 196;
      const osc = Math.round(Math.sin(t * 48) * energy * 3);
      ctx.save();
      ctx.globalAlpha = Number(Math.min(0.85, energy * 0.9).toFixed(2));
      ctx.fillStyle = activeColor;
      for (let x = 276; x <= 390; x += 6) {
        const u = (x - 276) / (390 - 276);
        const arch = Math.sin(u * Math.PI) * osc;
        const sy = snapPx(yStart + (yEnd - yStart) * u + arch);
        ctx.fillRect(snapPx(x), sy, PXS * 2, PXS);
      }
      ctx.restore();
    }

    // 2. Subtle idle floating golden pixel sound flecks rising softly above Stratocaster!
    for (const f of guitarIdleFlecks) {
      f.y -= f.speed * dt;
      f.phase += dt * 2.2;
      if (f.y < 116) {
        f.y = 188 + Math.random() * 14;
        f.x = 342 + Math.random() * 72;
      }
      const life = Math.max(0, Math.min(1, (f.y - 116) / 48));
      const fadeIn = Math.max(0, Math.min(1, (198 - f.y) / 22));
      ctx.save();
      ctx.globalAlpha = Number((life * fadeIn * 0.68).toFixed(2));
      ctx.fillStyle = f.col;
      ctx.fillRect(snapPx(f.x + Math.sin(f.phase) * 5), snapPx(f.y), PXS, PXS);
      ctx.restore();
    }

    // 3. Amp pilot LED pulse locked to the tiny black-and-gold amp panel (423, 306)
    const ledAlpha = energy > 0.08 ? 0.95 : 0.45 + Math.sin(t * 3.2) * 0.2;
    ctx.save();
    ctx.globalAlpha = Number(ledAlpha.toFixed(2));
    ctx.fillStyle = energy > 0.08 ? activeColor : "#00D26A";
    ctx.fillRect(snapPx(423), snapPx(306), PXS, PXS);
    ctx.restore();

    // 4. Interactive chord burst floating pixel music notes (rising cleanly above guitar neck!)
    for (let i = guitarState.floatingNotes.length - 1; i >= 0; i--) {
      const n = guitarState.floatingNotes[i];
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.life -= dt;
      if (n.life <= 0) {
        guitarState.floatingNotes.splice(i, 1);
        continue;
      }
      const nx = snapPx(n.x);
      const ny = snapPx(n.y);
      const alpha = Math.max(0, Math.min(1, n.life / 0.35));
      ctx.save();
      ctx.globalAlpha = Number(alpha.toFixed(2));
      ctx.fillStyle = "#18161A";
      ctx.fillRect(nx + 2, ny + 2, PXS * 2, PXS * 2);
      ctx.fillRect(nx + PXS + 2, ny - PXS * 3 + 2, PXS, PXS * 4);
      ctx.fillStyle = n.color;
      ctx.fillRect(nx, ny, PXS * 2, PXS * 2);
      ctx.fillRect(nx + PXS, ny - PXS * 3, PXS, PXS * 4);
      ctx.fillRect(nx + PXS * 2, ny - PXS * 3, PXS * 2, PXS);
      ctx.restore();
    }

    // 5. Crisp chord diagram (when playing) or understated key prompt pill (when idle)
    if (chordCfg) {
      drawGuitarChordDiagram(ctx, guitarState.lastChord, chordCfg);
    } else {
      ctx.save();
      ctx.fillStyle = "#0A0A0A";
      ctx.fillRect(19, 19, 170, 32);
      ctx.fillStyle = "#FFF100";
      ctx.fillRect(16, 16, 170, 32);
      ctx.strokeStyle = "#11131A";
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 16, 170, 32);
      ctx.font = '700 11px "Silkscreen", monospace';
      ctx.fillStyle = "#11131A";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("KEYS: C G D E F A B", 101, 32);
      ctx.restore();
    }
  }

  function renderPixelBuilderFrame(ctx, dt) {
    const t = offlineState.elapsedSec;
    drawSceneBase(ctx, "builder", 0, 0);

    // 1. Delicate curling white pixel steam wisps above espresso cup (337,223) & Bialetti moka pot (315,214)
    for (const sm of builderSteam) {
      sm.y -= sm.speed * dt;
      sm.phase += dt * 3.1;
      if (sm.y < sm.originY - 40) {
        sm.y = sm.originY;
      }
      const prog = (sm.originY - sm.y) / 40;
      const alpha = prog < 0.2 ? prog / 0.2 : Math.max(0, 1 - (prog - 0.2) / 0.8);
      const sx = snapPx(sm.originX + Math.sin(sm.phase) * 4.5);
      const sy = snapPx(sm.y);
      ctx.save();
      ctx.globalAlpha = Number((alpha * 0.65).toFixed(2));
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(sx, sy, PXS, PXS);
      ctx.restore();
    }

    // 2. Subtle blinking green/cyan code cursor & syntax shimmer on scaled tilted monitor (236..269, 125..159)
    const blinkOn = Math.floor(t * 2.6) % 2 === 0;
    const cursorRow = Math.floor(t * 0.9) % 3;
    if (blinkOn) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = cursorRow === 0 ? "#4ADE80" : "#38BDF8";
      ctx.fillRect(snapPx(255 + cursorRow * 3), snapPx(132 + cursorRow * 6), PXS, PXS);
      ctx.restore();
    }
    const pulseRow = Math.floor(t * 1.4) % 4;
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = "#67E8F9";
    ctx.fillRect(snapPx(240), snapPx(129 + pulseRow * 6), PXS * 5, PXS);
    ctx.restore();
  }

  function renderPixelGamingFrame(ctx, dt) {
    const t = offlineState.elapsedSec;
    drawSceneBase(ctx, "gaming", 0, 0);

    // Update CS2 interactive timers
    cs2State.shotTimer = Math.max(0, cs2State.shotTimer - dt);
    cs2State.recoil = Math.max(0, cs2State.recoil - dt * 26);
    cs2State.hitMarkerTimer = Math.max(0, cs2State.hitMarkerTimer - dt);
    cs2State.killFeedTimer = Math.max(0, cs2State.killFeedTimer - dt);
    cs2State.mouseClickFlash = Math.max(0, cs2State.mouseClickFlash - dt);

    // 1. Update peeking Terrorist state machine inside the Dust2 arched doorway
    const en = cs2State.enemy;
    en.timer -= dt;
    if (en.state === "hidden") {
      en.peekProg = Math.max(0, en.peekProg - dt * 5);
      if (en.timer <= 0) {
        en.state = "peeking";
        en.peekDuration = 1.9 + Math.random() * 1.1;
        en.timer = en.peekDuration;
        en.peekOffsetX = Math.random() < 0.5 ? 0 : 2;
        en.enemyFlashTimer = 0;
      }
    } else if (en.state === "peeking") {
      if (en.timer > 0.28) {
        en.peekProg = Math.min(1, en.peekProg + dt * 5.2);
      } else {
        en.peekProg = Math.max(0, en.peekProg - dt * 4.5);
      }
      // Subtle enemy return-fire glint halfway through peek
      if (en.timer < en.peekDuration * 0.45 && en.timer > en.peekDuration * 0.45 - 0.14) {
        en.enemyFlashTimer = 0.09;
      }
      en.enemyFlashTimer = Math.max(0, en.enemyFlashTimer - dt);
      if (en.timer <= 0) {
        en.state = "hidden";
        en.timer = 0.65 + Math.random() * 0.75;
      }
    } else if (en.state === "hit") {
      en.peekProg = Math.max(0, en.peekProg - dt * 4.2);
      if (en.timer <= 0) {
        en.state = "hidden";
        en.timer = 0.55 + Math.random() * 0.65;
      }
    }

    // 2. Render everything inside the tilted CS2 Dust2 monitor clipped cleanly to screen glass
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(CS2_MONITOR.xL, CS2_MONITOR.topAt(CS2_MONITOR.xL));
    ctx.lineTo(CS2_MONITOR.xR, CS2_MONITOR.topAt(CS2_MONITOR.xR));
    ctx.lineTo(CS2_MONITOR.xR, CS2_MONITOR.botAt(CS2_MONITOR.xR));
    ctx.lineTo(CS2_MONITOR.xL, CS2_MONITOR.botAt(CS2_MONITOR.xL));
    ctx.closePath();
    ctx.clip();

    // 2a. Peeking CS2 Dust2 Terrorist inside the shadowed arched doorway (400..410, 139..160)
    if (en.peekProg > 0.04) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(CS2_MONITOR.doorX - 2, CS2_MONITOR.doorY, CS2_MONITOR.doorW + 2, CS2_MONITOR.doorH);
      ctx.clip();

      const slideX = (1 - en.peekProg) * 7;
      const dropY = en.state === "hit" ? (1 - en.peekProg) * 11 : 0;
      const tx = Math.round(CS2_MONITOR.doorX + 1 + en.peekOffsetX + slideX);
      const ty = Math.round(CS2_MONITOR.doorY + 4 + dropY);

      if (en.state === "hit") {
        // Red hit-flash silhouette dropping down
        ctx.fillStyle = "#FF3B30";
        ctx.fillRect(tx + 1, ty, 5, 4);
        ctx.fillStyle = "#B91C1C";
        ctx.fillRect(tx, ty + 4, 7, 7);
      } else {
        // Classic CS2 Leet Crew Terrorist: red bandana, shades, tan face, olive vest, AK barrel!
        // Red headband (pops sharply against dark door shadow)
        ctx.fillStyle = "#E64532";
        ctx.fillRect(tx + 1, ty, 5, 2);
        // Tan head & dark sunglasses
        ctx.fillStyle = "#E5B386";
        ctx.fillRect(tx + 1, ty + 2, 5, 3);
        ctx.fillStyle = "#191B20";
        ctx.fillRect(tx + 1, ty + 2, 3, 1);
        // Olive/khaki tactical torso & shoulders
        ctx.fillStyle = "#7D8252";
        ctx.fillRect(tx, ty + 5, 7, 6);
        ctx.fillStyle = "#565B37";
        ctx.fillRect(tx + 4, ty + 5, 3, 6);
        // Dark trousers
        ctx.fillStyle = "#2E333C";
        ctx.fillRect(tx + 1, ty + 11, 5, 5);
        // Terrorist AK pointing left out of doorway
        ctx.fillStyle = "#1C1F26";
        ctx.fillRect(tx - 3, ty + 6, 5, 2);
        // Occasional tiny yellow enemy muzzle flash
        if (en.enemyFlashTimer > 0) {
          ctx.fillStyle = "#FFE500";
          ctx.fillRect(tx - 5, ty + 5, 3, 3);
        }
      }
      ctx.restore();
    }

    // 2b. Compute live aim reticle (manual mouse tracking when hovering canvas, subtle idle sweep when away)
    let drawAimX = cs2State.aimX;
    let drawAimY = cs2State.aimY;
    let isIdleBurst = false;
    if (!cs2State.pointerInside) {
      // Gentle idle aim hovering around mid-arch & doorway while character plays on his own
      const idleAim = clampToCs2Screen(
        396 + Math.sin(t * 1.15) * 10,
        147 + Math.cos(t * 0.85) * 3.5
      );
      drawAimX = idleAim.x;
      drawAimY = idleAim.y;
      const fireCycle = t % 2.9;
      isIdleBurst = fireCycle > 0.72 && fireCycle < 0.81;
    }
    const aimX = Math.round(drawAimX);
    const aimY = Math.round(drawAimY - cs2State.recoil);

    // 2c. AK-47 bullet tracer & bright muzzle flash right at barrel tip (386, 157)
    const firingNow = cs2State.shotTimer > 0 || isIdleBurst;
    if (firingNow) {
      if (cs2State.shotTimer > 0.055) {
        // Crisp 1-frame sunlit bullet tracer from AK barrel to target pixel
        ctx.save();
        ctx.strokeStyle = "rgba(255, 244, 178, 0.78)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(CS2_MONITOR.barrelX, CS2_MONITOR.barrelY);
        ctx.lineTo(cs2State.tracerToX, cs2State.tracerToY);
        ctx.stroke();
        ctx.restore();
      }
      // Crisp pixel muzzle flash star at AK barrel tip
      ctx.fillStyle = "#FF8C24";
      ctx.fillRect(CS2_MONITOR.barrelX - 3, CS2_MONITOR.barrelY - 3, 7, 7);
      ctx.fillStyle = "#FFF7B2";
      ctx.fillRect(CS2_MONITOR.barrelX - 1, CS2_MONITOR.barrelY - 1, 3, 3);
    }

    // 2d. Pixel hit sparks / Dust2 wall bullet puffs
    for (let i = cs2State.sparks.length - 1; i >= 0; i--) {
      const sp = cs2State.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 45 * dt;
      sp.life -= dt;
      if (sp.life <= 0) {
        cs2State.sparks.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Number(Math.min(1, sp.life / 0.16).toFixed(2));
      ctx.fillStyle = sp.col;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2);
      ctx.restore();
    }

    // 2e. Crisp CS2 dynamic green crosshair (expands subtly on shot)
    const gap = Math.round(2 + cs2State.recoil * 0.55);
    const arm = 3;
    ctx.fillStyle = "#111812"; // 1px subtle contrast shadow so green crosshair pops on bright Dust2 sand
    ctx.fillRect(aimX - gap - arm, aimY + 1, arm, 1);
    ctx.fillRect(aimX + gap + 1, aimY + 1, arm, 1);
    ctx.fillRect(aimX + 1, aimY - gap - arm, 1, arm);
    ctx.fillRect(aimX + 1, aimY + gap + 1, 1, arm);

    ctx.fillStyle = "#4ADE80";
    ctx.fillRect(aimX - gap - arm, aimY, arm, 1);
    ctx.fillRect(aimX + gap + 1, aimY, arm, 1);
    ctx.fillRect(aimX, aimY - gap - arm, 1, arm);
    ctx.fillRect(aimX, aimY + gap + 1, 1, arm);
    ctx.fillRect(aimX, aimY, 1, 1);

    // 2f. Crisp red/gold hit-marker "X" around crosshair on confirmed Terrorist kill
    if (cs2State.hitMarkerTimer > 0) {
      ctx.fillStyle = cs2State.hitMarkerHS ? "#FFE500" : "#FF3B30";
      ctx.fillRect(aimX - 4, aimY - 4, 2, 2);
      ctx.fillRect(aimX + 3, aimY - 4, 2, 2);
      ctx.fillRect(aimX - 4, aimY + 3, 2, 2);
      ctx.fillRect(aimX + 3, aimY + 3, 2, 2);
    }

    // 2g. Authentic miniature CS2 killfeed blip in top-right of the monitor glass
    if (cs2State.killFeedTimer > 0) {
      const kfAlpha = Math.min(0.92, cs2State.killFeedTimer / 0.35);
      ctx.save();
      ctx.globalAlpha = Number(kfAlpha.toFixed(2));
      ctx.fillStyle = "rgba(12, 14, 18, 0.85)";
      ctx.fillRect(386, 120, 34, 9);
      ctx.fillStyle = cs2State.killFeedHS ? "#FFE500" : "#FF3B30";
      ctx.fillRect(386, 120, 2, 9);
      // Tiny CT blue bar -> white AK icon -> T amber bar
      ctx.fillStyle = "#5BC0EB";
      ctx.fillRect(390, 123, 8, 3);
      ctx.fillStyle = cs2State.killFeedHS ? "#FFE500" : "#FAFAF8";
      ctx.fillRect(400, 123, 6, 3);
      ctx.fillStyle = "#E5984B";
      ctx.fillRect(408, 123, 9, 3);
      ctx.restore();
    }

    ctx.restore(); // end CS2 monitor clip

    // 3. Subtle mouse-click feedback glint on Bartosz's right hand/mouse (366, 236)
    if (cs2State.mouseClickFlash > 0) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = "#67E8F9";
      ctx.fillRect(snapPx(369), snapPx(237), PXS, PXS);
      ctx.restore();
    }

    // 4. Subtle breathing cyan RGB pulse on the two PC tower intake fans (390, 297) & (390, 315)
    const fanPulse = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(t * 3.4));
    ctx.save();
    ctx.globalAlpha = Number(fanPulse.toFixed(2));
    ctx.fillStyle = "#67E8F9";
    ctx.fillRect(snapPx(390), snapPx(297), PXS * 2, PXS * 2);
    ctx.fillRect(snapPx(390), snapPx(315), PXS * 2, PXS * 2);
    ctx.restore();

    // 5. Subtle traveling cyan RGB key glint across the keyboard (306..345, 222..231)
    const keyProg = (t * 0.45) % 1;
    const kx = 309 + keyProg * 33;
    const ky = 221 + keyProg * 9;
    ctx.save();
    ctx.globalAlpha = 0.52;
    ctx.fillStyle = "#7DD3FC";
    ctx.fillRect(snapPx(kx), snapPx(ky), PXS * 2, PXS);
    ctx.restore();

    // 6. Delicate floating cyan/amber screen light flecks beside the monitor
    for (const f of gamingFlecks) {
      const dy = Math.sin(t * 1.9 + f.phase) * 5;
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.5 + f.phase));
      ctx.save();
      ctx.globalAlpha = Number(alpha.toFixed(2));
      ctx.fillStyle = f.col;
      ctx.fillRect(snapPx(f.baseX), snapPx(f.baseY + dy), PXS, PXS);
      ctx.restore();
    }
  }

  function setOfflineScene(sceneName) {
    const valid = ["hike", "guitar", "builder", "gaming"];
    const next = valid.includes(sceneName) ? sceneName : "hike";
    offlineState.activeScene = next;
    const isGuitar = next === "guitar";
    const isGaming = next === "gaming";

    if (!isGuitar) {
      stopGuitarJam();
    }

    if (el.offlinePs2Canvas) {
      el.offlinePs2Canvas.classList.toggle("is-cs2-aiming", isGaming);
    }

    if (el.guitarChordBar) {
      el.guitarChordBar.classList.toggle("hidden", !isGuitar);
    }
    if (el.sceneStatusBar) {
      el.sceneStatusBar.classList.toggle("hidden", isGuitar);
      const meta = SCENE_STATUS_META[next];
      if (meta && el.sceneStatusTag) {
        if (isGaming) {
          updateCs2StatusTag();
        } else {
          el.sceneStatusTag.textContent = meta.tag;
        }
      }
    }

    const isTouchUI = window.matchMedia && window.matchMedia("(hover: none)").matches;

    document.querySelectorAll("[data-hobby-scene]").forEach((card) => {
      const active = card.dataset.hobbyScene === next;
      card.classList.toggle("is-active-hobby", active);
      const tag = card.querySelector(".hobby-state-tag");
      if (tag) {
        if (card.dataset.hobbyScene === "guitar") {
          tag.textContent = isTouchUI ? (active ? "TAP CHORDS" : "PLAY GUITAR") : active ? "PLAY: C–B" : "KEYS: C–B";
        } else if (card.dataset.hobbyScene === "gaming") {
          tag.textContent = active ? (isTouchUI ? "TAP TO SHOOT" : "AIM & SHOOT") : isTouchUI ? "TAP" : "HOVER";
        } else {
          tag.textContent = active ? "VIEWING" : isTouchUI ? "TAP" : "HOVER";
        }
      }
    });

    offlineState.lastFrameTs = 0;
  }

  function isHobbiesInView() {
    if (!el.hobbiesSection) return false;
    const rect = el.hobbiesSection.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.95 && rect.bottom > window.innerHeight * 0.05;
  }

  function initOfflineSlideshow() {
    if (!el.offlinePs2Canvas) return;

    document.querySelectorAll("[data-hobby-scene]").forEach((card) => {
      const activate = () => setOfflineScene(card.dataset.hobbyScene);
      card.addEventListener("mouseenter", activate);
      card.addEventListener("focus", activate);
      card.addEventListener("click", activate);
    });

    document.querySelectorAll(".chord-btn[data-chord]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopGuitarJam();
        setOfflineScene("guitar");
        strumGuitarChord(btn.dataset.chord);
      });
    });

    if (el.btnGuitarJam) {
      el.btnGuitarJam.addEventListener("click", toggleGuitarJam);
    }

    // Interactive CS2 Aim & Shoot pointer listeners on the canvas
    const toCanvasCoords = (evt) => {
      const rect = el.offlinePs2Canvas.getBoundingClientRect();
      const sx = CV_W / Math.max(1, rect.width);
      const sy = CV_H / Math.max(1, rect.height);
      return {
        x: (evt.clientX - rect.left) * sx,
        y: (evt.clientY - rect.top) * sy
      };
    };

    el.offlinePs2Canvas.addEventListener("pointermove", (evt) => {
      if (offlineState.activeScene !== "gaming") return;
      const pt = toCanvasCoords(evt);
      const clamped = clampToCs2Screen(pt.x, pt.y);
      cs2State.pointerInside = true;
      cs2State.aimX = clamped.x;
      cs2State.aimY = clamped.y;
    });

    el.offlinePs2Canvas.addEventListener("pointerleave", () => {
      cs2State.pointerInside = false;
    });

    el.offlinePs2Canvas.addEventListener("pointerdown", (evt) => {
      if (offlineState.activeScene !== "gaming") return;
      if (evt.pointerType === "mouse" && evt.button !== 0) return;
      if (evt.pointerType === "touch") evt.preventDefault();
      const pt = toCanvasCoords(evt);
      cs2State.pointerInside = true;
      fireCs2Shot(pt.x, pt.y);
    });

    window.addEventListener("keydown", (evt) => {
      if (game.active) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || evt.metaKey || evt.ctrlKey || evt.altKey) return;
      if (!isHobbiesInView()) return;

      const key = evt.key.toUpperCase();
      if (offlineState.activeScene === "guitar" && GUITAR_CHORDS[key]) {
        evt.preventDefault();
        stopGuitarJam();
        strumGuitarChord(key);
      }
    });

    setOfflineScene("hike");
    const ctx = el.offlinePs2Canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const loop = (ts) => {
      const frameMs = 33;

      if (isHobbiesInView() && (offlineState.lastFrameTs === 0 || ts - offlineState.lastFrameTs >= frameMs)) {
        const dt =
          offlineState.lastFrameTs === 0
            ? 0.033
            : Math.min(0.1, (ts - offlineState.lastFrameTs) / 1000);
        offlineState.lastFrameTs = ts;
        offlineState.elapsedSec += dt;
        offlineState.frameTick += 1;

        if (offlineState.activeScene === "hike") {
          renderPixelHikeFrame(ctx, dt);
        } else if (offlineState.activeScene === "guitar") {
          renderPixelGuitarFrame(ctx, dt);
        } else if (offlineState.activeScene === "builder") {
          renderPixelBuilderFrame(ctx, dt);
        } else {
          renderPixelGamingFrame(ctx, dt);
        }
      }
      offlineState.rafId = requestAnimationFrame(loop);
    };
    offlineState.rafId = requestAnimationFrame(loop);
  }

  function initAboutDossier() {
    const tabs = Array.from(document.querySelectorAll(".dossier-tab[data-dossier-tab]"));
    const panels = Array.from(document.querySelectorAll(".dossier-panel[data-dossier-panel]"));
    if (!tabs.length || !panels.length) return;

    const activateTab = (tabId, focusTab = false) => {
      tabs.forEach((tab) => {
        const active = tab.dataset.dossierTab === tabId;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.setAttribute("tabindex", active ? "0" : "-1");
        if (active && focusTab) tab.focus();
      });
      panels.forEach((panel) => {
        const active = panel.dataset.dossierPanel === tabId;
        panel.classList.toggle("hidden", !active);
        panel.hidden = !active;
      });
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(tab.dataset.dossierTab));
      tab.addEventListener("keydown", (evt) => {
        if (evt.key === "ArrowRight") {
          evt.preventDefault();
          const next = tabs[(idx + 1) % tabs.length];
          activateTab(next.dataset.dossierTab, true);
        } else if (evt.key === "ArrowLeft") {
          evt.preventDefault();
          const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
          activateTab(prev.dataset.dossierTab, true);
        }
      });
    });

    document.querySelectorAll("[data-dossier-jump]").forEach((btn) => {
      btn.addEventListener("click", () => activateTab(btn.dataset.dossierJump));
    });

    activateTab("profile");
  }

  function initMobileNav() {
    const btn = document.getElementById("btn-mobile-menu");
    const drawer = document.getElementById("mobile-nav-drawer");
    if (!btn || !drawer) return;

    const setOpen = (open) => {
      btn.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "CLOSE ✕" : "MENU";
      drawer.classList.toggle("hidden", !open);
      drawer.hidden = !open;
    };

    btn.addEventListener("click", () => {
      const isOpen = btn.getAttribute("aria-expanded") === "true";
      setOpen(!isOpen);
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    window.addEventListener("keydown", (evt) => {
      if (evt.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
        setOpen(false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860 && btn.getAttribute("aria-expanded") === "true") {
        setOpen(false);
      }
    });
  }

  function initCareerTimeline() {
    const slider = document.getElementById("career-slider");
    const railFill = document.getElementById("timeline-rail-fill");
    const stage = document.getElementById("timeline-cards-stage");
    const overlapBracket = document.getElementById("tl-overlap-bracket");
    const btnToggle = document.getElementById("btn-timeline-toggle");
    const btnAll = document.getElementById("btn-timeline-all");
    const nodes = Array.from(document.querySelectorAll(".tl-node[data-tl-step]"));
    const cards = Array.from(document.querySelectorAll(".tl-detail[data-tl-card]"));
    if (!slider || !cards.length) return;

    let activeStep = 3;
    let isOpen = true;
    let showAll = false;

    const renderTimeline = () => {
      slider.value = String(activeStep);
      if (railFill) {
        const lineBg = railFill.parentElement;
        const activeNode = nodes[activeStep];
        if (activeStep === 3) {
          railFill.style.width = "100%";
        } else if (activeStep === 0) {
          railFill.style.width = "0%";
        } else if (lineBg && activeNode) {
          const lineRect = lineBg.getBoundingClientRect();
          const nodeRect = activeNode.getBoundingClientRect();
          if (lineRect.width > 0) {
            const centerPx = nodeRect.left + nodeRect.width / 2 - lineRect.left;
            const pct = Math.max(0, Math.min(100, (centerPx / lineRect.width) * 100));
            railFill.style.width = `${pct.toFixed(2)}%`;
          }
        }
      }

      nodes.forEach((btn) => {
        const s = Number(btn.dataset.tlStep);
        const isCurrent = !showAll && s === activeStep;
        btn.classList.toggle("is-active", isCurrent);
        btn.classList.toggle("is-passed", showAll || s <= activeStep);
        btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
      });

      if (overlapBracket) {
        overlapBracket.classList.toggle("is-lit", showAll || activeStep >= 2);
      }

      if (stage) {
        stage.classList.toggle("hidden", !isOpen);
        stage.hidden = !isOpen;
      }

      cards.forEach((card) => {
        const idx = Number(card.dataset.tlCard);
        const visible = isOpen && (showAll || idx === activeStep);
        card.classList.toggle("hidden", !visible);
        card.hidden = !visible;
      });

      if (btnToggle) {
        btnToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        btnToggle.textContent = isOpen ? "CLOSE ▴" : "OPEN ▾";
        btnToggle.classList.toggle("is-accent", isOpen);
      }

      if (btnAll) {
        btnAll.setAttribute("aria-pressed", showAll ? "true" : "false");
        btnAll.classList.toggle("is-active", showAll);
        btnAll.textContent = showAll ? "SLIDER VIEW" : "VIEW ALL 4";
      }
    };

    const selectStep = (step, forceOpen = true) => {
      activeStep = Math.max(0, Math.min(3, Number(step)));
      showAll = false;
      if (forceOpen) isOpen = true;
      renderTimeline();
    };

    slider.addEventListener("input", () => {
      selectStep(slider.value, true);
    });

    nodes.forEach((btn) => {
      btn.addEventListener("click", () => {
        const step = Number(btn.dataset.tlStep);
        if (!showAll && step === activeStep) {
          isOpen = !isOpen;
          renderTimeline();
        } else {
          selectStep(step, true);
        }
      });
    });

    if (btnToggle) {
      btnToggle.addEventListener("click", () => {
        isOpen = !isOpen;
        renderTimeline();
      });
    }

    if (btnAll) {
      btnAll.addEventListener("click", () => {
        showAll = !showAll;
        if (showAll) isOpen = true;
        renderTimeline();
      });
    }

    renderTimeline();
  }

  // Bootstrap
  updateScrollProgress();
  initScrollReveal();
  initMobileNav();
  initAboutDossier();
  initCareerTimeline();
  initRocketScrollTrigger();
  initOfflineSlideshow();
  initCopyEmail();
  updateIdleHighScoreBadge();
  initIdlePreview();
})();
