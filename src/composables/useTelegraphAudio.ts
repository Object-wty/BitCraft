import { onBeforeUnmount, ref } from 'vue'

type AudioContextConstructor = typeof AudioContext
type BrowserWindowWithAudio = Window &
  typeof globalThis & {
    webkitAudioContext?: AudioContextConstructor
  }

export function useTelegraphAudio() {
  const soundEnabled = ref(true)
  const soundAvailable = ref(true)
  let audioContext: AudioContext | undefined
  let activeTone:
    | {
        oscillators: OscillatorNode[]
        gain: GainNode
      }
    | undefined

  function getAudioContext() {
    if (!soundEnabled.value || typeof window === 'undefined') return undefined
    const browserWindow = window as BrowserWindowWithAudio
    const Context = browserWindow.AudioContext ?? browserWindow.webkitAudioContext

    if (!Context) {
      soundAvailable.value = false
      return undefined
    }

    audioContext ??= new Context()
    if (audioContext.state === 'suspended') void audioContext.resume()
    return audioContext
  }

  function playMechanicalTick(
    context: AudioContext,
    startAt: number,
    frequency: number,
    volume: number,
  ) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()

    oscillator.type = 'triangle'
    oscillator.frequency.setValueAtTime(frequency, startAt)
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(180, frequency * 0.22),
      startAt + 0.022,
    )
    gain.gain.setValueAtTime(volume, startAt)
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.028)

    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(startAt)
    oscillator.stop(startAt + 0.032)
  }

  function startMorseTone(context: AudioContext) {
    if (activeTone) return

    const now = context.currentTime
    const masterGain = context.createGain()
    const filter = context.createBiquadFilter()
    const fundamental = context.createOscillator()
    const harmonic = context.createOscillator()
    const harmonicGain = context.createGain()

    fundamental.type = 'sine'
    fundamental.frequency.setValueAtTime(720, now)
    harmonic.type = 'sine'
    harmonic.frequency.setValueAtTime(1440, now)
    harmonicGain.gain.setValueAtTime(0.16, now)

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2400, now)
    filter.Q.setValueAtTime(0.8, now)

    masterGain.gain.setValueAtTime(0.0001, now)
    masterGain.gain.exponentialRampToValueAtTime(0.065, now + 0.009)

    fundamental.connect(masterGain)
    harmonic.connect(harmonicGain)
    harmonicGain.connect(masterGain)
    masterGain.connect(filter)
    filter.connect(context.destination)

    fundamental.start(now)
    harmonic.start(now)
    activeTone = { oscillators: [fundamental, harmonic], gain: masterGain }
  }

  function stopMorseTone(context: AudioContext, immediately = false) {
    const tone = activeTone
    if (!tone) return
    activeTone = undefined

    const now = context.currentTime
    const stopAt = immediately ? now + 0.002 : now + 0.022
    tone.gain.gain.cancelScheduledValues(now)
    tone.gain.gain.setValueAtTime(Math.max(0.0001, tone.gain.gain.value), now)
    tone.gain.gain.exponentialRampToValueAtTime(0.0001, stopAt)
    tone.oscillators.forEach((oscillator) => oscillator.stop(stopAt + 0.004))
  }

  function primeAudio() {
    getAudioContext()
  }

  function playTelegraphAction(energized: boolean) {
    const context = getAudioContext()
    if (!context) return

    const now = context.currentTime
    if (energized) {
      playMechanicalTick(context, now, 1650, 0.035)
      startMorseTone(context)
    } else {
      stopMorseTone(context)
      playMechanicalTick(context, now, 920, 0.04)
    }
  }

  function toggleSound() {
    soundEnabled.value = !soundEnabled.value
    if (soundEnabled.value) {
      primeAudio()
    } else if (audioContext) {
      stopMorseTone(audioContext, true)
    }
  }

  onBeforeUnmount(() => {
    if (audioContext && audioContext.state !== 'closed') {
      stopMorseTone(audioContext, true)
      void audioContext.close()
    }
  })

  return {
    soundEnabled,
    soundAvailable,
    primeAudio,
    playTelegraphAction,
    toggleSound,
  }
}
