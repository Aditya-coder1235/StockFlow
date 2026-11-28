import { useEffect, useState } from "react";

/**
 * Delays updating a value until the user stops typing.
 * Used by search inputs so we do not call the API on every keystroke.
 */
export default function useDebounce(value, delay = 350) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
