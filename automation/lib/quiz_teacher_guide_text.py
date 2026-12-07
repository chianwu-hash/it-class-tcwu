"""Extract teacher-guide text without interleaving vertical Chinese columns.

The source PDF and rendered page remain authoritative. This helper changes
only the searchable text order; it never changes page IDs or printed labels.
"""

from collections import Counter


def extract_guide_page(page):
    import pymupdf

    blocks = page.get_text(
        "dict", flags=pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES
    )["blocks"]
    vertical = any(
        line.get("wmode") == 1 or abs(line.get("dir", (1, 0))[1]) > 0.9
        for block in blocks for line in block.get("lines", [])
    )
    baseline = page.get_text(sort=True)
    text = page.get_text(sort=False) if vertical else baseline
    # PyMuPDF's spatial sorter drops control separators (e.g. U+0007).
    # A repair cannot add, omit or replace any printable source character.
    chars = lambda value: Counter(c for c in value if c.isprintable() and not c.isspace())
    if chars(text) != chars(baseline):
        raise ValueError("PDF reading-order change altered source characters")
    return text, "pdf_content_order" if vertical else "spatial_order"
