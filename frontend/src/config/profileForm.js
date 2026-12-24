// Single source for the form: rendering, validation and payload building all read from here.
// The limits mirror audit_models.py in the backend.

export const SECTIONS = [
  {
    id: "business",
    title: "Business",
    description: "As shown on the profile",
    fields: [
      {
        name: "business_name", label: "Business name", type: "text", min: 2, max: 100,
        placeholder: "Ali Auto Detailing", help: "The public name.",
      },
      {
        name: "category", label: "Category", type: "text", min: 2, max: 60,
        placeholder: "car detailing", help: "Shown under the name.",
      },
      {
        name: "city", label: "City", type: "text", min: 2, max: 60,
        placeholder: "Houston", help: "Where it operates.",
      },
    ],
  },
  {
    id: "trust",
    title: "Trust",
    description: "What customers see first",
    fields: [
      { name: "review_count", label: "Review count", type: "integer", min: 0, help: "Total reviews." },
      {
        name: "rating", label: "Rating", type: "decimal", min: 1, max: 5, optional: true,
        help: "1 to 5, or leave empty.",
      },
      {
        name: "replies_in_last_10", label: "Owner replies", type: "integer", min: 0, max: 10,
        help: "Out of the last 10 reviews.",
      },
    ],
  },
  {
    id: "activity",
    title: "Activity",
    description: "Signs the profile is looked after",
    fields: [
      {
        name: "posts_last_30_days", label: "Recent posts", type: "integer", min: 0, max: 100,
        help: "In the last 30 days.",
      },
      { name: "photo_count", label: "Photos", type: "integer", min: 0, help: "Total photos." },
      {
        name: "profile_age_months", label: "Profile age", type: "integer", min: 0, unit: "months",
        help: "An estimate is fine.",
      },
    ],
  },
  {
    id: "completeness",
    title: "Completeness",
    description: "Tap everything the profile already has",
    fields: [
      { name: "services_added", label: "Services listed", type: "boolean" },
      { name: "description_added", label: "Description added", type: "boolean" },
      { name: "hours_added", label: "Opening hours added", type: "boolean" },
      { name: "website_added", label: "Website linked", type: "boolean" },
      { name: "social_links_added", label: "Social links added", type: "boolean" },
      { name: "booking_link_added", label: "Booking or calendar link", type: "boolean" },
    ],
  },
];

export const FIELDS = SECTIONS.flatMap((section) => section.fields);

export const EMPTY_VALUES = Object.fromEntries(
  FIELDS.map((field) => [field.name, field.type === "boolean" ? false : ""]),
);

// Inputs hold strings while editing; buildPayload converts them.
export const SAMPLE_VALUES = {
  business_name: "Ali Auto Detailing",
  category: "car detailing",
  city: "Houston",
  review_count: "8",
  rating: "4.3",
  replies_in_last_10: "1",
  posts_last_30_days: "0",
  photo_count: "6",
  profile_age_months: "5",
  services_added: false,
  description_added: true,
  hours_added: true,
  website_added: true,
  social_links_added: false,
  booking_link_added: false,
};
