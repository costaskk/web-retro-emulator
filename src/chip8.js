export class Chip8 {
  constructor() {
    this.displayWidth = 64;
    this.displayHeight = 32;
    this.reset();
  }

  reset() {
    this.memory = new Uint8Array(4096);
    this.V = new Uint8Array(16);
    this.I = 0;
    this.pc = 0x200;
    this.stack = new Uint16Array(16);
    this.sp = 0;
    this.delayTimer = 0;
    this.soundTimer = 0;
    this.display = new Uint8Array(this.displayWidth * this.displayHeight);
    this.keys = new Array(16).fill(false);
    this.waitingForKey = false;
    this.waitingRegister = 0;
    this.paused = false;

    const fontset = [
      0xF0,0x90,0x90,0x90,0xF0, // 0
      0x20,0x60,0x20,0x20,0x70, // 1
      0xF0,0x10,0xF0,0x80,0xF0, // 2
      0xF0,0x10,0xF0,0x10,0xF0, // 3
      0x90,0x90,0xF0,0x10,0x10, // 4
      0xF0,0x80,0xF0,0x10,0xF0, // 5
      0xF0,0x80,0xF0,0x90,0xF0, // 6
      0xF0,0x10,0x20,0x40,0x40, // 7
      0xF0,0x90,0xF0,0x90,0xF0, // 8
      0xF0,0x90,0xF0,0x10,0xF0, // 9
      0xF0,0x90,0xF0,0x90,0x90, // A
      0xE0,0x90,0xE0,0x90,0xE0, // B
      0xF0,0x80,0x80,0x80,0xF0, // C
      0xE0,0x90,0xE0,0x90,0xE0, // D
      0xF0,0x80,0xF0,0x80,0xF0, // E
      0xF0,0x80,0xF0,0x80,0x80  // F
    ];
    for (let i = 0; i < fontset.length; i++) {
      this.memory[0x50 + i] = fontset[i];
    }

    this.drawFlag = true;
  }

  loadRom(buffer) {
    this.reset();
    const rom = new Uint8Array(buffer);
    for (let i = 0; i < rom.length && 0x200 + i < this.memory.length; i++) {
      this.memory[0x200 + i] = rom[i];
    }
  }

  setKey(keyIndex, pressed) {
    this.keys[keyIndex] = pressed;
    if (this.waitingForKey && pressed) {
      this.V[this.waitingRegister] = keyIndex;
      this.waitingForKey = false;
    }
  }

  serialize() {
    return {
      memory: Array.from(this.memory),
      V: Array.from(this.V),
      I: this.I,
      pc: this.pc,
      stack: Array.from(this.stack),
      sp: this.sp,
      delayTimer: this.delayTimer,
      soundTimer: this.soundTimer,
      display: Array.from(this.display),
      waitingForKey: this.waitingForKey,
      waitingRegister: this.waitingRegister
    };
  }

  deserialize(state) {
    this.memory.set(state.memory);
    this.V.set(state.V);
    this.I = state.I;
    this.pc = state.pc;
    this.stack.set(state.stack);
    this.sp = state.sp;
    this.delayTimer = state.delayTimer;
    this.soundTimer = state.soundTimer;
    this.display.set(state.display);
    this.waitingForKey = state.waitingForKey;
    this.waitingRegister = state.waitingRegister;
    this.drawFlag = true;
  }

  cycle() {
    if (this.paused || this.waitingForKey) return;

    const opcode = (this.memory[this.pc] << 8) | this.memory[this.pc + 1];
    const x = (opcode & 0x0F00) >> 8;
    const y = (opcode & 0x00F0) >> 4;
    const n = opcode & 0x000F;
    const nn = opcode & 0x00FF;
    const nnn = opcode & 0x0FFF;

    this.pc += 2;

    switch (opcode & 0xF000) {
      case 0x0000:
        switch (opcode) {
          case 0x00E0:
            this.display.fill(0);
            this.drawFlag = true;
            break;
          case 0x00EE:
            this.sp--;
            this.pc = this.stack[this.sp];
            break;
        }
        break;

      case 0x1000: this.pc = nnn; break;
      case 0x2000: this.stack[this.sp++] = this.pc; this.pc = nnn; break;
      case 0x3000: if (this.V[x] === nn) this.pc += 2; break;
      case 0x4000: if (this.V[x] !== nn) this.pc += 2; break;
      case 0x5000:
        if ((opcode & 0x000F) === 0 && this.V[x] === this.V[y]) this.pc += 2;
        break;
      case 0x6000: this.V[x] = nn; break;
      case 0x7000: this.V[x] = (this.V[x] + nn) & 0xFF; break;

      case 0x8000:
        switch (opcode & 0x000F) {
          case 0x0: this.V[x] = this.V[y]; break;
          case 0x1: this.V[x] |= this.V[y]; break;
          case 0x2: this.V[x] &= this.V[y]; break;
          case 0x3: this.V[x] ^= this.V[y]; break;
          case 0x4: {
            const sum = this.V[x] + this.V[y];
            this.V[0xF] = sum > 0xFF ? 1 : 0;
            this.V[x] = sum & 0xFF;
            break;
          }
          case 0x5: {
            this.V[0xF] = this.V[x] > this.V[y] ? 1 : 0;
            this.V[x] = (this.V[x] - this.V[y]) & 0xFF;
            break;
          }
          case 0x6:
            this.V[0xF] = this.V[x] & 1;
            this.V[x] >>= 1;
            break;
          case 0x7: {
            this.V[0xF] = this.V[y] > this.V[x] ? 1 : 0;
            this.V[x] = (this.V[y] - this.V[x]) & 0xFF;
            break;
          }
          case 0xE:
            this.V[0xF] = (this.V[x] & 0x80) >> 7;
            this.V[x] = (this.V[x] << 1) & 0xFF;
            break;
        }
        break;

      case 0x9000:
        if ((opcode & 0x000F) === 0 && this.V[x] !== this.V[y]) this.pc += 2;
        break;

      case 0xA000: this.I = nnn; break;
      case 0xB000: this.pc = nnn + this.V[0]; break;
      case 0xC000:
        this.V[x] = (Math.floor(Math.random() * 0xFF) & nn);
        break;

      case 0xD000: {
        const xPos = this.V[x] % this.displayWidth;
        const yPos = this.V[y] % this.displayHeight;
        this.V[0xF] = 0;
        for (let row = 0; row < n; row++) {
          const spriteByte = this.memory[this.I + row];
          for (let col = 0; col < 8; col++) {
            if (spriteByte & (0x80 >> col)) {
              const xDraw = (xPos + col) % this.displayWidth;
              const yDraw = (yPos + row) % this.displayHeight;
              const idx = xDraw + yDraw * this.displayWidth;
              if (this.display[idx] === 1) this.V[0xF] = 1;
              this.display[idx] ^= 1;
            }
          }
        }
        this.drawFlag = true;
        break;
      }

      case 0xE000:
        switch (opcode & 0x00FF) {
          case 0x9E: if (this.keys[this.V[x]]) this.pc += 2; break;
          case 0xA1: if (!this.keys[this.V[x]]) this.pc += 2; break;
        }
        break;

      case 0xF000:
        switch (opcode & 0x00FF) {
          case 0x07: this.V[x] = this.delayTimer; break;
          case 0x0A: this.waitingForKey = true; this.waitingRegister = x; break;
          case 0x15: this.delayTimer = this.V[x]; break;
          case 0x18: this.soundTimer = this.V[x]; break;
          case 0x1E: this.I = (this.I + this.V[x]) & 0xFFFF; break;
          case 0x29: this.I = 0x50 + (this.V[x] & 0xF) * 5; break;
          case 0x33: {
            const val = this.V[x];
            this.memory[this.I]     = Math.floor(val / 100);
            this.memory[this.I + 1] = Math.floor((val % 100) / 10);
            this.memory[this.I + 2] = val % 10;
            break;
          }
          case 0x55:
            for (let i = 0; i <= x; i++) this.memory[this.I + i] = this.V[i];
            break;
          case 0x65:
            for (let i = 0; i <= x; i++) this.V[i] = this.memory[this.I + i];
            break;
        }
        break;
    }
  }
}
