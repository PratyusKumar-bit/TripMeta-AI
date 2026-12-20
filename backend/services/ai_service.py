import os
import google.generativeai as genai
from dotenv import load_dotenv


# ==========================================
# LOAD ENVIRONMENT VARIABLES
# ==========================================

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")


# ==========================================
# CHECK API KEY
# ==========================================

if not API_KEY:
    raise ValueError(
        "GEMINI_API_KEY not found. "
        "Please add GEMINI_API_KEY to your .env file."
    )


# ==========================================
# CONFIGURE GEMINI
# ==========================================

genai.configure(api_key=API_KEY)

model = genai.GenerativeModel("gemini-2.5-flash")


# ==========================================
# GENERATE TRIP PLAN
# ==========================================

def generate_trip_plan(trip):

    prompt = f"""
You are TripMeta AI, an intelligent travel planning assistant.

Create a detailed {trip.days}-day travel itinerary.

TRIP DETAILS:

Starting Location: {trip.from_location}
Destination: {trip.destination}
Total Budget: ₹{trip.budget}
Number of Travellers: {trip.travellers}


IMPORTANT INSTRUCTIONS:

1. Create a realistic day-wise itinerary.
2. Suggest important and popular places to visit.
3. Arrange places logically to reduce unnecessary travel.
4. Suggest suitable hotel options according to the budget.
5. Recommend famous local food.
6. Give an estimated daily budget.
7. Include transportation suggestions.
8. Include useful travel tips.
9. Keep the total estimated cost within the given budget as much as possible.
10. Mention if any activity may require additional cost.


FORMAT:

# ✈️ TripMeta AI Travel Plan

## 📋 Trip Overview

- Starting Location:
- Destination:
- Duration:
- Travellers:
- Total Budget:

## 📅 Day 1

### 🌅 Morning
...

### ☀️ Afternoon
...

### 🌆 Evening
...

### 🍽️ Food
...

### 💰 Estimated Budget
...

## 📅 Day 2

Continue the same format for every day.

## 🏨 Hotel Suggestions

Provide 2-3 suitable hotel options.

## 🍜 Food Recommendations

Provide famous local dishes and food places/types.

## 🚗 Transportation

Explain the best transportation options.

## 💰 Estimated Total Cost

Give an approximate breakdown of:

- Transport
- Hotels
- Food
- Activities
- Miscellaneous

## 💡 Travel Tips

Give practical travel tips.

Return ONLY the travel plan in clean markdown.
"""


    try:

        response = model.generate_content(prompt)

        if not response or not response.text:

            raise Exception("Gemini returned an empty response.")

        return response.text


    except Exception as e:

        print("Gemini API Error:", str(e))

        raise Exception(
            f"Gemini AI failed to generate the trip plan: {str(e)}"
        )