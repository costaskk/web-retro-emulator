import "./style.css";
import { Chip8 } from "./chip8.js";
import { Gameboy } from "gameboy-emulator";
import { supabase } from "./supabaseClient";

function setupEmulator() {
  const app = document.querySelector("#app");

  app.innerHTML = `
    <header>
      <h1>WEB RETRO EMU</h1>
      <div class="right">
        <div class="pill" id="system-pill">System: CHIP-8</div>
        <div id="top-status">No ROM loaded</div>
      </div>
    </header>

    <main>
      <div class="layout">
        <!-- LEFT: SCREEN -->
        <section class="panel">
          <div class="panel-inner">
            <h2>Display</h2>
            <div id="screen-wrapper">
              <canvas id="emulator-canvas" width="640" height="320"></canvas>
            </div>
            <div class="controls-row" style="margin-top:0.5rem;">
              <button id="btn-fullscreen" class="secondary">Fullscreen</button>
            </div>
            <div class="kbd-hint" id="kbd-hint">
              <strong>CHIP-8 keypad (keyboard):</strong><br />
              1 2 3 4<br />
              Q W E R<br />
              A S D F<br />
              Z X C V
              <br /><br />
              Gamepad: D-Pad / left stick + ABXY mapped to common CHIP-8 keys.
            </div>
          </div>
        </section>

        <!-- RIGHT: CONTROLS -->
        <section class="panel">
          <div class="panel-inner">
            <h2>ROM, System & Controls</h2>

            <div class="controls-grid">
              <!-- System & ROM -->
              <div>
                <div class="controls-row">
                  <label for="system-select">System:</label>
                  <select id="system-select">
                    <option value="chip8" selected>CHIP-8</option>
                    <option value="gb">Game Boy</option>
                  </select>
                </div>
                <div class="controls-row">
                  <label for="rom-input">ROM:</label>
                  <input type="file" id="rom-input" />
                </div>
                <div class="controls-row">
                  <button id="btn-run" disabled>Run</button>
                  <button id="btn-pause" class="secondary" disabled>Pause</button>
                  <button id="btn-reset" class="secondary" disabled>Reset</button>
                </div>
              </div>

              <!-- Video options -->
              <div>
                <div class="controls-row">
                  <label for="scale-select">Screen size:</label>
                  <select id="scale-select">
                    <option value="auto" selected>Auto (fit)</option>
                    <option value="1">1x</option>
                    <option value="2">2x</option>
                    <option value="3">3x</option>
                    <option value="4">4x</option>
                  </select>
                </div>
                <div class="controls-row">
                  <label for="shader-select">Shader preset:</label>
                  <select id="shader-select">
                    <option value="none">None</option>
                    <option value="scanlines">Scanlines</option>
                    <option value="crt">CRT Glow</option>
                    <option value="warm">Warm Vintage</option>
                    <option value="cold">Cold Mono</option>
                  </select>
                </div>
                <div class="controls-row">
                  <label for="fg-color">Pixel:</label>
                  <input type="color" id="fg-color" value="#9fef00" />
                  <label for="bg-color">BG:</label>
                  <input type="color" id="bg-color" value="#000000" />
                </div>
              </div>

              <!-- Emulation options + account + GB saves -->
              <div>
                <div class="controls-row">
                  <label for="speed-select">Emulation speed:</label>
                  <select id="speed-select">
                    <option value="5">Slow</option>
                    <option value="10" selected>Normal</option>
                    <option value="20">Fast</option>
                    <option value="40">Insane</option>
                  </select>
                </div>
                <div class="controls-row">
                  <label>Sound:</label>
                  <button id="btn-mute" class="secondary">Mute</button>
                </div>
                <div class="controls-row">
                  <label>Save state slot:</label>
                  <select id="state-slot-select">
                    <option value="1">Slot 1</option>
                    <option value="2">Slot 2</option>
                    <option value="3">Slot 3</option>
                  </select>
                </div>
                <div class="controls-row">
                  <button id="btn-save-state" class="secondary">Save state</button>
                  <button id="btn-load-state" class="secondary">Load state</button>
                </div>

                <!-- Cloud account -->
                <div class="controls-row auth-row">
                  <label for="auth-username">Email:</label>
                  <input id="auth-username" type="text" placeholder="email" autocomplete="email">
                </div>
                <div class="controls-row auth-row">
                  <label for="auth-password">Pass:</label>
                  <input id="auth-password" type="password" placeholder="password" autocomplete="current-password">
                </div>
                <div class="controls-row auth-row">
                  <button id="btn-register" class="secondary">Register</button>
                  <button id="btn-login" class="secondary">Login</button>
                  <button id="btn-logout" class="secondary">Logout</button>
                </div>
                <div class="controls-row">
                  <span id="current-user-display" class="pill small-pill">guest (local)</span>
                </div>

                <!-- GB saves -->
                <div class="controls-row gb-only" id="gb-save-row">
                  <button id="btn-gb-export" class="secondary">Export GB save</button>
                  <button id="btn-gb-import" class="secondary">Import GB save</button>
                  <input type="file" id="gb-import-input" accept=".sav,.bin" style="display:none;">
                </div>
              </div>
            </div>

            <div class="status-line" id="bottom-status">
              FPS: ~60 | Cycles/frame: 10 | Gamepad: waiting…
            </div>
            <div class="note" id="gb-note" style="display:none;">
              <strong>Game Boy mode</strong> uses the <code>gameboy-emulator</code> core
              (video, audio, keyboard &amp; gamepad).<br/>
              <strong>Keyboard:</strong> Arrows, A/B, Enter = Start, Right Ctrl = Select.<br/>
              <strong>Gamepad:</strong> D-Pad/left stick + AB buttons (per default mapping).<br/>
              <strong>Saves:</strong> In-game saves (SRAM) and CHIP-8 save states are stored
              per <em>cloud account</em> (Supabase) when logged in, or locally as guest.
              You can also export/import <code>.sav</code> files.
            </div>
          </div>
        </section>
      </div>
    </main>

    <footer>
      CHIP-8 core is built-in (with shaders, per-user save states, sound &amp; gamepad).
      Game Boy core is provided by <code>gameboy-emulator</code> with audio, in-game saves,
      cloud persistence (Supabase) and save export/import.
    </footer>
  `;

  // ============================
  // DOM REFERENCES
  // ============================
  const canvas = document.getElementById("emulator-canvas");
  const ctx = canvas.getContext("2d");
  const screenWrapper = document.getElementById("screen-wrapper");
  const systemSelect = document.getElementById("system-select");
  const systemPill = document.getElementById("system-pill");
  const romInput = document.getElementById("rom-input");
  const btnRun = document.getElementById("btn-run");
  const btnPause = document.getElementById("btn-pause");
  const btnReset = document.getElementById("btn-reset");
  const shaderSelect = document.getElementById("shader-select");
  const scaleSelect = document.getElementById("scale-select");
  const fgColorInput = document.getElementById("fg-color");
  const bgColorInput = document.getElementById("bg-color");
  const speedSelect = document.getElementById("speed-select");
  const stateSlotSelect = document.getElementById("state-slot-select");
  const btnSaveState = document.getElementById("btn-save-state");
  const btnLoadState = document.getElementById("btn-load-state");
  const btnMute = document.getElementById("btn-mute");
  const topStatus = document.getElementById("top-status");
  const bottomStatus = document.getElementById("bottom-status");
  const gbNote = document.getElementById("gb-note");
  const kbdHint = document.getElementById("kbd-hint");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const gbSaveRow = document.getElementById("gb-save-row");
  const btnGbExport = document.getElementById("btn-gb-export");
  const btnGbImport = document.getElementById("btn-gb-import");
  const gbImportInput = document.getElementById("gb-import-input");

  // Auth DOM
  const authUsernameInput = document.getElementById("auth-username");
  const authPasswordInput = document.getElementById("auth-password");
  const btnRegister = document.getElementById("btn-register");
  const btnLogin = document.getElementById("btn-login");
  const btnLogout = document.getElementById("btn-logout");
  const currentUserDisplay = document.getElementById("current-user-display");

  // Fullscreen toggle
  btnFullscreen.addEventListener("click", () => {
    const wrapper = screenWrapper;
    if (!document.fullscreenElement) {
      if (wrapper.requestFullscreen) wrapper.requestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
    }
  });

  // ============================
  // GLOBAL EMU STATE
  // ============================
  let currentSystem = "chip8"; // "chip8" or "gb"
  const chip8 = new Chip8();

  let gb = null;            // Gameboy instance
  let gbHasRom = false;     // ROM loaded?
  let gbAudioEnabled = false;

  let lastGbRomBuffer = null;
  let lastGbRomFilename = "";

  let fgColor = fgColorInput.value;
  let bgColor = bgColorInput.value;

  let cyclesPerFrame = parseInt(speedSelect.value, 10);
  let animationFrameId = null;
  let lastTime = performance.now();
  let lastTimerUpdate = performance.now();

  // Per-user save states root
  const STATE_KEY = "webemu-save-states-v2";

  // Local "current user" (cloud or guest)
  const CURRENT_USER_KEY = "webemu-current-user-v1";
  let currentUser = "guest"; // email if logged in, "guest" otherwise

  const USE_CLOUD = !!supabase;

  // ============================
  // SOUND (CHIP-8)
  // ============================
  let audioCtx = null;
  let beepOsc = null;
  let globalMuted = false;

  function ensureAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        audioCtx = new AC();
      }
    }
  }

  function startBeep() {
    if (globalMuted || !audioCtx) return;
    if (beepOsc) return;
    beepOsc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    beepOsc.type = "square";
    beepOsc.frequency.value = 440;
    gain.gain.value = 0.15;
    beepOsc.connect(gain).connect(audioCtx.destination);
    beepOsc.start();
  }

  function stopBeep() {
    if (beepOsc) {
      try {
        beepOsc.stop();
      } catch (e) {}
      beepOsc.disconnect();
      beepOsc = null;
    }
  }

  // ============================
  // AUTH HELPERS
  // ============================
  function updateCurrentUserDisplay() {
    currentUserDisplay.textContent = `${currentUser}${USE_CLOUD && currentUser !== "guest" ? " (cloud)" : " (local)"}`;
  }

  async function onUserChanged() {
    updateCurrentUserDisplay();
    localStorage.setItem(CURRENT_USER_KEY, currentUser || "guest");

    // If a GB ROM is loaded, reload it so SRAM for this user is applied
    if (currentSystem === "gb" && lastGbRomBuffer) {
      await createGbAndLoad(lastGbRomBuffer.slice(0), lastGbRomFilename);
      const titleText = lastGbRomFilename || "GB ROM";
      topStatus.textContent =
        `Switched to user "${currentUser}". GB ROM reloaded with that user's save (if any) for "${titleText}".`;
    } else {
      topStatus.textContent = `Active user: "${currentUser}".`;
    }
  }

  function loadAuth() {
    // Start with whatever was last used locally
    const saved = localStorage.getItem(CURRENT_USER_KEY);
    currentUser = saved || "guest";
    updateCurrentUserDisplay();

    // If Supabase is configured, prefer the current Supabase session
    if (supabase) {
      supabase.auth.getSession()
        .then(({ data }) => {
          const session = data?.session;
          if (session?.user?.email) {
            currentUser = session.user.email;
            onUserChanged();
          }
        })
        .catch((err) => console.warn("Supabase session check failed:", err));
    }
  }

  btnRegister.addEventListener("click", async () => {
    const email = (authUsernameInput.value || "").trim();
    const password = authPasswordInput.value || "";

    if (!email || !password) {
      topStatus.textContent = "Enter email and password to register.";
      return;
    }

    if (supabase) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        topStatus.textContent = `Register failed: ${error.message}`;
        return;
      }
      currentUser = data.user?.email || email;
      await onUserChanged();
      topStatus.textContent = `Registered and logged in as "${currentUser}".`;
    } else {
      // Fallback: no cloud configured, just switch "user" locally
      currentUser = email;
      await onUserChanged();
      topStatus.textContent = `Local user set to "${currentUser}" (no cloud backend configured).`;
    }
  });

  btnLogin.addEventListener("click", async () => {
    const email = (authUsernameInput.value || "").trim();
    const password = authPasswordInput.value || "";

    if (!email || !password) {
      topStatus.textContent = "Enter email and password to login.";
      return;
    }

    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (error) {
        topStatus.textContent = `Login failed: ${error.message}`;
        return;
      }
      currentUser = data.user?.email || email;
      await onUserChanged();
      topStatus.textContent = `Logged in as "${currentUser}".`;
    } else {
      // Fallback: fake "login" when no cloud
      currentUser = email;
      await onUserChanged();
      topStatus.textContent = `Local user set to "${currentUser}" (no cloud backend configured).`;
    }
  });

  btnLogout.addEventListener("click", async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.warn("Supabase signOut failed:", e);
      }
    }
    currentUser = "guest";
    await onUserChanged();
    topStatus.textContent = "Logged out. Using guest account.";
  });

  // ============================
  // GB SRAM helpers (in-game save)
  // ============================
  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function getGbSramKey() {
    if (!gb || !gb.cartridge || !gb.cartridge.title) return null;
    const title = gb.cartridge.title;
    const user = currentUser || "guest";
    return `gb-sram-${user}-${title}`;
  }

  function attachGbSramPersistence() {
    if (!gb) return;

    gb.setOnWriteToCartridgeRam(() => {
      const sram = gb.getCartridgeSaveRam();
      if (!sram) return;
      const key = getGbSramKey();
      if (!key) return;
      const encoded = arrayBufferToBase64(sram);
      localStorage.setItem(key, encoded);
      const title = gb.cartridge?.title || "Unknown";

      // Cloud sync (fire-and-forget)
      if (supabase && currentUser !== "guest") {
        (async () => {
          try {
            await supabase
              .from("gb_saves")
              .upsert(
                {
                  user_key: currentUser,
                  game_title: title,
                  sram_base64: encoded
                },
                { onConflict: "user_key,game_title" }
              );
          } catch (e) {
            console.warn("Cloud GB save upsert failed:", e);
          }
        })();
      }

      topStatus.textContent = `GB: SRAM saved for "${title}" (user "${currentUser}")`;
    });
  }

  async function loadGbSramIfPresent() {
    if (!gb || !gb.cartridge) return;
    const title = gb.cartridge.title;
    const userKey = currentUser || "guest";

    // Try cloud first
    if (supabase && userKey !== "guest") {
      try {
        const { data, error } = await supabase
          .from("gb_saves")
          .select("sram_base64")
          .eq("user_key", userKey)
          .eq("game_title", title);

        if (!error && data && data.length > 0 && data[0].sram_base64) {
          const bufCloud = base64ToArrayBuffer(data[0].sram_base64);
          gb.setCartridgeSaveRam(bufCloud);
          topStatus.textContent =
            `GB: SRAM loaded from cloud for "${title}" (user "${userKey}")`;
          return;
        }
      } catch (e) {
        console.warn("Cloud SRAM load failed, falling back to local.", e);
      }
    }

    // Local fallback
    const key = getGbSramKey();
    if (!key) return;
    const encoded = localStorage.getItem(key);
    if (!encoded) return;
    const buf = base64ToArrayBuffer(encoded);
    gb.setCartridgeSaveRam(buf);
    topStatus.textContent =
      `GB: SRAM loaded locally for "${title}" (user "${userKey}")`;
  }

  // ============================
  // DISPLAY RENDERING
  // ============================
  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return { r, g, b };
  }

  function applyScale() {
    const value = scaleSelect.value;
    const wrapperRect = screenWrapper.getBoundingClientRect();

    let baseW, baseH;
    if (currentSystem === "chip8") {
      baseW = chip8.displayWidth;
      baseH = chip8.displayHeight;
    } else {
      baseW = 160;
      baseH = 144;
    }

    // Decide integer scale
    let scale;
    if (value === "auto") {
      const maxW = wrapperRect.width || baseW;
      const maxH = wrapperRect.height || baseH;
      const scaleW = Math.floor(maxW / baseW);
      const scaleH = Math.floor(maxH / baseH);
      scale = Math.max(1, Math.min(scaleW || 1, scaleH || 1));
    } else {
      scale = parseInt(value, 10) || 1;
    }

    // Logical resolution stays fixed, scale via CSS
    canvas.width = baseW;
    canvas.height = baseH;
    canvas.style.width = baseW * scale + "px";
    canvas.style.height = baseH * scale + "px";

    drawCurrentFrame();
  }

  function applyShaderPreset() {
    const preset = shaderSelect.value;
    screenWrapper.classList.remove("scanlines", "crt-glow");
    canvas.style.filter = "none";

    switch (preset) {
      case "scanlines":
        screenWrapper.classList.add("scanlines");
        break;
      case "crt":
        screenWrapper.classList.add("scanlines", "crt-glow");
        canvas.style.filter = "saturate(1.3) contrast(1.15)";
        break;
      case "warm":
        canvas.style.filter = "sepia(0.25) saturate(1.2) hue-rotate(-8deg)";
        break;
      case "cold":
        canvas.style.filter = "grayscale(1) contrast(1.1)";
        break;
      case "none":
      default:
        break;
    }
  }

  function drawChip8() {
    const scale = canvas.width / chip8.displayWidth;
    const fg = hexToRgb(fgColor);
    const bg = hexToRgb(bgColor);

    ctx.fillStyle = `rgb(${bg.r},${bg.g},${bg.b})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = `rgb(${fg.r},${fg.g},${fg.b})`;
    for (let y = 0; y < chip8.displayHeight; y++) {
      for (let x = 0; x < chip8.displayWidth; x++) {
        if (chip8.display[x + y * chip8.displayWidth]) {
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
  }

  function drawCurrentFrame() {
    if (currentSystem === "chip8") {
      drawChip8();
    }
    // GB draws itself via onFrameFinished
  }

  // ============================
  // TIMERS + EMULATION LOOP
  // ============================
  function updateTimers() {
    const now = performance.now();
    if (now - lastTimerUpdate >= 1000 / 60) {
      if (currentSystem === "chip8") {
        if (chip8.delayTimer > 0) chip8.delayTimer--;
        if (chip8.soundTimer > 0) {
          chip8.soundTimer--;
          if (chip8.soundTimer > 0) startBeep();
          else stopBeep();
        } else {
          stopBeep();
        }
      }
      lastTimerUpdate = now;
    }
  }

  function pollGamepadsForChip8() {
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    let gamepadStatus = "no gamepad";

    for (const gp of gps) {
      if (!gp) continue;
      gamepadStatus = gp.id || "gamepad connected";

      const dpadLeft = gp.buttons[14]?.pressed;
      const dpadRight = gp.buttons[15]?.pressed;
      const dpadUp = gp.buttons[12]?.pressed;
      const dpadDown = gp.buttons[13]?.pressed;

      const a = gp.buttons[0]?.pressed;
      const b = gp.buttons[1]?.pressed;
      const x = gp.buttons[2]?.pressed;
      const y = gp.buttons[3]?.pressed;

      chip8.setKey(0x2, !!dpadUp);
      chip8.setKey(0x8, !!dpadDown);
      chip8.setKey(0x4, !!dpadLeft);
      chip8.setKey(0x6, !!dpadRight);

      chip8.setKey(0x5, !!a);
      chip8.setKey(0xA, !!b);
      chip8.setKey(0xB, !!x);
      chip8.setKey(0x0, !!y);

      break;
    }

    return gamepadStatus;
  }

  function loop(timestamp) {
    const delta = timestamp - lastTime;
    lastTime = timestamp;

    if (currentSystem === "chip8") {
      for (let i = 0; i < cyclesPerFrame; i++) {
        chip8.cycle();
      }
    } else if (currentSystem === "gb" && gb && gbHasRom) {
      // GB core handles its own stepping; we just keep status updated.
    }

    updateTimers();

    if (currentSystem === "chip8" && chip8.drawFlag) {
      drawChip8();
      chip8.drawFlag = false;
    }

    let gamepadStatus = "waiting…";
    if (currentSystem === "chip8") {
      gamepadStatus = pollGamepadsForChip8();
    } else if (currentSystem === "gb") {
      gamepadStatus = "GB core handles gamepad/keyboard";
    }

    bottomStatus.textContent =
      "FPS: ~60 | Cycles/frame: " +
      cyclesPerFrame +
      " | Gamepad: " +
      gamepadStatus +
      (globalMuted ? " | Sound: muted" : " | Sound: on");

    animationFrameId = requestAnimationFrame(loop);
  }

  function startEmulation() {
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);

    if (currentSystem === "chip8") {
      chip8.paused = false;
    } else if (currentSystem === "gb") {
      if (gb && gbHasRom && !gbAudioEnabled) {
        try {
          gb.apu.enableSound();
          gbAudioEnabled = true;
        } catch (err) {
          console.warn("GB audio may require HTTPS + COOP/COEP headers.", err);
        }
      }
      // GB's run() is called when ROM is loaded
    }

    lastTime = performance.now();
    lastTimerUpdate = performance.now();
    animationFrameId = requestAnimationFrame(loop);
    btnRun.disabled = true;
    btnPause.disabled = currentSystem === "gb"; // pause only for CHIP-8
    btnReset.disabled = currentSystem === "gb"; // reset only for CHIP-8
    topStatus.textContent = "Running (" + currentSystem.toUpperCase() + ")";
  }

  function pauseEmulation() {
    if (currentSystem === "chip8") {
      chip8.paused = true;
    } else if (currentSystem === "gb") {
      if (gb) {
        gb.apu.disableSound();
        gbAudioEnabled = false;
      }
      topStatus.textContent =
        "GB: core has no pause; audio muted. Resume with Run.";
    }

    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    btnRun.disabled = false;
    btnPause.disabled = true;
  }

  function resetEmulation() {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    if (currentSystem === "chip8") {
      chip8.reset();
      drawChip8();
      btnPause.disabled = true;
      btnRun.disabled = false;
      topStatus.textContent =
        "Reset (CHIP-8, ROM still in memory if loaded)";
    } else if (currentSystem === "gb") {
      topStatus.textContent =
        "GB: full reset not exposed by core – reload ROM to restart.";
    }
  }

  // ============================
  // SAVE STATES (CHIP-8, PER-USER)
  // ============================
  function getRootStatesLocal() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return { users: {} };
      const parsed = JSON.parse(raw);
      if (!parsed.users) {
        return {
          users: {
            guest: {
              chip8: parsed.chip8 || {},
              gb: parsed.gb || {}
            }
          }
        };
      }
      return parsed;
    } catch {
      return { users: {} };
    }
  }

  function writeRootStatesLocal(root) {
    localStorage.setItem(STATE_KEY, JSON.stringify(root));
  }

  function getUserStatesNodeLocal(root) {
    if (!root.users) root.users = {};
    const user = currentUser || "guest";
    if (!root.users[user]) {
      root.users[user] = { chip8: {}, gb: {} };
    }
    return root.users[user];
  }

  function saveStateLocal(slot) {
    let root = getRootStatesLocal();
    const userNode = getUserStatesNodeLocal(root);
    userNode.chip8[slot] = chip8.serialize();
    writeRootStatesLocal(root);
    topStatus.textContent =
      `Saved CHIP-8 state to slot ${slot} for user "${currentUser}" (local).`;
  }

  function loadStateLocal(slot) {
    let root = getRootStatesLocal();
    const userNode = getUserStatesNodeLocal(root);
    const state = userNode.chip8[slot];
    if (!state) {
      topStatus.textContent =
        `No CHIP-8 state in slot ${slot} for user "${currentUser}" (local).`;
      return;
    }
    chip8.deserialize(state);
    drawChip8();
    topStatus.textContent =
      `Loaded CHIP-8 state from slot ${slot} for user "${currentUser}" (local).`;
  }

  async function saveStateCloud(slot) {
    if (!supabase || currentUser === "guest") {
      return saveStateLocal(slot);
    }
    const serialized = chip8.serialize();
    const payload = {
      user_key: currentUser,
      slot: parseInt(slot, 10),
      state_json: JSON.stringify(serialized)
    };
    try {
      const { error } = await supabase
        .from("chip8_states")
        .upsert(payload, { onConflict: "user_key,slot" });
      if (error) {
        console.warn("Cloud CHIP-8 save failed:", error);
        saveStateLocal(slot);
        topStatus.textContent =
          `Cloud save failed, saved locally instead (slot ${slot}).`;
      } else {
        topStatus.textContent =
          `Saved CHIP-8 state to slot ${slot} in cloud for "${currentUser}".`;
      }
    } catch (e) {
      console.warn("Cloud CHIP-8 save exception:", e);
      saveStateLocal(slot);
      topStatus.textContent =
        `Cloud save failed (exception), saved locally instead (slot ${slot}).`;
    }
  }

  async function loadStateCloud(slot) {
    if (!supabase || currentUser === "guest") {
      return loadStateLocal(slot);
    }
    try {
      const { data, error } = await supabase
        .from("chip8_states")
        .select("state_json")
        .eq("user_key", currentUser)
        .eq("slot", parseInt(slot, 10));

      if (error) {
        console.warn("Cloud CHIP-8 load failed:", error);
        loadStateLocal(slot);
        topStatus.textContent =
          `Cloud load failed, tried local (slot ${slot}).`;
        return;
      }
      if (!data || data.length === 0) {
        topStatus.textContent =
          `No cloud CHIP-8 state in slot ${slot} for "${currentUser}".`;
        return;
      }
      const state = JSON.parse(data[0].state_json);
      chip8.deserialize(state);
      drawChip8();
      topStatus.textContent =
        `Loaded CHIP-8 state from cloud slot ${slot} for "${currentUser}".`;
    } catch (e) {
      console.warn("Cloud CHIP-8 load exception:", e);
      loadStateLocal(slot);
      topStatus.textContent =
        `Cloud load failed (exception), tried local (slot ${slot}).`;
    }
  }

  function saveState() {
    const slot = stateSlotSelect.value;
    if (currentSystem === "chip8") {
      if (supabase && currentUser !== "guest") {
        saveStateCloud(slot);
      } else {
        saveStateLocal(slot);
      }
    } else if (currentSystem === "gb") {
      topStatus.textContent =
        "GB save states not supported yet (only in-game SRAM saves).";
    }
  }

  function loadState() {
    const slot = stateSlotSelect.value;
    if (currentSystem === "chip8") {
      if (supabase && currentUser !== "guest") {
        loadStateCloud(slot);
      } else {
        loadStateLocal(slot);
      }
    } else if (currentSystem === "gb") {
      topStatus.textContent =
        "GB save states not supported yet (only in-game SRAM saves).";
    }
  }

  // ============================
  // GB CORE (INIT + LOAD)
  // ============================
  async function createGbAndLoad(buffer, romName) {
    gb = new Gameboy();
    gb.onFrameFinished((imageData) => {
      canvas.width = 160;
      canvas.height = 144;
      ctx.putImageData(imageData, 0, 0);
    });
    attachGbSramPersistence();

    try {
      gb.loadGame(buffer);
    } catch (err) {
      console.error("Failed to load GB ROM:", err);
      gbHasRom = false;
      topStatus.textContent =
        "Failed to load this GB ROM. It may be unsupported by this emulator core.";
      return;
    }

    gbHasRom = true;
    lastGbRomBuffer = buffer.slice(0);
    lastGbRomFilename = romName || "GB ROM";

    await loadGbSramIfPresent();

    try {
      gb.apu.enableSound();
      gbAudioEnabled = true;
    } catch (err) {
      console.warn("GB audio may require HTTPS + COOP/COEP headers.", err);
    }

    gb.run();

    btnRun.disabled = false;
    btnReset.disabled = true;
  }

  // ============================
  // GB SAVE EXPORT / IMPORT
  // ============================
  btnGbExport.addEventListener("click", () => {
    if (currentSystem !== "gb" || !gb || !gbHasRom) {
      topStatus.textContent = "Load a GB ROM before exporting save.";
      return;
    }
    const sram = gb.getCartridgeSaveRam();
    if (!sram) {
      topStatus.textContent = "This game may not use SRAM (no save to export).";
      return;
    }
    const blob = new Blob([sram], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const title = gb.cartridge?.title || "gb-save";
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title}-${currentUser}.sav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    topStatus.textContent =
      `Exported save for "${title}" (user "${currentUser}").`;
  });

  btnGbImport.addEventListener("click", () => {
    if (currentSystem !== "gb" || !gb || !gbHasRom) {
      topStatus.textContent = "Load a GB ROM before importing save.";
      return;
    }
    gbImportInput.click();
  });

  gbImportInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const buffer = reader.result;
      gb.setCartridgeSaveRam(buffer);

      const key = getGbSramKey();
      if (key) {
        const encoded = arrayBufferToBase64(buffer);
        localStorage.setItem(key, encoded);

        // Cloud sync for imported save
        if (supabase && currentUser !== "guest" && gb && gb.cartridge) {
          const title = gb.cartridge.title;
          (async () => {
            try {
              await supabase
                .from("gb_saves")
                .upsert(
                  {
                    user_key: currentUser,
                    game_title: title,
                    sram_base64: encoded
                  },
                  { onConflict: "user_key,game_title" }
                );
            } catch (e2) {
              console.warn("Cloud GB save import upsert failed:", e2);
            }
          })();
        }
      }

      topStatus.textContent =
        `Imported GB save from "${file.name}" into user "${currentUser}".`;
    };
    reader.readAsArrayBuffer(file);

    gbImportInput.value = "";
  });

  // ============================
  // EVENT HANDLERS
  // ============================
  systemSelect.addEventListener("change", () => {
    currentSystem = systemSelect.value;
    systemPill.textContent =
      "System: " + (currentSystem === "chip8" ? "CHIP-8" : "Game Boy");
    applyScale();
    applyShaderPreset();

    if (currentSystem === "chip8") {
      gbNote.style.display = "none";
      kbdHint.style.display = "block";
      gbSaveRow.style.display = "none";
      romInput.accept = ".ch8,.rom,.bin";
      btnPause.disabled = true;
      btnReset.disabled = true;
      topStatus.textContent = "CHIP-8 selected. Load a .ch8 ROM.";
    } else {
      gbNote.style.display = "block";
      kbdHint.style.display = "none";
      gbSaveRow.style.display = "flex";
      romInput.accept = ".gb,.gbc";
      btnPause.disabled = true; // pause/reset limited for GB
      btnReset.disabled = true;
      topStatus.textContent =
        "Game Boy selected. Load a .gb/.gbc ROM.";
    }
  });

  romInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const buffer = event.target.result;

      if (currentSystem === "chip8") {
        chip8.loadRom(buffer);
        drawChip8();
        btnRun.disabled = false;
        btnReset.disabled = false;
        topStatus.textContent = "CHIP-8 ROM loaded: " + file.name;
      } else if (currentSystem === "gb") {
        await createGbAndLoad(buffer, file.name);
        if (gbHasRom) {
          topStatus.textContent = "GB ROM running: " + file.name;
        }
      }
    };
    reader.readAsArrayBuffer(file);
  });

  btnRun.addEventListener("click", () => {
    ensureAudioContext();
    startEmulation();
  });
  btnPause.addEventListener("click", () => pauseEmulation());
  btnReset.addEventListener("click", () => resetEmulation());

  scaleSelect.addEventListener("change", applyScale);
  shaderSelect.addEventListener("change", applyShaderPreset);

  fgColorInput.addEventListener("input", () => {
    fgColor = fgColorInput.value;
    drawCurrentFrame();
  });
  bgColorInput.addEventListener("input", () => {
    bgColor = bgColorInput.value;
    drawCurrentFrame();
  });

  speedSelect.addEventListener("change", () => {
    cyclesPerFrame = parseInt(speedSelect.value, 10);
    bottomStatus.textContent =
      "FPS: ~60 | Cycles/frame: " + cyclesPerFrame;
  });

  btnSaveState.addEventListener("click", () => saveState());
  btnLoadState.addEventListener("click", () => loadState());

  btnMute.addEventListener("click", () => {
    globalMuted = !globalMuted;
    if (globalMuted) stopBeep();
    btnMute.textContent = globalMuted ? "Unmute" : "Mute";
  });

  // Keyboard mapping for CHIP-8
  const keyMap = {
    "1": 0x1,
    "2": 0x2,
    "3": 0x3,
    "4": 0xC,
    q: 0x4,
    w: 0x5,
    e: 0x6,
    r: 0xD,
    a: 0x7,
    s: 0x8,
    d: 0x9,
    f: 0xE,
    z: 0xA,
    x: 0x0,
    c: 0xB,
    v: 0xF
  };

  window.addEventListener("keydown", (e) => {
    if (currentSystem === "chip8") {
      const key = e.key.toLowerCase();
      if (key in keyMap) {
        chip8.setKey(keyMap[key], true);
        e.preventDefault();
      }
    }
    // GB keyboard is handled by the GB core’s own keyboardManager
  });

  window.addEventListener("keyup", (e) => {
    if (currentSystem === "chip8") {
      const key = e.key.toLowerCase();
      if (key in keyMap) {
        chip8.setKey(keyMap[key], false);
        e.preventDefault();
      }
    }
  });

  // Initial setup
  loadAuth();
  gbSaveRow.style.display = "none"; // CHIP-8 default
  applyScale();
  applyShaderPreset();
  drawChip8();

  window.addEventListener("resize", () => {
    if (scaleSelect.value === "auto") {
      applyScale();
    }
  });
}

// Run setup
setupEmulator();
