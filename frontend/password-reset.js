const API_URL = "https://tripmeta-ai-1.onrender.com/auth/reset-password";

const resetForm = document.getElementById("resetForm");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const submitBtn = document.getElementById("submitBtn");
const message = document.getElementById("message");

// Token email ke reset link se milega: ?token=...
const params = new URLSearchParams(window.location.search);
const token = params.get("token");

function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#4ade80" : "#f87171";
}

// Agar token URL mein nahi hai, to form submit nahi hona chahiye.
if (!token) {
    showMessage("Reset token missing hai. Password reset email se link dobara open karein.");
    submitBtn.disabled = true;
}

resetForm.addEventListener("submit", async function (event) {
    // Page reload hone se rokta hai.
    event.preventDefault();

    if (!token) {
        showMessage("Reset token missing hai. Email se reset link dobara open karein.");
        return;
    }

    const newPassword = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (newPassword.length < 8) {
        showMessage("Password kam se kam 8 characters ka hona chahiye.");
        return;
    }

    if (newPassword !== confirmPassword) {
        showMessage("Dono passwords match nahi kar rahe hain.");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Updating password...";
    showMessage("");

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                token: token,
                new_password: newPassword
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.detail || data.message || "Password reset nahi ho saka."
            );
        }

        showMessage(
            data.message || "Password reset successful! Ab login kar sakte hain.",
            true
        );

        resetForm.reset();
        submitBtn.textContent = "Password updated";

        setTimeout(() => {
            window.location.href = "./login.html";
        }, 2000);

    } catch (error) {
        console.error("Password reset error:", error);

        showMessage(
            error.message.includes("fetch")
                ? "Backend se connection nahi ho raha. Backend server check karein."
                : error.message
        );

        submitBtn.disabled = false;
        submitBtn.textContent = "Reset password";
    }
});
