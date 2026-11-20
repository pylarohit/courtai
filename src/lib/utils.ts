// ============================================================================
// Utility helper for combining and merging Tailwind CSS classes
// File: src/lib/utils.ts
// ============================================================================

export type ClassValue =
  | ClassValue[]
  | Record<string, boolean | undefined | null>
  | string
  | number
  | null
  | boolean
  | undefined;

/**
 * Combines multiple class values into a single class string.
 * Supports strings, conditional objects ({ 'class-name': boolean }), arrays, etc.
 */
export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];

  for (const input of inputs) {
    if (!input) continue;

    if (typeof input === "string" || typeof input === "number") {
      classes.push(String(input));
    } else if (Array.isArray(input)) {
      const inner = cn(...input);
      if (inner) classes.push(inner);
    } else if (typeof input === "object") {
      for (const [key, value] of Object.entries(input)) {
        if (value) classes.push(key);
      }
    }
  }

  return classes.join(" ");
}

