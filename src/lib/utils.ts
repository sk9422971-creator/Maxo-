import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getPublicOrigin() {
  const origin = window.location.origin;
  if (origin.includes('-dev-')) {
    return origin.replace('-dev-', '-pre-');
  }
  return origin;
}
