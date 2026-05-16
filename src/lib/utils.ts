import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a timestamp to a human-readable relative time string
 * @param timestamp - Unix timestamp in milliseconds
 * @returns Formatted string like "2 hours ago" or "just now"
 */
export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);
  
  if (seconds < 60) {
    return "just now";
  } else if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  } else if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  } else if (days < 7) {
    return `${days} day${days === 1 ? '' : 's'} ago`;
  } else if (weeks < 4) {
    return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
  } else if (months < 12) {
    return `${months} month${months === 1 ? '' : 's'} ago`;
  } else {
    return `${years} year${years === 1 ? '' : 's'} ago`;
  }
}

export function itemUrl(pageid: number | string, creatorId?: string): string {
  // Only user-created items use the USER prefix. They're identified by a timestamp-based
  // pageid (Date.now() ≈ 1.7e12), whereas Wikidata pageids are ≤ ~100 million.
  // creatorId is also set on Wikidata items (first rater), so we can't use it alone.
  const isUserCreated = !!creatorId && Number(pageid) >= 1e12;
  return `/item/${isUserCreated ? `USER${pageid}` : pageid}`;
}

/**
 * Truncate a string to `n` characters and append ellipsis if truncated
 */
export function truncate(text: string | undefined, n: number): string {
  if (!text) return '';
  if (text.length <= n) return text;
  return text.slice(0, n).trimEnd() + '...';
}

