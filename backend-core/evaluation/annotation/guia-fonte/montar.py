"""Builds the annotation guide: ../guia.html (self-contained, opens offline) and ../guia.pdf (A4).

    python3 backend-core/evaluation/annotation/guia-fonte/montar.py

Screens come from capturar.mjs; img/meta.json has the position of each control the guide points at,
as fractions of the captured element, so the orange numbers land on the right place.
"""
import base64
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent
FONTS = HERE.parents[3] / "monografia/apresentacao/assets/fonts"
META = json.loads((HERE / "img/meta.json").read_text())


def b64(path):
    return base64.b64encode(Path(path).read_bytes()).decode()


def font_faces():
    faces = []
    for f in json.loads((FONTS / "fonts.json").read_text()):
        if f["family"] == "IBM Plex Mono":
            continue
        faces.append(f"@font-face{{font-family:'{f['family']}';font-style:{f['style']};font-weight:{f['weight']};font-display:block;"
                     f"src:url(data:font/woff2;base64,{b64(FONTS / f['file'])}) format('woff2');unicode-range:{f['unicode']};}}")
    return "\n".join(faces)


def figure(m):
    """A screenshot with orange numbers. Each mark is key:number[:where]; where is l (outside the left edge,
    the default), r (outside the right edge), t or b (above or below the control's centre), or an x fraction."""
    name, alt, marks = m.group(1).split("|")
    boxes = META[name]["boxes"]
    spans, below = [], False
    for item in filter(None, marks.split(",")):
        key, number, *where = item.split(":")
        where = where[0] if where else "l"
        b = boxes[key]
        cx, cy = b["x"] + b["w"] / 2, b["y"] + b["h"] / 2
        if where == "r":
            left, top = f"calc({(b['x'] + b['w']) * 100:.2f}% + 16px)", f"{cy * 100:.2f}%"
        elif where == "t":
            left, top = f"{cx * 100:.2f}%", f"calc({b['y'] * 100:.2f}% - 14px)"
        elif where == "b":
            left, top = f"{cx * 100:.2f}%", f"calc({(b['y'] + b['h']) * 100:.2f}% + 16px)"
            below = True
        elif where == "l":
            left, top = f"calc({b['x'] * 100:.2f}% - 16px)", f"{cy * 100:.2f}%"
        else:
            left, top = f"{float(where) * 100:.2f}%", f"{cy * 100:.2f}%"
        spans.append(f'<span class="m" style="left:{left};top:{top}" aria-hidden="true">{number}</span>')
    img = f'<img src="data:image/webp;base64,{b64(HERE / "img" / (name + ".webp"))}" alt="{alt}">'
    return f'<figure><div class="shot{" pad-b" if below else ""}">{img}{"".join(spans)}</div></figure>'


def main():
    html = (HERE / "guia.html").read_text()
    html = html.replace("{{fonts}}", font_faces())
    html = re.sub(r"\{\{fig:([^}]+)\}\}", figure, html)
    (OUT / "guia.html").write_text(html)
    subprocess.run(["node", str(HERE / "pdf.mjs"), str(OUT / "guia.html"), str(OUT / "guia.pdf")], check=True)
    print(f"guia.html: {len(html) // 1024} KB; guia.pdf written")


if __name__ == "__main__":
    main()
