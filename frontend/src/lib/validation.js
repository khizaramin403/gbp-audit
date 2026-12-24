import { FIELDS } from "@/config/profileForm";

const INTEGER = /^\d+$/;
const DECIMAL = /^\d+(\.\d+)?$/;

/** Returns an error message for one field, or null when the value is valid. */
export function validateField(field, value) {
  if (field.type === "boolean") return null;

  const text = value.trim();
  if (text === "" && field.optional) return null;

  if (field.type === "text") {
    if (text === "") return `Enter the ${field.label.toLowerCase()}.`;
    const length = [...text].length; // count characters the way Python does
    return length < field.min || length > field.max
      ? `Use ${field.min} to ${field.max} characters.`
      : null;
  }

  if (field.type === "integer") {
    const number = Number(text);
    if (!INTEGER.test(text) || !Number.isSafeInteger(number)) {
      return field.max === undefined
        ? "Enter a whole number, 0 or more."
        : `Enter a whole number from ${field.min} to ${field.max}.`;
    }
    return field.max !== undefined && number > field.max
      ? `Enter a whole number from ${field.min} to ${field.max}.`
      : null;
  }

  const number = Number(text);
  return !DECIMAL.test(text) || number < field.min || number > field.max
    ? `Enter a number from ${field.min} to ${field.max}, like 4.3.`
    : null;
}

/** Returns { fieldName: message } holding only the invalid fields. */
export function validateProfile(values) {
  const errors = {};
  for (const field of FIELDS) {
    const message = validateField(field, values[field.name]);
    if (message) errors[field.name] = message;
  }
  return errors;
}

/** Converts form values to the exact body POST /audit expects. */
export function buildPayload(values) {
  return Object.fromEntries(
    FIELDS.map(({ name, type }) => {
      const value = values[name];
      if (type === "boolean") return [name, value];
      const text = value.trim();
      if (type === "text") return [name, text];
      return [name, text === "" ? null : Number(text)];
    }),
  );
}
