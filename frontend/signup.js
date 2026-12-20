
"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("signupForm");
    const message = document.getElementById("message");
    const submitButton = document.getElementById("submitButton");

    const API_URL = "https://tripmeta-ai-1.onrender.com/auth/register";

    function showMessage(text, type = "error") {
        if (!message) {
            alert(text);
            return;
        }

        message.textContent = text;
        message.className = `message ${type}`;
    }

    function clearMessage() {
        if (message) {
            message.textContent = "";
            message.className = "message";
        }
    }

    // Show / hide password
    document.querySelectorAll(".toggle-password").forEach((button) => {
        button.addEventListener("click", () => {
            const input = document.getElementById(button.dataset.target);

            if (!input) return;

            const show = input.type === "password";
            input.type = show ? "text" : "password";
            button.textContent = show ? "Hide" : "Show";
        });
    });

    // Terms link placeholder
    const termsLink = document.getElementById("termsLink");

    if (termsLink) {
        termsLink.addEventListener("click", (event) => {
            event.preventDefault();
            showMessage(
                "Please add your actual Terms & Conditions page.",
                "error"
            );
        });
    }

    if (!form) {
        console.error('Signup form with id="signupForm" was not found.');
        return;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearMessage();

        const name = document.getElementById("name")?.value.trim() || "";
        const email = document.getElementById("email")?.value.trim() || "";
        const phoneInput = document.getElementById("phone");
        const phone = phoneInput?.value.trim() || "";
        const password = document.getElementById("password")?.value || "";
        const confirmPassword =
            document.getElementById("confirmPassword")?.value || "";
        const terms = document.getElementById("terms");

        // Validate fields
        if (name.length < 2) {
            showMessage("Please enter your full name.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showMessage("Please enter a valid email address.");
            return;
        }

        if (phoneInput && !/^[0-9]{10}$/.test(phone)) {
            showMessage("Enter a valid 10-digit phone number.");
            return;
        }

        if (password.length < 8) {
            showMessage("Password must contain at least 8 characters.");
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Passwords do not match.");
            return;
        }

        if (terms && !terms.checked) {
            showMessage("Please accept the Terms & Conditions.");
            return;
        }

        // Match these fields to your backend registration schema.
        const payload = {
            name,
            email,
            password
        };

        if (phoneInput) {
            payload.phone = phone;
        }

        const originalText = submitButton
            ? submitButton.textContent
            : "Create My Account";

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Creating account...";
        }

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                let errorText = "Registration failed. Please try again.";

                if (Array.isArray(data.detail)) {
                    errorText = data.detail
                        .map((item) => item.msg || "Invalid input")
                        .join(", ");
                } else if (typeof data.detail === "string") {
                    errorText = data.detail;
                } else if (typeof data.message === "string") {
                    errorText = data.message;
                }

                throw new Error(errorText);
            }

            // Save only non-sensitive user information, never the password.
            if (data.user && typeof data.user === "object") {
                localStorage.setItem(
                    "tripmeta_user",
                    JSON.stringify(data.user)
                );
            }

            showMessage(
                "Account created successfully! Redirecting to login...",
                "success"
            );

            form.reset();

            window.setTimeout(() => {
                window.location.href = "./login.html";
            }, 1200);

        } catch (error) {
            console.error("Signup error:", error);

            if (error instanceof TypeError) {
                showMessage(
                    "Cannot connect to the backend. Check that the server is running and CORS is configured."
                );
            } else {
                showMessage(error.message || "Something went wrong.");
            }

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
        }
    });
});
