"""Run with python -m unittest discover -v. Only a temporary sample database is used."""

import io
import os
import tempfile
import unittest
from contextlib import ExitStack
from unittest.mock import patch

from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from server import main, store
from server.study import answer


class CampusTests(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        tmp = stack.enter_context(tempfile.TemporaryDirectory())
        for module, settings in [
            (
                store,
                {
                    "DBFILE": tmp + "/test.sqlite",
                    "PG": "",
                    "DEMO": True,
                    "AUTH": "",
                    "PUBLISHABLE": "",
                },
            ),
            (main, {"DEMO": True, "AUTH": "", "secure": False}),
        ]:
            stack.enter_context(patch.multiple(module, **settings))
        self.c = stack.enter_context(TestClient(main.app, headers={"X-Campus": "1"}))
        self.today = store.today().isoformat()

    def post(self, path, body, status=200):
        r = self.c.post("/api/" + path, json=body)
        self.assertEqual(status, r.status_code, r.text[:200])
        return r.json()

    def login(self, role):
        self.post("login", {"mode": "demo", "role": role})
        self.assertEqual(self.get("me")["role"], role)

    def get(self, field):
        r = self.c.get("/api/state")
        self.assertEqual(r.status_code, 200)
        return r.json()[field]

    def test_auth_and_roles(self):
        self.assertEqual(self.c.get("/api/state").status_code, 401)
        for role in store.ROLES:
            self.login(role)
        self.login("student")
        self.assertEqual(len(self.get("people")), 1)
        for action in [
            "attendance",
            "code",
            "mark",
            "schedule",
            "grade",
            "status",
            "drive",
            "work",
            "cgpa",
            "person",
        ]:
            self.post("do/" + action, {}, 403)
        self.post("do/post", {"kind": "Notice"}, 403)
        self.post("logout", {})
        self.assertEqual(self.c.get("/api/state").status_code, 401)

    def test_registration_and_account_access(self):
        data = {
            "email": "learner@example.test",
            "name": "New user",
            "password": "correct-example-pass",
            "role": "admin",
        }
        self.post("login", dict(data, mode="register"))
        user = self.get("me")
        self.assertEqual(user["role"], "student")
        self.post("logout", {})
        self.post("login", dict(data, mode="login"))
        self.login("admin")
        self.post("do/person", {"id": user["id"], "role": "faculty", "active": True})
        self.post("login", dict(data, mode="login"))
        self.assertEqual(self.get("me")["role"], "faculty")
        self.login("admin")
        self.post("do/person", {"id": user["id"], "role": "student", "active": False})
        self.post("login", dict(data, mode="login"), 403)

    def test_coursework(self):
        self.login("faculty")
        self.post(
            "do/work",
            {
                "course": "CS3501",
                "title": "Tokenizer",
                "body": "Test",
                "due": self.today,
            },
        )
        wid = self.get("work")[0]["id"]
        self.login("student")
        self.post("do/submit", {"id": wid, "body": "My work"})
        self.login("faculty")
        grade = {"id": wid, "uid": "student", "feedback": "Good", "score": 95}
        self.post("do/grade", dict(grade, score=101), 400)
        self.post("do/grade", grade)
        self.login("student")
        self.assertEqual(self.get("answers")[0]["score"], 95)
        self.post("do/submit", {"id": wid, "body": "Changed"}, 400)

    def test_attendance_qr_and_marks(self):
        self.login("faculty")
        session = {"day": self.today, "slot": 1, "course": "CS3501"}
        self.post("do/attendance", dict(session, records={"student": False}))
        code = self.post("do/code", session)
        self.assertTrue(code["qr"].startswith("data:image/svg+xml"))
        self.post("do/mark", {"course": "CS3501", "uid": "student", "score": 82})
        self.login("student")
        self.post("do/checkin", {"code": "BAD"}, 400)
        for _ in range(2):
            self.post("do/checkin", code)
        records = [a for a in self.get("attendance") if a["day"] == self.today]
        self.assertEqual([x["present"] for x in records], [1])
        self.assertEqual(
            next(x["score"] for x in self.get("marks") if x["course"] == "CS3501"), 82
        )

    def test_placements(self):
        self.login("placement")
        self.post(
            "do/drive",
            {
                "company": "Test",
                "title": "Engineer",
                "minimum": 7,
                "body": "Demo",
                "due": self.today,
            },
        )
        wid = self.get("drives")[0]["id"]
        self.login("student")
        self.post("do/apply", {"id": "d3"}, 400)
        self.post("do/apply", {"id": wid})
        self.login("placement")
        self.post("do/status", {"id": wid, "uid": "student", "status": "Interview"})
        self.login("student")
        self.assertEqual(self.get("applications")[0]["status"], "Interview")

    def test_board_schedule_and_privacy(self):
        self.login("hod")
        self.post(
            "do/schedule", {"course": "CS3501", "slot": 0, "day": 0, "room": "Lab 15"}
        )
        self.post(
            "do/post",
            {"kind": "Event", "title": "Fair", "body": "Lab", "day": self.today},
        )
        pid = self.get("board")[0]["id"]
        self.login("student")
        self.assertEqual(self.get("schedule")[0]["room"], "Lab 15")
        self.post("do/rsvp", {"id": pid})
        self.assertEqual(self.get("board")[0]["joined"], 1)
        self.post("do/remove", {"id": pid}, 403)
        self.post("do/task", {"title": "Study", "due": self.today})
        self.login("faculty")
        self.assertFalse(self.get("tasks"))
        self.post("study", {"id": "n1", "mode": "Ask", "question": "token"}, 400)

    def test_local_study(self):
        self.login("student")
        for mode in ["Quiz", "Flashcards", "Summary", "Plan", "Ask"]:
            result = self.post("study", {"mode": mode, "id": "n1", "question": "token"})
            self.assertTrue(result["sources"])
            self.assertFalse(result["cloud"])
        file = self.c.post(
            "/api/upload",
            files={"file": ("notes.txt", b"Workflows are sequences of tasks.")},
        )
        self.assertEqual(file.status_code, 200)
        self.assertEqual(
            self.c.post(
                "/api/upload", files={"file": ("broken.pdf", b"bad")}
            ).status_code,
            400,
        )
        self.post("do/deleteNote", file.json())
        self.assertEqual(len(self.get("notes")), 1)

    def test_pdf(self):
        pdf = PdfWriter()
        page = pdf.add_blank_page(420, 300)
        font = DictionaryObject(
            {
                NameObject("/Type"): NameObject("/Font"),
                NameObject("/Subtype"): NameObject("/Type1"),
                NameObject("/BaseFont"): NameObject("/Helvetica"),
            }
        )
        page[NameObject("/Resources")] = DictionaryObject(
            {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})}
        )
        stream = DecodedStreamObject()
        stream.set_data(b"BT /F1 12 Tf 20 150 Td (Parsing checks syntax.) Tj ET")
        page[NameObject("/Contents")] = stream
        data = io.BytesIO()
        pdf.write(data)
        self.login("student")
        r = self.c.post("/api/upload", files={"file": ("unit.pdf", data.getvalue())})
        self.assertEqual(r.status_code, 200)
        out = self.post(
            "study", {"id": r.json()["id"], "mode": "Ask", "question": "syntax"}
        )
        self.assertIn("Parsing", out["text"])
        self.assertEqual(out["sources"][0]["page"], 1)

    def test_cloud_payload_mock(self):
        with (
            patch.dict(os.environ, OPENROUTER_API_KEY="demo", OPENROUTER_MODEL="test"),
            patch("server.study.httpx.post") as mock,
        ):
            mock.return_value.json.return_value = {
                "choices": [{"message": {"content": "response [1]"}}]
            }
            out = answer(["A page of sample text."], "text", "Ask", True)
            self.assertTrue(out["cloud"])
            self.assertIn(
                "A page of sample text.",
                mock.call_args.kwargs["json"]["messages"][1]["content"],
            )

    def test_photo_storage(self):
        self.login("student")
        self.post("do/profile", {"photo": "data:image/jpeg;base64,bad!"}, 400)
        self.post(
            "do/profile", {"photo": "data:image/jpeg;base64,bm90IGFuIGltYWdl"}, 400
        )
        self.post("do/profile", {"photo": ""})
        self.assertEqual(self.get("profile")["photo"], "")

    def test_history_and_profile(self):
        self.login("student")
        self.assertEqual(len(self.get("history")), 4)
        self.post(
            "do/profile",
            {"nickname": "Waseem", "headline": "CSE 2028", "role": "admin"},
        )
        self.assertEqual(self.get("me")["role"], "student")
        self.post("do/profile", {"photo": "data:text/html;base64,AAAA"}, 400)
        data = {"uid": "student", "semester": 3, "cgpa": 8.8}
        self.post("do/semester", data, 403)
        self.login("hod")
        self.assertEqual(self.get("profile")["nickname"], "")
        self.post("do/semester", dict(data, semester=0), 400)
        self.post("do/semester", data)
        self.login("student")
        self.assertEqual(self.get("history")[2]["cgpa"], 8.8)
        self.assertEqual(self.get("me")["cgpa"], 8.64)
        self.assertEqual(self.get("profile")["headline"], "CSE 2028")
        self.login("hod")
        self.post("do/removeSemester", data)
        self.login("student")
        self.assertEqual(len(self.get("history")), 3)
