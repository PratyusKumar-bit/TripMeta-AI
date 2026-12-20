from fastapi import APIRouter
from models.trip_model import TripRequest
from services.ai_service import generate_trip_plan

router = APIRouter()


@router.post("/plan-trip")
def plan_trip(trip: TripRequest):

    itinerary = generate_trip_plan(trip)

    return {
        "trip": trip.model_dump(),
        "itinerary": itinerary
    }