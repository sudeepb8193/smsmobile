export function formatShortDate(date: Date, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatShortTime(date: Date, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

export function isWithinMinutesWindow(
  target: Date,
  openMinutes: number,
  closeMinutes: number,
): boolean {
  const totalMinutes = target.getHours() * 60 + target.getMinutes();
  return totalMinutes >= openMinutes && totalMinutes <= closeMinutes;
}
