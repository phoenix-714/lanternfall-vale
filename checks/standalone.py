"""Pack the local scripts into one offline page for Android file managers."""
from pathlib import Path
import re,sys
def inline(match):
    js=(Path('game')/match[1]).read_text()
    assert '</script' not in js.lower()
    return '<script>\n'+js+'\n</script>'
Path(sys.argv[1]).write_text(re.sub(r'<script src="([^"]+)"></script>',inline,Path('game/index.html').read_text()))
