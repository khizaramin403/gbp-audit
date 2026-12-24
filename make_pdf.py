import httpx


sample = {
    "business_name": "Ali Auto Detailing",
    "category": "car detailing",
    "city": "Houston",
    "review_count": 8,
    "rating": 4.3,
    "replies_in_last_10": 1,
    "posts_last_30_days": 0,
    "photo_count": 6,
    "profile_age_months": 5,
    "services_added": False,
    "description_added": True,
    "hours_added": True,
    "website_added": True,
    "social_links_added": False,
    "booking_link_added": False,
}

r = httpx.post("http://127.0.0.1:8000/audit/pdf", json=sample, timeout=90)
r.raise_for_status()
with open("audit.pdf", "wb") as f:
    f.write(r.content)
print("Saved audit.pdf")