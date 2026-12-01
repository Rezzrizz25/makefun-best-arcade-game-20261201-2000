// Keyboard AND mouse, both live at once: arrows or A/D to fly, the mouse to
// steer by pointing, Space or a click to dash. Edge-triggered actions (start,
// restart, pause, mute, dash) are queued and consumed once, so a held key
// never double-fires.
export function createInput(canvas) {
  const keys = new Set();
  const queue = [];
  let mouseX = null;
  let mouseActive = false;

  function push(action) {
    queue.push(action);
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key.toLowerCase() === 'enter') push('confirm');
    if (event.key.toLowerCase() === 'r') push('restart');
    if (event.key.toLowerCase() === 'p' || event.key === 'Escape') push('pause');
    if (event.key.toLowerCase() === 'm') push('mute');
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    keys.clear();
    mouseActive = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 960;
    mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 960;
    mouseActive = true;
    if (event.button === 0) push('confirm');
  });

  return {
    /** -1, 0 or 1 from the keys; null when the mouse is steering instead. */
    keyAxis() {
      const left = keys.has('arrowleft') || keys.has('a');
      const right = keys.has('arrowright') || keys.has('d');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    mouseX() {
      return mouseActive ? mouseX : null;
    },
    /** Take the next queued action, or null when the queue is empty. */
    takeAction() {
      return queue.shift() ?? null;
    },
    /** Space or click while playing means dash; consumed once per press. */
    dashQueued() {
      const index = queue.indexOf('confirm');
      if (index === -1) return false;
      queue.splice(index, 1);
      return true;
    },
  };
}
