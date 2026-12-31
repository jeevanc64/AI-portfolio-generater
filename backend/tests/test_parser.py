import io
import unittest

from docx import Document
from fastapi import HTTPException, UploadFile

from app.services.parser import MAX_UPLOAD_BYTES, extract_text_from_file


class ParserTests(unittest.IsolatedAsyncioTestCase):
    async def test_extract_valid_txt_file(self):
        content = b"Senior Python engineer with 6 years of FastAPI experience."
        upload = UploadFile(filename="resume.txt", file=io.BytesIO(content))
        extracted = await extract_text_from_file(upload)
        self.assertEqual(extracted, content.decode("utf-8"))

    async def test_extract_valid_docx_file(self):
        doc = Document()
        doc.add_paragraph("Full-stack developer experienced in Python, FastAPI, and React.")
        buf = io.BytesIO()
        doc.save(buf)
        buf.seek(0)

        upload = UploadFile(filename="resume.docx", file=buf)
        extracted = await extract_text_from_file(upload)
        self.assertIn("Full-stack developer", extracted)

    async def test_rejects_unsupported_extension(self):
        upload = UploadFile(filename="malware.exe", file=io.BytesIO(b"hello world" * 5))
        with self.assertRaises(HTTPException) as ctx:
            await extract_text_from_file(upload)
        self.assertEqual(ctx.exception.status_code, 400)

    async def test_rejects_empty_file(self):
        upload = UploadFile(filename="resume.txt", file=io.BytesIO(b""))
        with self.assertRaises(HTTPException) as ctx:
            await extract_text_from_file(upload)
        self.assertEqual(ctx.exception.status_code, 400)

    async def test_rejects_too_short_text(self):
        upload = UploadFile(filename="resume.txt", file=io.BytesIO(b"Too short"))
        with self.assertRaises(HTTPException) as ctx:
            await extract_text_from_file(upload)
        self.assertEqual(ctx.exception.status_code, 400)

    async def test_rejects_oversized_upload(self):
        oversized = b"a" * (MAX_UPLOAD_BYTES + 1)
        upload = UploadFile(filename="resume.txt", file=io.BytesIO(oversized))
        with self.assertRaises(HTTPException) as ctx:
            await extract_text_from_file(upload)
        self.assertEqual(ctx.exception.status_code, 413)


if __name__ == "__main__":
    unittest.main()
