"""Parse the numbered CSE admissions roster. Do not persist the source PDF."""
import base64
from datetime import datetime
import re
import warnings
from io import BytesIO

from PIL import Image
from pypdf import PdfReader

ROW = re.compile(
    r"\b(\d{1,3})\s+([0-9]{10})\s+([A-Za-z .'-]+?)\s+AUC Regular D (0[1-8]) (?:Male|Female) ([0-9-]{10})\b"
)


def read_roster(raw):
    pdf = PdfReader(BytesIO(raw))
    if pdf.is_encrypted or not 1 <= len(pdf.pages) <= 30:
        raise ValueError
    rows = []
    seen = set()
    for page in pdf.pages:
        text = " ".join(page.extract_text().split())
        records = ROW.findall(text)
        # The resource dictionary is shared by all pages. Use only drawn images.
        images = [args[0] for args, op in page.get_contents().operations if op == b"Do"]
        if len(records) != len(images) or len(re.findall(r"\b\d{10}\b", text)) != len(records):
            raise ValueError
        for (serial, code, name, semester, dob), key in zip(records, images):
            if int(serial) != len(rows) + 1 or key != f"/I{serial}" or code in seen:
                raise ValueError
            if not name.strip() or len(name) > 65:
                raise ValueError
            seen.add(code)
            obj = page["/Resources"]["/XObject"][key]
            if obj["/Filter"] != "/DCTDecode":
                raise ValueError
            with warnings.catch_warnings():
                warnings.simplefilter("error", Image.DecompressionBombWarning)
                with Image.open(BytesIO(obj.get_data()), formats=["JPEG"]) as image:
                    if image.width * image.height > 4_000_000:
                        raise ValueError
                    image.thumbnail((320, 400))
                    buf = BytesIO()
                    image.convert("RGB").save(buf, "JPEG", quality=88)
            photo = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
            rows.append((code, name.strip(), int(semester), photo, datetime.strptime(dob, "%d-%m-%Y").date().isoformat()))
    if not rows:
        raise ValueError
    return rows
