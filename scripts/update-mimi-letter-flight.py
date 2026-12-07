"""Rebuild the Mimi page from its retained haptics baseline and readable letter game."""
from hashlib import sha256
from pathlib import Path
import re

base = Path(__file__).resolve().parents[1] / 'applications/mimi'
chunks = base / '_next/static/chunks/app'
original = (chunks / 'page-buzz-v2.js').read_text()
source = (base / 'letter-flight-source.js').read_text()
wrapper = '''const Letters = createLetterGame(i, createMimiViewport, h, () => u(n.kn.Medium, 16));
function w() {
  const [letters, showLetters] = i.useState(false);
  i.useEffect(() => {
    if (new URLSearchParams(location.search).get("mode") === "letters") showLetters(true);
  }, []);
  return letters ? (0,a.jsx)(Letters,{chooseNormal:()=>showLetters(false)})
    : (0,a.jsx)(ClassicMode,{chooseLetters:()=>showLetters(true)});
}
function ClassicMode({chooseLetters}){'''
for before, after in [('function w(){', source + '\n' + wrapper), ('onClick:()=>C("letters")', 'onClick:chooseLetters')]:
    assert original.count(before) == 1, before
    original = original.replace(before, after)
filename = 'page-letter-flight-' + sha256(original.encode()).hexdigest()[:12] + '.js'
(chunks / filename).write_text(original)
for name in ['index.html', 'index.txt', '__next._full.txt', '__next.__PAGE__.txt']:
    page = base / name
    text, count = re.subn(r'page-(?:buzz-v2|6a3a73e2f2810245|letter-flight-[0-9a-f]{12})\.js', filename, page.read_text())
    assert count > 0, name
    if name == 'index.html':
        stylesheet = '/applications/mimi/letter-flight-v1.css?v=collection-1'
        if '/applications/mimi/letter-flight-v1.css' in text:
            text = re.sub(r'/applications/mimi/letter-flight-v1\.css(?:\?[^"]*)?', stylesheet, text)
        else:
            text = text.replace('</head>', f'<link rel="stylesheet" href="{stylesheet}"/></head>', 1)
    page.write_text(text)
