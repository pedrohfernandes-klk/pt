"""Compose the existing, selectable PDF text without replacing fonts or page artwork.

Run from the full site checkout: python scripts/composicao_pdfs_modulos.py
Dependencies: PyMuPDF and pdfminer.six. Explicit PDF paths limit the operation.
"""
import argparse
import re
import shutil
import subprocess
import tempfile
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter, defaultdict
from itertools import groupby
from pathlib import Path

import fitz
from pdfminer.pdfdevice import PDFTextDevice
from pdfminer.pdfinterp import PDFContentParser, PDFPageInterpreter, PDFResourceManager
from pdfminer.pdfpage import PDFPage
from pdfminer.pdftypes import stream_value
from pdfminer.psparser import PSEOF, PSKeyword, keyword_name


ROOT = Path(__file__).resolve().parents[1]
NS = {"p": "http://schemas.openxmlformats.org/presentationml/2006/main",
      "a": "http://schemas.openxmlformats.org/drawingml/2006/main"}
EMU = 12700


def slide_boxes(deck, number):
    root = ET.fromstring(deck.read(f"ppt/slides/slide{number}.xml"))
    boxes = []
    for shape in root.findall(".//p:sp", NS):
        body = shape.find("p:txBody", NS)
        geom = shape.find("p:spPr/a:xfrm", NS)
        if body is None or geom is None or geom.get("rot"):
            continue
        paras = body.findall("a:p", NS)
        # Hard breaks, multiple paragraphs and explicit alignment can mark verse,
        # lists or quotations. Preserve the composer's intentional lineation.
        if len(paras) != 1 or list(body.iterfind(".//a:br", NS)):
            continue
        props = body.find("a:bodyPr", NS)
        sizes = [int(run.get("sz", 0)) for run in body.findall(".//a:rPr", NS)]
        if props is None or props.get("anchor", "t") != "t" or not 1100 < max(sizes, default=0) <= 3200:
            continue
        txt = "".join(el.text or "" for el in body.findall(".//a:t", NS)).strip()
        if (len(txt.split()) < 8 or "\n" in txt or "\r" in txt or txt.isupper()
                or txt.startswith(("«", "“", '"', "—", "•", "http")) or " / " in txt):
            continue
        if any(p.get("algn", "l") != "l" for p in body.findall(".//a:pPr", NS)):
            continue
        offset, extent = geom.find("a:off", NS), geom.find("a:ext", NS)
        if offset is None or extent is None:
            continue
        x, y = (int(offset.get(key)) / EMU for key in ("x", "y"))
        width, height = (int(extent.get(key)) / EMU for key in ("cx", "cy"))
        right_inset = int(props.get("rIns", "91440")) / EMU
        boxes.append((x, y, x + width - right_inset, y + height))
    return boxes


def read_lines(page):
    blocks = []
    for block in page.get_text("rawdict", flags=fitz.TEXTFLAGS_RAWDICT & ~fitz.TEXT_PRESERVE_IMAGES)["blocks"]:
        if block["type"] != 0:
            continue
        group = []
        for line in block["lines"]:
            spans = line["spans"]
            if not spans or tuple(line["dir"]) != (1.0, 0.0):
                group.append(None)
                continue
            chars = [c for s in spans for c in s["chars"]]
            words = [list(part) for blank, part in groupby(chars, lambda c: c["c"].isspace()) if not blank]
            if not words:
                group.append(None)
                continue
            span = max(spans, key=lambda s: len(s["chars"]))
            group.append(dict(x=words[0][0]["origin"][0], end=words[-1][-1]["bbox"][2],
                              y=span["origin"][1], size=span["size"], font=span["font"],
                              words=words, text="".join(c["c"] for c in chars).strip()))
        blocks.append(group)
    return blocks


def line_target(line, family, width, boxes, ends):
    x, y, f, size = (line[k] for k in ("x", "y", "font", "size"))
    if family == "slides":
        for left, top, right, bottom in boxes:
            if abs(x - left) < 6 and top < y < bottom + 2 and line["end"] <= right + 2:
                return right
    elif family == "guides" and f in {"LiberationSans", "ArialMT"} and 8 <= size <= 9:
        # Two boxes of objectives at the top and narrative instructions below.
        if x < 42 and y < 150:
            return width / 2 - 3
        if x > 100:
            return width - 37
        return ends[round(x), round(size)]
    elif family == "vieira" and f == "Helvetica" and abs(size - 12) < .1 and abs(x - 46) < 1:
        return width - 46
    elif family == "epic" and f.startswith("LiberationSerif") and 11.8 < size < 12.2 and abs(x - 61) < 2:
        # Outside the verse and the small type of the tables.
        return width - 61
    elif family == "maps" and f == "LiberationSans" and size < 10:
        return ends[round(x), round(size)]
    return None


def shifts_for(page, family, boxes):
    blocks = read_lines(page)
    ends = defaultdict(float)
    for block in blocks:
        for line in filter(None, block):
            key = round(line["x"]), round(line["size"])
            ends[key] = max(ends[key], line["end"])
    shifts = defaultdict(list)
    for block in blocks:
        candidates = []
        for current, following in zip(block, block[1:]):
            if not current or not following:
                continue
            x, y, end, size = (current[k] for k in ("x", "y", "end", "size"))
            words = current["words"]
            if (len(words) < 5 or abs(following["x"] - x) > 2.2
                    or not .72 * size < following["y"] - y < 1.65 * size
                    or abs(following["size"] - size) > .3):
                continue
            if family in {"maps", "epic"} and (following["text"][:1].isupper() or current["text"].startswith(("«", "“", "—"))):
                continue
            if family == "maps" and re.search(r"\b(?:1[0-9]{3}|20[0-9]{2})\b|\b[Ff]onte\b", current["text"]):
                continue
            target = line_target(current, family, page.rect.width, boxes, ends)
            if target is None:
                continue
            candidates.append((current, following, target))
        groups = []
        for current, following, target in candidates:
            if not groups or groups[-1][-1][1] is not current or target != groups[-1][-1][2]:
                groups.append([])
            groups[-1].append((current, following, target))
        for group in groups:
            target = group[0][2]
            # The design sometimes gives generous horizontal space to a short
            # paragraph. Choose a common, slightly narrower measure when all
            # its original lines will fit and this avoids oversized word gaps.
            if len(group) > 1:
                available = min(min(line["end"] + (len(line["words"]) - 1) * line["size"] * .3,
                                    (line["end"] - line["x"] * .105) / .895)
                                for line, _, _ in group)
                if available >= max(line["end"] for line, _, _ in group):
                    target = min(target, available)
            for current, _, _ in group:
                register_line(shifts, current, target)
    return shifts


def register_line(shifts, current, target):
    x, y, end, size, words = (current[k] for k in ("x", "y", "end", "size", "words"))
    extra = (target - end) / (len(words) - 1)
    # Very short lines or diagrams gain conspicuous rivers under
    # forced justification. Retain the original spacing in those cases.
    if .055 < extra <= .3 * size + .001 and target - end <= (target - x) * .105 + .001:
        # Italic fonts can report different advance widths to different
        # PDF readers. Use the actual word and glyph order, independently
        # of the advance estimates. Keep a cursor for this baseline.
        glyphs = [(u, index * extra, char["origin"][0])
                  for index, word in enumerate(words) for char in word
                  for u in unicodedata.normalize("NFKC", char["c"])]
        row = dict(y=y, left=x, right=end, glyphs=glyphs, at=0)
        for key in range(round(y) - 1, round(y) + 2):
            shifts[key].append(row)


def pdf_number(n):
    return f"{n:.6f}".rstrip("0").rstrip(".").encode() or b"0"


class WordPositions(PDFTextDevice):
    """Translate only words on selected baselines. Keep the text cursor intact."""

    def render_char(self, matrix, font, fontsize, scaling, rise, cid, ncs, graphicstate):
        x, y = matrix[4], self.height - matrix[5]
        shift = 0
        if abs(matrix[1]) < .001 and matrix[0] > 0 and not rise:
            for row in self.lines.get(round(y), ()):
                if abs(row["y"] - y) >= .8 or not row["left"] - 4 < x < row["right"] + 4:
                    continue
                glyphs, at = row["glyphs"], row["at"]
                if at >= len(glyphs):
                    continue
                try:
                    text = unicodedata.normalize("NFKC", font.to_unichr(cid))
                except KeyError:
                    continue
                if not text.strip():
                    if at:
                        shift = glyphs[at - 1][1] / (matrix[0] * fontsize * scaling * .001)
                    break
                if "".join(c[0] for c in glyphs[at:at + len(text)]) == text:
                    shift = glyphs[at][1] / (matrix[0] * fontsize * scaling * .001)
                    row["at"] += len(text)
                    break
        self.moves.append(shift)
        return font.char_width(cid) * fontsize * scaling

    def render_string(self, textstate, seq, ncs, graphicstate):
        self.moves = []
        super().render_string(textstate, seq, ncs, graphicstate)
        self.output = None
        if not any(self.moves):
            return
        parts, idx, previous = [], 0, 0
        for item in seq:
            if not isinstance(item, bytes):
                parts.append(pdf_number(item))
                continue
            count = sum(1 for _ in textstate.font.decode(item))
            if not count:
                continue
            stride, remainder = divmod(len(item), count)
            if remainder or stride not in (1, 2):
                return
            submoves = self.moves[idx:idx + count]
            if len(submoves) != count:
                return
            start = 0
            for shift, sequence in groupby(submoves):
                length = sum(1 for _ in sequence)
                if shift != previous:
                    parts.append(pdf_number(previous - shift))
                data = item[start * stride:(start + length) * stride]
                parts.append(b"<" + data.hex().encode() + b">")
                previous = shift
                start += length
            idx += count
        if previous:
            parts.append(pdf_number(previous))
        if idx == len(self.moves):
            self.output = b"[" + b" ".join(parts) + b"] TJ"


class StreamSpacing(PDFPageInterpreter):
    def do_Do(self, name):
        # Forms can be shared or scaled elsewhere; their content is immutable.
        pass

    def execute(self, streams):
        for ref in streams:
            stream = stream_value(ref)
            parser = PDFContentParser([stream])
            edits, operand = [], None
            data = stream.get_data()
            while True:
                try:
                    pos, obj = parser.nextobject()
                except PSEOF:
                    break
                if not isinstance(obj, PSKeyword):
                    self.push(obj)
                    operand = pos
                    continue
                name = keyword_name(obj)
                suffix = name.replace("*", "_a").replace('"', "_w").replace("'", "_q")
                method = getattr(self, "do_" + suffix, None)
                self.device.output = None
                if method is not None:
                    count = method.__code__.co_argcount - 1
                    args = self.pop(count) if count else []
                    if len(args) == count:
                        method(*args)
                if self.device.output and name in ("TJ", "Tj") and operand is not None:
                    if data[operand:operand + 1] not in (b"[", b"(", b"<") or data[pos:pos + 2] != name.encode():
                        raise ValueError(f"Unrecognized text operator at byte {operand} of stream {stream.objid}")
                    edits.append((operand, pos + 2, self.device.output))
                operand = None
            if edits:
                chunks, at = [], 0
                for left, right, replacement in edits:
                    chunks.extend((data[at:left], replacement))
                    at = right
                chunks.append(data[at:])
                self.pdf.update_stream(stream.objid, b"".join(chunks))
                self.count += len(edits)


def signature(doc):
    # Preserve the exact words, their original baselines, reading order,
    # page boxes, images and interactive links.
    return [(tuple(p.rect), [(word[4], round(word[1], 2)) for word in p.get_text("words")],
             [(link.get("kind"), str(link.get("from")), link.get("uri"), link.get("page"))
              for link in p.get_links()], len(p.get_images())) for p in doc]


def normalized(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text).casefold() if c.isalnum())


def recover_slides(path, deck, sizes, metadata, links):
    """Rebuild the two historical image-only PDFs from their editable source."""
    app = shutil.which("soffice") or shutil.which("libreoffice")
    if not app:
        raise RuntimeError(f"LibreOffice Impress is needed for the image-only slides: {path}")
    with tempfile.TemporaryDirectory() as directory:
        tmp = Path(directory)
        subprocess.run([app, "--headless", "-env:UserInstallation=" + (tmp / "profile").as_uri(),
                        "--convert-to", "pdf:impress_pdf_Export", "--outdir", str(tmp),
                        str(path.with_suffix(".pptx").resolve())], check=True, timeout=180)
        native = tmp / path.name
        with fitz.open(native) as candidate:
            if len(candidate) != len(sizes):
                raise ValueError(f"Slide count changed on conversion: {path}")
            for i, page in enumerate(candidate):
                source = ET.fromstring(deck.read(f"ppt/slides/slide{i + 1}.xml"))
                output = normalized(page.get_text())
                for paragraph in source.findall(".//a:p", NS):
                    phrase = "".join(el.text or "" for el in paragraph.findall(".//a:t", NS))
                    if normalized(phrase) not in output:
                        raise ValueError(f"{path}, slide {i + 1}: missing source text {phrase!r}")
                if not output:
                    raise ValueError(f"Slide still lacks selectable text: {path}, {i + 1}")
        shutil.copyfile(path.with_suffix(".pptx"), native.with_suffix(".pptx"))
        pages, edits = compose(native)
        with fitz.open(native) as candidate:
            for page, (width, height), originals in zip(candidate, sizes, links):
                scale = width / page.rect.width
                if abs(page.rect.height * scale - height) > .15:
                    raise ValueError(f"Slide proportions changed: {path}")
                existing = page.get_links()
                for link in originals:
                    if link["kind"] != fitz.LINK_URI:
                        raise ValueError(f"Unsupported original slide link: {path}")
                    rect = link["from"] * fitz.Matrix(1 / scale, 1 / scale)
                    if not any(other.get("uri") == link["uri"] and rect.intersects(other["from"])
                               for other in existing):
                        page.insert_link(dict(kind=fitz.LINK_URI, uri=link["uri"], **{"from": rect}))
                # The raster copies were saved at a larger physical scale.
                # UserUnit changes the page unit and preserves vectors and links.
                candidate.xref_set_key(page.xref, "UserUnit", f"{scale:.8f}")
            new_meta = {k: v for k, v in metadata.items() if k not in {"format", "encryption"}}
            new_meta["subject"] = "Diapositivos com texto selecionável, da apresentação editável da mesma lição."
            candidate.set_metadata(new_meta)
            data = candidate.tobytes(deflate=True)
        with fitz.open(stream=data, filetype="pdf") as check:
            for page, (width, height), originals in zip(check, sizes, links):
                if abs(page.rect.width - width) > .15 or abs(page.rect.height - height) > .15 or not page.get_text().strip():
                    raise ValueError(f"Restored slide dimensions or text unavailable: {path}")
                if not {link["uri"] for link in originals} <= {link.get("uri") for link in page.get_links()}:
                    raise ValueError(f"Missing original slide hyperlink: {path}")
        replace_pdf(path, data)
        return pages, edits


def replace_pdf(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False, suffix=".pdf") as tmp:
        tmp.write(data)
    Path(tmp.name).replace(path)


def compose(path):
    family = ("maps" if path.name == "folha.pdf" else "guides" if path.name.startswith("guioes-")
              else "epic" if path.name.startswith("Os_Lusiadas") else "vieira" if path.name.startswith("Vieira_e_")
              else "slides")
    deck = zipfile.ZipFile(path.with_suffix(".pptx")) if family == "slides" else None
    try:
        with fitz.open(path) as original:
            if original.is_encrypted or not original.permissions & fitz.PDF_PERM_MODIFY or original.get_sigflags() > 0:
                raise ValueError(f"Protected or signed PDF: {path}")
            raster = deck and all(not page.get_text().strip() and page.get_images() for page in original)
            if raster:
                sizes = [(p.rect.width, p.rect.height) for p in original]
                metadata = original.metadata
                links = [p.get_links() for p in original]
        if raster:
            return recover_slides(path, deck, sizes, metadata, links)
        with fitz.open(path) as pdf:
            before = signature(pdf)
            manager = PDFResourceManager()
            device = WordPositions(manager)
            engine = StreamSpacing(manager, device)
            engine.pdf, engine.count = pdf, 0
            with path.open("rb") as source:
                for i, original in enumerate(PDFPage.get_pages(source)):
                    page = pdf[i]
                    boxes = slide_boxes(deck, i + 1) if deck is not None else []
                    device.lines = shifts_for(page, family, boxes)
                    if device.lines:
                        device.height = page.rect.height
                        engine.process_page(original)
            if not engine.count:
                return len(pdf), 0
            output = pdf.tobytes(deflate=True)
            with fitz.open(stream=output, filetype="pdf") as check:
                if signature(check) != before:
                    raise ValueError(f"Page text, order, images or links changed: {path}")
            pages = len(pdf)
        replace_pdf(path, output)
        return pages, engine.count
    finally:
        if deck is not None:
            deck.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="*", type=Path)
    args = parser.parse_args()
    files = args.files or sorted(p for glob in ("m[1-9]/diapositivos/*.pdf", "m[14]/aulas/guioes-*.pdf",
                                                 "m[1-9]/infografia-mapa-do-modulo/folha.pdf",
                                                 "m3/Os_Lusiadas_10_ano.pdf", "m4/Vieira_e_Garrett_11_ano.pdf")
                                 for p in ROOT.glob(glob))
    if not files:
        parser.error("No module PDFs found")
    totals = Counter()
    for path in files:
        pages, edits = compose(path)
        print(f"{path}: {pages} pages, {edits} text operators adjusted", flush=True)
        totals.update(files=1, pages=pages, edits=edits)
    print(dict(totals))


if __name__ == "__main__":
    main()
