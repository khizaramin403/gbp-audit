from typing import Literal

from pydantic import BaseModel

from audit_models import ProfileInput


class Finding(BaseModel):
    area: str
    points: int
    max_points: int
    note: str


class AuditScore(BaseModel):
    score: int
    label: Literal["weak", "average", "strong"]
    findings: list[Finding]

    @property
    def gaps(self) -> list[Finding]:
        return [x for x in self.findings if x.points < x.max_points]


def _tier(value: float, steps: list[tuple[float, int]]) -> int:
    # steps: (minimum value, points). The last step that is reached decides the points.
    points = 0
    for minimum, pts in steps:
        if value >= minimum:
            points = pts
    return points


def score_profile(p: ProfileInput) -> AuditScore:
    findings: list[Finding] = []

    def add(area: str, points: int, max_points: int, note: str) -> None:
        findings.append(Finding(area=area, points=points, max_points=max_points, note=note))

    # --- Trust (40 points) ---
    add("Reviews", _tier(p.review_count, [(0, 4), (10, 10), (25, 15), (50, 20)]), 20,
        f"{p.review_count} reviews")
    add("Rating", 0 if p.rating is None else _tier(p.rating, [(0, 1), (3.5, 4), (4.0, 7), (4.5, 10)]), 10,
        "no rating yet" if p.rating is None else f"rating is {p.rating}")
    add("Review replies", p.replies_in_last_10, 10,
        f"owner replied to {p.replies_in_last_10} of the last 10 reviews")

    # --- Activity (32 points) ---
    add("Posts", _tier(p.posts_last_30_days, [(0, 0), (1, 4), (4, 9), (12, 15)]), 15,
        f"{p.posts_last_30_days} posts in the last 30 days")
    add("Photos", _tier(p.photo_count, [(0, 2), (5, 6), (20, 10)]), 10,
        f"{p.photo_count} photos")
    add("Profile age", _tier(p.profile_age_months, [(0, 2), (3, 4), (12, 7)]), 7,
        f"profile is {p.profile_age_months} months old")

    # --- Completeness (28 points) ---
    for area, flag, max_pts, missing in [
        ("Services", p.services_added, 8, "no services listed"),
        ("Description", p.description_added, 4, "no business description"),
        ("Hours", p.hours_added, 4, "opening hours not listed"),
        ("Website", p.website_added, 4, "no website link"),
        ("Social links", p.social_links_added, 3, "no social media links"),
        ("Booking link", p.booking_link_added, 5, "no booking button or calendar link"),
    ]:
        add(area, max_pts if flag else 0, max_pts, "OK" if flag else missing)

    total = sum(x.points for x in findings)
    label = "weak" if total < 40 else "average" if total < 70 else "strong"
    return AuditScore(score=total, label=label, findings=findings)