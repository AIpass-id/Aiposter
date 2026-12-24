/** 24 Dec 2026, 13.40. Without the year when short. */
export function formatTime(value: number | string, short = false) {
  const date = new Date(value);
  const day = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: short ? undefined : "numeric",
  });
  const two = (n: number) => String(n).padStart(2, "0");
  return `${day}, ${two(date.getHours())}.${two(date.getMinutes())}`;
}

/** Heading above a group of posters. */
export function dateGroup(value: string) {
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const days = Math.ceil(
    (midnight.getTime() - new Date(value).getTime()) / 86_400_000,
  );
  if (days <= 0) return "Today";
  return days < 7 ? "This week" : "Earlier";
}
