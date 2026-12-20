from pydantic import BaseModel

class TripRequest(BaseModel):
    from_location: str
    destination: str
    budget: float
    days: int
    travellers: int