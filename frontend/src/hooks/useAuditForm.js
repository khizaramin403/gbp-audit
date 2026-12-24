import { useCallback, useEffect, useState } from "react";
import { EMPTY_VALUES, FIELDS, SAMPLE_VALUES } from "@/config/profileForm";
import { buildPayload, validateField, validateProfile } from "@/lib/validation";

const FIELD_BY_NAME = Object.fromEntries(FIELDS.map((field) => [field.name, field]));

const STORAGE_KEY = "gbp-audit-form";

// Signing in with Google reloads the page. This keeps what was typed until the tab is closed.
function loadValues() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? {};
    const usable = Object.entries(stored).filter(([name, value]) => typeof value === typeof EMPTY_VALUES[name]);
    return { ...EMPTY_VALUES, ...Object.fromEntries(usable) };
  } catch {
    return EMPTY_VALUES;
  }
}

export function useAuditForm() {
  const [values, setValues] = useState(loadValues);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(values));
    } catch {
      // Storage is blocked or full: the form still works, it just forgets on reload
    }
  }, [values]);

  const setError = useCallback((name, message) => {
    setErrors(({ [name]: _previous, ...rest }) => (message ? { ...rest, [name]: message } : rest));
  }, []);

  const change = useCallback((name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setError(name, null);
  }, [setError]);

  // Check a field when the user leaves it, but do not nag about fields they only tabbed through.
  const blur = useCallback((name, value) => {
    if (value.trim() !== "") setError(name, validateField(FIELD_BY_NAME[name], value));
  }, [setError]);

  const fillSample = useCallback(() => {
    setValues(SAMPLE_VALUES);
    setErrors({});
  }, []);

  /** Returns the request body, or null after showing the errors. */
  const validate = () => {
    const found = validateProfile(values);
    setErrors(found);
    return Object.keys(found).length ? null : buildPayload(values);
  };

  return { values, errors, setErrors, change, blur, fillSample, validate };
}
