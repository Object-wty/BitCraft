<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { speedOptions, useMorseTransmitter } from '../../composables/useMorseTransmitter'
import MorseReferenceTable from '../MorseReferenceTable.vue'

const transmitter = useMorseTransmitter()
const {
  mode,
  message,
  speed,
  playbackStatus,
  activeSteps,
  currentStepIndex,
  currentCharacter,
  currentCharacterCode,
  receivedMessage,
  manualIsPressed,
  manualSymbols,
  manualReceivedMessage,
  lastManualSymbol,
  messageInfo,
  normalizedMessage,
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
} = transmitter

const controlsLocked = computed(() => ['playing', 'paused'].includes(playbackStatus.value))
const receiverOutput = computed(() =>
  mode.value === 'auto' ? receivedMessage.value : manualReceivedMessage.value,
)
const inFlightCharacter = computed(() => {
  if (mode.value !== 'auto') return ''
  if (!['playing', 'paused'].includes(playbackStatus.value)) return ''
  return currentCharacter.value
})
const transmittedCharacterCount = computed(
  () => `${receiverOutput.value}${inFlightCharacter.value}`.replace(/\s/g, '').length,
)
const inputWarning = computed(() => {
  if (messageInfo.value.invalidCharacters.length) {
    return `已忽略不支持的字符：${messageInfo.value.invalidCharacters.join(' ')}`
  }
  if (messageInfo.value.wasTruncated) return '消息最多保留 24 个字符'
  return ''
})
const activeReferenceCharacter = computed(() => {
  if (mode.value === 'auto') return currentCharacter.value
  return manualReceivedMessage.value.trim().slice(-1)
})

function displayMorse(code: string) {
  return code.replaceAll('.', '·').replaceAll('-', '—')
}

function togglePause() {
  if (playbackStatus.value === 'paused') resumeAuto()
  else pauseAuto()
}

function handleMessageInput(event: Event) {
  message.value = (event.target as HTMLInputElement).value.toUpperCase()
}

function handlePointerDown(event: PointerEvent) {
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture?.(event.pointerId)
  beginManualPress()
}

function handlePointerUp(event: PointerEvent) {
  const target = event.currentTarget as HTMLElement
  if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId)
  endManualPress()
}

function targetAcceptsText(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
}

function handleSpaceDown(event: KeyboardEvent) {
  if (event.code !== 'Space' || event.repeat || mode.value !== 'manual') return
  if (targetAcceptsText(event.target)) return
  event.preventDefault()
  beginManualPress()
}

function handleSpaceUp(event: KeyboardEvent) {
  if (event.code !== 'Space' || mode.value !== 'manual') return
  if (targetAcceptsText(event.target)) return
  event.preventDefault()
  endManualPress()
}

onMounted(() => {
  window.addEventListener('keydown', handleSpaceDown)
  window.addEventListener('keyup', handleSpaceUp)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleSpaceDown)
  window.removeEventListener('keyup', handleSpaceUp)
})
</script>

<template>
  <section class="simulator" aria-labelledby="simulator-title">
    <header class="terminal-bar">
      <div class="terminal-title">
        <span class="terminal-led" :class="{ active: isLightOn }" aria-hidden="true" />
        <h2 id="simulator-title">FLASH_LINK / 光信号收发器</h2>
      </div>
      <div class="terminal-status" role="status" aria-live="polite">
        <span :class="{ active: playbackStatus === 'playing' || manualIsPressed }" aria-hidden="true">●</span>
        {{ statusText }}
      </div>
    </header>

    <div class="communication-scene" :class="{ 'light-on': isLightOn }">
      <div class="scene-noise" aria-hidden="true" />
      <div class="horizon" aria-hidden="true" />

      <div class="station station-sender">
        <div class="station-label"><span>TX</span> 发信端</div>
        <div class="operator" aria-hidden="true">
          <span class="operator-head" />
          <span class="operator-body" />
        </div>
        <div class="flashlight" :class="{ active: isLightOn }" aria-hidden="true">
          <span class="flashlight-handle" />
          <span class="flashlight-head" />
          <span class="flashlight-lens" />
        </div>
      </div>

      <div class="light-beam" :class="{ active: isLightOn }" aria-hidden="true" />

      <div class="signal-readout" aria-hidden="true">
        <span>{{ isLightOn ? '1' : '0' }}</span>
        <small>{{ isLightOn ? 'LIGHT' : 'DARK' }}</small>
      </div>

      <div class="station station-receiver">
        <div class="station-label"><span>RX</span> 收信端</div>
        <div class="receiver-sensor" :class="{ active: isLightOn }" aria-hidden="true">
          <span />
        </div>
        <div class="receiver-screen">
          <span>RECEIVE BUFFER</span>
          <output data-testid="receiver-output">{{ receiverOutput || '···' }}</output>
        </div>
      </div>
    </div>

    <div class="mode-tabs" role="tablist" aria-label="发送模式">
      <button
        type="button"
        role="tab"
        :aria-selected="mode === 'auto'"
        :class="{ active: mode === 'auto' }"
        @click="mode = 'auto'"
      >
        <span>01</span> 自动编码
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="mode === 'manual'"
        :class="{ active: mode === 'manual' }"
        @click="mode = 'manual'"
      >
        <span>02</span> 手动发光
      </button>
    </div>

    <div class="control-deck">
      <section class="operation-panel" :aria-label="mode === 'auto' ? '自动发送控制' : '手动发送控制'">
        <template v-if="mode === 'auto'">
          <div class="panel-heading">
            <span>MESSAGE INPUT</span>
            <span>{{ normalizedMessage.length }}/24</span>
          </div>
          <label class="sr-only" for="message-input">要发送的英文或数字</label>
          <div class="message-input-wrap">
            <span aria-hidden="true">&gt;</span>
            <input
              id="message-input"
              :value="message"
              type="text"
              maxlength="32"
              autocomplete="off"
              spellcheck="false"
              placeholder="输入 A-Z、0-9"
              :disabled="controlsLocked"
              @input="handleMessageInput"
            />
            <span class="input-cursor" aria-hidden="true">▮</span>
          </div>
          <p v-if="inputWarning" class="input-warning" role="alert">{{ inputWarning }}</p>
          <p v-else class="input-hint">支持 A–Z、0–9 与空格，输入会自动转为大写</p>

          <fieldset class="speed-control" :disabled="controlsLocked">
            <legend>时间单位 / UNIT SPEED</legend>
            <div>
              <label v-for="option in speedOptions" :key="option.key">
                <input v-model="speed" type="radio" name="speed" :value="option.key" />
                <span>{{ option.label }}</span>
                <small>{{ option.unitMs }}ms</small>
              </label>
            </div>
          </fieldset>

          <div class="button-row">
            <button
              class="control-button primary"
              data-testid="start-button"
              type="button"
              :disabled="!canStart"
              @click="startAuto"
            >
              {{ playbackStatus === 'done' ? '再次发送' : '开始发送' }}
            </button>
            <button
              class="control-button"
              data-testid="pause-button"
              type="button"
              :disabled="!['playing', 'paused'].includes(playbackStatus)"
              @click="togglePause"
            >
              {{ playbackStatus === 'paused' ? '继续' : '暂停' }}
            </button>
            <button
              class="control-button"
              type="button"
              :disabled="!normalizedMessage || playbackStatus === 'idle'"
              @click="startAuto"
            >
              重播
            </button>
            <button class="control-button quiet" data-testid="reset-button" type="button" @click="resetAuto">
              重置
            </button>
          </div>
        </template>

        <template v-else>
          <div class="panel-heading">
            <span>MANUAL KEY</span>
            <span>{{ manualIsPressed ? 'KEY DOWN' : 'KEY UP' }}</span>
          </div>
          <p class="manual-guide">
            短按发出 <strong>点</strong>，长按发出 <strong>划</strong>。松开后稍等，接收端会自动判断字符。
          </p>

          <button
            class="manual-trigger"
            :class="{ pressed: manualIsPressed }"
            data-testid="manual-button"
            type="button"
            :aria-pressed="manualIsPressed"
            @pointerdown.prevent="handlePointerDown"
            @pointerup.prevent="handlePointerUp"
            @pointercancel="endManualPress"
          >
            <span class="trigger-icon" aria-hidden="true">▣</span>
            <strong>{{ manualIsPressed ? '正在发光' : '按住发光' }}</strong>
            <small>鼠标 / 触摸 / <kbd>SPACE</kbd></small>
          </button>

          <div class="manual-code">
            <span>当前字符</span>
            <output data-testid="manual-symbols">{{ manualSymbols || '—' }}</output>
            <span v-if="lastManualSymbol" class="last-symbol">
              刚才：{{ lastManualSymbol === '.' ? '短闪 ·' : '长闪 —' }}
            </span>
          </div>

          <button class="control-button quiet full" type="button" @click="resetManual">清空手动记录</button>
        </template>
      </section>

      <section class="signal-panel" aria-label="信号分析">
        <div class="panel-heading">
          <span>SIGNAL ANALYZER</span>
          <span>{{ mode === 'auto' ? 'MORSE STREAM' : 'LIVE CAPTURE' }}</span>
        </div>

        <div class="current-code-card">
          <div>
            <span>当前字符</span>
            <strong>{{ mode === 'auto' ? currentCharacter || '—' : manualSymbols ? '?' : '—' }}</strong>
          </div>
          <div>
            <span>摩尔斯码</span>
            <strong class="morse-value">
              {{ mode === 'auto' ? currentCharacterCode || '···' : manualSymbols || '···' }}
            </strong>
          </div>
          <div>
            <span>信号状态</span>
            <strong :class="isLightOn ? 'state-on' : 'state-off'">
              {{ isLightOn ? '1 / 亮' : '0 / 灭' }}
            </strong>
          </div>
        </div>

        <div class="timeline-block">
          <div class="timeline-label">
            <span>点划时间轴</span>
            <span>1格 = 1时间单位</span>
          </div>
          <div v-if="mode === 'auto'" class="morse-timeline" aria-label="摩尔斯信号时间轴">
            <span
              v-for="(step, index) in activeSteps"
              :key="step.id"
              class="morse-step"
              :class="[
                step.state,
                step.kind,
                { current: index === currentStepIndex },
              ]"
              :style="{ '--step-units': step.units }"
              :title="`${step.character} · ${step.kind} · ${step.units}单位`"
            >
              {{ step.symbol || '' }}
            </span>
          </div>
          <div v-else class="manual-timeline" aria-live="polite">
            {{ manualSymbols || '按住发光键，信号将在这里出现' }}
          </div>
        </div>

        <div class="binary-block">
          <div class="timeline-label">
            <span>二态采样</span>
            <span>{{ binarySamples.length }} UNIT</span>
          </div>
          <div class="binary-strip" aria-hidden="true">
            <span
              v-for="sample in binarySamples"
              :key="sample.id"
              :class="[
                sample.state,
                { current: mode === 'auto' && sample.stepIndex === currentStepIndex },
              ]"
            >
              {{ sample.state === 'on' ? '1' : '0' }}
            </span>
            <em v-if="!binarySamples.length">NO SIGNAL</em>
          </div>
          <p class="sr-only">
            信号由亮的一和灭的零组成，持续时间决定点、划以及字符间隔。
          </p>
        </div>

        <div class="transmitted-block">
          <div class="timeline-label">
            <span>实时发送内容</span>
            <span>{{ transmittedCharacterCount }} CHAR</span>
          </div>
          <output
            class="transmitted-screen"
            data-testid="transmitted-output"
            aria-live="polite"
            aria-label="当前已发送内容"
          >
            <span v-if="receiverOutput" class="transmitted-complete">{{ receiverOutput }}</span>
            <span v-if="inFlightCharacter" class="transmitted-current">{{ inFlightCharacter }}</span>
            <span v-if="!receiverOutput && !inFlightCharacter" class="transmitted-empty">WAITING FOR DATA</span>
            <i
              v-if="playbackStatus === 'playing' || manualIsPressed || manualSymbols"
              class="transmitted-cursor"
              aria-hidden="true"
            />
          </output>
          <div class="transmitted-meta">
            <span v-if="inFlightCharacter">正在发送：{{ inFlightCharacter }}</span>
            <span v-else-if="manualSymbols">正在识别：{{ displayMorse(manualSymbols) }}</span>
            <span v-else-if="receiverOutput">发送记录已保留</span>
            <span v-else>完成一个字符后将在这里显示</span>
          </div>
        </div>
      </section>
    </div>

    <MorseReferenceTable :active-character="activeReferenceCharacter" />

    <footer class="concept-note">
      <span class="note-icon" aria-hidden="true">i</span>
      <div>
        <strong>两个状态，一条信息通道</strong>
        <p>
          手电筒只有“亮”和“灭”，但持续时间让它们有了结构。这里的 1/0 是按时间采样的信号，
          <em>不是</em>固定宽度的二进制数字。
        </p>
      </div>
    </footer>
  </section>
</template>

<style scoped>
.simulator {
  overflow: hidden;
  color: #aeb9ae;
  border: 2px solid #3a463c;
  background: #0a0d10;
  box-shadow: 8px 8px 0 #050607;
}

.terminal-bar {
  min-height: 50px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 0 18px;
  border-bottom: 1px solid #354138;
  background: #101511;
}

.terminal-title,
.terminal-status {
  display: flex;
  align-items: center;
}

.terminal-title {
  gap: 10px;
}

.terminal-title h2,
.terminal-status {
  font: 700 10px/1 var(--font-mono);
  letter-spacing: 0.13em;
}

.terminal-title h2 {
  color: #b6c2b6;
}

.terminal-led {
  width: 8px;
  height: 8px;
  border: 1px solid #607062;
  background: #29312b;
}

.terminal-led.active {
  border-color: #ffd584;
  background: #f2a936;
  box-shadow: 0 0 12px #f2a936;
}

.terminal-status {
  gap: 8px;
  color: #718074;
}

.terminal-status span {
  color: #556157;
}

.terminal-status span.active {
  color: #e6a84c;
  text-shadow: 0 0 8px #e6a84c;
}

.communication-scene {
  position: relative;
  height: clamp(280px, 32vw, 390px);
  min-height: 280px;
  overflow: hidden;
  border-bottom: 1px solid #2e3931;
  background:
    radial-gradient(circle at 22% 24%, #687168 0 1px, transparent 2px),
    radial-gradient(circle at 61% 16%, #5a665d 0 1px, transparent 2px),
    radial-gradient(circle at 80% 34%, #626c63 0 1px, transparent 2px),
    linear-gradient(#080b10 0%, #0b1015 72%, #11140f 72%);
  background-size: 180px 130px, 230px 150px, 310px 190px, 100% 100%;
}

.scene-noise {
  position: absolute;
  inset: 0;
  opacity: 0.3;
  background: repeating-linear-gradient(0deg, transparent 0 4px, rgba(112, 137, 116, 0.05) 5px);
}

.horizon {
  position: absolute;
  inset: 72% 0 auto;
  height: 2px;
  background: #263027;
  box-shadow: 0 22px 0 #131912, 0 48px 0 #10150f;
}

.station {
  position: absolute;
  z-index: 4;
  bottom: 18%;
  width: 170px;
}

.station-sender {
  left: 5%;
}

.station-receiver {
  right: 5%;
}

.station-label {
  position: absolute;
  bottom: -54px;
  left: 8px;
  color: #6f7d72;
  font: 700 10px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

.station-label span {
  margin-right: 7px;
  color: #c09049;
}

.operator {
  position: relative;
  width: 62px;
  height: 112px;
}

.operator-head {
  position: absolute;
  top: 0;
  left: 18px;
  width: 31px;
  height: 31px;
  border: 4px solid #4c594d;
  border-radius: 50%;
  background: #111713;
  box-shadow: inset -6px -3px 0 #273229;
}

.operator-body {
  position: absolute;
  top: 37px;
  left: 9px;
  width: 50px;
  height: 70px;
  border: 4px solid #4c594d;
  background: #182019;
  clip-path: polygon(18% 0, 82% 0, 100% 100%, 0 100%);
}

.flashlight {
  position: absolute;
  top: 44px;
  left: 54px;
  width: 92px;
  height: 40px;
  transform: rotate(-4deg);
}

.flashlight-handle,
.flashlight-head,
.flashlight-lens {
  position: absolute;
  display: block;
}

.flashlight-handle {
  top: 12px;
  left: 0;
  width: 52px;
  height: 17px;
  border: 3px solid #70786c;
  background: #242a23;
  box-shadow: inset 0 -5px #151a16;
}

.flashlight-head {
  top: 5px;
  left: 48px;
  width: 37px;
  height: 31px;
  border: 3px solid #70786c;
  background: #2e352d;
  clip-path: polygon(0 16%, 100% 0, 100% 100%, 0 84%);
}

.flashlight-lens {
  top: 8px;
  left: 82px;
  width: 7px;
  height: 25px;
  border: 2px solid #898f7f;
  background: #3b4138;
}

.flashlight.active .flashlight-lens {
  border-color: #ffd480;
  background: #fff0a5;
  box-shadow: 0 0 14px #f3b64b;
}

.light-beam {
  position: absolute;
  z-index: 2;
  top: 37%;
  left: 17%;
  width: 66%;
  height: 30%;
  opacity: 0;
  transform: rotate(-0.5deg);
  transform-origin: left center;
  clip-path: polygon(0 43%, 100% 2%, 100% 98%, 0 57%);
  background: linear-gradient(90deg, rgba(255, 218, 128, 0.7), rgba(255, 208, 95, 0.2));
  transition: opacity 35ms steps(1);
}

.light-beam.active {
  opacity: 1;
  animation: beam-noise 160ms steps(2) infinite;
}

.signal-readout {
  position: absolute;
  z-index: 5;
  top: 18px;
  left: 50%;
  display: grid;
  place-items: center;
  transform: translateX(-50%);
}

.signal-readout span {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  color: #748178;
  border: 1px solid #3d493f;
  background: #0b100d;
  font: 800 18px/1 var(--font-mono);
}

.light-on .signal-readout span {
  color: #1a1309;
  border-color: #ffd17b;
  background: #f1af47;
  box-shadow: 0 0 18px rgba(240, 177, 71, 0.5);
}

.signal-readout small {
  margin-top: 6px;
  color: #566359;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.receiver-sensor {
  position: absolute;
  top: 15px;
  right: 18px;
  width: 52px;
  height: 76px;
  border: 3px solid #59655b;
  background: #171d18;
  box-shadow: 4px 4px 0 #050705;
}

.receiver-sensor::before {
  content: '';
  position: absolute;
  top: 9px;
  left: -9px;
  width: 9px;
  height: 22px;
  border: 2px solid #667168;
  background: #252c26;
}

.receiver-sensor span {
  position: absolute;
  top: 14px;
  left: 13px;
  width: 20px;
  height: 20px;
  border: 2px solid #778179;
  background: #323a33;
}

.receiver-sensor.active span {
  border-color: #ffd180;
  background: #f5b54c;
  box-shadow: 0 0 18px #eeb052;
}

.receiver-screen {
  position: absolute;
  top: 98px;
  right: 0;
  width: 165px;
  min-height: 72px;
  padding: 10px 12px;
  border: 2px solid #4b5a4e;
  background: #0e1710;
  box-shadow: inset 0 0 20px rgba(74, 143, 76, 0.06), 4px 4px 0 #050705;
}

.receiver-screen span {
  display: block;
  color: #526354;
  font: 700 7px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.receiver-screen output {
  display: block;
  margin-top: 14px;
  overflow: hidden;
  color: #91bd85;
  font: 800 18px/1 var(--font-mono);
  letter-spacing: 0.12em;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: 0 0 8px rgba(122, 190, 113, 0.4);
}

.mode-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-bottom: 1px solid #354138;
  background: #0c100d;
}

.mode-tabs button {
  min-height: 54px;
  color: #657268;
  border-right: 1px solid #303b32;
  font: 700 11px/1 var(--font-cn);
  letter-spacing: 0.08em;
}

.mode-tabs button:last-child {
  border-right: 0;
}

.mode-tabs button span {
  margin-right: 9px;
  color: #4c584f;
  font-family: var(--font-mono);
}

.mode-tabs button:hover,
.mode-tabs button:focus-visible {
  color: #d3bc87;
  outline: 1px solid #7b6237;
  outline-offset: -4px;
}

.mode-tabs button.active {
  color: #edc875;
  background: #19160f;
  box-shadow: inset 0 -3px #d59a42;
}

.mode-tabs button.active span {
  color: #c99447;
}

.control-deck {
  display: grid;
  grid-template-columns: minmax(300px, 0.8fr) minmax(440px, 1.2fr);
}

.operation-panel,
.signal-panel {
  min-width: 0;
  padding: 24px;
}

.operation-panel {
  border-right: 1px solid #303b32;
  background: #0b0f0c;
}

.signal-panel {
  background: #0d110e;
}

.panel-heading,
.timeline-label {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  color: #657268;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.panel-heading span:last-child,
.timeline-label span:last-child {
  color: #4a574d;
}

.message-input-wrap {
  min-height: 54px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 9px;
  margin-top: 14px;
  padding: 0 14px;
  color: #c99447;
  border: 2px solid #516152;
  background: #09100b;
  box-shadow: inset 0 0 16px rgba(73, 133, 77, 0.06);
}

.message-input-wrap:focus-within {
  border-color: #7e9b77;
  box-shadow: inset 0 0 16px rgba(73, 133, 77, 0.08), 0 0 0 2px #1c2b20;
}

.message-input-wrap input {
  min-width: 0;
  color: #9fc796;
  outline: none;
  background: transparent;
  font: 800 16px/1 var(--font-mono);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.message-input-wrap input::placeholder {
  color: #405044;
}

.message-input-wrap input:disabled {
  opacity: 0.7;
}

.input-cursor {
  color: #74a16f;
  animation: cursor-blink 1.2s steps(1) infinite;
}

.input-hint,
.input-warning {
  min-height: 28px;
  padding-top: 8px;
  font: 500 10px/1.5 var(--font-cn);
}

.input-hint {
  color: #536057;
}

.input-warning {
  color: #d59c55;
}

.speed-control {
  margin-top: 16px;
}

.speed-control legend {
  margin-bottom: 9px;
  color: #657268;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.speed-control > div {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: 1px solid #354138;
}

.speed-control label {
  position: relative;
  min-height: 49px;
  display: grid;
  place-content: center;
  gap: 5px;
  text-align: center;
  border-right: 1px solid #354138;
  cursor: pointer;
}

.speed-control label:last-child {
  border-right: 0;
}

.speed-control input {
  position: absolute;
  opacity: 0;
}

.speed-control span {
  color: #808d82;
  font: 600 11px/1 var(--font-cn);
}

.speed-control small {
  color: #4b584e;
  font: 600 8px/1 var(--font-mono);
}

.speed-control label:has(input:checked) {
  background: #182018;
  box-shadow: inset 0 -2px #7b946f;
}

.speed-control label:has(input:checked) span {
  color: #b9cdb4;
}

.speed-control label:has(input:focus-visible) {
  outline: 2px solid #d29b49;
  outline-offset: -3px;
}

.button-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 18px;
}

.control-button {
  min-height: 42px;
  padding: 0 12px;
  color: #a0aa9f;
  border: 1px solid #48544a;
  background: #121713;
  font: 700 10px/1 var(--font-cn);
  letter-spacing: 0.1em;
  box-shadow: 3px 3px 0 #050705;
}

.control-button:hover:not(:disabled),
.control-button:focus-visible:not(:disabled) {
  color: #f2d595;
  border-color: #b78640;
  outline: none;
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #050705;
}

.control-button:active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 1px 1px 0 #050705;
}

.control-button:disabled {
  cursor: not-allowed;
  opacity: 0.34;
}

.control-button.primary {
  color: #1b160c;
  border-color: #e3b15c;
  background: #d69a43;
}

.control-button.quiet {
  color: #707b72;
  border-style: dashed;
  background: transparent;
}

.control-button.full {
  width: 100%;
  margin-top: 14px;
}

.manual-guide {
  margin-top: 14px;
  color: #718075;
  font: 400 12px/1.7 var(--font-cn);
}

.manual-guide strong {
  color: #d4b16c;
}

.manual-trigger {
  width: 100%;
  min-height: 116px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  margin-top: 16px;
  color: #d8bd82;
  border: 2px solid #8b6a36;
  background: #1b170f;
  box-shadow: inset 0 0 0 5px #100e0a, 5px 5px 0 #050705;
  touch-action: none;
  user-select: none;
}

.manual-trigger:hover,
.manual-trigger:focus-visible {
  border-color: #e0b25d;
  outline: 2px solid #4e3d22;
  outline-offset: 3px;
}

.manual-trigger.pressed {
  color: #241706;
  border-color: #ffda81;
  background: #e6a642;
  box-shadow: inset 0 0 0 5px #7f5726, 2px 2px 0 #050705, 0 0 24px rgba(230, 166, 66, 0.3);
  transform: translate(3px, 3px);
}

.trigger-icon {
  font-size: 22px;
}

.manual-trigger strong {
  font: 800 14px/1 var(--font-cn);
  letter-spacing: 0.1em;
}

.manual-trigger small {
  font: 600 9px/1 var(--font-mono);
  letter-spacing: 0.08em;
}

kbd {
  padding: 2px 5px;
  border: 1px solid currentColor;
  font: inherit;
}

.manual-code {
  min-height: 50px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  padding: 0 12px;
  border: 1px solid #354138;
  color: #657268;
  font: 700 9px/1 var(--font-cn);
}

.manual-code output {
  color: #a9cf9f;
  font: 800 20px/1 var(--font-mono);
  letter-spacing: 0.18em;
}

.last-symbol {
  color: #8c7448;
}

.current-code-card {
  display: grid;
  grid-template-columns: 0.7fr 1.3fr 1fr;
  margin-top: 14px;
  border: 1px solid #354138;
  background: #0a0f0b;
}

.current-code-card > div {
  min-height: 74px;
  display: grid;
  align-content: center;
  gap: 9px;
  padding: 0 14px;
  border-right: 1px solid #303b32;
}

.current-code-card > div:last-child {
  border-right: 0;
}

.current-code-card span {
  color: #536057;
  font: 700 8px/1 var(--font-cn);
  letter-spacing: 0.08em;
}

.current-code-card strong {
  color: #b8c4b8;
  font: 800 16px/1 var(--font-mono);
}

.current-code-card .morse-value {
  color: #ddb05e;
  font-size: 21px;
  letter-spacing: 0.14em;
}

.current-code-card .state-on {
  color: #f0b44f;
}

.current-code-card .state-off {
  color: #6e7d71;
}

.timeline-block,
.binary-block {
  margin-top: 18px;
}

.morse-timeline,
.binary-strip,
.manual-timeline {
  margin-top: 9px;
  overflow-x: auto;
  scrollbar-color: #49564b #111611;
  scrollbar-width: thin;
}

.morse-timeline {
  min-height: 54px;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 8px;
  border: 1px solid #354138;
  background: #080c09;
}

.morse-step {
  flex: 0 0 calc(var(--step-units) * 15px);
  height: 28px;
  display: grid;
  place-items: center;
  color: #151a16;
  background: #334037;
  font: 800 12px/1 var(--font-mono);
}

.morse-step.on {
  color: #3b2910;
  background: #a97a39;
}

.morse-step.letter-gap,
.morse-step.word-gap {
  background: repeating-linear-gradient(90deg, #1a211c 0 5px, #101510 5px 10px);
}

.morse-step.current {
  color: #251908;
  background: #f0b44e;
  box-shadow: 0 0 14px rgba(240, 180, 78, 0.42);
}

.manual-timeline {
  min-height: 54px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  color: #91ad8b;
  border: 1px solid #354138;
  background: #080c09;
  font: 800 16px/1 var(--font-mono);
  letter-spacing: 0.18em;
}

.binary-strip {
  min-height: 46px;
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 7px;
  border: 1px solid #354138;
  background: #080c09;
}

.binary-strip span {
  flex: 0 0 24px;
  height: 28px;
  display: grid;
  place-items: center;
  color: #59675b;
  border: 1px solid #2d382f;
  background: #111713;
  font: 700 9px/1 var(--font-mono);
}

.binary-strip span.on {
  color: #261a08;
  border-color: #b78640;
  background: #c89141;
}

.binary-strip span.current {
  outline: 2px solid #f0be62;
  outline-offset: 1px;
}

.binary-strip em {
  color: #3f4a41;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.transmitted-block {
  margin-top: 18px;
}

.transmitted-screen {
  min-height: 68px;
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 9px;
  padding: 12px 14px;
  overflow-x: auto;
  color: #9fc796;
  border: 2px solid #465648;
  background: #08100a;
  box-shadow: inset 0 0 20px rgba(82, 150, 84, 0.07);
  font: 800 clamp(18px, 2vw, 24px)/1 var(--font-mono);
  letter-spacing: 0.14em;
  scrollbar-color: #49564b #111611;
  scrollbar-width: thin;
  white-space: pre;
}

.transmitted-complete {
  color: #9fc796;
  text-shadow: 0 0 8px rgba(122, 190, 113, 0.28);
}

.transmitted-current {
  min-width: 30px;
  min-height: 34px;
  display: inline-grid;
  place-items: center;
  color: #231806;
  outline: 2px solid #f0b44e;
  background: #d89a3f;
  box-shadow: 0 0 14px rgba(240, 180, 78, 0.25);
}

.transmitted-empty {
  color: #3d4b40;
  font-size: 10px;
  letter-spacing: 0.12em;
}

.transmitted-cursor {
  flex: 0 0 8px;
  width: 8px;
  height: 25px;
  background: #7cad75;
  animation: cursor-blink 1s steps(1) infinite;
}

.transmitted-meta {
  min-height: 22px;
  padding-top: 7px;
  color: #526056;
  font: 600 9px/1.4 var(--font-cn);
  letter-spacing: 0.06em;
}

.morse-reference {
  padding: 26px 24px 28px;
  border-top: 1px solid #354138;
  background: #090d0a;
}

.reference-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 22px;
}

.reference-title span,
.reference-group-title {
  color: #647167;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.reference-title h3 {
  margin-top: 9px;
  color: #d8c9a5;
  font: 700 16px/1.25 var(--font-cn);
  letter-spacing: 0.08em;
}

.reference-legend {
  display: flex;
  gap: 18px;
  color: #69766c;
  font: 700 9px/1 var(--font-mono);
}

.reference-legend span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.reference-legend b {
  color: #e1ad52;
  font-size: 17px;
}

.reference-group + .reference-group {
  margin-top: 22px;
}

.reference-group-title {
  display: flex;
  justify-content: space-between;
  margin-bottom: 9px;
}

.reference-group-title span:last-child {
  color: #435047;
}

.morse-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(78px, 1fr));
  gap: 4px;
}

.morse-cell {
  position: relative;
  min-width: 0;
  min-height: 58px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-content: center;
  align-items: center;
  gap: 5px 9px;
  padding: 10px;
  border: 1px solid #2f3a32;
  background: #0d130f;
}

.morse-cell::after {
  content: '';
  position: absolute;
  right: 3px;
  bottom: 3px;
  width: 3px;
  height: 3px;
  background: #334037;
}

.morse-cell .cell-index {
  grid-column: 1 / -1;
  color: #3f4d42;
  font: 600 7px/1 var(--font-mono);
}

.morse-cell strong {
  color: #c7d1c5;
  font: 800 15px/1 var(--font-mono);
}

.morse-cell code {
  overflow: hidden;
  color: #c99949;
  font: 800 13px/1 var(--font-mono);
  letter-spacing: 0.03em;
  white-space: nowrap;
}

.morse-cell.active {
  border-color: #d19a45;
  background: #1d180f;
  box-shadow: inset 0 -2px #d19a45, 0 0 12px rgba(209, 154, 69, 0.14);
}

.morse-cell.active strong,
.morse-cell.active code {
  color: #f3c46f;
}

.morse-cell.active::after {
  background: #efb95e;
  box-shadow: 0 0 7px #efb95e;
}

.concept-note {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 20px 24px;
  color: #718076;
  border-top: 1px solid #354138;
  background: #10130f;
}

.note-icon {
  flex: 0 0 auto;
  width: 25px;
  height: 25px;
  display: grid;
  place-items: center;
  color: #d3a14f;
  border: 1px solid #8a6835;
  font: 800 12px/1 var(--font-mono);
}

.concept-note strong {
  color: #b8b29d;
  font: 700 11px/1 var(--font-cn);
  letter-spacing: 0.08em;
}

.concept-note p {
  margin-top: 6px;
  font: 400 11px/1.65 var(--font-cn);
}

.concept-note em {
  color: #d9ac5c;
  font-style: normal;
}

@keyframes beam-noise {
  50% {
    filter: brightness(1.08);
  }
}

@keyframes cursor-blink {
  50% {
    opacity: 0;
  }
}

@media (max-width: 1080px) {
  .control-deck {
    grid-template-columns: 1fr;
  }

  .operation-panel {
    border-right: 0;
    border-bottom: 1px solid #303b32;
  }
}

@media (max-width: 680px) {
  .terminal-bar {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
  }

  .communication-scene {
    height: 315px;
  }

  .station-sender {
    left: 1%;
    transform: scale(0.78);
    transform-origin: left bottom;
  }

  .station-receiver {
    right: 1%;
    transform: scale(0.78);
    transform-origin: right bottom;
  }

  .light-beam {
    left: 20%;
    width: 60%;
  }

  .operation-panel,
  .signal-panel {
    padding: 18px 14px;
  }

  .current-code-card {
    grid-template-columns: 1fr 1fr;
  }

  .current-code-card > div:nth-child(2) {
    border-right: 0;
  }

  .current-code-card > div:last-child {
    grid-column: 1 / -1;
    min-height: 54px;
    border-top: 1px solid #303b32;
  }

  .concept-note {
    padding: 18px 14px;
  }

  .morse-reference {
    padding: 22px 14px;
  }

  .reference-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 14px;
  }

  .reference-legend {
    width: 100%;
    justify-content: space-between;
    gap: 10px;
  }

  .morse-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .morse-cell {
    padding: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .light-beam.active,
  .input-cursor,
  .transmitted-cursor {
    animation: none;
  }

  .light-beam {
    transition: none;
  }
}
</style>
