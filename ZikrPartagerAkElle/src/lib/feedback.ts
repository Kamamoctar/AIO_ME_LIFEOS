let audioContext: AudioContext | null = null

function audioTick(volume: number, frequency = 680, duration = 0.035) {
  audioContext ??= new AudioContext()
  if (audioContext.state === 'suspended') void audioContext.resume()
  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()
  oscillator.type = 'sine'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(Math.max(0, Math.min(volume, 0.5)), audioContext.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration)
  oscillator.connect(gain)
  gain.connect(audioContext.destination)
  oscillator.start()
  oscillator.stop(audioContext.currentTime + duration)
}

export function tapFeedback(options: { sound: boolean; haptics: boolean; volume: number; milestone?: boolean }) {
  if (options.haptics && 'vibrate' in navigator) {
    navigator.vibrate(options.milestone ? [35, 55, 35] : 18)
  }
  if (options.sound) audioTick(options.volume, options.milestone ? 820 : 680, options.milestone ? 0.07 : 0.035)
}

export function metronomeTick(volume: number) {
  audioTick(volume * 0.65, 520, 0.025)
}
