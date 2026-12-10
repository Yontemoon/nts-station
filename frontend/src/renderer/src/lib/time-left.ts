function timeLeft(seconds: number, duration: number): string {
  // Rounded up, so there's never "0 min left" of something still playing.
  const minutes = Math.max(1, Math.ceil((duration - seconds) / 60))
  if (minutes < 60) return `${minutes} min left`
  const rest = minutes % 60
  return `${Math.floor(minutes / 60)} hr${rest ? ` ${rest} min` : ''} left`
}

export { timeLeft }
