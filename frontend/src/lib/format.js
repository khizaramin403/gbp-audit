const DATE = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

export const formatDate = (iso) => DATE.format(new Date(iso));
