import React, { useEffect, useState } from 'react';

// Formats a Firestore Timestamp or various date representations into relative strings
export function formatRelativeTime(timestamp: any): string {
  if (!timestamp) return 'just now';

  let date: Date;

  if (typeof timestamp.toDate === 'function') {
    date = timestamp.toDate();
  } else if (timestamp.seconds !== undefined) {
    date = new Date(timestamp.seconds * 1000);
  } else if (typeof timestamp === 'string' || typeof timestamp === 'number') {
    date = new Date(timestamp);
  } else if (timestamp instanceof Date) {
    date = timestamp;
  } else {
    return 'just now';
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  // If drift is negative (e.g. server clock is slightly ahead or current local clock behind), show "just now"
  if (diffMs < 0) return 'just now';

  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 10) {
    return 'just now';
  }
  if (diffSecs < 60) {
    return `${diffSecs}s ago`;
  }
  if (diffMins < 60) {
    return `${diffMins}m ago`;
  }
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  return `${diffDays}d ago`;
}

interface RelativeTimeProps {
  id?: string;
  timestamp: any;
  className?: string;
}

export const RelativeTime: React.FC<RelativeTimeProps> = ({ id, timestamp, className }) => {
  const [displayText, setDisplayText] = useState(() => formatRelativeTime(timestamp));

  useEffect(() => {
    // Initial calculation
    setDisplayText(formatRelativeTime(timestamp));

    // Update dynamically every 5 seconds to keep relative timestamp live
    const interval = setInterval(() => {
      setDisplayText(formatRelativeTime(timestamp));
    }, 5000);

    return () => clearInterval(interval);
  }, [timestamp]);

  return (
    <span id={id} className={`text-[10px] text-gray-500 font-mono tracking-tight shrink-0 select-none ${className || ''}`}>
      {displayText}
    </span>
  );
};
