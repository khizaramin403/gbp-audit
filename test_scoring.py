from audit_models import ProfileInput
from scoring import score_profile

weak = ProfileInput(
    business_name="Ali Auto Detailing", category="car detailing", city="Houston",
    review_count=8, rating=4.3, replies_in_last_10=1, posts_last_30_days=0,
    photo_count=6, profile_age_months=5,
    services_added=False, description_added=True, hours_added=True,
    website_added=True, social_links_added=False, booking_link_added=False,
)

result = score_profile(weak)
print(result.score, result.label)
for g in result.gaps:
    print(f"- {g.area}: {g.points}/{g.max_points}  ({g.note})")