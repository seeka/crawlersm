// src/crawlController.js
let state = { running: false, paused: false, stopped: false };

function start() {
  state.running = true;
  state.paused = false;
  state.stopped = false;
}
function pause() {
  state.paused = true;
}
function resume() {
  state.paused = false;
}
function stop() {
  state.running = false;
  state.stopped = true;
}
function isPaused() {
  return state.paused;
}
function isStopped() {
  return state.stopped;
}

async function waitIfPaused() {
  while (state.paused && !state.stopped) {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

module.exports = { start, pause, resume, stop, isPaused, isStopped, waitIfPaused };
