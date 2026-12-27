"""Extract untrusted uploads in a short-lived, isolated interpreter. No credentials."""
import csv
import http.client
import io
import ipaddress
import json
import socket
import ssl
import sys
import zipfile
import certifi
from urllib.parse import urljoin, urlsplit, quote


class Invalid(Exception):
    pass


def public_page(url):
    for _ in range(4):
        parts = urlsplit(url)
        host = parts.hostname
        if (parts.scheme != "https" or not host or parts.port not in (443, None)
                or parts.username is not None or "%" in host or "\\" in url):
            raise Invalid("Enter a public HTTPS page without login details.")
        addresses = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
        for address in addresses:
            ip = ipaddress.ip_address(address[4][0])
            if not ip.is_global or ip.is_multicast or (ip.version == 6 and
                    (ip.ipv4_mapped or ip.sixtofour or ip.teredo or ip in ipaddress.ip_network("64:ff9b::/96"))):
                raise Invalid("Only public websites are supported.")
        # Connect to the validated numeric address, retaining hostname for TLS and Host.
        context = ssl.create_default_context()
        context.load_verify_locations(certifi.where())
        conn = http.client.HTTPSConnection(host, timeout=6, context=context)
        conn._create_connection = lambda *args, **kwargs: socket.create_connection((addresses[0][4][0], 443), 6)
        try:
            path = quote(parts.path or "/", safe="/%:@-._~")
            if parts.query:
                path += "?" + quote(parts.query, safe="=&%+/:,")
            conn.request("GET", path, headers={"User-Agent": "BusinessOS-Knowledge/1.0", "Accept": "text/html,text/plain"})
            response = conn.getresponse()
            if response.status in (301, 302, 303, 307, 308) and response.getheader("Location"):
                url = urljoin(url, response.getheader("Location"))
                continue
            if response.status != 200 or response.headers.get_content_type() not in ("text/html", "text/plain"):
                raise Invalid("This page is unavailable. Paste the public text instead.")
            data = response.read(2_000_001)
            if len(data) > 2_000_000:
                raise Invalid("Page exceeds 2 MB. Choose a smaller page.")
            if response.headers.get_content_type() == "text/plain":
                return data.decode("utf-8-sig")
            return html_text(data)
        finally:
            conn.close()
    raise Invalid("Too many redirects. Use the final HTTPS address.")


def html_text(data):
    from bs4 import BeautifulSoup
    page = BeautifulSoup(data, "html.parser")
    for item in page.select("script,style,nav,footer,noscript,form,svg,iframe,template,head"):
        item.decompose()
    return (page.find("main") or page).get_text("\n", strip=True)


def table(rows, name=""):
    header = None
    for i, row in enumerate(rows):
        if i > 10000 or len(row) > 150:
            raise Invalid("Keep each sheet under 10,000 rows and 150 columns.")
        values = [str(x).strip() if x is not None else "" for x in row]
        if not any(values):
            continue
        if header is None:
            header = values
            yield " | ".join(values)
            continue
        cells = [f"{header[j]}: {v}" if j < len(header) and header[j] else v
                 for j, v in enumerate(values) if v]
        yield " | ".join(([name] if name else []) + cells)


def extract(kind, data):
    if kind == "web":
        yield public_page(data.decode())
    elif kind in ("txt", "md"):
        yield data.decode("utf-8-sig")
    elif kind == "csv":
        yield from table(csv.reader(io.StringIO(data.decode("utf-8-sig"))))
    elif kind == "pdf":
        from pypdf import PdfReader
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted or len(reader.pages) > 120:
            raise Invalid("Use an unlocked PDF with up to 120 pages.")
        for page in reader.pages:
            yield page.extract_text() or ""
    elif kind == "xls":
        import xlrd
        book = xlrd.open_workbook(file_contents=data, on_demand=True)
        for sheet in book.sheets():
            if sheet.visibility == 0:
                yield from table((sheet.row_values(i) for i in range(sheet.nrows)), sheet.name)
    elif kind in ("docx", "xlsx"):
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            if len(archive.filelist) > 1500 or sum(x.file_size for x in archive.filelist) > 30_000_000:
                raise Invalid("Expanded document is too large.")
        if kind == "docx":
            import docx
            document = docx.Document(io.BytesIO(data))
            for block in document.iter_inner_content():
                if hasattr(block, "rows"):
                    yield from table(([cell.text for cell in row.cells] for row in block.rows))
                else:
                    yield block.text
        else:
            import openpyxl
            book = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True, keep_links=False)
            for sheet in book.worksheets:
                if sheet.sheet_state == "visible":
                    yield from table(sheet.iter_rows(values_only=True), sheet.title)
            book.close()


if __name__ == "__main__":
    try:
        chunks = []
        total = 0
        for chunk in extract(sys.argv[1], sys.stdin.buffer.read(5_000_001)):
            chunk = chunk.strip()
            if not chunk:
                continue
            total += len(chunk) + 1
            if total > 150001:
                raise Invalid("Limit each source to 150,000 characters. Split this document.")
            chunks.append(chunk)
        if not chunks:
            raise Invalid("No readable text found. Use a text-based document or paste the content.")
        print(json.dumps({"body": "\n".join(chunks)}))
    except Invalid as error:
        print(json.dumps({"error": str(error)}))
    except Exception:
        print(json.dumps({"error": "Could not read this source. Check its format and accessibility."}))
