"""CampusOS • Mohammed Waseem A. Small relational store for one department."""

import hashlib
import hmac
import os
import secrets
import sqlite3
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

from .registers import apply_registers

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")
DEMO = os.getenv("DEMO_MODE", "true").lower() == "true"
PG = os.getenv("DATABASE_URL", "")
AUTH = os.getenv("SUPABASE_URL", "").rstrip("/")
PUBLISHABLE = os.getenv("SUPABASE_PUBLISHABLE_KEY", "")
ADMIN = os.getenv("ADMIN_EMAIL", "").strip().lower()
DBFILE = os.getenv(
    "CAMPUS_DB", str(ROOT / ("demo.sqlite3" if DEMO else "campus.sqlite3"))
)
ROLES = ("student", "faculty", "hod", "placement", "admin")
COURSES = {
    "CS3501": "Compiler Design",
    "CS3551": "Distributed Computing",
    "CCS366": "Software Testing",
    "CCS375": "Web Technologies",
    "CS3591": "Computer Networks",
}
TIMES = ["09:00", "10:00", "11:15", "13:30", "14:30"]


def today():
    return datetime.now(ZoneInfo("Asia/Kolkata")).date()


def password(text, stored=None):
    salt = bytes.fromhex(stored.split(".")[0]) if stored else secrets.token_bytes(16)
    derived = hashlib.scrypt(text.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    result = salt.hex() + "." + derived.hex()
    return hmac.compare_digest(result, stored) if stored else result


class DB:
    def __enter__(self):
        if PG:
            import psycopg
            from psycopg.rows import dict_row

            self.conn = psycopg.connect(
                PG, row_factory=dict_row, prepare_threshold=None
            )
            self.conn.execute("SET LOCAL search_path TO campus")
        else:
            self.conn = sqlite3.connect(DBFILE, timeout=10)
            self.conn.row_factory = sqlite3.Row
            self.conn.execute("PRAGMA foreign_keys=ON")
        return self

    def __exit__(self, exc, *_):
        try:
            if exc:
                self.conn.rollback()
            else:
                self.conn.commit()
        finally:
            self.conn.close()

    def run(self, sql, *args):
        return self.conn.execute(sql.replace("?", "%s") if PG else sql, args)

    def all(self, sql, *args):
        return [dict(x) for x in self.run(sql, *args).fetchall()]

    def one(self, sql, *args):
        rows = self.all(sql, *args)
        return rows[0] if rows else None


SCHEMA = """
CREATE TABLE IF NOT EXISTS people (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, role TEXT NOT NULL, secret TEXT NOT NULL, cgpa REAL, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS enrolments (
 uid TEXT PRIMARY KEY REFERENCES people,
 department TEXT NOT NULL,
 source_semester INTEGER NOT NULL,
 birth_check TEXT NOT NULL,
 invite_hash TEXT,
 expires BIGINT
);
CREATE TABLE IF NOT EXISTS student_attempts (
 token_hash TEXT PRIMARY KEY,
 failures INTEGER NOT NULL,
 until_time BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS student_devices (
 uid TEXT PRIMARY KEY REFERENCES enrolments,
 token_hash TEXT UNIQUE NOT NULL,
 expires BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS student_register (
 uid TEXT PRIMARY KEY REFERENCES enrolments,
 source_code TEXT UNIQUE NOT NULL,
 register_no TEXT UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS profiles (
 uid TEXT PRIMARY KEY REFERENCES people,
 nickname TEXT NOT NULL,
 headline TEXT NOT NULL,
 photo TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
 uid TEXT REFERENCES people,
 semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 7),
 cgpa REAL NOT NULL CHECK (cgpa BETWEEN 0 AND 10),
 PRIMARY KEY (uid, semester)
);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, uid TEXT REFERENCES people, expiry BIGINT);
CREATE TABLE IF NOT EXISTS schedule (day INTEGER, slot INTEGER, course TEXT, room TEXT, PRIMARY KEY(day,slot));
CREATE TABLE IF NOT EXISTS attendance (uid TEXT REFERENCES people, course TEXT, day TEXT, slot INTEGER, present INTEGER, PRIMARY KEY(uid,day,slot));
CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, course TEXT, day TEXT, slot INTEGER, expiry BIGINT);
CREATE TABLE IF NOT EXISTS marks (uid TEXT REFERENCES people,course TEXT,score REAL,PRIMARY KEY(uid,course));
CREATE TABLE IF NOT EXISTS work (id TEXT PRIMARY KEY,course TEXT,title TEXT,body TEXT,due TEXT);
CREATE TABLE IF NOT EXISTS answers (work_id TEXT REFERENCES work,uid TEXT REFERENCES people,body TEXT,submitted TEXT,score REAL,feedback TEXT,PRIMARY KEY(work_id,uid));
CREATE TABLE IF NOT EXISTS drives (id TEXT PRIMARY KEY,company TEXT,title TEXT,minimum REAL,due TEXT,body TEXT);
CREATE TABLE IF NOT EXISTS applications (drive TEXT REFERENCES drives,uid TEXT REFERENCES people,status TEXT,PRIMARY KEY(drive,uid));
CREATE TABLE IF NOT EXISTS board (id TEXT PRIMARY KEY,uid TEXT REFERENCES people,kind TEXT,title TEXT,body TEXT,day TEXT,created BIGINT);
CREATE TABLE IF NOT EXISTS rsvp (post TEXT REFERENCES board,uid TEXT REFERENCES people,PRIMARY KEY(post,uid));
CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY,uid TEXT REFERENCES people,title TEXT,due TEXT,done INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY,uid TEXT REFERENCES people,title TEXT,pages TEXT);
"""


def init():
    if DEMO and (AUTH or PG or PUBLISHABLE):
        raise RuntimeError(
            "Set DEMO_MODE=false before using cloud storage or authentication."
        )
    if bool(AUTH) != bool(PUBLISHABLE) or (AUTH and not AUTH.startswith("https://")):
        raise RuntimeError("Supply both Supabase Auth values and use HTTPS.")
    if not DEMO and not ADMIN:
        raise RuntimeError("Set ADMIN_EMAIL for private mode.")
    with DB() as db:
        if PG:
            db.run("CREATE SCHEMA IF NOT EXISTS campus")
        # Only add example history to the original fictional student once.
        if PG:
            installed = db.one("SELECT to_regclass('campus.history') AS existing")[
                "existing"
            ]
        else:
            installed = db.one(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name='history'"
            )
        for sql in SCHEMA.split(";"):
            if sql.strip():
                db.run(sql)
        if not DEMO and not AUTH:
            apply_registers(db)
        if not db.one("SELECT 1 FROM schedule"):
            for day in range(5):
                for slot in range(5):
                    db.run(
                        "INSERT INTO schedule VALUES(?,?,?,?)",
                        day,
                        slot,
                        list(COURSES)[(day + slot) % 5],
                        ["CSE 201", "Lab 03", "CSE 204", "Lab 01", "CSE 202"][slot],
                    )
        if db.one("SELECT 1 FROM people"):
            if (
                DEMO
                and not installed
                and db.one("SELECT 1 FROM people WHERE id='student'")
            ):
                seed_previous_terms(db)
            return
        if not DEMO:
            if not AUTH:
                pw = os.getenv("ADMIN_PASSWORD", "")
                if len(pw) < 12:
                    raise RuntimeError(
                        "Choose a private ADMIN_PASSWORD of 12+ characters."
                    )
                db.run(
                    "INSERT INTO people VALUES(?,?,?,?,?,NULL,1)",
                    "admin",
                    "Administrator",
                    ADMIN,
                    "admin",
                    password(pw),
                )
            return
        seed(db)
        seed_previous_terms(db)


def seed_previous_terms(db):
    for term, cgpa in enumerate([7.96, 8.22, 8.16, 8.47], 1):
        db.run(
            "INSERT INTO history VALUES(?,?,?) ON CONFLICT DO NOTHING",
            "student",
            term,
            cgpa,
        )


def seed(db):
    import json
    import time

    date = today()

    def later(n):
        return (date + timedelta(days=n)).isoformat()

    for i, (uid, name) in enumerate(
        zip(
            (*ROLES, "s2", "s3", "s4", "s5", "s6"),
            (
                "Mohammed Waseem A",
                "Aditi Raman",
                "Naveen Ali",
                "Riya Kumar",
                "Campus Admin",
                "Sana Ahmed",
                "Arun Raj",
                "Nila Dev",
                "Aarav Das",
                "Leena Noor",
            ),
        )
    ):
        role = uid if uid in ROLES else "student"
        db.run(
            "INSERT INTO people VALUES(?,?,?,?,?,?,1)",
            uid,
            name,
            uid + "@campus.test",
            role,
            "!",
            [8.64, None, None, None, None, 8.2, 9.1, 7.4, 8.9, 6.8][i],
        )
        if role != "student":
            continue
        for j, code in enumerate(COURSES):
            db.run(
                "INSERT INTO marks VALUES(?,?,?)",
                uid,
                code,
                min(99, [88, 92, 80, 94, 85][j] - i * 2 + j % 2),
            )
        n = 0
        for ago in range(1, 36):
            day = date - timedelta(days=ago)
            if day.weekday() >= 5:
                continue
            for slot in range(5):
                code = list(COURSES)[(day.weekday() + slot) % 5]
                present = int(
                    (n * 17 + i * 13) % 125 >= [16, 0, 0, 0, 0, 21, 10, 34, 13, 42][i]
                )
                db.run(
                    "INSERT INTO attendance VALUES(?,?,?,?,?)",
                    uid,
                    code,
                    day.isoformat(),
                    slot,
                    present,
                )
                n += 1
    for row in [
        (
            "a1",
            "CS3501",
            "Lexical analyzer",
            "Write a tokenizer for identifiers and integers. Include two examples and a test.",
            later(1),
        ),
        (
            "a2",
            "CCS375",
            "Responsive portfolio",
            "Build a responsive portfolio page. Share your repository link and describe the design.",
            later(3),
        ),
        (
            "a3",
            "CS3551",
            "Logical clocks",
            "Compare Lamport and vector clocks using a three-process example.",
            later(5),
        ),
    ]:
        db.run("INSERT INTO work VALUES(?,?,?,?,?)", *row)
    for row in [
        (
            "d1",
            "Northstar Labs",
            "AI application intern",
            8.0,
            later(4),
            "Remote · Python, APIs and SQL. Portfolio review followed by a technical discussion.",
        ),
        (
            "d2",
            "Pixel Grove",
            "Frontend intern",
            7.0,
            later(7),
            "Chennai · React, CSS and TypeScript. Bring a responsive UI sample.",
        ),
        (
            "d3",
            "Aster Systems",
            "Data engineering intern",
            9.0,
            later(9),
            "Hybrid · SQL and data modelling. Two interview rounds.",
        ),
    ]:
        db.run("INSERT INTO drives VALUES(?,?,?,?,?,?)", *row)
    for k, (kind, title, body, n) in enumerate(
        [
            (
                "Event",
                "Code & Create",
                "Build a campus tool with a team of three. Meet in the innovation lab at 10 AM.",
                6,
            ),
            (
                "Notice",
                "Internal assessments",
                "The assessment timetable is ready for review in the department office.",
                0,
            ),
            (
                "Team",
                "Looking for a UI developer",
                "Join our accessibility project. Meet at the design club this Friday.",
                0,
            ),
            (
                "Exam",
                "Compiler Design · Internal I",
                "Room CSE 201, 9 AM. Revise lexical analysis and parsing.",
                8,
            ),
        ]
    ):
        db.run(
            "INSERT INTO board VALUES(?,?,?,?,?,?,?)",
            str(k),
            "faculty",
            kind,
            title,
            body,
            later(n),
            int(time.time() * 1000) - k * 60000,
        )
    db.run(
        "INSERT INTO tasks VALUES(?,?,?,?,0)",
        "t1",
        "student",
        "Review compiler notes",
        later(1),
    )
    db.run(
        "INSERT INTO notes VALUES(?,?,?,?)",
        "n1",
        "student",
        "Compiler Design · Unit 1",
        json.dumps(
            [
                "Lexical analysis converts source code into a stream of tokens. A token is a category such as identifier, integer or operator. A lexeme is the actual text matched in the source. The lexer typically skips whitespace and comments.",
                "Parsing checks whether the sequence of tokens follows the grammar. A parser builds a syntax tree. A context-free grammar describes valid program structure through production rules.",
                "A symbol table records names and their attributes, such as type and scope. Semantic analysis checks types and declarations. Code generation translates an intermediate representation to target instructions.",
            ]
        ),
    )
