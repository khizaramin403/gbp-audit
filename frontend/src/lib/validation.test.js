import { describe, expect, it } from "vitest";
import { EMPTY_VALUES, SAMPLE_VALUES } from "@/config/profileForm";
import { buildPayload, validateProfile } from "@/lib/validation";

const errorsWith = (changes) => Object.keys(validateProfile({ ...SAMPLE_VALUES, ...changes }));

describe("validateProfile", () => {
  it("accepts the sample data", () => expect(errorsWith({})).toEqual([]));

  it("requires every text and number field except the rating", () => {
    expect(Object.keys(validateProfile(EMPTY_VALUES))).toEqual([
      "business_name", "category", "city", "review_count", "replies_in_last_10",
      "posts_last_30_days", "photo_count", "profile_age_months",
    ]);
  });

  it.each([
    ["business_name", ["ab", "a".repeat(100)], ["a", "   ", "a".repeat(101)]],
    ["category", ["ab", "a".repeat(60)], ["a", "a".repeat(61)]],
    ["city", ["ab", "a".repeat(60)], ["a", "a".repeat(61)]],
    ["review_count", ["0", "12000"], ["-1", "1.5", "abc", "1e3"]],
    ["rating", ["", "1", "4.3", "5"], ["0", "0.9", "5.1", "4,3", "abc"]],
    ["replies_in_last_10", ["0", "10"], ["11", "-1", ""]],
    ["posts_last_30_days", ["0", "100"], ["101", "2.5"]],
  ])("checks %s limits", (name, good, bad) => {
    for (const value of good) expect(errorsWith({ [name]: value })).toEqual([]);
    for (const value of bad) expect(errorsWith({ [name]: value })).toEqual([name]);
  });
});

describe("buildPayload", () => {
  it("sends exactly the body the backend expects", () => {
    expect(buildPayload({ ...SAMPLE_VALUES, city: " Houston " })).toEqual({
      business_name: "Ali Auto Detailing", category: "car detailing", city: "Houston",
      review_count: 8, rating: 4.3, replies_in_last_10: 1,
      posts_last_30_days: 0, photo_count: 6, profile_age_months: 5,
      services_added: false, description_added: true, hours_added: true,
      website_added: true, social_links_added: false, booking_link_added: false,
    });
  });

  it("sends null for an empty rating", () => {
    expect(buildPayload({ ...SAMPLE_VALUES, rating: "" }).rating).toBeNull();
  });
});
