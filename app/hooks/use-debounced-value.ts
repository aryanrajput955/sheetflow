"use client";

import { useEffect, useMemo, useState } from "react";
import debounce from "lodash.debounce";

export function useDebouncedValue<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value);

  const debouncedSetter = useMemo(
    () => debounce((next: T) => setDebounced(next), delay),
    [delay]
  );

  useEffect(() => {
    debouncedSetter(value);
    return () => {
      debouncedSetter.cancel();
    };
  }, [value, debouncedSetter]);

  return debounced;
}
