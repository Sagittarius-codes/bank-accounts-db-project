"""Update fields (TOC, page numbers) in the report and export a PDF for review."""
import sys
from pathlib import Path

DOCX = Path(__file__).resolve().parent.parent / "report" / "Project_Report.docx"
PDF = Path(__file__).resolve().parent.parent / "report" / "Project_Report.pdf"

import win32com.client as win32  # noqa: E402


def main():
    word = win32.DispatchEx("Word.Application")
    word.Visible = False
    word.DisplayAlerts = 0
    doc = word.Documents.Open(str(DOCX), ReadOnly=False)

    # Update the table of contents, then all fields (PAGE / NUMPAGES)
    if doc.TablesOfContents.Count >= 1:
        doc.TablesOfContents(1).Update()
    doc.Fields.Update()
    doc.Repaginate()

    doc.SaveAs2(str(DOCX), FileFormat=16)  # wdFormatDocumentDefault = .docx
    pages = doc.ComputeStatistics(2)       # wdStatisticPages
    words = doc.ComputeStatistics(0)
    doc.ExportAsFixedFormat(str(PDF), 17)  # wdExportFormatPDF
    doc.Close(SaveChanges=0)
    word.Quit()
    print(f"Pages: {pages}  Words: {words}")
    print(f"PDF: {PDF}")


if __name__ == "__main__":
    main()
