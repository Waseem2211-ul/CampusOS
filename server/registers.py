"""Assign register numbers to a verified cohort without changing account IDs."""

import hashlib
import json
import logging
import os
import re


def register_map(pairs, setting):
    # The private setting contains a permutation of row positions and a
    # fingerprint, never names, photos, birthdays, or individual student codes.
    config = json.loads(setting)
    order = config["order"]
    start = config["first"]
    if (not re.fullmatch(r"[0-9]{12}", start) or len(order) != 120
            or sorted(order) != list(range(120)) or int(start) + 119 >= 10**12):
        raise ValueError("Invalid register range or row order")
    pairs = sorted(pairs)
    if len(pairs) != len(order) or len({code for code, _ in pairs}) != len(order):
        raise ValueError("Unexpected cohort size or duplicate code")
    ordered = [pairs[index] for index in order]
    if hashlib.sha256(json.dumps(ordered).encode()).hexdigest() != config["fingerprint"]:
        raise ValueError("Cohort does not match the verified PDF")
    return {code: f"{int(start) + i:012d}" for i, (code, _) in enumerate(ordered)}


def apply_registers(db):
    setting = os.getenv("CSE_REGISTER_PLAN")
    if not setting:
        return
    rows = db.all("""
        SELECT p.id,p.name,p.email,r.source_code,r.register_no
        FROM people p JOIN enrolments e ON p.id=e.uid
        LEFT JOIN student_register r ON r.uid=p.id
        WHERE e.department='CSE'
    """)
    if not rows:
        return
    mapping = register_map([(r["source_code"] or r["email"], r["name"]) for r in rows], setting)
    for row in rows:
        code = row["source_code"] or row["email"]
        number = mapping[code]
        if row["source_code"]:
            if row["email"] != number or row["register_no"] != number:
                raise ValueError("Existing register number mismatch")
            continue
        db.run("INSERT INTO student_register VALUES(?,?,?)", row["id"], code, number)
        if db.run("UPDATE people SET email=? WHERE id=? AND email=?", number, row["id"], code).rowcount != 1:
            raise ValueError("Account changed during registration")
    actual = db.all("""SELECT r.source_code,p.email FROM student_register r
                       JOIN people p ON p.id=r.uid AND r.register_no=p.email
                       JOIN profiles f ON f.uid=p.id""")
    if {r["source_code"]: r["email"] for r in actual} != mapping:
        raise ValueError("Register assignment verification failed")
    logging.getLogger("uvicorn.error").info("Verified %d register numbers and linked profiles", len(actual))
