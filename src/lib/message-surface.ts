export function messageSurfaceClass(user: boolean, webhook = false): string {
  if (user && webhook) {
    return "rounded-2xl overflow-hidden border border-accent/25 bg-card text-ink shadow-[0_10px_30px_rgba(0,0,0,0.18)]";
  }
  if (user) {
    return "rounded-2xl bg-bubble-user px-4 py-2.5 whitespace-pre-wrap text-ink";
  }
  return "bg-transparent text-ink";
}
