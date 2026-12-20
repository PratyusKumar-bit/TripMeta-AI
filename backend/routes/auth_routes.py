
import os
import smtplib
import logging
from pathlib import Path
from email.message import EmailMessage
from urllib.parse import urlencode

from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr, Field

from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from models.user_model import UserRegister, UserLogin
from services.auth_service import (
    create_user,
    authenticate_user,
    create_password_reset_token,
    reset_user_password,
    get_or_create_google_user,
)


# ==========================================
# LOAD ENVIRONMENT VARIABLES
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[1]
ENV_FILE = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_FILE, override=True)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# ==========================================
# REQUEST MODELS
# ==========================================

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=20, max_length=512)
    new_password: str = Field(min_length=8, max_length=128)


class GoogleLoginRequest(BaseModel):
    credential: str = Field(min_length=20, max_length=10000)


# ==========================================
# SEND PASSWORD RESET EMAIL
# ==========================================

def send_reset_email(email: str, token: str) -> None:
    sender = os.getenv("SMTP_EMAIL")
    app_password = os.getenv("SMTP_APP_PASSWORD")

    reset_url = os.getenv(
        "FRONTEND_RESET_URL",
        "http://127.0.0.1:5500/reset-password.html"
    )

    if not sender or not app_password:
        raise RuntimeError(
            "SMTP_EMAIL or SMTP_APP_PASSWORD is missing in backend/.env"
        )

    query = urlencode({"token": token})
    separator = "&" if "?" in reset_url else "?"
    reset_link = f"{reset_url}{separator}{query}"

    message = EmailMessage()
    message["Subject"] = "TripMeta AI - Reset Your Password"
    message["From"] = sender
    message["To"] = email

    message.set_content(
        "Hello,\n\n"
        "We received a request to reset your TripMeta AI password.\n\n"
        "Click the link below to choose a new password:\n\n"
        f"{reset_link}\n\n"
        "This link expires in 15 minutes and can only be used once.\n\n"
        "If you did not request this reset, you can ignore this email.\n\n"
        "Regards,\n"
        "TripMeta AI Team"
    )

    # Gmail SMTP using an App Password.
    with smtplib.SMTP_SSL(
        "smtp.gmail.com",
        465,
        timeout=20
    ) as smtp:
        smtp.login(sender, app_password)
        smtp.send_message(message)


# ==========================================
# REGISTER
# ==========================================

@router.post("/register")
def register(user: UserRegister):
    try:
        created_user = create_user(
            name=user.name,
            email=str(user.email),
            phone=user.phone,
            password=user.password
        )
    except Exception:
        logger.exception("User registration failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to create your account right now."
        )

    if created_user is None:
        raise HTTPException(
            status_code=400,
            detail="Email or phone number already registered"
        )

    return {
        "message": "Account created successfully",
        "user": created_user
    }


# ==========================================
# LOGIN
# ==========================================

@router.post("/login")
def login(user: UserLogin):
    try:
        authenticated_user = authenticate_user(
            email=str(user.email),
            password=user.password
        )
    except Exception:
        logger.exception("User login failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to log in right now."
        )

    if authenticated_user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    return {
        "message": "Login successful",
        "user": authenticated_user
    }


# ==========================================
# GOOGLE LOGIN
# ==========================================

@router.post("/google")
def google_login(request: GoogleLoginRequest):
    client_id = os.getenv("GOOGLE_CLIENT_ID")

    if not client_id:
        logger.error("GOOGLE_CLIENT_ID is missing from backend/.env")
        raise HTTPException(
            status_code=500,
            detail="Google login is not configured on the server."
        )

    # Verify the credential received from Google Identity Services.
    try:
        google_user = id_token.verify_oauth2_token(
            request.credential,
            google_requests.Request(),
            client_id
        )
    except ValueError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Google credential. Please try again."
        )
    except Exception:
        logger.exception("Google credential verification failed")
        raise HTTPException(
            status_code=401,
            detail="Unable to verify your Google account."
        )

    # Only accept verified Google email addresses.
    if not google_user.get("email_verified"):
        raise HTTPException(
            status_code=401,
            detail="Your Google email address is not verified."
        )

    email = google_user.get("email")
    name = google_user.get("name") or "TripMeta User"
    google_sub = google_user.get("sub")

    if not email or not google_sub:
        raise HTTPException(
            status_code=401,
            detail="Google account information is incomplete."
        )

    try:
        user = get_or_create_google_user(
            name=name,
            email=email,
            google_sub=google_sub
        )
    except Exception:
        logger.exception("Google user creation/login failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to complete Google login right now."
        )

    return {
        "message": "Google login successful",
        "user": user
    }


# ==========================================
# FORGOT PASSWORD
# ==========================================

@router.post("/forgot-password")
def forgot_password(request: ForgotPasswordRequest):
    generic_message = (
        "If an account exists, password reset instructions "
        "will be sent to its email address."
    )

    try:
        result = create_password_reset_token(str(request.email))

        # Use the same response for unknown email addresses.
        if result is None:
            return {"message": generic_message}

        send_reset_email(
            email=result["email"],
            token=result["token"]
        )

    except Exception:
        logger.exception("Password reset email could not be sent")
        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to send the reset email. "
                "Check the server email configuration and try again."
            )
        )

    return {"message": generic_message}


# ==========================================
# RESET PASSWORD
# ==========================================

@router.post("/reset-password")
def reset_password(request: ResetPasswordRequest):
    try:
        success = reset_user_password(
            token=request.token,
            new_password=request.new_password
        )
    except Exception:
        logger.exception("Password reset failed")
        raise HTTPException(
            status_code=500,
            detail="Unable to reset your password right now."
        )

    if not success:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired reset token"
        )

    return {
        "message": "Password reset successfully. Please log in."
    }
