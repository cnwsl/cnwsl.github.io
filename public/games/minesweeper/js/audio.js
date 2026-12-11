(function (global) {
  'use strict';

  var DEFAULT_MUSIC_VOL = 0.35;
  var DEFAULT_SFX_VOL = 0.7;

  function createAudio() {
    var ctx = null;

    // 音量与开关
    var musicOn = true;
    var sfxOn = true;
    var musicVolume = DEFAULT_MUSIC_VOL;
    var sfxVolume = DEFAULT_SFX_VOL;

    // BGM 状态
    var bgmNodes = null; // { masterGain, oscs:[], lfos:[], timers }
    var bgmPlaying = false;
    var bgmScheduledStopTime = 0;

    function ensureCtx() {
      if (!ctx) {
        try {
          var AC = global.AudioContext || global.webkitAudioContext;
          if (AC) ctx = new AC();
        } catch (e) {
          ctx = null;
        }
      }
      if (ctx && ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) {}
      }
      return ctx;
    }

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    // ========== 通用 SFX beep（走 sfx 音量通道） ==========
    function beepSfx(opts) {
      if (!sfxOn || sfxVolume <= 0) return;
      var audioCtx = ensureCtx();
      if (!audioCtx) return;
      var freq = opts.freq || 440;
      var duration = opts.duration || 0.08;
      var type = opts.type || 'sine';
      var volBase = opts.volume != null ? opts.volume : 0.2;
      var delay = opts.delay || 0;
      var start = audioCtx.currentTime + delay;
      var vol = clamp(volBase * sfxVolume, 0, 1);
      try {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        if (opts.freqEnd) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), start + duration);
        }
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(vol, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + duration + 0.03);
      } catch (e) {}
    }

    // 短噪声，用于失败撞击感
    function noiseSfx(opts) {
      if (!sfxOn || sfxVolume <= 0) return;
      var audioCtx = ensureCtx();
      if (!audioCtx) return;
      var duration = opts.duration || 0.2;
      var volBase = opts.volume != null ? opts.volume : 0.3;
      var start = audioCtx.currentTime + (opts.delay || 0);
      var vol = clamp(volBase * sfxVolume, 0, 1);
      try {
        var bufSize = Math.floor(audioCtx.sampleRate * duration);
        var buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
        }
        var src = audioCtx.createBufferSource();
        src.buffer = buffer;
        var filter = audioCtx.createBiquadFilter();
        filter.type = opts.filterType || 'lowpass';
        filter.frequency.value = opts.cutoff || 800;
        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(vol, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        src.start(start);
        src.stop(start + duration + 0.02);
      } catch (e) {}
    }

    // ========== 细分音效 ==========
    function playClick() {
      // 翻开：温暖的短三角波
      beepSfx({ freq: 680, freqEnd: 520, type: 'triangle', duration: 0.07, volume: 0.22 });
    }
    function playFlag() {
      // 插旗：方波上升 + 小叮
      beepSfx({ freq: 540, freqEnd: 880, type: 'square', duration: 0.08, volume: 0.14 });
      beepSfx({ freq: 1320, type: 'sine', duration: 0.06, volume: 0.1, delay: 0.04 });
    }
    function playQuestion() {
      // 问号：双音上扬
      beepSfx({ freq: 620, type: 'triangle', duration: 0.07, volume: 0.18 });
      beepSfx({ freq: 930, type: 'triangle', duration: 0.08, volume: 0.18, delay: 0.07 });
    }
    function playClearMark() {
      // 清除标记：轻柔下行
      beepSfx({ freq: 520, freqEnd: 300, type: 'sine', duration: 0.09, volume: 0.16 });
    }
    function playChord() {
      // Chord：三连琶音 + 小噪声点缀（模拟快速翻开）
      beepSfx({ freq: 784, type: 'triangle', duration: 0.05, volume: 0.18 });
      beepSfx({ freq: 988, type: 'triangle', duration: 0.05, volume: 0.18, delay: 0.04 });
      beepSfx({ freq: 1175, type: 'triangle', duration: 0.07, volume: 0.18, delay: 0.08 });
    }
    function playLose() {
      beepSfx({ freq: 330, freqEnd: 110, type: 'sawtooth', duration: 0.35, volume: 0.28 });
      beepSfx({ freq: 220, freqEnd: 70, type: 'sawtooth', duration: 0.45, volume: 0.22, delay: 0.1 });
      noiseSfx({ duration: 0.3, volume: 0.22, cutoff: 500, delay: 0.05, filterType: 'lowpass' });
    }
    function playWin() {
      // C 大调分解 + 高八度结尾，更欢快
      var melody = [
        { f: 523, d: 0.14, v: 0.22 },
        { f: 659, d: 0.14, v: 0.22 },
        { f: 784, d: 0.14, v: 0.22 },
        { f: 1046, d: 0.18, v: 0.24 },
        { f: 1318, d: 0.28, v: 0.26 }
      ];
      var t = 0;
      for (var i = 0; i < melody.length; i++) {
        var n = melody[i];
        beepSfx({ freq: n.f, type: 'triangle', duration: n.d, volume: n.v, delay: t });
        // 叠加低八度做和声
        beepSfx({ freq: n.f / 2, type: 'sine', duration: n.d, volume: n.v * 0.45, delay: t });
        t += n.d * 0.78;
      }
    }

    // ========== 马里奥 8-bit Overworld 主题曲（第一关地上风） ==========
    function stopBgm() {
      if (!bgmNodes) return;
      try {
        var now = ctx.currentTime;
        var release = 0.25;
        bgmNodes.masterGain.gain.cancelScheduledValues(now);
        bgmNodes.masterGain.gain.setValueAtTime(bgmNodes.masterGain.gain.value, now);
        bgmNodes.masterGain.gain.linearRampToValueAtTime(0, now + release);
        bgmScheduledStopTime = now + release + 0.08;
        if (bgmNodes.loopTimer) { clearTimeout(bgmNodes.loopTimer); bgmNodes.loopTimer = null; }
        for (var i = 0; i < bgmNodes.oscs.length; i++) {
          try { bgmNodes.oscs[i].stop(now + release + 0.08); } catch (e) {}
        }
      } catch (e) {}
      bgmPlaying = false;
    }

    function startBgm() {
      var audioCtx = ensureCtx();
      if (!audioCtx) return;
      if (bgmPlaying) return;
      if (!musicOn || musicVolume <= 0) return;

      var now = audioCtx.currentTime;
      var startAt = Math.max(now, bgmScheduledStopTime);

      try {
        // ===== 马里奥节奏：BPM≈98，16分步长 ≈0.153s =====
        var BPM = 98;
        var beat = 60 / BPM;                  // 4分 ≈ 0.6122s
        var step = beat / 4;                  // 16分 ≈ 0.1531s
        var bar = beat * 4;                   // 小节 ≈ 2.449s
        var barsPerLoop = 4;
        var stepsPerBar = 16;
        var totalSteps = barsPerLoop * stepsPerBar; // 64
        var totalLoop = step * totalSteps;    // ≈ 9.796s

        var master = audioCtx.createGain();
        master.gain.setValueAtTime(0, startAt);
        master.gain.linearRampToValueAtTime(clamp(musicVolume, 0, 1), startAt + 0.35);
        // 8-bit 脆一点但不刺耳：5.5k 低通
        var lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 5500;
        lp.Q.value = 0.5;
        master.connect(lp);
        lp.connect(audioCtx.destination);

        // ===== 马里奥 Overworld 简化主旋律 (16 分步, square，高辨识度开头 4 小节)
        // 0 = 休止
        var melSteps = [
          // Bar 1 (C)
          659.25, 659.25, 0, 659.25,   0, 523.25, 659.25, 0,   783.99, 0, 0, 0,   392.00, 0, 0, 0,
          // Bar 2 (C)
          523.25, 0, 0, 392.00,   0, 0, 329.63, 0,   0, 440.00, 0, 493.88,   0, 466.16, 440.00, 0,
          // Bar 3 (F)
          392.00, 659.25, 783.99, 880.00,   0, 698.46, 783.99, 0,   0, 659.25, 0, 587.33,   0, 523.25, 0, 0,
          // Bar 4 (G → C)
          440.00, 0, 493.88, 0,   523.25, 0, 0, 659.25,   783.99, 0, 698.46, 587.33,   523.25, 0, 0, 0
        ];

        // ===== 8-bit bass line (triangle，每 16 分 步，经典跳跃低音)
        var bassSteps = [
          // Bar 1 (C)
          130.81, 0, 0, 196.00,  0, 0, 130.81, 0,   196.00, 0, 0, 130.81,  0, 0, 329.63, 0,
          // Bar 2 (C)
          130.81, 0, 0, 196.00,  0, 0, 220.00, 0,   261.63, 0, 0, 196.00,  0, 0, 130.81, 0,
          // Bar 3 (F)
          87.31, 0, 0, 130.81,   0, 0, 87.31, 0,    174.61, 0, 0, 130.81,  0, 0, 220.00, 0,
          // Bar 4 (G)
          98.00, 0, 0, 146.83,   0, 0, 98.00, 0,    196.00, 0, 0, 146.83,  0, 0, 246.94, 0
        ];

        function mv() { return clamp(musicVolume, 0, 1); }

        // ---- 主旋律：square 方波 8-bit 主音 ----
        function scheduleMelody(loopStartedAt) {
          if (!bgmPlaying || !musicOn) return;
          var ac = ensureCtx();
          if (!ac) return;
          var baseVol = 0.09 * mv();
          for (var i = 0; i < melSteps.length; i++) {
            var f = melSteps[i];
            if (f === 0) continue;
            var tt = loopStartedAt + i * step;
            if (tt < ac.currentTime + 0.04) continue;
            try {
              var mo = ac.createOscillator();
              var mg = ac.createGain();
              mo.type = 'square';
              mo.frequency.value = f;
              // 小节开头强重音
              var accent = (i % 16 === 0) ? 1.3 : 1.0;
              // 16分短促释放，模拟 NES 方波 envelope
              mg.gain.setValueAtTime(0, tt);
              mg.gain.linearRampToValueAtTime(baseVol * accent, tt + 0.004);
              mg.gain.linearRampToValueAtTime(baseVol * accent * 0.7, tt + step * 0.5);
              mg.gain.exponentialRampToValueAtTime(0.0001, tt + step * 0.96);
              mo.connect(mg);
              mg.connect(lp);
              mo.start(tt);
              mo.stop(tt + step + 0.01);
            } catch (e) {}
          }
        }

        // ---- Bass：triangle 三角波 8-bit 低音 ----
        function scheduleBass(loopStartedAt) {
          if (!bgmPlaying || !musicOn) return;
          var ac = ensureCtx();
          if (!ac) return;
          var baseVol = 0.16 * mv();
          for (var i = 0; i < bassSteps.length; i++) {
            var f = bassSteps[i];
            if (f === 0) continue;
            var tt = loopStartedAt + i * step;
            if (tt < ac.currentTime + 0.04) continue;
            try {
              var bo = ac.createOscillator();
              var bg = ac.createGain();
              bo.type = 'triangle';
              bo.frequency.value = f;
              bg.gain.setValueAtTime(0, tt);
              var accent = (i % 16 === 0) ? 1.15 : 1.0;
              bg.gain.linearRampToValueAtTime(baseVol * accent, tt + 0.006);
              bg.gain.exponentialRampToValueAtTime(0.0001, tt + step * 3 * 0.9);
              bo.connect(bg);
              bg.connect(lp);
              bo.start(tt);
              bo.stop(tt + step * 3 + 0.01);
            } catch (e) {}
          }
        }

        // ---- NES 风 8-bit 鼓点 ----
        function scheduleDrums(loopStartedAt) {
          if (!bgmPlaying || !musicOn) return;
          var ac = ensureCtx();
          if (!ac) return;
          var mV = mv();
          for (var i = 0; i < totalSteps; i++) {
            var t = loopStartedAt + i * step;
            if (t < ac.currentTime + 0.04) continue;
            var inBeat = i % 4;           // 拍内位置 0,1,2,3
            var beatIdx = (i / 4) | 0;    // 第几拍
            var barIdx = (i / 16) | 0;
            var isDownbeat = (inBeat === 0);
            var isSnare = (inBeat === 0 && (beatIdx === 1 || beatIdx === 3));
            var isHihat = (inBeat === 0 || inBeat === 2);

            // Kick：每拍 step 0（4 拍都 kick，NES 风）
            if (isDownbeat) {
              try {
                var ko = ac.createOscillator();
                var kg = ac.createGain();
                ko.type = 'square';
                ko.frequency.setValueAtTime(180, t);
                ko.frequency.exponentialRampToValueAtTime(62, t + 0.11);
                var kVol = (i % 16 === 0 ? 0.18 : 0.14) * mV;
                kg.gain.setValueAtTime(0, t);
                kg.gain.linearRampToValueAtTime(kVol, t + 0.004);
                kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
                ko.connect(kg);
                kg.connect(lp);
                ko.start(t);
                ko.stop(t + 0.13);
              } catch (e) {}
            }

            // Snare：2、4 拍（step 16 第 4/12）
            if (isSnare) {
              try {
                var sr2 = ac.sampleRate;
                var sDur = 0.11;
                var sb = ac.createBuffer(1, Math.floor(sr2 * sDur), sr2);
                var sd = sb.getChannelData(0);
                for (var si = 0; si < sd.length; si++) {
                  sd[si] = (Math.random() * 2 - 1) * (1 - si / sd.length);
                }
                var sn = ac.createBufferSource();
                sn.buffer = sb;
                var sbp = ac.createBiquadFilter();
                sbp.type = 'bandpass';
                sbp.frequency.value = 2200;
                sbp.Q.value = 1.0;
                var sg2 = ac.createGain();
                sg2.gain.setValueAtTime(0.15 * mV, t);
                sg2.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
                sn.connect(sbp);
                sbp.connect(sg2);
                sg2.connect(lp);
                sn.start(t);
                sn.stop(t + 0.11);
              } catch (e) {}
            }

            // Hi-hat：每 2 步（8 分）
            if (isHihat) {
              try {
                var hr = ac.sampleRate;
                var hDur = 0.028;
                var hb = ac.createBuffer(1, Math.floor(hr * hDur), hr);
                var hd = hb.getChannelData(0);
                for (var hi2 = 0; hi2 < hd.length; hi2++) {
                  hd[hi2] = (Math.random() * 2 - 1);
                }
                var ho2 = ac.createBufferSource();
                ho2.buffer = hb;
                var hhp = ac.createBiquadFilter();
                hhp.type = 'highpass';
                hhp.frequency.value = 7500;
                var hg2 = ac.createGain();
                var hVol = (i % 16 === 0 ? 0.04 : 0.03) * mV;
                hg2.gain.setValueAtTime(hVol, t);
                hg2.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
                ho2.connect(hhp);
                hhp.connect(hg2);
                hg2.connect(lp);
                ho2.start(t);
                ho2.stop(t + 0.03);
              } catch (e) {}
            }
          }
        }

        bgmNodes = {
          masterGain: master,
          oscs: [],
          lfo: null,
          loopTimer: null
        };

        // 启动调度循环：提前 0.25s 排满下一轮 4 小节
        var loopStart = startAt;
        function scheduleNextLoop() {
          if (!bgmPlaying) return;
          scheduleMelody(loopStart);
          scheduleBass(loopStart);
          scheduleDrums(loopStart);
          bgmNodes.loopTimer = setTimeout(function () {
            loopStart += totalLoop;
            scheduleNextLoop();
          }, totalLoop * 1000 - 260);
        }
        scheduleNextLoop();
        bgmPlaying = true;
      } catch (e) {
        bgmPlaying = false;
      }
    }

    function setMusicVolume(pct) {
      musicVolume = clamp(pct / 100, 0, 1);
      if (bgmNodes && bgmPlaying && ctx) {
        var now = ctx.currentTime;
        try {
          bgmNodes.masterGain.gain.cancelScheduledValues(now);
          bgmNodes.masterGain.gain.linearRampToValueAtTime(musicVolume, now + 0.2);
        } catch (e) {}
      }
      // 如果已经开启但没播放（比如之前音量为0），尝试启动
      if (musicOn && musicVolume > 0 && !bgmPlaying) {
        startBgm();
      }
    }
    function setSfxVolume(pct) {
      sfxVolume = clamp(pct / 100, 0, 1);
    }

    function toggleBgm() {
      musicOn = !musicOn;
      if (musicOn) {
        ensureCtx();
        startBgm();
      } else {
        stopBgm();
      }
      return musicOn;
    }
    function toggleSfx() {
      sfxOn = !sfxOn;
      return sfxOn;
    }
    function isBgmOn() { return musicOn; }
    function isSfxOn() { return sfxOn; }
    function getMusicVolume() { return Math.round(musicVolume * 100); }
    function getSfxVolume() { return Math.round(sfxVolume * 100); }

    // 兼容老接口（作为别名）
    function playReveal() { playClick(); }
    function playFlagOld() { playFlag(); }
    function toggleMute() {
      // 老接口：同时开关BGM+SFX，返回是否都静音
      var shouldMute = musicOn || sfxOn;
      if (shouldMute) {
        musicOn = false; sfxOn = false;
        stopBgm();
        return true;
      } else {
        musicOn = true; sfxOn = true;
        ensureCtx();
        startBgm();
        return false;
      }
    }
    function isMuted() { return !musicOn && !sfxOn; }

    function unlock() {
      var c = ensureCtx();
      if (c && musicOn && !bgmPlaying) startBgm();
      return c != null;
    }

    return {
      // 新细粒度接口
      playClick: playClick,
      playFlag: playFlag,
      playQuestion: playQuestion,
      playClearMark: playClearMark,
      playChord: playChord,
      playWin: playWin,
      playLose: playLose,
      // BGM 控制
      startBgm: startBgm,
      stopBgm: stopBgm,
      toggleBgm: toggleBgm,
      toggleSfx: toggleSfx,
      setMusicVolume: setMusicVolume,
      setSfxVolume: setSfxVolume,
      isBgmOn: isBgmOn,
      isSfxOn: isSfxOn,
      getMusicVolume: getMusicVolume,
      getSfxVolume: getSfxVolume,
      // 兼容老接口
      playReveal: playReveal,
      toggleMute: toggleMute,
      isMuted: isMuted,
      unlock: unlock
    };
  }

  global.MSAudio = {
    createAudio: createAudio
  };
})(typeof window !== 'undefined' ? window : this);
