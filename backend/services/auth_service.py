
import sqlite3
import secrets
import hashlib
from datetime import datetime, timedelta, timezone
from pathlib import Path

from pwdlib import PasswordHash


# ==========================================
# DATABASE PATH
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "tripmeta.db"


# ==========================================
# PASSWORD HASHING
# ==========================================

password_hash = PasswordHash.recommended()


# ==========================================
# DATABASE CONNECTION
# ==========================================

def get_connection():
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


# ==========================================
# CREATE DATABASE TABLES
# ==========================================

def init_db():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                phone TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        connection.execute("""
            CREATE TABLE IF NOT EXISTS password_reset_tokens (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token_hash TEXT NOT NULL UNIQUE,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id)
                    REFERENCES users(id)
                    ON DELETE CASCADE
            )
        """)


# ==========================================
# CREATE USER / REGISTER
# ==========================================

def create_user(name, email, phone, password):
    name = name.strip()
    email = email.strip().lower()
    phone = phone.strip()

    hashed_password = password_hash.hash(password)

    try:
        with get_connection() as connection:
            cursor = connection.execute(
                """
                INSERT INTO users (
                    name, email, phone, password_hash
                )
                VALUES (?, ?, ?, ?)
                """,
                (name, email, phone, hashed_password)
            )

            return {
                "id": cursor.lastrowid,
                "name": name,
                "email": email,
                "phone": phone
            }

    except sqlite3.IntegrityError:
        return None


# ==========================================
# AUTHENTICATE USER / LOGIN
# ==========================================

def authenticate_user(email, password):
    email = email.strip().lower()

    with get_connection() as connection:
        user = connection.execute(
            """
            SELECT id, name, email, phone, password_hash
            FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

    if not user:
        return None

    if not password_hash.verify(password, user[4]):
        return None

    return {
        "id": user[0],
        "name": user[1],
        "email": user[2],
        "phone": user[3]
    }


# ==========================================
# CREATE PASSWORD RESET TOKEN
# ==========================================

def create_password_reset_token(email):
    email = email.strip().lower()

    raw_token = secrets.token_urlsafe(32)

    token_hash = hashlib.sha256(
        raw_token.encode("utf-8")
    ).hexdigest()

    now = datetime.now(timezone.utc)
    expires_at = (now + timedelta(minutes=15)).isoformat()

    with get_connection() as connection:
        user = connection.execute(
            """
            SELECT id, email
            FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        if not user:
            return None

        # Invalidate previous reset tokens.
        connection.execute(
            """
            DELETE FROM password_reset_tokens
            WHERE user_id = ?
            """,
            (user[0],)
        )

        connection.execute(
            """
            INSERT INTO password_reset_tokens (
                user_id, token_hash, expires_at, created_at
            )
            VALUES (?, ?, ?, ?)
            """,
            (
                user[0],
                token_hash,
                expires_at,
                now.isoformat()
            )
        )

    return {
        "email": user[1],
        "token": raw_token
    }


# ==========================================
# RESET USER PASSWORD
# ==========================================

def reset_user_password(token, new_password):
    token_hash = hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()

    now = datetime.now(timezone.utc)
    new_password_hash = password_hash.hash(new_password)

    with get_connection() as connection:
        record = connection.execute(
            """
            SELECT id, user_id, expires_at
            FROM password_reset_tokens
            WHERE token_hash = ?
            """,
            (token_hash,)
        ).fetchone()

        if not record:
            return False

        token_id, user_id, expires_at = record

        try:
            expiry = datetime.fromisoformat(expires_at)

            if expiry.tzinfo is None:
                expiry = expiry.replace(tzinfo=timezone.utc)

        except ValueError:
            connection.execute(
                "DELETE FROM password_reset_tokens WHERE id = ?",
                (token_id,)
            )
            return False

        if now >= expiry:
            connection.execute(
                "DELETE FROM password_reset_tokens WHERE id = ?",
                (token_id,)
            )
            return False

        connection.execute(
            """
            UPDATE users
            SET password_hash = ?
            WHERE id = ?
            """,
            (new_password_hash, user_id)
        )

        # Reset token can be used only once.
        connection.execute(
            "DELETE FROM password_reset_tokens WHERE id = ?",
            (token_id,)
        )

    return True


# ==========================================
# GOOGLE LOGIN / CREATE USER
# ==========================================

def get_or_create_google_user(name, email, google_sub):
    email = email.strip().lower()
    name = (name or "TripMeta User").strip()

    with get_connection() as connection:
        # Return an existing account if the email matches.
        user = connection.execute(
            """
            SELECT id, name, email, phone
            FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        if user:
            return {
                "id": user[0],
                "name": user[1],
                "email": user[2],
                "phone": user[3]
            }

        # The current schema requires a unique phone and password hash.
        # This placeholder is NOT a real phone number.
        placeholder_phone = f"google_{google_sub}"

        random_password = secrets.token_urlsafe(48)
        hashed_password = password_hash.hash(random_password)

        try:
            cursor = connection.execute(
                """
                INSERT INTO users (
                    name, email, phone, password_hash
                )
                VALUES (?, ?, ?, ?)
                """,
                (
                    name,
                    email,
                    placeholder_phone,
                    hashed_password
                )
            )

            return {
                "id": cursor.lastrowid,
                "name": name,
                "email": email,
                "phone": placeholder_phone
            }

        except sqlite3.IntegrityError:
            # Handle a simultaneous registration safely.
            user = connection.execute(
                """
                SELECT id, name, email, phone
                FROM users
                WHERE email = ?
                """,
                (email,)
            ).fetchone()

            if not user:
                raise

            return {
                "id": user[0],
                "name": user[1],
                "email": user[2],
                "phone": user[3]
            }
