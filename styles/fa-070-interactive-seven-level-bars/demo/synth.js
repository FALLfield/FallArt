'use strict';

// Each row is a 16-step phrase. Events are [sixteenth, MIDI pitch, accent].
const ToneEngine = (() => {
  const patterns = [
    [[0, 33, 1], [5, 33, .65], [8, 31, .94], [10, 31, .38], [14, 36, .74]],
    [[0, 40, .94], [3, 45, .72], [6, 43, 1], [9, 40, .8], [12, 36, .91], [15, 38, .47]],
    [[0, 57, 1], [2, 64, .58], [4, 60, .83], [7, 67, 1], [10, 64, .67], [12, 62, .82]],
    [[0, 76, 1], [5, 79, .75], [8, 72, .86], [14, 74, .48]],
    [[0, 50, 1], [7, 48, .82], [12, 45, .86]],
    [[0, 50, 1], [3, 52, .32], [6, 55, .8], [8, 50, .95], [11, 52, .48], [13, 57, .6]],
    [[0, 91, .86], [2, 96, .48], [4, 91, .78], [5, 98, .27], [7, 96, .57],
      [8, 94, .86], [10, 99, .42], [12, 91, 1], [14, 95, .6], [15, 97, .3]]
  ];
  const edges = [25, 105, 245, 520, 1100, 2400, 5400, 17500];
  const stepDuration = .15;

  return class ToneEngine {
    static get names() {
      return ['Deep kick', 'Rubber bass', 'Wood keys', 'Glass bell',
        'Soft chords', 'Paper clap', 'Brushed hat'];
    }

    constructor() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Audio();
      const ctx = this.ctx;
      this.mix = ctx.createDynamicsCompressor();
      this.mix.threshold.value = -11;
      this.mix.knee.value = 6;
      this.mix.ratio.value = 4;
      this.mix.attack.value = .004;
      this.mix.release.value = .12;

      // Both windows see precisely the mix sent to the speakers. The long
      // window separates low notes, the short one catches high transients.
      this.low = this.analyser(4096);
      this.high = this.analyser(1024);
      this.mix.connect(this.low.node);
      this.low.node.connect(this.high.node);
      this.high.node.connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      let seed = 17613;
      for (let n = 0; n < samples.length; n++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[n] = seed / 2147483648 - 1;
      }
    }

    analyser(size) {
      const node = this.ctx.createAnalyser();
      node.fftSize = size;
      node.smoothingTimeConstant = 0;
      return {
        node, data: new Float32Array(node.frequencyBinCount),
        hz: this.ctx.sampleRate / size
      };
    }

    spectrum() {
      this.low.node.getFloatFrequencyData(this.low.data);
      this.high.node.getFloatFrequencyData(this.high.data);
      return ToneEngine.names.map((_, i) => {
        const {data, hz} = i < 3 ? this.low : this.high;
        const end = Math.min(data.length, Math.ceil(edges[i + 1] / hz));
        let power = 0;
        for (let bin = Math.ceil(edges[i] / hz); bin < end; bin++) {
          power += 10 ** (data[bin] / 10);
        }
        const db = 10 * Math.log10(power + 1e-12);
        return Math.max(0, Math.min(1, (db + 72 + i * .7) / 53)) ** 1.55;
      });
    }

    start(index) {
      const ready = this.ctx.resume();
      this.choose(index);
      return ready;
    }

    release() {
      clearInterval(this.clock);
      const bus = this.bus;
      if (!bus) return;
      bus.gain.setTargetAtTime(0, this.ctx.currentTime, .008);
      setTimeout(() => bus.disconnect(), 80);
      this.bus = null;
    }

    stop() {
      this.release();
      setTimeout(() => {
        if (!this.bus && this.ctx.state === 'running') this.ctx.suspend();
      }, 100);
    }

    choose(index) {
      this.release();
      this.bus = this.ctx.createGain();
      this.bus.connect(this.mix);
      const pattern = patterns[index];
      let origin = this.ctx.currentTime + .012;
      let event = 0;
      const schedule = () => {
        const now = this.ctx.currentTime;
        if (origin + stepDuration * 16 < now - .2) {
          origin = now + .012;
          event = 0;
        }
        while (origin + pattern[event][0] * stepDuration < now + .12) {
          const [step, pitch, accent] = pattern[event];
          const time = origin + stepDuration * step;
          if (time > now - .015) this.strike(index, pitch, accent, time);
          if (++event === pattern.length) {
            origin += stepDuration * 16;
            event = 0;
          }
        }
      };
      schedule();
      this.clock = setInterval(schedule, 30);
    }

    strike(index, pitch, accent, at) {
      const ctx = this.ctx, output = this.bus;
      const f = 440 * 2 ** ((pitch - 69) / 12);
      function shape(node, gain, attack, decay, t, destination) {
        const envelope = ctx.createGain();
        const level = gain * accent;
        envelope.gain.setValueAtTime(0, t);
        envelope.gain.linearRampToValueAtTime(level, t + attack);
        envelope.gain.exponentialRampToValueAtTime(level * .0005, t + attack + decay);
        node.connect(envelope);
        envelope.connect(destination);
      }
      function tone(type, hz, gain, decay, attack = .003, bend = 1, glide = .05,
                    offset = 0, destination = output) {
        const osc = ctx.createOscillator();
        const t = at + offset;
        osc.type = type;
        osc.frequency.setValueAtTime(hz * bend, t);
        if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(hz, t + glide);
        shape(osc, gain, attack, decay, t, destination);
        osc.start(t);
        osc.stop(t + attack + decay + .01);
      }
      const hiss = (type, hz, q, gain, decay, offset = 0) => {
        const source = ctx.createBufferSource();
        const filter = ctx.createBiquadFilter();
        source.buffer = this.noise;
        filter.type = type;
        filter.frequency.value = hz;
        filter.Q.value = q;
        source.connect(filter);
        const t = at + offset;
        shape(filter, gain, .002, decay, t, output);
        source.start(t, (t * .41) % .36);
        source.stop(t + decay + .01);
      };

      switch (index) {
        case 0:
          tone('sine', f, .52, .73, .002, 3.8, .068);
          tone('sine', f * 2, .13, .33, .002, 2.3, .047);
          hiss('lowpass', 1900, .7, .2, .05);
          break;
        case 1: {
          const sweep = ctx.createBiquadFilter();
          sweep.type = 'lowpass';
          sweep.Q.value = 4;
          sweep.frequency.setValueAtTime(2300, at);
          sweep.frequency.exponentialRampToValueAtTime(f * 2.3, at + .19);
          sweep.connect(output);
          tone('sawtooth', f, .17, .54, .008, 1.21, .05, 0, sweep);
          tone('sine', f, .22, .72, .013);
          break;
        }
        case 2:
          tone('sine', f, .34, .74);
          tone('sine', f * 3.96, .14, .26, .001);
          tone('sine', f * 8.37, .055, .135, .001);
          hiss('bandpass', 1130, 1.4, .27, .085);
          break;
        case 3:
          tone('sine', f, .17, 2.4, .006);
          tone('sine', f * 1.004, .08, 1.65, .009);
          tone('sine', f * 2.73, .063, .87);
          tone('sine', f * 5.42, .032, .52);
          tone('sine', f * 8.17, .013, .22);
          hiss('bandpass', 3900, 2.4, .084, .068);
          break;
        case 4:
          [1, 1.5, 2.24, 3].forEach((ratio, i) => {
            tone('triangle', f * ratio, .125 - i * .014, 2.34, .068, .991, .15, i * .038);
            tone('sine', f * ratio * 1.006, .053, 1.9, .09, 1, .05, i * .038);
          });
          break;
        case 5:
          for (const offset of [0, .017, .032]) {
            hiss('bandpass', 1520, .76, .38, .074, offset);
          }
          hiss('bandpass', 2480, 1.32, .3, .38, .046);
          tone('triangle', f * 1.6, .16, .23, .002, 1.6, .056);
          break;
        case 6:
          hiss('highpass', 6100, .45, .155, accent > .8 ? .48 : .14);
          hiss('bandpass', 8200, 2.6, .13, .21, .025);
          tone('square', f * 2.97, .017, .103, .002);
          tone('sine', f * 1.49, .021, .097);
          break;
      }
    }
  };
})();
