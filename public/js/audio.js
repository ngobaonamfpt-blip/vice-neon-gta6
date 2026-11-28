// Zero-Asset Web Audio API Procedural Sound Engine
window.ViceAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let initialized = false;

  // Continuous nodes (Engine, Drift Screech, Police Siren)
  let engineOsc = null;
  let engineGain = null;
  let driftNode = null;
  let driftGain = null;
  let sirenOsc = null;
  let sirenGain = null;
  let noiseBuffer = null;

  function createNoiseBuffer(audioCtx) {
    const bufferSize = audioCtx.sampleRate * 1.5;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function unlock() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.38;
    masterGain.connect(ctx.destination);

    noiseBuffer = createNoiseBuffer(ctx);

    // 1. Động cơ xe (Sawtooth qua Lowpass filter)
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 55;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 260;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(masterGain);
    engineOsc.start();

    // 2. Tiếng rít lốp Drift (Filtered Noise)
    driftNode = ctx.createBufferSource();
    driftNode.buffer = noiseBuffer;
    driftNode.loop = true;
    const driftFilter = ctx.createBiquadFilter();
    driftFilter.type = 'bandpass';
    driftFilter.frequency.value = 1450;
    driftFilter.Q.value = 4.5;
    driftGain = ctx.createGain();
    driftGain.gain.value = 0;
    driftNode.connect(driftFilter);
    driftFilter.connect(driftGain);
    driftGain.connect(masterGain);
    driftNode.start();

    // 3. Còi hú cảnh sát (Triangle wave biến thiên tần số)
    sirenOsc = ctx.createOscillator();
    sirenOsc.type = 'triangle';
    sirenOsc.frequency.value = 620;
    sirenGain = ctx.createGain();
    sirenGain.gain.value = 0;
    sirenOsc.connect(sirenGain);
    sirenGain.connect(masterGain);
    sirenOsc.start();

    initialized = true;
  }

  function setMuted(isMuted) {
    muted = isMuted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.38, ctx.currentTime, 0.03);
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function isMuted() {
    return muted;
  }

  // Tiếng súng theo từng loại vũ khí (1: Pistol, 2: SMG, 3: Shotgun, 'cop': Súng cảnh sát)
  function playGunshot(weaponId) {
    if (!initialized || muted || !ctx) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (weaponId === 3) {
      // Miami Shotgun: nổ trầm dày
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + 0.24);
      gain.gain.setValueAtTime(0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.26);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now);
      src.stop(now + 0.28);

      // Sub punch
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
      og.gain.setValueAtTime(0.55, now);
      og.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.connect(og);
      og.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.21);
    } else if (weaponId === 2) {
      // Neon SMG: gọn, sắc, nhanh
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.Q.value = 1.2;
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now);
      src.stop(now + 0.09);
    } else {
      // Pistol / Cop Pistol
      const isCop = weaponId === 'cop';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isCop ? 1400 : 2100, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.14);
      gain.gain.setValueAtTime(isCop ? 0.22 : 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now);
      src.stop(now + 0.16);
    }
  }

  function playExplosion() {
    if (!initialized || muted || !ctx) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(65, now + 0.75);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.85, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
    src.stop(now + 0.85);

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.55);
    sg.gain.setValueAtTime(0.7, now);
    sg.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
    sub.connect(sg);
    sg.connect(masterGain);
    sub.start(now);
    sub.stop(now + 0.62);
  }

  function playTone(freq, duration, type = 'sine', vol = 0.25, delay = 0) {
    if (!initialized || muted || !ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCash() {
    playTone(880, 0.09, 'triangle', 0.22, 0);
    playTone(1318, 0.14, 'triangle', 0.24, 0.07);
  }

  function playMissionStart() {
    playTone(440, 0.12, 'sawtooth', 0.18, 0);
    playTone(554, 0.12, 'sawtooth', 0.18, 0.1);
    playTone(659, 0.22, 'sawtooth', 0.22, 0.2);
  }

  function playMissionComplete() {
    playTone(523, 0.12, 'triangle', 0.24, 0);
    playTone(659, 0.12, 'triangle', 0.24, 0.1);
    playTone(784, 0.12, 'triangle', 0.24, 0.2);
    playTone(1046, 0.35, 'triangle', 0.28, 0.3);
  }

  function playFail() {
    playTone(300, 0.2, 'sawtooth', 0.2, 0);
    playTone(210, 0.35, 'sawtooth', 0.22, 0.18);
  }

  function playImpact(intensity = 0.5) {
    if (!initialized || muted || !ctx) return;
    const v = Math.min(0.45, Math.max(0.08, intensity * 0.4));
    playTone(110, 0.12, 'triangle', v, 0);
  }

  // Cập nhật liên tục tiếng động cơ, tiếng drift và còi cảnh sát mỗi frame
  function updateLoops(timeSec, drivingSpeed, isDrifting, policeProximity) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;

    // Động cơ
    if (drivingSpeed !== null) {
      const targetFreq = 52 + Math.min(180, drivingSpeed * 0.34);
      const targetVol = 0.09 + Math.min(0.14, drivingSpeed * 0.00025);
      engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
      engineGain.gain.setTargetAtTime(targetVol, now, 0.06);
    } else {
      engineGain.gain.setTargetAtTime(0, now, 0.08);
    }

    // Drift screech
    driftGain.gain.setTargetAtTime(isDrifting ? 0.14 : 0, now, 0.04);

    // Còi cảnh sát (policeProximity: 0..1)
    if (policeProximity > 0.02) {
      const wail = 620 + Math.sin(timeSec * 6.5) * 240;
      sirenOsc.frequency.setTargetAtTime(wail, now, 0.03);
      sirenGain.gain.setTargetAtTime(policeProximity * 0.16, now, 0.06);
    } else {
      sirenGain.gain.setTargetAtTime(0, now, 0.1);
    }
  }

  return {
    unlock,
    toggleMute,
    setMuted,
    isMuted,
    playGunshot,
    playExplosion,
    playCash,
    playMissionStart,
    playMissionComplete,
    playFail,
    playImpact,
    updateLoops
  };
})();
