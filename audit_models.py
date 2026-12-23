from pydantic import BaseModel, ConfigDict, Field


class ProfileInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    business_name: str = Field(min_length=2, max_length=100)
    category: str = Field(min_length=2, max_length=60)        # for example "car detailing"
    city: str = Field(min_length=2, max_length=60)

    review_count: int = Field(ge=0)
    rating: float | None = Field(default=None, ge=1, le=5)
    replies_in_last_10: int = Field(ge=0, le=10)              # owner replies among the last 10 reviews
    posts_last_30_days: int = Field(ge=0, le=100)
    photo_count: int = Field(ge=0)
    profile_age_months: int = Field(ge=0)

    services_added: bool
    description_added: bool
    hours_added: bool
    website_added: bool
    social_links_added: bool
    booking_link_added: bool                                  # booking button or calendar link