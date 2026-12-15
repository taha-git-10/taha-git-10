// 5x7 pixel font. '/' separates rows.
const G = {
  A: '.XXX./X...X/X...X/XXXXX/X...X/X...X/X...X', B: 'XXXX./X...X/X...X/XXXX./X...X/X...X/XXXX.',
  C: '.XXX./X...X/X..../X..../X..../X...X/.XXX.', D: 'XXXX./X...X/X...X/X...X/X...X/X...X/XXXX.',
  E: 'XXXXX/X..../X..../XXXX./X..../X..../XXXXX', F: 'XXXXX/X..../X..../XXXX./X..../X..../X....',
  G: '.XXX./X...X/X..../X.XXX/X...X/X...X/.XXX.', H: 'X...X/X...X/X...X/XXXXX/X...X/X...X/X...X',
  I: 'XXXXX/..X../..X../..X../..X../..X../XXXXX', J: '..XXX/...X./...X./...X./...X./X..X./.XX..',
  K: 'X...X/X..X./X.X../XX.../X.X../X..X./X...X', L: 'X..../X..../X..../X..../X..../X..../XXXXX',
  M: 'X...X/XX.XX/X.X.X/X.X.X/X...X/X...X/X...X', N: 'X...X/XX..X/X.X.X/X..XX/X...X/X...X/X...X',
  O: '.XXX./X...X/X...X/X...X/X...X/X...X/.XXX.', P: 'XXXX./X...X/X...X/XXXX./X..../X..../X....',
  Q: '.XXX./X...X/X...X/X...X/X.X.X/X..X./.XX.X', R: 'XXXX./X...X/X...X/XXXX./X.X../X..X./X...X',
  S: '.XXXX/X..../X..../.XXX./....X/....X/XXXX.', T: 'XXXXX/..X../..X../..X../..X../..X../..X..',
  U: 'X...X/X...X/X...X/X...X/X...X/X...X/.XXX.', V: 'X...X/X...X/X...X/X...X/X...X/.X.X./..X..',
  W: 'X...X/X...X/X...X/X.X.X/X.X.X/XX.XX/X...X', X: 'X...X/X...X/.X.X./..X../.X.X./X...X/X...X',
  Y: 'X...X/X...X/.X.X./..X../..X../..X../..X..', Z: 'XXXXX/....X/...X./..X../.X.../X..../XXXXX',
  0: '.XXX./X...X/X..XX/X.X.X/XX..X/X...X/.XXX.', 1: '..X../.XX../..X../..X../..X../..X../.XXX.',
  2: '.XXX./X...X/....X/...X./..X../.X.../XXXXX', 3: 'XXXX./....X/....X/.XXX./....X/....X/XXXX.',
  4: '...X./..XX./.X.X./X..X./XXXXX/...X./...X.', 5: 'XXXXX/X..../XXXX./....X/....X/X...X/.XXX.',
  6: '.XXX./X..../X..../XXXX./X...X/X...X/.XXX.', 7: 'XXXXX/....X/...X./..X../.X.../.X.../.X...',
  8: '.XXX./X...X/X...X/.XXX./X...X/X...X/.XXX.', 9: '.XXX./X...X/X...X/.XXXX/....X/....X/.XXX.',
  '-': '...../...../...../XXXXX/...../...../.....', '.': '...../...../...../...../...../...../..X..',
  '_': '...../...../...../...../...../...../XXXXX', ' ': '...../...../...../...../...../...../.....'
};

/** Cells ([col,row]) that are lit for a word, with 1 empty column between letters. */
export function glyphCells(word) {
  const cells = [];
  let x = 0;
  for (const ch of word.toUpperCase()) {
    const g = G[ch] || G[' '];
    g.split('/').forEach((row, r) => [...row].forEach((v, c) => { if (v === 'X') cells.push([x + c, r]); }));
    x += 6;
  }
  return { w: Math.max(0, x - 1), h: 7, cells };
}
