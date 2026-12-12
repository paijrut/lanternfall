// Input: the page's pointer and keys, translated from the window's own pixels into the board's fixed
// 1280x720 logical space, then handed to whichever scene is up.

/** Wire a canvas to a game, returning a function that unhooks every listener again. */
export function bindInput(canvas, game) {
  const toBoard = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  const move = (event) => {
    const point = toBoard(event);
    game.pointer = point;
    game.current?.onPointer?.(point.x, point.y);
  };
  const down = (event) => {
    game.audio?.wake();
    const point = toBoard(event);
    game.pointer = point;
    game.current?.onPointer?.(point.x, point.y);
    game.current?.onClick?.(point.x, point.y);
    event.preventDefault();
  };
  const key = (event) => {
    game.audio?.wake();
    game.current?.onKey?.(event.key.toLowerCase());
  };
  const context = (event) => event.preventDefault();

  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('contextmenu', context);
  window.addEventListener('keydown', key);

  return () => {
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('contextmenu', context);
    window.removeEventListener('keydown', key);
  };
}
