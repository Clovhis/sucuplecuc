"""Render verified aggregate data only. Requires reportlab and pymupdf."""
import argparse
import json
import os
import re
import winreg
import subprocess
import shutil
from datetime import date, datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

import fitz
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit


def downloads():
    key = r"Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders"
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, key) as handle:
            path = winreg.QueryValueEx(handle, "{374DE290-123F-4565-9164-39C4925E467B}")[0]
            return Path(os.path.expandvars(path))
    except FileNotFoundError:
        return Path.home() / "Downloads"


def validate(item):
    start, end = map(date.fromisoformat, item["dates"])
    if not date(2026, 12, 7) <= start <= end <= date.today():
        raise ValueError("Invalid GA4 period")
    if not re.fullmatch(r"/(?:[a-z0-9_-]+/)*", item["path"]):
        raise ValueError("Use a clean canonical path")
    if "published" in item:
        published = date.fromisoformat(item["published"])
        if start < published:
            raise ValueError("Before publication")
        if item.get("first30") and end > published + timedelta(days=29):
            raise ValueError("Outside first 30 days")
    elif item.get("first30"):
        raise ValueError("Publication date required")
    if "kpis" in item:
        if not 1 <= len(item["kpis"]) <= 3 or any(k in item for k in ("totals", "channels", "countries")):
            raise ValueError("Use 1-3 custom KPIs and extra tables only")
        return
    for value in item["totals"]:
        if type(value) is not int or value < 0:
            raise ValueError("Missing or invalid metric")
    views, sessions, users = item["totals"]
    if "daily" in item:
        rows = item["daily"]
        expected = [(start+timedelta(days=i)).isoformat() for i in range((end-start).days+1)]
        if [r[0] for r in rows] != expected or sum(r[1] for r in rows) != views:
            raise ValueError("Check daily dates and page views")
        if not 0 <= item["engaged"] <= sessions or any(type(n) is not int or n < 0 for _, a, b in rows for n in (a,b)):
            raise ValueError("Invalid traffic data")
    for key, total in (("countries", views), ("channels", sessions)):
        rows = item.get(key)
        if rows is None:
            continue
        if len({k for k, v in rows}) != len(rows) or any(type(v) is not int or v < 0 for k, v in rows):
            raise ValueError(key)
        if sum(v for k, v in rows) != total:
            raise ValueError("Check GA4 breakdown against total: " + key)


def render(items, lang, folder, png):
    def tr(es, en):
        return es if lang == "es" else en

    ink, teal, muted, pale = "#14243A", "#00776B", "#465B70", "#E9F1F2"
    pdf = folder / ("CinePosta-" + lang.upper() + ".pdf")
    c = Canvas(str(pdf), pagesize=(595, 842))
    c.setTitle(tr("CinePosta | Audiencia y tráfico", "CinePosta | Audience and traffic"))
    c.setAuthor("CinePosta")

    def label(x, y, s, size=11, color=ink, bold=False, width=505, right=False):
        font = "Strong" if bold else "Body"
        s = str(s)
        while pdfmetrics.stringWidth(s, font, size) > width and size > 9:
            size -= 0.5
        if pdfmetrics.stringWidth(s, font, size) > width:
            raise ValueError("Shorten label: " + s)
        c.setFillColor(color)
        c.setFont(font, size)
        (c.drawRightString if right else c.drawString)(x, 842-y, s)

    def rect(x, y, w, h, color):
        c.setFillColor(color)
        c.rect(x, 842-y-h, w, h, stroke=0, fill=1)

    def header(short=False):
        rect(0, 0, 595, 63, ink)
        c.drawImage(str(Path(__file__).resolve().parents[1]/"assets"/"cineposta-logo-mark.png"), 39, 785, 50, 50, mask="auto")
        label(94, 40, "CinePosta", 22, "white", True)
        label(552, 38, tr("AUDIENCIA Y TRÁFICO", "AUDIENCE AND TRAFFIC"), 10, "white", True, right=True)
        if not short:
            label(42, 108, item["title"], 24, ink, True)
            url = "https://www.cineposta.com.ar" + item["path"]
            label(42, 132, url, 10, teal)
            c.linkURL(url, (42, 704, 552, 722))
            label(42, 165, tr("Período medido", "Measured period") + "    " + "  –  ".join(item["dates"]), 12, ink, True)
        rect(42, 784, 510, 1, pale)
        label(42, 804, "Google Analytics 4   /   Buenos Aires   /   " + tr("Consulta", "Retrieved") + " " + date.today().isoformat(), 9, muted)
        label(552, 804, "%02d" % c.getPageNumber(), 10, teal, True, right=True)

    def section(title, rows, bars=False):
        nonlocal y
        peak = max((v for k, v in rows), default=0) if bars else 0
        for i, (key, value) in enumerate(rows):
            if y > 753 or (i == 0 and y > 726):
                c.showPage()
                header()
                y = 205
            if i == 0 or y == 205:
                label(42, y, title, 14, ink, True)
                y += 27
            label(42, y, key, 11, muted, width=186 if bars else 264)
            if bars and peak:
                rect(235, y-8, 251, 6, pale)
                rect(235, y-8, 251*value/peak, 6, teal)
            label(552, y, value, 11, ink, True, 60 if bars else 235, True)
            y += 19
        y += 19

    def percent(n, total):
        if not total:
            return "n.d." if lang == "es" else "n.a."
        value = f"{100*n/total:.1f}"
        return value.replace(".", ",") + " %" if lang == "es" else value + "%"

    def paragraph(y, text, bottom):
        for line in simpleSplit(text, "Body", 10, 505):
            if y > bottom:
                raise ValueError("Shorten the report text")
            label(42, y, line, 10, muted)
            y += 14

    def breakdown(x, y, title, rows, total, limit):
        label(x, y, title, 12, ink, True, 243)
        visible = sorted(rows, key=lambda r: -r[1])[:limit]
        for i, (key, n) in enumerate(visible):
            pos = y + 26 + 26*i
            label(x, pos, key, 10, muted, width=110)
            label(x+177, pos, n, 10, ink, True, 55, True)
            label(x+240, pos, percent(n, total), 10, teal, True, 60, True)
            rect(x, pos+6, 240, 3, pale)
            if total:
                rect(x, pos+6, 240*n/total, 3, teal)

    def overview():
        header()
        views, sessions, users = item["totals"]
        paragraph(187, item["insight"], 202)
        rect(42, 220, 510, 72, pale)
        metrics = [(tr("Vistas", "Page views"), views), (tr("Sesiones", "Sessions"), sessions),
                   (tr("Usuarios activos", "Active users"), users),
                   (tr("Interacción", "Engagement rate"), percent(item["engaged"], sessions))]
        for j, (name, value) in enumerate(metrics):
            label(55+127*j, 255, value, 22, teal, True, 110)
            label(55+127*j, 276, name, 10, ink, width=111)
        label(42, 326, tr("Vistas por día", "Daily page views"), 14, ink, True)
        daily = item["daily"]
        peak = max(n for _, n, _ in daily)
        step = 510 / len(daily)
        rect(42, 451, 510, 1, pale)
        for j, (day, n, _) in enumerate(daily):
            x = 42 + step*j
            h = 95*n/max(1, peak)
            rect(x+step*.15, 451-h, step*.7, h, teal if n == peak else "#8ACCC2")
            if len(daily) <= 21 or n == peak and j == next(i for i,r in enumerate(daily) if r[1] == peak):
                label(x+step*.5+5, 445-h, n, 9, ink, True, max(26, step), True)
            if j % max(1, (len(daily)+7)//8) == 0:
                label(x, 468, day[8:] + "/" + day[5:7] if lang == "es" else day[5:].replace("-", "/"), 9, muted)
        breakdown(42, 508, tr("Países con más vistas", "Top countries by views"), item["countries"], views, 6)
        breakdown(312, 508, tr("Sesiones por canal", "Sessions by channel"), item["channels"], sessions, 6)
        rect(42, 698, 510, 1, pale)
        label(42, 721, tr("Sesiones con interacción", "Engaged sessions") + f"   {item['engaged']} / {sessions}", 11, teal, True)
        paragraph(744, " ".join(item["notes"]), 772)
        c.showPage()

    def coverage(pair):
        header(short=True)
        label(42, 110, pair[0].get("groupTitle", tr("Resultados por publicación", "Publication performance")), 22, ink, True)
        label(42, 134, tr("Vistas registradas durante los primeros 30 días de cada publicación",
                          "Page views recorded in each publication’s first 30 days"), 11, muted)
        for index, case in enumerate(pair):
            top = 165 + index*304
            rect(42, top, 510, 1, pale)
            label(42, top+31, case["title"], 17, ink, True, 405)
            label(552, top+31, tr("Ver página", "View page"), 10, teal, True, 88, True)
            c.linkURL("https://www.cineposta.com.ar"+case["path"], (452, 842-top-38, 554, 842-top-15))
            start, end = map(date.fromisoformat, case["dates"])
            pub = date.fromisoformat(case["published"])
            days = (end-start).days+1
            label(42, top+56, tr("Ventana", "Window") + f"   {pub} – {pub+timedelta(days=29)}", 10, muted)
            label(552, top+56, tr("Medición", "Measured") + f"   {start} – {end}", 10, muted, right=True)
            for j in range(30):
                inside = start <= pub+timedelta(days=j) <= end
                rect(42+j*17, top+69, 15, 8, teal if inside else "#DAE2E7")
            label(42, top+96, f"{days} / 30 " + tr("días con medición", "days tracked"), 10, teal, True)
            if days < 30 or end >= date.today():
                label(552, top+96, tr("Cobertura parcial", "Partial coverage"), 10, muted, True, right=True)
            for j, (name, value) in enumerate(zip([tr("Vistas", "Page views"), tr("Sesiones", "Sessions"), tr("Usuarios activos", "Active users")], case["totals"])):
                label(42+175*j, top+133, value, 20, ink, True, 155)
                label(42+175*j, top+150, name, 10, muted)
            label(42, top+181, tr("Vistas por país", "Page views by country"), 11, ink, True)
            rows = sorted(case["countries"], key=lambda r: -r[1])
            parts = [f"{k} ({v})" for k,v in rows[:5]]
            if len(rows)>5:
                parts.append(tr("Otros", "Other") + f" ({sum(v for _,v in rows[5:])})")
            paragraph(top+200, ", ".join(parts), top+215)
            paragraph(top+240, " ".join(case["notes"]), top+282)
        c.showPage()

    for entry in items:
        validate(entry)
    pending = list(items)
    while pending:
        item = pending.pop(0)
        if item.get("daily") and not item.get("extra") and not item.get("first30") and len(item["daily"]) <= 90:
            overview()
            continue
        if len(pending) and all(a.get("first30") and a.get("countries") and not a.get("extra") and not a.get("channels") and not a.get("daily") for a in [item, pending[0]]):
            coverage([item, pending.pop(0)])
            continue
        header()
        if item.get("first30"):
            day = date.fromisoformat(item["published"])
            last = day + timedelta(days=29)
            partial = item["dates"] != [str(day), str(last)] or last >= date.today()
            message = tr("Primeros 30 días", "First 30 days") + f"   {day} – {last}"
            if partial:
                message += tr("   /   Cobertura parcial", "   /   Partial coverage")
            label(42, 186, message, 10, muted)
        rect(42, 204, 511, 76, pale)
        names = [tr("Vistas", "Page views"), tr("Sesiones", "Sessions"), tr("Usuarios activos", "Active users")]
        for i, (name, value) in enumerate(item.get("kpis", list(zip(names, item.get("totals", []))))):
            label(57+i*170, 239, value, 24, teal, True, 140)
            label(57+i*170, 263, name, 11, ink, width=150)
        y = 315
        if item.get("channels"):
            section(tr("Sesiones por canal", "Sessions by channel"), item["channels"], True)
        for title, rows in item.get("extra", []):
            section(title, rows)
        for note in item["notes"]:
            for line in simpleSplit(note, "Body", 10, 505):
                if y > 760:
                    c.showPage()
                    header()
                    y = 205
                label(42, y, line, 10, muted)
                y += 15
            y += 8
        y += 8
        if item.get("countries"):
            if y + 27 + len(item["countries"]) * 19 > 775 and y > 365:
                c.showPage()
                header()
                y = 205
            section(tr("Vistas por país", "Page views by country"), item["countries"], True)
        c.showPage()
    c.save()
    with fitz.open(pdf) as doc:
        for index, page in enumerate(doc, 1):
            if not page.get_links() or "CinePosta" not in page.get_text():
                raise ValueError("PDF verification failed")
            if png:
                page.get_pixmap(matrix=fitz.Matrix(2, 2)).save(folder / f"{pdf.stem}-{index:02}.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("--png", action="store_true")
    parser.add_argument("--pdf-only", action="store_true")
    args = parser.parse_args()
    data = json.loads(args.input.read_text(encoding="utf-8-sig"))
    if not data or set(data) - {"es", "en"} or not all(data.values()):
        parser.error("Expected es and/or en with nonempty lists")
    for name, file in (("Body", "arial.ttf"), ("Strong", "arialbd.ttf")):
        pdfmetrics.registerFont(TTFont(name, str(Path(os.environ["WINDIR"]) / "Fonts" / file)))
    root = downloads()
    root.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=root) as tmp:
        for lang, items in data.items():
            render(items, lang, Path(tmp), args.png)
        if not args.pdf_only:
            runtime = Path.home()/".cache/codex-runtimes/codex-primary-runtime/dependencies/node"
            with TemporaryDirectory() as work:
                script = shutil.copy(Path(__file__).with_name("workbook.mjs"), work)
                junction = Path(work)/"node_modules"
                subprocess.run(["powershell.exe", "-NoProfile", "-Command",
                                "New-Item -ItemType Junction -Path ./node_modules -Target (Join-Path $HOME '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules') | Out-Null"],
                               cwd=work, check=True)
                try:
                    subprocess.run([runtime/"bin/node.exe", script, args.input.resolve(), tmp, date.today().isoformat()],
                                   cwd=work, check=True)
                finally:
                    if junction.exists():
                        junction.rmdir()
        destination = root / datetime.now().strftime("CinePosta-GA4-%Y%m%d-%H%M%S-%f")
        destination.mkdir()
        for file in Path(tmp).iterdir():
            if file.suffix in {".xlsx", ".pdf", ".png"}:
                file.rename(destination / file.name)
    print(destination)
