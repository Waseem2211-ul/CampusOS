"""CampusOS • Mohammed Waseem A | Single-department teaching project."""

import base64
import hashlib
import json
import os
import re
import secrets
import time
from contextlib import asynccontextmanager
from datetime import date
from uuid import uuid4

import httpx
from fastapi import (
    APIRouter,
    Depends,
    FastAPI,
    HTTPException,
    Request,
    Response,
    UploadFile,
)
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

from .store import (
    ADMIN,
    AUTH,
    COURSES,
    DB,
    DEMO,
    PUBLISHABLE,
    ROLES,
    ROOT,
    TIMES,
    init,
    password,
    today,
)
from .roster import read_roster
from .registers import apply_registers, register_map
from .study import answer, cloud_ready, extract


@asynccontextmanager
async def lifespan(app):
    init()
    yield


app = FastAPI(title="CampusOS | Mohammed Waseem A", lifespan=lifespan)
api = APIRouter(prefix="/api")
secure = os.getenv("COOKIE_SECURE", "false").lower() == "true"


def check(condition, msg="Permission denied", status=400):
    if not condition:
        raise HTTPException(status, msg)


def new():
    return uuid4().hex


def now():
    return int(time.time())


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


@app.middleware("http")
async def boundary(req: Request, call_next):
    if req.url.path.startswith("/api/"):
        if req.method == "POST" and req.headers.get("x-campus") != "1":
            return Response(status_code=403)
        if int(req.headers.get("content-length", "0")) > 6_000_000:
            return Response(status_code=413)
    res = await call_next(req)
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["X-Frame-Options"] = "DENY"
    if req.url.path.startswith("/api/"):
        res.headers["Cache-Control"] = "no-store"
    return res


def database():
    with DB() as db:
        yield db


db_dependency = Depends(database)


def who(req: Request, db=db_dependency):
    u = db.one(
        "SELECT id,name,email,role,cgpa,active FROM people JOIN sessions ON uid=id WHERE token=? AND expiry>? AND active=1",
        digest(req.cookies.get("campus", "")),
        now(),
    )
    check(u, "Please sign in again.", 401)
    return u


user_dependency = Depends(who)


def value(data, key, limit=140):
    s = data.get(key, "")
    check(
        isinstance(s, str) and 0 < len(s.strip()) <= limit,
        f"Check {key} (1–{limit} characters).",
    )
    return s.strip()


def number(data, key, high, integer=False):
    try:
        n = float(data.get(key))
    except (TypeError, ValueError):
        raise HTTPException(400, "Enter a number for " + key)
    check(0 <= n <= high and (not integer or n.is_integer()), "Check " + key)
    return int(n) if integer else n


def day(data, key="day", future=False):
    try:
        d = date.fromisoformat(value(data, key, 10))
    except ValueError:
        raise HTTPException(400, "Use a valid date.")
    check(not future or d >= today(), "Please choose today or later.")
    return d.isoformat()


@api.get("/config")
def config(req: Request):
    return {
        "session": bool(req.cookies.get("campus")),
        "demo": DEMO,
        "cloud": cloud_ready(),
        "courses": COURSES,
        "times": TIMES,
        "today": today(),
        "auth": bool(AUTH),
    }


def supabase(mode, email, pw, name):
    suffix = "signup" if mode == "register" else "token?grant_type=password"
    payload = {"email": email, "password": pw}
    if mode == "register":
        payload["data"] = {"name": name}
    try:
        res = httpx.post(
            AUTH + "/auth/v1/" + suffix,
            headers={"apikey": PUBLISHABLE},
            json=payload,
            timeout=12,
        )
        profile = res.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Cannot reach Supabase Auth.")
    check(res.is_success, "Check your login details or confirm your email.", 401)
    if mode == "register" and not profile.get("access_token"):
        return None
    person = profile.get("user", {})
    check(
        person.get("email_confirmed_at") and person.get("email", "").lower() == email,
        "Confirm your email before login.",
        403,
    )
    return person


@api.post("/roster/import")
def import_roster(file: UploadFile, u=user_dependency, db=db_dependency):
    check(u["role"] == "admin" and not DEMO and not AUTH, "Administrator required.", 403)
    raw = file.file.read(5_000_001)
    check(len(raw) <= 5_000_000, "Use a roster under 5 MB.", 413)
    try:
        rows = read_roster(raw)
        plan = os.getenv("CSE_REGISTER_PLAN")
        if plan:
            register_map([(row[0], row[1]) for row in rows], plan)
    except Exception:
        raise HTTPException(400, "Cannot match the CSE rows and photos. No records saved.") from None
    added = 0
    for code, name, semester, photo, dob in rows:
        # Numeric usernames cannot be claimed via the email registration form.
        old = db.one(
            """SELECT p.name FROM people p LEFT JOIN student_register r ON p.id=r.uid
               WHERE p.email=? OR r.source_code=?""", code, code,
        )
        if old:
            check(old["name"] == name, "Conflicting student code. Import cancelled.", 409)
            continue
        uid = new()
        db.run("INSERT INTO people VALUES(?,?,?,?,?,NULL,1)", uid, name, code, "student", "!")
        db.run("INSERT INTO enrolments VALUES(?,?,?,?,NULL,NULL)", uid, "CSE", semester, password(dob))
        db.run("INSERT INTO profiles VALUES(?,?,?,?)", uid, "", "", photo)
        added += 1
    apply_registers(db)
    return {"added": added, "skipped": len(rows) - added}


@api.post("/roster/invite")
def invite(data: dict, u=user_dependency, db=db_dependency):
    check(u["role"] == "admin" and not DEMO and not AUTH, "Administrator required.", 403)
    token = secrets.token_urlsafe(18)
    changed = db.run(
        """UPDATE enrolments SET invite_hash=?, expires=? WHERE uid=? AND uid IN
        (SELECT id FROM people WHERE role='student' AND active=1)""",
        digest(token), now() + 86400, value(data, "id"),
    )
    check(changed.rowcount == 1, "Student is unavailable.", 409)
    return {"token": token}


@api.get("/roster/photo/{uid}")
def roster_photo(uid: str, u=user_dependency, db=db_dependency):
    check(u["role"] == "admin" and not DEMO, "Administrator required.", 403)
    return db.one("SELECT photo FROM profiles JOIN enrolments USING(uid) WHERE uid=?", uid) or {"photo": ""}


DEVICE_AGE = 90 * 24 * 60 * 60


def student_login(data, req, res, db):
    check(not DEMO and not AUTH, "Student access unavailable.", 403)
    number = value(data, "register", 12)
    check(re.fullmatch(r"[0-9]{12}", number), "Enter your 12-digit register number.")
    dob = day(data, "dob")
    invite = data.get("invite", "")
    check(isinstance(invite, str) and len(invite) <= 64, "Invalid activation link.")
    token = invite or req.cookies.get("campus_device", "")
    failure = "Check your details. On a new browser, open your private activation link first."
    check(token, failure, 401)
    key = digest(token)
    # Verify possession before checking the birthday. Bind to a single account.
    match = ("e.invite_hash=? AND e.expires>?" if invite else
             "d.token_hash=? AND d.expires>?")
    user = db.one(
        """SELECT p.id,p.active,e.birth_check FROM people p
           JOIN enrolments e ON p.id=e.uid
           LEFT JOIN student_devices d ON p.id=d.uid
           WHERE p.active=1 AND p.role='student' AND p.email=? AND """ + match,
        number, key, now(),
    )
    check(user, failure, 401)
    uid = user["id"]
    # Limit failed birthday checks per private link or device. Return normally
    # so the counter is committed even on a failed sign-in.
    db.run("DELETE FROM student_attempts WHERE until_time<=?", now())
    attempt = db.one("SELECT failures FROM student_attempts WHERE token_hash=?", key)
    check(not attempt or attempt["failures"] < 5, "Try again in 15 minutes.", 429)
    if not password(dob, user["birth_check"]):
        db.run("""INSERT INTO student_attempts VALUES(?,1,?)
                  ON CONFLICT(token_hash) DO UPDATE SET failures=student_attempts.failures+1""",
               key, now() + 900)
        return None
    db.run("DELETE FROM student_attempts WHERE token_hash=?", key)
    if invite:
        used = db.run(
            """UPDATE enrolments SET invite_hash=NULL, expires=NULL
            WHERE uid=? AND invite_hash=? AND expires>?""", uid, key, now(),
        )
        check(used.rowcount == 1, failure, 401)
        device = secrets.token_urlsafe(32)
        db.run("""INSERT INTO student_devices VALUES(?,?,?)
                  ON CONFLICT(uid) DO UPDATE SET token_hash=excluded.token_hash, expires=excluded.expires""",
               uid, digest(device), now() + DEVICE_AGE)
        db.run("DELETE FROM sessions WHERE uid=?", uid)
        res.set_cookie("campus_device", device, max_age=DEVICE_AGE, httponly=True,
                       secure=secure, samesite="lax", path="/api/login")
    return user


@api.post("/login")
def login(data: dict, req: Request, res: Response, db=db_dependency):
    mode = value(data, "mode")
    check(mode in ("demo", "login", "register", "student"), "Check sign-in mode.")
    if mode == "student":
        user = student_login(data, req, res, db)
        if not user:
            return JSONResponse({"detail": "Check your register number and date of birth."}, status_code=401)
    elif mode == "demo":
        uid = value(data, "role")
        check(DEMO and uid in ROLES, "Demo unavailable.", 403)
        user = db.one("SELECT * FROM people WHERE id=?", uid)
    else:
        email = value(data, "email", 200).lower()
        check(re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email), "Use a valid email.")
        pw = data.get("password", "")
        check(
            isinstance(pw, str) and 8 <= len(pw) <= 128,
            "Use 8–128 characters for your password.",
        )
        name = value(data, "name", 65) if mode == "register" else ""
        user = db.one("SELECT * FROM people WHERE email=?", email)
        if AUTH:
            profile = supabase(mode, email, pw, name)
            if not profile:
                return {"message": "Check your email to confirm, then sign in."}
            uid = profile["id"]
            if not user:
                display = str(
                    (profile.get("user_metadata") or {}).get("name")
                    or email.split("@")[0]
                )[:65]
                db.run(
                    "INSERT INTO people VALUES(?,?,?,?,?,NULL,1)",
                    uid,
                    display,
                    email,
                    "admin" if email == ADMIN else "student",
                    "!",
                )
            user = db.one("SELECT * FROM people WHERE id=?", uid)
        elif mode == "register":
            check(not user, "That email is already registered.")
            uid = new()
            db.run(
                "INSERT INTO people VALUES(?,?,?,?,?,NULL,1)",
                uid,
                name,
                email,
                "student",
                password(pw),
            )
            user = db.one("SELECT * FROM people WHERE id=?", uid)
        else:
            check(
                user and user["secret"] != "!" and password(pw, user["secret"]),
                "Check your sign-in details.",
                401,
            )
    check(user and user["active"], "Account disabled.", 403)
    token = secrets.token_urlsafe(32)
    db.run("DELETE FROM sessions WHERE expiry<=?", now())
    db.run(
        "INSERT INTO sessions VALUES(?,?,?)", digest(token), user["id"], now() + 28800
    )
    res.set_cookie(
        "campus", token, max_age=28800, httponly=True, samesite="lax", secure=secure
    )
    return {"ok": True}


@api.post("/logout")
def logout(req: Request, res: Response, db=db_dependency):
    db.run("DELETE FROM sessions WHERE token=?", digest(req.cookies.get("campus", "")))
    res.delete_cookie("campus")
    return {"ok": True}


@api.get("/state")
def state(u=user_dependency, db=db_dependency):
    uid, role = u["id"], u["role"]
    academics = role in ("faculty", "hod", "admin")
    careers = role in ("placement", "admin", "hod")

    def scoped(query, staff):
        return db.all(query) if staff else db.all(query + " WHERE uid=?", uid)

    roster = (
        "SELECT id,name,email,role,cgpa,active,department,source_semester, "
        "CASE WHEN e.uid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM student_devices sd WHERE sd.uid=e.uid AND sd.expires>?) THEN 1 ELSE 0 END AS pending_activation "
        "FROM people LEFT JOIN enrolments e ON people.id=e.uid"
        if role == "admin"
        else "SELECT id,name,role,cgpa,active FROM people WHERE role='student' AND active=1"
    )
    return {
        "me": u,
        "profile": db.one(
            "SELECT nickname,headline,photo FROM profiles WHERE uid=?", uid
        )
        or {"nickname": "", "headline": "", "photo": ""},
        "history": (
            db.all("SELECT uid,semester,cgpa FROM history ORDER BY uid,semester")
            if role in ("admin", "hod")
            else db.all(
                "SELECT uid,semester,cgpa FROM history WHERE uid=? ORDER BY semester",
                uid,
            )
        ),
        "today": today(),
        "people": db.all(roster + " ORDER BY name", *((now(),) if role == "admin" else ())) if role != "student" else [u],
        "schedule": db.all("SELECT * FROM schedule ORDER BY day,slot"),
        "attendance": scoped("SELECT * FROM attendance", academics),
        "marks": scoped("SELECT * FROM marks", academics),
        "work": db.all("SELECT * FROM work ORDER BY due"),
        "answers": scoped("SELECT * FROM answers", academics),
        "drives": db.all("SELECT * FROM drives ORDER BY due"),
        "applications": scoped("SELECT * FROM applications", careers),
        "board": db.all(
            """SELECT b.*,p.name,(SELECT count(*) FROM rsvp WHERE post=b.id) AS total,
            (SELECT count(*) FROM rsvp WHERE post=b.id AND uid=?) AS joined
            FROM board b JOIN people p ON p.id=b.uid ORDER BY created DESC""",
            uid,
        ),
        "tasks": db.all("SELECT * FROM tasks WHERE uid=? ORDER BY done,due", uid),
        "notes": db.all("SELECT id,title FROM notes WHERE uid=? ORDER BY title", uid),
    }


@api.post("/do/{action}")
def change(action: str, d: dict, u=user_dependency, db=db_dependency):
    uid = u["id"]

    def allow(*roles):
        check(u["role"] in roles, "This action requires another role.", 403)

    def student():
        sid = value(d, "uid")
        check(
            db.one(
                "SELECT 1 FROM people WHERE id=? AND role='student' AND active=1", sid
            ),
            "Choose an active student.",
        )
        return sid

    def course():
        code = value(d, "course")
        check(code in COURSES, "Unknown course.")
        return code

    def record(sid, code, when, slot, present):
        db.run(
            """INSERT INTO attendance VALUES(?,?,?,?,?) ON CONFLICT(uid,day,slot)
        DO UPDATE SET present=excluded.present,course=excluded.course""",
            sid,
            code,
            when,
            slot,
            int(present),
        )

    if action == "profile":
        nickname, headline, photo = [
            d.get(k, "") for k in ("nickname", "headline", "photo")
        ]
        check(
            all(isinstance(x, str) for x in (nickname, headline, photo)),
            "Check your profile.",
        )
        check(
            len(nickname) <= 28 and len(headline) <= 90, "Shorten the name or headline."
        )
        if photo:
            header, _, data = photo.partition(",")
            check(
                header == "data:image/jpeg;base64" and len(data) <= 300000,
                "Choose a smaller photo.",
            )
            try:
                image = base64.b64decode(data, validate=True)
            except ValueError:
                raise HTTPException(400, "Invalid photo.")
            check(
                image.startswith(bytes.fromhex("ffd8ff"))
                and image.endswith(bytes.fromhex("ffd9")),
                "Invalid photo.",
            )
        db.run(
            """INSERT INTO profiles VALUES(?,?,?,?) ON CONFLICT(uid)
                DO UPDATE SET nickname=excluded.nickname,headline=excluded.headline,photo=excluded.photo""",
            uid,
            nickname.strip(),
            headline.strip(),
            photo,
        )
    elif action in ("semester", "removeSemester"):
        allow("admin", "hod")
        sid = student()
        term = number(d, "semester", 7, True)
        check(term >= 1, "Choose a past semester from 1 to 7.")
        if action == "removeSemester":
            db.run("DELETE FROM history WHERE uid=? AND semester=?", sid, term)
        else:
            db.run(
                """INSERT INTO history VALUES(?,?,?) ON CONFLICT(uid,semester)
                   DO UPDATE SET cgpa=excluded.cgpa""",
                sid,
                term,
                number(d, "cgpa", 10),
            )
    elif action == "schedule":
        allow("hod", "admin")
        db.run(
            "UPDATE schedule SET course=?,room=? WHERE day=? AND slot=?",
            course(),
            value(d, "room", 30),
            number(d, "day", 4, True),
            number(d, "slot", 4, True),
        )
    elif action in ("attendance", "code"):
        allow("faculty", "admin")
        slot = number(d, "slot", 4, True)
        when = day(d)
        check(when <= today().isoformat(), "Cannot mark future attendance.")
        if action == "attendance":
            records = d.get("records")
            check(isinstance(records, dict) and records, "Missing attendance.")
            valid = {
                x["id"]
                for x in db.all(
                    "SELECT id FROM people WHERE role='student' AND active=1"
                )
            }
            for sid, present in records.items():
                check(
                    sid in valid and type(present) == bool, "Invalid student or status."
                )
                record(sid, course(), when, slot, present)
        else:
            import qrcode
            import qrcode.image.svg

            check(when == today().isoformat(), "Select today to open a QR session.")
            code = secrets.token_hex(4).upper()
            db.run(
                "DELETE FROM codes WHERE expiry<=? OR (day=? AND slot=?)",
                now(),
                when,
                slot,
            )
            db.run(
                "INSERT INTO codes VALUES(?,?,?,?,?)",
                code,
                course(),
                when,
                slot,
                now() + 180,
            )
            qr = qrcode.make(
                code, image_factory=qrcode.image.svg.SvgPathImage, border=2
            )
            return {
                "code": code,
                "qr": "data:image/svg+xml;base64,"
                + base64.b64encode(qr.to_string()).decode(),
            }
    elif action == "checkin":
        allow("student")
        c = db.one(
            "SELECT * FROM codes WHERE code=? AND expiry>?",
            value(d, "code").upper(),
            now(),
        )
        check(c, "Code is invalid or expired.")
        record(uid, c["course"], c["day"], c["slot"], True)
    elif action == "mark":
        allow("faculty", "admin")
        db.run(
            "INSERT INTO marks VALUES(?,?,?) ON CONFLICT(uid,course) DO UPDATE SET score=excluded.score",
            student(),
            course(),
            number(d, "score", 100),
        )
    elif action == "work":
        allow("faculty", "admin")
        db.run(
            "INSERT INTO work VALUES(?,?,?,?,?)",
            new(),
            course(),
            value(d, "title"),
            value(d, "body", 3000),
            day(d, "due", True),
        )
    elif action == "submit":
        allow("student")
        wid = value(d, "id")
        check(
            db.one(
                "SELECT 1 FROM work WHERE id=? AND due>=?", wid, today().isoformat()
            ),
            "Submission closed.",
        )
        res = db.run(
            """INSERT INTO answers VALUES(?,?,?,?,NULL,NULL) ON CONFLICT(work_id,uid)
              DO UPDATE SET body=excluded.body,submitted=excluded.submitted WHERE answers.score IS NULL""",
            wid,
            uid,
            value(d, "body", 8000),
            today().isoformat(),
        )
        check(res.rowcount, "Already graded.")
    elif action == "grade":
        allow("faculty", "admin")
        check(
            db.run(
                "UPDATE answers SET score=?,feedback=? WHERE work_id=? AND uid=?",
                number(d, "score", 100),
                value(d, "feedback", 1000),
                value(d, "id"),
                student(),
            ).rowcount,
            "No submission found.",
        )
    elif action == "drive":
        allow("placement", "admin")
        db.run(
            "INSERT INTO drives VALUES(?,?,?,?,?,?)",
            new(),
            value(d, "company"),
            value(d, "title"),
            number(d, "minimum", 10),
            day(d, "due", True),
            value(d, "body", 2000),
        )
    elif action == "apply":
        allow("student")
        item = db.one("SELECT * FROM drives WHERE id=?", value(d, "id"))
        check(
            item
            and item["due"] >= today().isoformat()
            and u["cgpa"] is not None
            and u["cgpa"] >= item["minimum"],
            "Check deadline and recorded CGPA.",
        )
        db.run(
            "INSERT INTO applications VALUES(?,?,?) ON CONFLICT DO NOTHING",
            item["id"],
            uid,
            "Applied",
        )
    elif action == "status":
        allow("placement", "admin")
        status = value(d, "status")
        check(
            status in ("Applied", "Shortlisted", "Interview", "Selected", "Declined"),
            "Unknown status.",
        )
        check(
            db.run(
                "UPDATE applications SET status=? WHERE uid=? AND drive=?",
                status,
                student(),
                value(d, "id"),
            ).rowcount,
            "Application not found.",
        )
    elif action == "post":
        kind = value(d, "kind")
        check(
            kind in ("Notice", "Exam", "Event", "Team", "Lost & found", "Club"),
            "Unknown category.",
        )
        if kind in ("Notice", "Exam", "Event"):
            allow("admin", "hod", "faculty", "placement")
        db.run(
            "INSERT INTO board VALUES(?,?,?,?,?,?,?)",
            new(),
            uid,
            kind,
            value(d, "title"),
            value(d, "body", 3000),
            day(d, "day", True),
            int(time.time() * 1000),
        )
    elif action == "rsvp":
        pid = value(d, "id")
        check(
            db.one(
                "SELECT 1 FROM board WHERE id=? AND kind IN ('Event','Club') AND day>=?",
                pid,
                today().isoformat(),
            ),
            "Registration closed.",
        )
        if not db.run("DELETE FROM rsvp WHERE post=? AND uid=?", pid, uid).rowcount:
            db.run("INSERT INTO rsvp VALUES(?,?)", pid, uid)
    elif action == "remove":
        pid = value(d, "id")
        check(
            db.one("SELECT 1 FROM board WHERE id=? AND uid=?", pid, uid)
            or u["role"] == "admin",
            "Only the author or admin can remove this.",
            403,
        )
        db.run("DELETE FROM rsvp WHERE post=?", pid)
        db.run("DELETE FROM board WHERE id=?", pid)
    elif action == "task":
        db.run(
            "INSERT INTO tasks VALUES(?,?,?,?,0)",
            new(),
            uid,
            value(d, "title"),
            day(d, "due", True),
        )
    elif action in ("toggle", "deleteTask", "deleteNote"):
        sql = {
            "toggle": "UPDATE tasks SET done=1-done",
            "deleteTask": "DELETE FROM tasks",
            "deleteNote": "DELETE FROM notes",
        }[action]
        db.run(sql + " WHERE id=? AND uid=?", value(d, "id"), uid)
    elif action == "person":
        allow("admin")
        pid = value(d, "id")
        role = value(d, "role")
        check(
            pid != uid and role in ROLES and (not DEMO or pid not in ROLES),
            "Your own account and the five demo roles are locked.",
        )
        if role != "student":
            check(not db.one("SELECT uid FROM enrolments WHERE uid=?", pid),
                  "Use a separate staff account for this role.")
        cgpa = (
            number(d, "cgpa", 10)
            if role == "student" and d.get("cgpa") not in (None, "")
            else None
        )
        check(
            db.run(
                "UPDATE people SET role=?,cgpa=?,active=? WHERE id=?",
                role,
                cgpa,
                int(d.get("active") is True),
                pid,
            ).rowcount,
            "Unknown account.",
        )
        db.run("DELETE FROM sessions WHERE uid=?", pid)
        if d.get("active") is not True:
            db.run("DELETE FROM student_devices WHERE uid=?", pid)
            db.run("UPDATE enrolments SET invite_hash=NULL, expires=NULL WHERE uid=?", pid)
    elif action == "cgpa":
        allow("admin", "hod")
        db.run("UPDATE people SET cgpa=? WHERE id=?", number(d, "cgpa", 10), student())
    else:
        raise HTTPException(404, "Unknown action.")
    return {"ok": True}


@api.post("/upload")
def upload(file: UploadFile, u=user_dependency, db=db_dependency):
    pages = extract(file)
    key = new()
    db.run(
        "INSERT INTO notes VALUES(?,?,?,?)",
        key,
        u["id"],
        file.filename[:140],
        json.dumps(pages),
    )
    return {"id": key}


@api.post("/study")
def study(d: dict, u=user_dependency, db=db_dependency):
    ids = d.get("ids") or [value(d, "id")]
    check(isinstance(ids, list) and 1 <= len(ids) <= 10 and all(isinstance(i, str) for i in ids), "Choose up to ten documents.")
    pages, labels = [], []
    for key in dict.fromkeys(ids):
        note = db.one("SELECT * FROM notes WHERE id=? AND uid=?", key, u["id"])
        check(note, "Select your own document.")
        for n, page in enumerate(json.loads(note["pages"]), 1):
            pages.append(page)
            labels.append((f'{note["title"]} · page {n}', n))
    model = d.get("model")
    check(model in (None, "", "openrouter/free"), "Unsupported model.")
    return answer(pages, value(d, "question", 900), value(d, "mode"), d.get("cloud") is True, model or None, labels if len(ids) > 1 else None)


@api.post("/chat")
def chat(d: dict, u=user_dependency):
    check(cloud_ready(), "Cloud AI is unavailable.")
    check(d.get("consent") is True, "Enable cloud AI first.")
    messages = d.get("messages")
    check(isinstance(messages, list) and 1 <= len(messages) <= 20, "Invalid conversation.")
    clean = []
    for m in messages:
        check(isinstance(m, dict) and m.get("role") in ("user", "assistant"), "Invalid message.")
        clean.append({"role": m["role"], "content": value(m, "content", 12000)})
    model = d.get("model") or os.environ["OPENROUTER_MODEL"]
    check(model in (os.environ["OPENROUTER_MODEL"], "openrouter/free"), "Unsupported model.")
    from fastapi.responses import StreamingResponse
    def stream():
        try:
            with httpx.stream("POST", "https://openrouter.ai/api/v1/chat/completions", headers={"Authorization": "Bearer " + os.environ["OPENROUTER_API_KEY"]}, json={"model": model, "messages": [{"role": "system", "content": "You are a helpful academic tutor. Explain clearly and do not invent facts."}] + clean, "stream": True, "max_tokens": 2400}, timeout=90) as r:
                r.raise_for_status()
                for line in r.iter_lines():
                    if line.startswith("data: ") and line[6:] != "[DONE]":
                        obj = json.loads(line[6:])
                        if obj.get("error"):
                            raise ValueError("Provider error")
                        choices = obj.get("choices") or []
                        if choices:
                            delta = choices[0].get("delta", {}).get("content")
                            if delta:
                                yield json.dumps({"text": delta}) + "\n"
            yield json.dumps({"done": True}) + "\n"
        except (httpx.HTTPError, ValueError, TypeError, KeyError):
            yield json.dumps({"error": "OpenRouter request failed. Retry or use local note search."}) + "\n"
    return StreamingResponse(stream(), media_type="application/x-ndjson")


app.include_router(api)
if (ROOT / "web/dist").exists():
    app.mount("/", StaticFiles(directory=ROOT / "web/dist", html=True))
