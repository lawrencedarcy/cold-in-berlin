const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const source = readFileSync(`${__dirname}/hero-video.js`, "utf8");

function setup(reduced = false) {
  const classes = new Set();
  const heroClasses = new Set();
  classes.remove = (...names) => names.forEach((name) => classes.delete(name));
  heroClasses.remove = (...names) => names.forEach((name) => heroClasses.delete(name));
  const listeners = {};
  const timers = new Map();
  let now = 0;
  let nextTimer = 0;
  const scripts = [];
  const messages = [];
  const toggle = { hidden: true, addEventListener: (name, fn) => { listeners[name] = fn; } };
  const hero = { classList: heroClasses };
  const document = {
    documentElement: { classList: classes },
    querySelector: (selector) => ({
      ".video-hero": hero,
      "#hero-video-player": {},
      ".hero-video-toggle": toggle,
    })[selector],
    addEventListener: (name, fn) => { listeners[name] = fn; },
    createElement: () => ({
      addEventListener: (name, fn) => { listeners.apiError = fn; },
    }),
    head: { append: (script) => { scripts.push(script); } },
  };
  const motion = {
    matches: reduced,
    addEventListener: (name, fn) => { listeners.motion = fn; },
  };
  let events;
  const player = {
    destroyed: false,
    plays: 0,
    pauses: 0,
    getIframe: () => ({}),
    mute() {},
    playVideo() { this.plays++; },
    pauseVideo() { this.pauses++; },
    destroy() { this.destroyed = true; },
  };
  const window = {
    location: { origin: "https://coldinberlin.com" },
    matchMedia: () => motion,
    requestAnimationFrame: (fn) => fn(),
    setTimeout: (fn, delay) => {
      const id = ++nextTimer;
      timers.set(id, { fn, at: now + delay });
      return id;
    },
    clearTimeout: (id) => { timers.delete(id); },
  };
  runInNewContext(source, {
    document, window,
    console: { warn: (...args) => messages.push(args), error: (...args) => messages.push(args) },
    YT: {
      PlayerState: { PLAYING: 1 },
      Player: function (element, options) { events = options.events; return player; },
    },
  });
  return {
    classes, heroClasses, document, listeners, timers, scripts, messages, player, toggle,
    get events() { return events; },
    initialize() { listeners.DOMContentLoaded(); window.onYouTubeIframeAPIReady(); },
    advance(milliseconds) {
      const end = now + milliseconds;
      while (timers.size) {
        const [id, timer] = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
        if (timer.at > end) {
          break;
        }
        now = timer.at;
        timers.delete(id);
        timer.fn();
      }
      now = end;
    },
  };
}

test("early playback waits for the full four-second animation and retains pause controls", () => {
  const state = setup();
  assert.ok(state.classes.has("hero-loading"));
  state.initialize();
  state.events.onReady();
  assert.ok(state.classes.has("hero-loading"));
  state.events.onStateChange({ data: 3 });
  assert.ok(state.classes.has("hero-loading"));
  state.events.onStateChange({ data: 1 });
  assert.ok(state.classes.has("hero-loading"));
  state.advance(3999);
  assert.ok(state.classes.has("hero-loading"));
  state.advance(1);
  assert.ok(!state.classes.has("hero-loading"));
  assert.ok(state.heroClasses.has("video-playing"));
  assert.equal(state.timers.size, 0);
  assert.equal(state.toggle.hidden, false);
  state.listeners.click();
  assert.equal(state.player.pauses, 1);
  state.listeners.click();
  assert.equal(state.player.plays, 2);
});

test("missing playback holds for three seconds after animation, then ignores late playback", () => {
  const state = setup();
  state.initialize();
  state.events.onReady();
  state.advance(4000);
  assert.ok(state.classes.has("hero-loading"));
  state.advance(2999);
  assert.ok(state.classes.has("hero-loading"));
  state.advance(1);
  state.events.onReady();
  state.events.onStateChange({ data: 1 });
  assert.ok(state.player.destroyed);
  assert.equal(state.player.plays, 1);
  assert.ok(!state.classes.has("hero-loading"));
  assert.ok(!state.heroClasses.has("video-playing"));
  assert.equal(state.messages.length, 1);
});

test("a startup timeout before DOM readiness does not subsequently load YouTube", () => {
  const state = setup();
  state.advance(7000);
  state.listeners.DOMContentLoaded();
  assert.equal(state.scripts.length, 0);
  assert.ok(!state.classes.has("hero-loading"));
});

test("API errors, playback errors and blocked autoplay preserve the four-plus-three-second sequence", () => {
  for (const failure of ["apiError", "onError", "onAutoplayBlocked"]) {
    const state = setup();
    state.initialize();
    if (failure === "apiError") {
      state.listeners.apiError();
    } else {
      state.events[failure]({ data: 153 });
    }
    state.advance(6999);
    assert.ok(state.classes.has("hero-loading"), failure);
    assert.ok(state.player.destroyed);
    assert.equal(state.messages.length, 1);
    state.advance(1);
    assert.ok(!state.classes.has("hero-loading"), failure);
    assert.equal(state.timers.size, 0);
  }
});

test("playback during the three-second hold reveals immediately without extending the deadline", () => {
  const state = setup();
  state.initialize();
  state.advance(4000);
  assert.equal(state.timers.size, 1);
  state.advance(1500);
  assert.ok(state.classes.has("hero-loading"));
  state.events.onStateChange({ data: 1 });
  assert.ok(!state.classes.has("hero-loading"));
  assert.ok(!state.classes.has("hero-loading-started"));
  state.events.onStateChange({ data: 1 });
  assert.equal(state.timers.size, 0);
});

test("buffering at the four-second mark waits for playback to resume", () => {
  const state = setup();
  state.initialize();
  state.events.onStateChange({ data: 1 });
  state.advance(2000);
  state.events.onStateChange({ data: 3 });
  state.advance(2000);
  assert.ok(state.classes.has("hero-loading"));
  state.advance(1000);
  state.events.onStateChange({ data: 1 });
  assert.ok(!state.classes.has("hero-loading"));
  assert.equal(state.timers.size, 0);
});

test("reduced motion bypasses loading and enabling it during loading cancels playback", () => {
  const reduced = setup(true);
  assert.equal(reduced.classes.size, 0);
  assert.equal(reduced.timers.size, 0);
  assert.equal(reduced.scripts.length, 0);
  const state = setup();
  state.initialize();
  state.listeners.motion({ matches: true });
  state.events.onStateChange({ data: 1 });
  assert.ok(!state.classes.has("hero-loading"));
  assert.ok(!state.heroClasses.has("video-playing"));
  assert.ok(state.player.destroyed);
});
