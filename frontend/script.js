
"use strict";

// ==========================================
// TRIPMETA AI - CONFIGURATION
// ==========================================

const API_BASE_URL = "https://tripmeta-ai-1.onrender.com";
const TRIP_API_URL = `${API_BASE_URL}/plan-trip`;

const tripForm = document.getElementById("tripForm");
const result = document.getElementById("result");

// Prevent errors if this script loads on a page without the trip form.
if (tripForm && result) {
    tripForm.addEventListener("submit", handleTripSubmit);
}

// ==========================================
// FORM SUBMIT
// ==========================================

async function handleTripSubmit(event) {
    event.preventDefault();

    const from = getValue("from");
    const destination = getValue("destination");
    const budget = Number(getValue("budget"));
    const days = Number(getValue("days"));
    const travellers = Number(getValue("travellers"));

    // Validation
    if (!from || !destination) {
        showError("Please enter both your starting location and destination.");
        return;
    }

    if (
        !Number.isFinite(budget) ||
        !Number.isFinite(days) ||
        !Number.isFinite(travellers) ||
        budget <= 0 ||
        days <= 0 ||
        travellers <= 0 ||
        !Number.isInteger(days) ||
        !Number.isInteger(travellers)
    ) {
        showError("Please enter a valid budget, number of days and travellers.");
        return;
    }

    // Loading screen
    showLoading();

    const submitButton = tripForm.querySelector(
        'button[type="submit"], input[type="submit"]'
    );

    if (submitButton) {
        submitButton.disabled = true;
    }

    try {
        // Send request to FastAPI backend
        const response = await fetch(TRIP_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({
                from_location: from,
                destination: destination,
                budget: budget,
                days: days,
                travellers: travellers
            })
        });

        // Read the response safely
        const responseText = await response.text();
        let data = {};

        try {
            data = responseText ? JSON.parse(responseText) : {};
        } catch {
            throw new Error(
                `Backend returned an invalid response (HTTP ${response.status}).`
            );
        }

        // Handle HTTP errors, including FastAPI validation errors
        if (!response.ok) {
            let message = data.detail || data.message;

            if (Array.isArray(message)) {
                message = message
                    .map(item => item.msg || JSON.stringify(item))
                    .join(", ");
            }

            throw new Error(
                typeof message === "string"
                    ? message
                    : `Server error: HTTP ${response.status}`
            );
        }

        console.log("TripMeta API Response:", data);

        // Handle empty responses
        if (!data || typeof data !== "object" || Array.isArray(data)) {
            throw new Error("The backend returned an unexpected response.");
        }

        // Show the generated plan
        displayTripPlan(data, {
            from,
            destination,
            budget,
            days,
            travellers
        });

    } catch (error) {
        console.error("TripMeta Error:", error);

        let message = error.message || "An unexpected error occurred.";

        if (
            error instanceof TypeError ||
            /failed to fetch|networkerror|load failed/i.test(message)
        ) {
            message =
                "Cannot connect to the backend. Check that FastAPI is running " +
                "on port 8001 and that CORS allows your frontend origin.";
        }

        showError(message);

    } finally {
        if (submitButton) {
            submitButton.disabled = false;
        }
    }
}

// ==========================================
// GET FORM VALUES
// ==========================================

function getValue(id) {
    const element = document.getElementById(id);
    return element ? element.value.trim() : "";
}

// ==========================================
// LOADING MESSAGE
// ==========================================

function showLoading() {
    result.innerHTML = `
        <div class="loading">
            <div style="font-size: 40px;">✈️</div>
            <h3>Planning your trip...</h3>
            <p>
                🤖 TripMeta AI is creating your personalized itinerary.
                This may take a few moments.
            </p>
        </div>
    `;

    result.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================
// ERROR MESSAGE
// ==========================================

function showError(message) {
    result.innerHTML = `
        <div class="error">
            <h2>❌ Unable to Plan Trip</h2>
            <p>${escapeHTML(message)}</p>
            <p>
                Check your backend at
                <a href="${API_BASE_URL}/docs"
                   target="_blank"
                   rel="noopener noreferrer">
                    ${API_BASE_URL}/docs
                </a>
            </p>
            <p>
                If the API docs open, check the backend terminal
                for the actual error.
            </p>
        </div>
    `;

    result.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================
// DISPLAY TRIP PLAN
// ==========================================

function displayTripPlan(data, formDetails = {}) {
    let html = "";

    // Support the response shape used by your backend.
    const details = data.trip_details || {
        from: formDetails.from || "",
        destination: formDetails.destination || "",
        budget: formDetails.budget || 0,
        days: formDetails.days || 0,
        travellers: formDetails.travellers || 0
    };

    const destination =
        details.destination ||
        formDetails.destination ||
        "Travel Destination";

    const from =
        details.from ||
        details.from_location ||
        formDetails.from ||
        "-";

    // Destination banner
    const destinationImage =
        `https://images.unsplash.com/photo-1464822759023-fed622ff2c3b` +
        `?auto=format&fit=crop&w=1400&q=80`;

    html += `
        <div class="destination-banner">
            <img
                src="${destinationImage}"
                alt="Travel destination"
                onerror="this.style.display='none'"
            >
            <div class="destination-overlay">
                <span>✈️ YOUR DESTINATION</span>
                <h2>${escapeHTML(destination)}</h2>
                <p>Explore • Experience • Enjoy</p>
            </div>
        </div>

        <div class="trip-result-header">
            <p class="result-label">YOUR PERSONALIZED JOURNEY</p>
            <h2>🌍 ${escapeHTML(destination)}</h2>
            <p>Planned by TripMeta AI 🤖</p>
        </div>
    `;

    // Trip overview
    html += `
        <div class="trip-overview">
            ${overviewCard("📍", "From", from)}
            ${overviewCard("📅", "Duration", `${details.days || formDetails.days || 0} Days`)}
            ${overviewCard("👥", "Travellers", details.travellers ?? formDetails.travellers ?? 0)}
            ${overviewCard("💰", "Budget", `₹${formatNumber(details.budget ?? formDetails.budget ?? 0)}`)}
        </div>
    `;

    // Trip category
    if (data.trip_details?.trip_type) {
        html += resultCard(
            "⭐",
            "Trip Category",
            "Based on your selected budget",
            `<div class="transport-box">✨ <strong>${escapeHTML(data.trip_details.trip_type)}</strong></div>`
        );
    }

    // AI-generated itinerary
    const aiItinerary = data.ai_itinerary || data.trip_plan;

    if (aiItinerary) {
        const itineraryContent =
            typeof aiItinerary === "string"
                ? formatMarkdown(aiItinerary)
                : `<pre>${escapeHTML(JSON.stringify(aiItinerary, null, 2))}</pre>`;

        html += resultCard(
            "🤖",
            "AI Generated Itinerary",
            "Your personalized travel plan",
            `<div class="ai-content">${itineraryContent}</div>`,
            "ai-result"
        );
    }

    // Day-wise itinerary
    if (Array.isArray(data.itinerary) && data.itinerary.length > 0) {
        let daysHTML = "";

        data.itinerary.forEach((day, index) => {
            const dayNumber = day.day ?? index + 1;
            const activities = Array.isArray(day.activities)
                ? day.activities
                : [];

            daysHTML += `
                <div class="day-card">
                    <div class="day-number">DAY ${escapeHTML(dayNumber)}</div>
                    <h3>${escapeHTML(day.title || "Explore")}</h3>
                    <ul>
                        ${activities.map(activity =>
                            `<li>${escapeHTML(activity)}</li>`
                        ).join("")}
                    </ul>
                    ${
                        day.estimated_budget != null
                            ? `<div class="day-budget">💰 ₹${formatNumber(day.estimated_budget)}</div>`
                            : ""
                    }
                </div>
            `;
        });

        html += resultCard(
            "📅",
            "Day-wise Plan",
            "Quick overview of your journey",
            `<div class="days-container">${daysHTML}</div>`
        );
    }

    // Hotel suggestions
    if (Array.isArray(data.hotel_suggestions) && data.hotel_suggestions.length) {
        html += recommendationSection(
            "🏨",
            "Hotel Suggestions",
            "Recommended places to stay",
            data.hotel_suggestions,
            data.hotel_type || "Recommended accommodation",
            "🏨"
        );
    }

    // Food recommendations
    if (Array.isArray(data.food_recommendations) && data.food_recommendations.length) {
        html += recommendationSection(
            "🍜",
            "Local Food",
            "Must-try food during your trip",
            data.food_recommendations,
            "Local speciality",
            "🍜"
        );
    }

    // Transportation
    if (data.transport_type) {
        html += resultCard(
            "🚗",
            "Transportation",
            "Recommended travel option",
            `<div class="transport-box">🚗 <strong>${escapeHTML(data.transport_type)}</strong></div>`
        );
    }

    // Travel tips
    if (Array.isArray(data.travel_tips) && data.travel_tips.length) {
        const tipsHTML = data.travel_tips.map((tip, index) => `
            <div class="tip-item">
                <span>${index + 1}</span>
                <p>${escapeHTML(tip)}</p>
            </div>
        `).join("");

        html += resultCard(
            "💡",
            "Travel Tips",
            "Important things to remember",
            `<div class="tips-list">${tipsHTML}</div>`
        );
    }

    // AI status
    if (data.ai_status) {
        const isSuccess = data.ai_status === "success";

        html += `
            <div style="
                text-align:center;
                padding:15px;
                color:${isSuccess ? "#047857" : "#b45309"};
                font-size:13px;
            ">
                ${
                    isSuccess
                        ? "🤖 AI itinerary generated successfully"
                        : "⚠️ Basic itinerary available"
                }
            </div>
        `;
    }

    // No recognized itinerary fields
    if (!data.trip_details && !aiItinerary && !data.itinerary) {
        html += `
            <div class="result-card">
                <h3>Backend Response</h3>
                <pre>${escapeHTML(JSON.stringify(data, null, 2))}</pre>
            </div>
        `;
    }

    result.innerHTML = html;

    result.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================
// OVERVIEW CARD
// ==========================================

function overviewCard(icon, label, value) {
    return `
        <div class="overview-card">
            <span>${icon}</span>
            <div>
                <small>${escapeHTML(label)}</small>
                <strong>${escapeHTML(value)}</strong>
            </div>
        </div>
    `;
}

// ==========================================
// REUSABLE RESULT CARD
// ==========================================

function resultCard(icon, title, subtitle, content, extraClass = "") {
    return `
        <div class="result-card ${extraClass}">
            <div class="card-title">
                <span class="card-icon">${icon}</span>
                <div>
                    <h2>${escapeHTML(title)}</h2>
                    <p>${escapeHTML(subtitle)}</p>
                </div>
            </div>
            ${content}
        </div>
    `;
}

// ==========================================
// RECOMMENDATION SECTIONS
// ==========================================

function recommendationSection(
    icon,
    title,
    subtitle,
    items,
    description,
    itemIcon
) {
    const cards = items.map(item => {
        const name =
            typeof item === "string"
                ? item
                : item?.name || item?.title || "Recommendation";

        return `
            <div class="recommendation-card">
                <div class="recommendation-icon">${itemIcon}</div>
                <h3>${escapeHTML(name)}</h3>
                <p>${escapeHTML(description)}</p>
            </div>
        `;
    }).join("");

    return resultCard(
        icon,
        title,
        subtitle,
        `<div class="recommendation-grid">${cards}</div>`
    );
}

// ==========================================
// MARKDOWN FORMATTER
// ==========================================

function formatMarkdown(markdown) {
    if (!markdown) return "";

    // Escape HTML before formatting AI-generated text.
    const lines = escapeHTML(markdown).split(/\r?\n/);
    let output = "";
    let inList = false;

    function closeList() {
        if (inList) {
            output += "</ul>";
            inList = false;
        }
    }

    for (const line of lines) {
        const trimmed = line.trim();

        if (!trimmed) {
            closeList();
            continue;
        }

        const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
        const bullet = trimmed.match(/^[-*]\s+(.+)$/);
        const numbered = trimmed.match(/^\d+\.\s+(.+)$/);

        if (heading) {
            closeList();
            const level = Math.min(heading[1].length + 1, 4);
            output += `<h${level}>${formatInline(heading[2])}</h${level}>`;
        } else if (bullet || numbered) {
            if (!inList) {
                output += "<ul>";
                inList = true;
            }

            const item = bullet ? bullet[1] : numbered[1];
            output += `<li>${formatInline(item)}</li>`;
        } else {
            closeList();
            output += `<p>${formatInline(trimmed)}</p>`;
        }
    }

    closeList();
    return output;
}

function formatInline(text) {
    return text
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

// ==========================================
// HTML ESCAPE
// ==========================================

function escapeHTML(value) {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// ==========================================
// NUMBER FORMAT
// ==========================================

function formatNumber(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "0";
    }

    return number.toLocaleString("en-IN");
}
