"""Local parser fixtures. No provider credentials or network required."""
import io
from unittest.mock import patch
import docx
import openpyxl
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject
from knowledge_extract import extract, public_page, Invalid

word = docx.Document()
word.add_paragraph("Clinic opens on Sunday.")
file = io.BytesIO()
word.save(file)
assert "Sunday" in " ".join(extract("docx", file.getvalue()))

book = openpyxl.Workbook()
book.active.append(["Treatment", "Price"])
book.active.append(["Cleaning", 1200])
file = io.BytesIO()
book.save(file)
assert "Price: 1200" in " ".join(extract("xlsx", file.getvalue()))

pdf = PdfWriter()
page = pdf.add_blank_page(width=300, height=400)
font = DictionaryObject({NameObject("/Type"): NameObject("/Font"),
                         NameObject("/Subtype"): NameObject("/Type1"),
                         NameObject("/BaseFont"): NameObject("/Helvetica")})
page[NameObject("/Resources")] = DictionaryObject({
    NameObject("/Font"): DictionaryObject({NameObject("/F1"):font})})
stream = DecodedStreamObject()
stream.set_data(b"BT /F1 12 Tf 20 300 Td (Consultation fee 500) Tj ET")
page[NameObject("/Contents")] = stream
file = io.BytesIO()
pdf.write(file)
assert "Consultation fee 500" in " ".join(extract("pdf", file.getvalue()))

with patch("knowledge_extract.socket.getaddrinfo",return_value=[(0,0,0,"",("93.184.216.34",443))]), \
     patch("knowledge_extract.http.client.HTTPSConnection") as connection:
    response = connection.return_value.getresponse.return_value
    response.status = 200
    response.headers.get_content_type.return_value = "text/html"
    response.read.return_value = b"<nav>ignore</nav><main>Free parking<script>ignore</script></main>"
    assert public_page("https://example.org/info") == "Free parking"
    response.status = 302
    response.getheader.return_value = "http://localhost/"
    try:
        public_page("https://example.org/info")
        raise AssertionError("Insecure redirect allowed")
    except Invalid:
        pass
print("PDF, Word, Excel, HTML and redirect checks passed.")
