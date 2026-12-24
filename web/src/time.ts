import { useEffect, useState } from "react";
export function useClock() {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const t = window.setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  return now;
}
export function campusClock(now: number) {
  const local = new Date(now + 330 * 60 * 1000),
    hour = local.getUTCHours(),
    minute = local.getUTCMinutes();
  const phase: "morning" | "afternoon" | "evening" | "night" =
    hour < 5 || hour >= 20
      ? "night"
      : hour < 12
        ? "morning"
        : hour < 17
          ? "afternoon"
          : "evening";
  return {
    hour,
    minute,
    phase,
    greeting:
      hour < 5 || hour >= 17
        ? "Good evening"
        : hour < 12
          ? "Good morning"
          : "Good afternoon",
    today: local.toISOString().slice(0, 10),
  };
}
export function countdown(due: string, now: number) {
  const mins = Math.ceil(
    (Date.parse(due + "T00:00:00+05:30") + 86400000 - now) / 60000,
  );
  if (mins <= 0) return "Closed";
  if (mins < 60) return mins + "m left";
  if (mins < 1440) return Math.floor(mins / 60) + "h " + (mins % 60) + "m left";
  return (
    Math.floor(mins / 1440) + "d " + Math.floor((mins % 1440) / 60) + "h left"
  );
}
