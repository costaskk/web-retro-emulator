import "./style.css";
import { Chip8 } from "./chip8.js";
import { Gameboy } from "gameboy-emulator"; // NEW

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
                    <option value="6">Small</option>
                    <option value="8">Medium</option>
                    <option value="10" selected>Large</option>
                    <option value="12">XL</option>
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

              <!-- Emulation options -->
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
              </div>
            </div>

            <div class="status-line" id="bottom-status">
              FPS: ~60 | Cycles/frame: 10 | Gamepad: waiting…
            </div>
            <div class="note" id="gb-note" style="display:none;">
              Game Boy mode uses the <code>gameboy-emulator</code> core (full video, audio,
              keyboard & gamepad).<br/>
              <strong>Keyboard:</strong> Arrows, A/B, Enter = Start, Right Ctrl = Select.<br/>
              <strong>Gamepad:</strong> D-Pad/left stick + AB buttons (per default mapping).<br/>
              In-game saves are automatically persisted per cartridge title.
              Save/Load buttons here are CHIP-8 only for now.
            </div>
          </div>
        </section>
      </div>
    </main>

    <footer>
      CHIP-8 core is built-in (with shaders, save states, sound & gamepad).
      Game Boy core is provided by <code>gameboy-emulator</code> with full audio and in-game saves.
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

  let fgColor = fgColorInput.value;
  let bgColor = bgColorInput.value;

  let cyclesPerFrame = parseInt(speedSelect.value, 10);
  let animationFrameId = null;
  let lastTime = performance.now();
  let lastTimerUpdate = performance.now();

  const STATE_KEY = "webemu-save-states-v1";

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
    return `gb-sram-${gb.cartridge.title}`;
  }

  function attachGbSramPersistence() {
    if (!gb) return;

    // When GB writes to SRAM (in-game save), persist it
    gb.setOnWriteToCartridgeRam(() => {
      const sram = gb.getCartridgeSaveRam();
      if (!sram) return;
      const key = getGbSramKey();
      if (!key) return;
      const encoded = arrayBufferToBase64(sram);
      localStorage.setItem(key, encoded);
      topStatus.textContent = `GB: SRAM saved for "${gb.cartridge.title}"`;
    });
  }

  async function loadGbSramIfPresent() {
    const key = getGbSramKey();
    if (!key) return;
    const encoded = localStorage.getItem(key);
    if (!encoded) return;
    const buf = base64ToArrayBuffer(encoded);
    gb.setCartridgeSaveRam(buf);
    topStatus.textContent = `GB: SRAM loaded for "${gb.cartridge.title}"`;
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
    const scale = parseInt(scaleSelect.value, 10);

    if (currentSystem === "chip8") {
      // Logical resolution fixed, scale with CSS
      const baseW = chip8.displayWidth;
      const baseH = chip8.displayHeight;
      canvas.width = baseW;
      canvas.height = baseH;
      canvas.style.width = baseW * scale + "px";
      canvas.style.height = baseH * scale + "px";
    } else {
      // Game Boy: 160x144, scale with CSS
      const baseW = 160;
      const baseH = 144;
      canvas.width = baseW;
      canvas.height = baseH;
      canvas.style.width = baseW * scale + "px";
      canvas.style.height = baseH * scale + "px";
    }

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
    // GB draws itself via onFrameFinished; nothing to do here.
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
      // GB core runs its own internal loop; we just keep status updated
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
        // enable GB audio on user gesture
        gb.apu.enableSound();
        gbAudioEnabled = true;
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
      // No clean pause API for this GB core; we just mute audio.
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
  // SAVE STATES (CHIP-8 only)
  // ============================
  function getAllStates() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return { chip8: {}, gb: {} };
      const parsed = JSON.parse(raw);
      return {
        chip8: parsed.chip8 || {},
        gb: parsed.gb || {}
      };
    } catch {
      return { chip8: {}, gb: {} };
    }
  }

  function writeAllStates(states) {
    localStorage.setItem(STATE_KEY, JSON.stringify(states));
  }

  function saveState() {
    const slot = stateSlotSelect.value;
    const states = getAllStates();

    if (currentSystem === "chip8") {
      states.chip8[slot] = chip8.serialize();
      writeAllStates(states);
      topStatus.textContent = "Saved CHIP-8 state to slot " + slot;
    } else if (currentSystem === "gb") {
      topStatus.textContent =
        "GB save states not supported yet (only in-game SRAM saves).";
    }
  }

  function loadState() {
    const slot = stateSlotSelect.value;
    const states = getAllStates();

    if (currentSystem === "chip8") {
      const state = states.chip8[slot];
      if (!state) {
        topStatus.textContent = "No CHIP-8 state in slot " + slot;
        return;
      }
      chip8.deserialize(state);
      drawChip8();
      topStatus.textContent = "Loaded CHIP-8 state from slot " + slot;
    } else if (currentSystem === "gb") {
      topStatus.textContent =
        "GB save states not supported yet (only in-game SRAM saves).";
    }
  }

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
      romInput.accept = ".ch8,.rom,.bin";
      btnPause.disabled = true;
      btnReset.disabled = true;
      topStatus.textContent = "CHIP-8 selected. Load a .ch8 ROM.";
    } else {
      gbNote.style.display = "block";
      kbdHint.style.display = "none";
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
        if (!gb) {
          gb = new Gameboy();
          // Frame callback: draw GB to canvas
          gb.onFrameFinished((imageData) => {
            // Logical size is always 160x144, CSS handles scale
            canvas.width = 160;
            canvas.height = 144;
            ctx.putImageData(imageData, 0, 0);
          });
          attachGbSramPersistence();
        }

        gb.loadGame(buffer);
        gbHasRom = true;

        // Try to load SRAM for this cartridge from localStorage
        await loadGbSramIfPresent();

        // Enable audio once user interacts (Run button will also trigger)
        try {
          gb.apu.enableSound();
          gbAudioEnabled = true;
        } catch (err) {
          console.warn("GB audio may require HTTPS + COOP/COEP headers.", err);
        }

        gb.run();

        btnRun.disabled = false; // will start outer status loop if not running
        btnReset.disabled = true; // no clean reset
        topStatus.textContent = "GB ROM running: " + file.name;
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

  btnSaveState.addEventListener("click", saveState);
  btnLoadState.addEventListener("click", loadState);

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
  applyScale();
  applyShaderPreset();
  drawChip8();
}

// Run setup
setupEmulator();
