import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  buildBinarySamples,
  buildSignalSteps,
  classifyPress,
  decodeMorse,
  encodeCharacter,
  normalizeMessage,
  type BinarySample,
  type SignalStep,
  type SignalStepKind,
} from '../lib/morse'

export type SimulatorMode = 'auto' | 'manual'
export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'done'
export type SpeedKey = 'slow' | 'standard' | 'fast'

export const speedOptions: Array<{ key: SpeedKey; label: string; unitMs: number }> = [
  { key: 'slow', label: '慢速', unitMs: 520 },
  { key: 'standard', label: '标准', unitMs: 320 },
  { key: 'fast', label: '快速', unitMs: 180 },
]

export function useMorseTransmitter() {
  const mode = ref<SimulatorMode>('auto')
  const message = ref('SOS')
  const speed = ref<SpeedKey>('standard')
  const playbackStatus = ref<PlaybackStatus>('idle')
  const activeSteps = ref<SignalStep[]>(buildSignalSteps(message.value))
  const currentStepIndex = ref(-1)
  const receivedMessage = ref('')

  const manualIsPressed = ref(false)
  const manualSymbols = ref('')
  const manualReceivedMessage = ref('')
  const manualSamples = ref<BinarySample[]>([])
  const lastManualSymbol = ref<'.' | '-' | ''>('')

  let playbackTimer: ReturnType<typeof setTimeout> | undefined
  let manualCharacterTimer: ReturnType<typeof setTimeout> | undefined
  let manualWordTimer: ReturnType<typeof setTimeout> | undefined
  let eventStartedAt = 0
  let remainingEventMs = 0
  let manualPressStartedAt = 0
  let manualSampleId = 0

  const messageInfo = computed(() => normalizeMessage(message.value))
  const normalizedMessage = computed(() => messageInfo.value.normalized)
  const unitMs = computed(
    () => speedOptions.find((option) => option.key === speed.value)?.unitMs ?? 320,
  )
  const currentStep = computed(() => activeSteps.value[currentStepIndex.value])
  const currentCharacter = computed(() => currentStep.value?.character ?? '')
  const currentCharacterCode = computed(() =>
    currentCharacter.value ? encodeCharacter(currentCharacter.value) : '',
  )
  const isLightOn = computed(() =>
    mode.value === 'manual'
      ? manualIsPressed.value
      : playbackStatus.value === 'playing' && currentStep.value?.state === 'on',
  )
  const binarySamples = computed(() =>
    mode.value === 'manual' ? manualSamples.value : buildBinarySamples(activeSteps.value),
  )
  const canStart = computed(
    () => Boolean(normalizedMessage.value) && !['playing', 'paused'].includes(playbackStatus.value),
  )
  const statusText = computed(() => {
    if (mode.value === 'manual') {
      if (manualIsPressed.value) return '信号正在发送：灯亮'
      if (manualSymbols.value) return `等待字符间隔：${manualSymbols.value}`
      return manualReceivedMessage.value ? '字符已接收，继续发送' : '等待手动信号'
    }

    const labels: Record<PlaybackStatus, string> = {
      idle: '等待发送',
      playing: '信号传输中',
      paused: '传输已暂停',
      done: '传输完成',
    }
    return labels[playbackStatus.value]
  })

  function clearPlaybackTimer() {
    if (playbackTimer) clearTimeout(playbackTimer)
    playbackTimer = undefined
  }

  function clearManualTimers() {
    if (manualCharacterTimer) clearTimeout(manualCharacterTimer)
    if (manualWordTimer) clearTimeout(manualWordTimer)
    manualCharacterTimer = undefined
    manualWordTimer = undefined
  }

  function scheduleCurrentStep(durationMs: number) {
    remainingEventMs = durationMs
    eventStartedAt = Date.now()
    playbackTimer = setTimeout(finishCurrentStep, durationMs)
  }

  function finishCurrentStep() {
    const step = currentStep.value
    if (!step) return

    if (step.revealAfter) receivedMessage.value += step.revealAfter

    if (currentStepIndex.value >= activeSteps.value.length - 1) {
      clearPlaybackTimer()
      currentStepIndex.value = -1
      playbackStatus.value = 'done'
      return
    }

    currentStepIndex.value += 1
    const nextStep = currentStep.value
    scheduleCurrentStep(nextStep.units * unitMs.value)
  }

  function startAuto() {
    if (!normalizedMessage.value) return
    clearPlaybackTimer()
    activeSteps.value = buildSignalSteps(normalizedMessage.value)
    receivedMessage.value = ''
    currentStepIndex.value = 0
    playbackStatus.value = 'playing'
    scheduleCurrentStep(activeSteps.value[0].units * unitMs.value)
  }

  function pauseAuto() {
    if (playbackStatus.value !== 'playing') return
    remainingEventMs = Math.max(0, remainingEventMs - (Date.now() - eventStartedAt))
    clearPlaybackTimer()
    playbackStatus.value = 'paused'
  }

  function resumeAuto() {
    if (playbackStatus.value !== 'paused' || !currentStep.value) return
    playbackStatus.value = 'playing'
    scheduleCurrentStep(remainingEventMs || currentStep.value.units * unitMs.value)
  }

  function resetAuto() {
    clearPlaybackTimer()
    activeSteps.value = buildSignalSteps(normalizedMessage.value)
    currentStepIndex.value = -1
    receivedMessage.value = ''
    playbackStatus.value = 'idle'
  }

  function appendManualSamples(
    state: 'on' | 'off',
    units: number,
    kind: SignalStepKind,
  ) {
    const stepIndex = manualSampleId
    const newSamples = Array.from({ length: units }, () => ({
      id: `manual-unit-${manualSampleId++}`,
      state,
      stepIndex,
      kind,
    }))
    manualSamples.value = [...manualSamples.value, ...newSamples].slice(-180)
  }

  function commitManualCharacter() {
    if (!manualSymbols.value) return
    manualReceivedMessage.value += decodeMorse(manualSymbols.value)
    manualSymbols.value = ''
    appendManualSamples('off', 2, 'letter-gap')
    manualCharacterTimer = undefined
  }

  function commitManualWordGap() {
    if (manualReceivedMessage.value && !manualReceivedMessage.value.endsWith(' ')) {
      manualReceivedMessage.value += ' '
      appendManualSamples('off', 4, 'word-gap')
    }
    manualWordTimer = undefined
  }

  function beginManualPress() {
    if (mode.value !== 'manual' || manualIsPressed.value) return
    clearManualTimers()
    manualIsPressed.value = true
    manualPressStartedAt = Date.now()
  }

  function endManualPress() {
    if (mode.value !== 'manual' || !manualIsPressed.value) return
    const durationMs = Math.max(1, Date.now() - manualPressStartedAt)
    const symbol = classifyPress(durationMs, unitMs.value)
    const onUnits = symbol === '.' ? 1 : 3

    manualIsPressed.value = false
    lastManualSymbol.value = symbol
    manualSymbols.value += symbol
    appendManualSamples('on', onUnits, symbol === '.' ? 'dot' : 'dash')
    appendManualSamples('off', 1, 'symbol-gap')

    manualCharacterTimer = setTimeout(commitManualCharacter, unitMs.value * 3)
    manualWordTimer = setTimeout(commitManualWordGap, unitMs.value * 7)
  }

  function resetManual() {
    clearManualTimers()
    manualIsPressed.value = false
    manualSymbols.value = ''
    manualReceivedMessage.value = ''
    manualSamples.value = []
    lastManualSymbol.value = ''
    manualPressStartedAt = 0
    manualSampleId = 0
  }

  function resetAll() {
    resetAuto()
    resetManual()
  }

  watch(normalizedMessage, () => {
    if (playbackStatus.value === 'idle' || playbackStatus.value === 'done') resetAuto()
  })

  watch(mode, () => {
    resetAll()
  })

  onBeforeUnmount(() => {
    clearPlaybackTimer()
    clearManualTimers()
  })

  return {
    mode,
    message,
    speed,
    playbackStatus,
    activeSteps,
    currentStepIndex,
    currentStep,
    currentCharacter,
    currentCharacterCode,
    receivedMessage,
    manualIsPressed,
    manualSymbols,
    manualReceivedMessage,
    lastManualSymbol,
    messageInfo,
    normalizedMessage,
    unitMs,
    isLightOn,
    binarySamples,
    canStart,
    statusText,
    startAuto,
    pauseAuto,
    resumeAuto,
    resetAuto,
    beginManualPress,
    endManualPress,
    resetManual,
  }
}
