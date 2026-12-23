from datetime import date

from fpdf import FPDF

from report_models import AuditReport

LABEL_COLORS = {"weak": (200, 50, 50), "average": (230, 150, 20), "strong": (40, 150, 70)}

_REPLACEMENTS = {
    "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"',
    "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u2022": "-", "\u00a0": " ",
}


def clean(text: str) -> str:
    # The built-in PDF fonts only support Latin-1, so swap common symbols and replace the rest
    for old, new in _REPLACEMENTS.items():
        text = text.replace(old, new)
    return text.encode("latin-1", "replace").decode("latin-1")


class AuditPDF(FPDF):
    def footer(self) -> None:
        self.set_y(-12)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(130, 130, 130)
        self.cell(0, 8, f"Page {self.page_no()}", align="C")


def _bar_color(ratio: float) -> tuple[int, int, int]:
    if ratio >= 0.8:
        return (40, 150, 70)
    if ratio >= 0.5:
        return (230, 150, 20)
    return (200, 50, 50)


def build_pdf(report: AuditReport) -> bytes:
    pdf = AuditPDF(format="A4")
    pdf.set_margins(15, 15, 15)
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()

    def heading(text: str) -> None:
        pdf.ln(4)
        pdf.set_font("Helvetica", "B", 13)
        pdf.set_text_color(30, 30, 30)
        pdf.cell(0, 8, text, new_x="LMARGIN", new_y="NEXT")
        pdf.set_draw_color(200, 200, 200)
        pdf.line(pdf.l_margin, pdf.get_y(), pdf.w - pdf.r_margin, pdf.get_y())
        pdf.ln(2)

    def paragraph(text: str, style: str = "", size: int = 10, color=(60, 60, 60)) -> None:
        pdf.set_font("Helvetica", style, size)
        pdf.set_text_color(*color)
        pdf.multi_cell(0, 5.5, clean(text), new_x="LMARGIN", new_y="NEXT")

    # --- Title ---
    pdf.set_font("Helvetica", "B", 20)
    pdf.set_text_color(30, 30, 30)
    pdf.cell(0, 10, "Google Business Profile Audit", new_x="LMARGIN", new_y="NEXT")
    paragraph(f"{report.business_name}  |  {report.category}  |  {report.city}", size=11, color=(90, 90, 90))
    paragraph(f"Prepared on {date.today():%B %d, %Y}", size=10, color=(120, 120, 120))
    pdf.ln(4)

    # --- Score ---
    pdf.set_font("Helvetica", "B", 36)
    pdf.set_text_color(*LABEL_COLORS[report.label])
    pdf.cell(55, 16, f"{report.score}/100")
    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 16, report.label.upper(), new_x="LMARGIN", new_y="NEXT")

    # --- Summary and priorities ---
    heading("Summary")
    paragraph(report.advice.summary)

    if report.advice.top_priorities:
        heading("Top priorities")
        for i, item in enumerate(report.advice.top_priorities, start=1):
            paragraph(f"{i}. {item}", "B", 10, (30, 30, 30))

    # --- Score breakdown ---
    heading("Score breakdown")
    for f in report.findings:
        y = pdf.get_y()
        pdf.set_font("Helvetica", "", 10)
        pdf.set_text_color(40, 40, 40)
        pdf.cell(38, 7, clean(f.area))
        x = pdf.get_x()
        ratio = f.points / f.max_points if f.max_points else 0
        pdf.set_fill_color(230, 230, 230)
        pdf.rect(x, y + 1.5, 36, 4, "F")                       # grey bar
        pdf.set_fill_color(*_bar_color(ratio))
        pdf.rect(x, y + 1.5, 36 * ratio, 4, "F")               # colored part
        pdf.set_x(x + 39)
        pdf.cell(15, 7, f"{f.points}/{f.max_points}")
        pdf.set_font("Helvetica", "", 9)
        pdf.set_text_color(100, 100, 100)
        pdf.cell(0, 7, clean(f.note), new_x="LMARGIN", new_y="NEXT")

    # --- Fixes ---
    if report.advice.gap_advice:
        heading("What to fix")
        for item in report.advice.gap_advice:
            pdf.ln(2)
            paragraph(item.area, "B", 11, (30, 30, 30))
            paragraph(item.why_it_matters, "I", 10, (90, 90, 90))
            for step in item.fix_steps:
                pdf.set_x(pdf.l_margin + 4)
                paragraph(f"- {step}")

    pdf.ln(6)
    paragraph(
        "This audit is based on the profile details supplied. Results are not guaranteed.",
        "I", 8, (130, 130, 130),
    )
    return bytes(pdf.output())