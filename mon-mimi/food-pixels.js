/* Hand-drawn 20-pixel inventory sprites. The same artwork fits the basket and Mimi's perch. */
(function (scope) {
  'use strict';
  const ink = '#533548';
  const food = {
    fraise: {
      colors: {X:ink, g:'#426d59', m:'#6ca875', l:'#a9cd78', a:'#a64065', r:'#e26377', p:'#fa8b95', h:'#ffbec0', s:'#ffe5a0'},
      rows: [
        '....................',
        '.........XX.........',
        '........XmgX........',
        '....XXX.XgmX.XXX....',
        '...XlmmXmmgXXmlX....',
        '....XglmmlmllgX.....',
        '...XXgmmglmgmXX.....',
        '..XphrXggXggXraX....',
        '.XphhhpXXrXXrrraX...',
        '.XphpprrrprrpsraX...',
        '.XppsprrsrrsprraX...',
        '..XppprrrrrrrraX....',
        '..XrpsrrsrprsraX....',
        '...XrprrrrrrraX.....',
        '....XrrsrrsraX......',
        '.....XrrrrraX.......',
        '......XrsraX........',
        '.......XraX.........',
        '........XX..........',
        '....................'
      ]
    },
    poire: {
      colors: {X:ink, b:'#876043', k:'#5a754d', g:'#8cab63', l:'#c8d788', y:'#f3dfa0', f:'#ffeab1', h:'#fff5cc', s:'#a7734b'},
      rows: [
        '....................',
        '...........XX.......',
        '..........XbX.......',
        '........XXbX........',
        '.......XglX.........',
        '.......XlfhX........',
        '.......XlfhX........',
        '......XglfhhX.......',
        '.....XglfffhhX......',
        '....XglfffhhhfX.....',
        '...XglffhhhfffyX....',
        '..XglffhhfffffyX....',
        '..XglffffXbfffyX....',
        '.XkglfffXbsfffyX....',
        '.XkglfffXsfffyX.....',
        '..XkglffyfffyyX.....',
        '...XkglyyyyygX......',
        '....XXkggggXX.......',
        '......XXXXX.........',
        '....................'
      ]
    },
    myrtilles: {
      colors: {X:ink, g:'#4c7967', l:'#95b77c', d:'#4c537f', v:'#727ca5', b:'#939fc6', h:'#c9d7e5'},
      rows: [
        '....................',
        '.............XXX....',
        '..........XXXllX....',
        '.......XXXggllX.....',
        '......XvbbXggX......',
        '.....XbhhbvXX.......',
        '....XbdbXbvvXXX.....',
        '....XbvXdbvXbbvXX...',
        '....XvvbdvXbhhbbvX..',
        '.....XvvdvXbbbbbvX..',
        '....XXXddXXbvXdvvX..',
        '...XvbbXbvvXbdXvdX..',
        '..XbhhhbbvvXvvvddX..',
        '..XbbdbbbvdXXdddX...',
        '..XbbXvXvvdX.XXX....',
        '...XbvdbvddX........',
        '...XvvvdddX.........',
        '....XXdddX..........',
        '......XXX...........',
        '....................'
      ]
    }
  };

  function draw(canvas, id) {
    const sprite = food[id];
    if (!sprite || !canvas) return false;
    canvas.width = canvas.height = 20;
    const context = canvas.getContext('2d');
    if (!context) return false;
    canvas.style.imageRendering = 'pixelated';
    sprite.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = sprite.colors[row[x]];
        if (color) {
          context.fillStyle = color;
          context.fillRect(x, y, 1, 1);
        }
      }
    });
    return true;
  }
  scope.MimiFoodArt = Object.freeze({draw});
})(globalThis);
