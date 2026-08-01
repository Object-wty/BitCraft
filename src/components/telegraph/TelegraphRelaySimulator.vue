<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { speedOptions, useMorseTransmitter } from '../../composables/useMorseTransmitter'
import { useTelegraphAudio } from '../../composables/useTelegraphAudio'
import MorseReferenceTable from '../MorseReferenceTable.vue'

const transmitter = useMorseTransmitter()
transmitter.message.value = 'RELAY'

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
  isLightOn: isCircuitClosed,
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

const {
  soundEnabled,
  soundAvailable,
  primeAudio,
  playTelegraphAction,
  toggleSound,
} = useTelegraphAudio()

const controlsLocked = computed(() => ['playing', 'paused'].includes(playbackStatus.value))
const receivedOutput = computed(() =>
  mode.value === 'auto' ? receivedMessage.value : manualReceivedMessage.value,
)
const inFlightCharacter = computed(() => {
  if (mode.value !== 'auto') return ''
  if (!['playing', 'paused'].includes(playbackStatus.value)) return ''
  return currentCharacter.value
})
const activeReferenceCharacter = computed(() => {
  if (mode.value === 'auto') return currentCharacter.value
  return manualReceivedMessage.value.trim().slice(-1)
})
const transmittedCharacterCount = computed(
  () => `${receivedOutput.value}${inFlightCharacter.value}`.replace(/\s/g, '').length,
)
const inputWarning = computed(() => {
  if (messageInfo.value.invalidCharacters.length) {
    return `已忽略不支持的字符：${messageInfo.value.invalidCharacters.join(' ')}`
  }
  if (messageInfo.value.wasTruncated) return '电报最多保留 24 个字符'
  return ''
})
const receiverTapeMarks = computed(() => {
  if (mode.value === 'manual') return Array.from(manualSymbols.value)
  if (playbackStatus.value === 'idle') return []

  const visibleSteps =
    playbackStatus.value === 'done'
      ? activeSteps.value
      : activeSteps.value.slice(0, Math.max(0, currentStepIndex.value + 1))

  return visibleSteps.flatMap((step) => (step.symbol ? [step.symbol] : []))
})

function displayMorse(code: string) {
  return code.replaceAll('.', '·').replaceAll('-', '—')
}

function handleMessageInput(event: Event) {
  message.value = (event.target as HTMLInputElement).value.toUpperCase()
}

function startTransmission() {
  primeAudio()
  startAuto()
}

function togglePause() {
  primeAudio()
  if (playbackStatus.value === 'paused') resumeAuto()
  else pauseAuto()
}

function handlePointerDown(event: PointerEvent) {
  if (mode.value !== 'manual') return
  primeAudio()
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
  primeAudio()
  beginManualPress()
}

function handleSpaceUp(event: KeyboardEvent) {
  if (event.code !== 'Space' || mode.value !== 'manual') return
  if (targetAcceptsText(event.target)) return
  event.preventDefault()
  endManualPress()
}

watch(isCircuitClosed, (closed) => {
  playTelegraphAction(closed)
})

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
  <section class="telegraph-simulator" aria-labelledby="telegraph-simulator-title">
    <header class="instrument-bar">
      <div class="instrument-title">
        <span class="power-lamp" :class="{ active: isCircuitClosed }" aria-hidden="true" />
        <h2 id="telegraph-simulator-title">RELAY_LINE / 电报中继实验台</h2>
      </div>
      <div class="instrument-actions">
        <div class="line-status" role="status" aria-live="polite">
          <span :class="{ active: isCircuitClosed }" aria-hidden="true">●</span>
          {{ statusText }}
        </div>
        <button
          class="sound-toggle"
          type="button"
          :class="{ active: soundEnabled }"
          :aria-pressed="soundEnabled"
          :title="soundAvailable ? '开关机械声音' : '当前浏览器不支持声音'"
          @click="toggleSound"
        >
          <span aria-hidden="true">{{ soundEnabled ? '♪' : '×' }}</span>
          {{ soundEnabled ? '滴答音开启' : '滴答音关闭' }}
        </button>
      </div>
    </header>

    <div class="relay-scene" :class="{ energized: isCircuitClosed }">
      <div class="scene-grid" aria-hidden="true" />
      <div class="long-line long-line-left" aria-hidden="true"><span /></div>
      <div class="long-line long-line-right" aria-hidden="true"><span /></div>

      <article class="machine sender-machine">
        <div class="machine-heading">
          <span>TX-01</span>
          <strong>发送电报站</strong>
        </div>
        <div class="battery" aria-hidden="true">
          <span class="battery-top" />
          <span class="battery-body">120V</span>
          <span class="battery-wire" />
        </div>
        <button
          class="telegraph-key"
          data-testid="scene-telegraph-key"
          type="button"
          :class="{ pressed: isCircuitClosed }"
          :disabled="mode !== 'manual'"
          :aria-pressed="mode === 'manual' ? manualIsPressed : isCircuitClosed"
          aria-label="发报键，按住发送信号"
          @pointerdown.prevent="handlePointerDown"
          @pointerup.prevent="handlePointerUp"
          @pointercancel="endManualPress"
        >
          <span class="key-base" aria-hidden="true" />
          <span class="key-contact contact-left" aria-hidden="true" />
          <span class="key-contact contact-right" aria-hidden="true" />
          <span class="key-lever" aria-hidden="true">
            <i />
            <b />
          </span>
        </button>
        <div class="machine-state">
          <span>KEY</span>
          <strong>{{ isCircuitClosed ? 'CLOSED' : 'OPEN' }}</strong>
        </div>
      </article>

      <div class="distance-label distance-a" aria-hidden="true">
        <span>长线电路</span>
        <strong>86 km</strong>
      </div>

      <article class="machine relay-machine">
        <div class="machine-heading">
          <span>RLY-02</span>
          <strong>中继站 / 继电器</strong>
        </div>
        <div class="relay-cutaway" aria-hidden="true">
          <div class="magnetic-field"><span /><span /><span /></div>
          <div class="coil">
            <span class="coil-wire" />
            <strong>COIL</strong>
          </div>
          <div class="iron-core" />
          <div class="relay-armature"><span /></div>
          <div class="relay-contact fixed-contact" />
          <div class="relay-contact moving-contact" />
          <div class="local-battery">24V</div>
          <div class="local-loop loop-top" />
          <div class="local-loop loop-bottom" />
        </div>
        <div class="relay-readout">
          <div>
            <span>线圈</span>
            <strong>{{ isCircuitClosed ? '通电' : '断电' }}</strong>
          </div>
          <div>
            <span>衔铁</span>
            <strong>{{ isCircuitClosed ? '吸合' : '释放' }}</strong>
          </div>
          <div>
            <span>触点</span>
            <strong>{{ isCircuitClosed ? '闭合' : '断开' }}</strong>
          </div>
        </div>
      </article>

      <div class="distance-label distance-b" aria-hidden="true">
        <span>本地回路</span>
        <strong>24V</strong>
      </div>

      <article class="machine receiver-machine">
        <div class="machine-heading">
          <span>RX-03</span>
          <strong>接收电报站</strong>
        </div>
        <div class="sounder" aria-hidden="true">
          <span class="sounder-base" />
          <span class="sounder-post" />
          <span class="sounder-lever"><i /></span>
          <span class="sounder-stop" />
        </div>
        <div class="paper-machine" aria-hidden="true">
          <span class="paper-roll" />
          <span class="paper-tape">
            <i v-for="(mark, index) in receiverTapeMarks.slice(-12)" :key="`${mark}-${index}`">
              {{ mark === '.' ? '·' : '—' }}
            </i>
          </span>
          <span class="paper-needle" />
        </div>
        <div class="machine-state">
          <span>SOUNDER</span>
          <strong>{{ isCircuitClosed ? 'CLICK' : 'READY' }}</strong>
        </div>
      </article>
    </div>

    <div class="circuit-story" aria-label="电报信号经过的四个步骤">
      <div :class="{ active: isCircuitClosed }"><span>01</span><strong>发报键闭合</strong><small>电池接入长线</small></div>
      <i aria-hidden="true">›</i>
      <div :class="{ active: isCircuitClosed }"><span>02</span><strong>电流抵达</strong><small>远端线圈通电</small></div>
      <i aria-hidden="true">›</i>
      <div :class="{ active: isCircuitClosed }"><span>03</span><strong>继电器吸合</strong><small>本地触点闭合</small></div>
      <i aria-hidden="true">›</i>
      <div :class="{ active: isCircuitClosed }"><span>04</span><strong>响器动作</strong><small>远端复现节奏</small></div>
    </div>

    <div class="mode-tabs" role="tablist" aria-label="发报模式">
      <button
        type="button"
        role="tab"
        :aria-selected="mode === 'auto'"
        :class="{ active: mode === 'auto' }"
        @click="mode = 'auto'"
      >
        <span>01</span> 自动发报
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="mode === 'manual'"
        :class="{ active: mode === 'manual' }"
        @click="mode = 'manual'"
      >
        <span>02</span> 手动电键
      </button>
    </div>

    <div class="control-deck">
      <section class="operation-panel" :aria-label="mode === 'auto' ? '自动发报控制' : '手动发报控制'">
        <template v-if="mode === 'auto'">
          <div class="panel-heading">
            <span>TELEGRAM INPUT</span>
            <span>{{ normalizedMessage.length }}/24</span>
          </div>
          <label class="sr-only" for="telegram-input">要发送的电报内容</label>
          <div class="message-input-wrap">
            <span aria-hidden="true">&gt;</span>
            <input
              id="telegram-input"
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
          <p v-else class="input-hint">内容会被编码成点和划，再由继电器逐次转发</p>

          <fieldset class="speed-control" :disabled="controlsLocked">
            <legend>发报速度 / UNIT SPEED</legend>
            <div>
              <label v-for="option in speedOptions" :key="option.key">
                <input v-model="speed" type="radio" name="telegram-speed" :value="option.key" />
                <span>{{ option.label }}</span>
                <small>{{ option.unitMs }}ms</small>
              </label>
            </div>
          </fieldset>

          <div class="button-row">
            <button
              class="control-button primary"
              data-testid="telegraph-start-button"
              type="button"
              :disabled="!canStart"
              @click="startTransmission"
            >
              {{ playbackStatus === 'done' ? '再次发报' : '开始发报' }}
            </button>
            <button
              class="control-button"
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
              @click="startTransmission"
            >
              重发
            </button>
            <button class="control-button quiet" type="button" @click="resetAuto">清台</button>
          </div>
        </template>

        <template v-else>
          <div class="panel-heading">
            <span>MANUAL TELEGRAPH KEY</span>
            <span>{{ manualIsPressed ? 'KEY DOWN' : 'KEY UP' }}</span>
          </div>
          <p class="manual-guide">
            按住电键发送信号：短按是 <strong>点</strong>，长按是 <strong>划</strong>。可操作上方电键、下方按钮或空格键。
          </p>
          <button
            class="manual-key-button"
            :class="{ pressed: manualIsPressed }"
            data-testid="manual-telegraph-key"
            type="button"
            :aria-pressed="manualIsPressed"
            @pointerdown.prevent="handlePointerDown"
            @pointerup.prevent="handlePointerUp"
            @pointercancel="endManualPress"
          >
            <span class="manual-key-cap" aria-hidden="true" />
            <span class="manual-key-bar" aria-hidden="true" />
            <strong>{{ manualIsPressed ? '线路接通' : '按住发报' }}</strong>
            <small>TELEGRAPH KEY / <kbd>SPACE</kbd></small>
          </button>
          <div class="manual-code">
            <span>当前字符</span>
            <output data-testid="telegraph-manual-symbols">{{ manualSymbols || '—' }}</output>
            <span v-if="lastManualSymbol">{{ lastManualSymbol === '.' ? '短按 ·' : '长按 —' }}</span>
          </div>
          <button class="control-button quiet full" type="button" @click="resetManual">清空手动记录</button>
        </template>
      </section>

      <section class="analyzer-panel" aria-label="继电器与电报分析">
        <div class="panel-heading">
          <span>RELAY MONITOR</span>
          <span>LIVE CIRCUIT</span>
        </div>

        <div class="relay-monitor">
          <div :class="{ active: isCircuitClosed }">
            <span>长线电流</span>
            <strong>{{ isCircuitClosed ? 'FLOW' : 'STOP' }}</strong>
          </div>
          <div :class="{ active: isCircuitClosed }">
            <span>电磁线圈</span>
            <strong>{{ isCircuitClosed ? 'MAGNET' : 'REST' }}</strong>
          </div>
          <div :class="{ active: isCircuitClosed }">
            <span>本地回路</span>
            <strong>{{ isCircuitClosed ? 'CLOSED' : 'OPEN' }}</strong>
          </div>
          <div :class="{ active: isCircuitClosed }">
            <span>接收响器</span>
            <strong>{{ isCircuitClosed ? 'CLICK' : 'READY' }}</strong>
          </div>
        </div>

        <div class="current-signal">
          <div>
            <span>当前字符</span>
            <strong>{{ mode === 'auto' ? currentCharacter || '—' : manualSymbols ? '?' : '—' }}</strong>
          </div>
          <div>
            <span>摩尔斯码</span>
            <strong>{{ mode === 'auto' ? displayMorse(currentCharacterCode) || '···' : displayMorse(manualSymbols) || '···' }}</strong>
          </div>
          <div>
            <span>电键状态</span>
            <strong :class="{ live: isCircuitClosed }">{{ isCircuitClosed ? 'DOWN' : 'UP' }}</strong>
          </div>
        </div>

        <div class="tape-block">
          <div class="tape-label"><span>纸带记录</span><span>DOT / DASH</span></div>
          <div v-if="mode === 'auto'" class="signal-tape" aria-label="当前电报信号纸带">
            <span
              v-for="(step, index) in activeSteps"
              :key="step.id"
              :class="[step.state, step.kind, { current: index === currentStepIndex }]"
              :style="{ '--units': step.units }"
            >{{ step.symbol ? displayMorse(step.symbol) : '' }}</span>
          </div>
          <div v-else class="signal-tape manual">{{ displayMorse(manualSymbols) || '等待电键输入…' }}</div>
        </div>

        <div class="telegram-output-block">
          <div class="tape-label">
            <span>实时电报内容</span>
            <span>{{ transmittedCharacterCount }} CHAR</span>
          </div>
          <output
            class="telegram-output"
            data-testid="telegraph-output"
            aria-live="polite"
            aria-label="当前已发送的电报内容"
          >
            <span v-if="receivedOutput" class="received">{{ receivedOutput }}</span>
            <span v-if="inFlightCharacter" class="sending">{{ inFlightCharacter }}</span>
            <span v-if="!receivedOutput && !inFlightCharacter" class="empty">WAITING FOR TELEGRAM</span>
            <i v-if="playbackStatus === 'playing' || manualIsPressed || manualSymbols" aria-hidden="true" />
          </output>
          <p v-if="inFlightCharacter">正在通过中继站发送字符 {{ inFlightCharacter }}</p>
          <p v-else-if="manualSymbols">正在识别 {{ displayMorse(manualSymbols) }}</p>
          <p v-else-if="receivedOutput">电报接收完毕，记录将保留到清台</p>
          <p v-else>完成一个字符后，译文会出现在这里</p>
        </div>
      </section>
    </div>

    <MorseReferenceTable :active-character="activeReferenceCharacter" />

    <footer class="relay-principle">
      <span aria-hidden="true">i</span>
      <div>
        <strong>为什么电报线路需要继电器？</strong>
        <p>
          远距离电线会让信号变弱。继电器用较弱的远端电流吸合电磁铁，再闭合一条新的本地电路，
          相当于把同样的点划节奏“重新按响”一次——这也是后来逻辑开关的关键雏形。
        </p>
      </div>
    </footer>
  </section>
</template>

<style scoped>
.telegraph-simulator {
  overflow: hidden;
  color: #aeb9ae;
  border: 2px solid #4c4638;
  background: #0b0d0e;
  box-shadow: 8px 8px 0 #050607;
}

.instrument-bar {
  min-height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 0 18px;
  border-bottom: 1px solid #494337;
  background: #13120e;
}

.instrument-title,
.instrument-actions,
.line-status {
  display: flex;
  align-items: center;
}

.instrument-title {
  gap: 10px;
}

.instrument-title h2,
.line-status,
.sound-toggle {
  font: 700 10px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.instrument-title h2 {
  color: #c3b99e;
}

.power-lamp {
  width: 9px;
  height: 9px;
  border: 1px solid #6d674f;
  background: #353327;
}

.power-lamp.active {
  border-color: #ffe19a;
  background: #e8a646;
  box-shadow: 0 0 12px #e8a646;
}

.instrument-actions {
  gap: 16px;
}

.line-status {
  gap: 7px;
  color: #766f5d;
}

.line-status span {
  color: #554f41;
}

.line-status span.active {
  color: #e5a447;
  text-shadow: 0 0 8px #e5a447;
}

.sound-toggle {
  min-height: 30px;
  padding: 0 10px;
  color: #756d5c;
  border: 1px solid #4b463a;
  background: #0d0f0d;
}

.sound-toggle.active {
  color: #d2b67f;
  border-color: #78633e;
  background: #19160f;
}

.sound-toggle span {
  margin-right: 5px;
}

.relay-scene {
  position: relative;
  min-height: 430px;
  display: grid;
  grid-template-columns: minmax(190px, 0.85fr) minmax(270px, 1.2fr) minmax(190px, 0.85fr);
  align-items: center;
  gap: clamp(28px, 5vw, 82px);
  padding: 56px clamp(24px, 4vw, 58px) 42px;
  overflow: hidden;
  border-bottom: 1px solid #3d392f;
  background:
    radial-gradient(circle at 16% 18%, #676151 0 1px, transparent 2px),
    radial-gradient(circle at 68% 12%, #595548 0 1px, transparent 2px),
    linear-gradient(#0a0d10 0 70%, #11120e 70%);
  background-size: 190px 140px, 260px 180px, 100% 100%;
}

.scene-grid {
  position: absolute;
  inset: 0;
  opacity: 0.16;
  background:
    linear-gradient(rgba(179, 158, 113, 0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(179, 158, 113, 0.08) 1px, transparent 1px);
  background-size: 24px 24px;
}

.machine {
  position: relative;
  z-index: 3;
  min-width: 0;
  height: 300px;
  padding: 15px;
  border: 2px solid #514b3e;
  background: #11130f;
  box-shadow: 6px 6px 0 #050605;
}

.machine-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid #3a372e;
}

.machine-heading span {
  color: #987543;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.machine-heading strong {
  color: #918978;
  font: 600 10px/1 var(--font-cn);
  letter-spacing: 0.06em;
}

.long-line {
  position: absolute;
  z-index: 2;
  top: 49%;
  height: 10px;
  border-top: 3px solid #4a463a;
  border-bottom: 2px solid #282a24;
}

.long-line-left {
  left: 23%;
  width: 17%;
}

.long-line-right {
  right: 22%;
  width: 17%;
}

.long-line span {
  position: absolute;
  inset: -3px 0 auto;
  height: 3px;
  opacity: 0;
  background: repeating-linear-gradient(90deg, #f0b955 0 12px, transparent 12px 23px);
  background-size: 46px 3px;
}

.energized .long-line span {
  opacity: 1;
  animation: current-flow 520ms linear infinite;
  filter: drop-shadow(0 0 5px #eeb34f);
}

.battery {
  position: absolute;
  left: 18px;
  bottom: 58px;
  width: 48px;
  height: 66px;
}

.battery-top,
.battery-body,
.battery-wire {
  position: absolute;
  display: block;
}

.battery-top {
  top: 0;
  left: 15px;
  width: 18px;
  height: 8px;
  border: 2px solid #7d755e;
  border-bottom: 0;
}

.battery-body {
  inset: 8px 0 0;
  display: grid;
  place-items: center;
  color: #817860;
  border: 3px solid #6b6553;
  background: #202219;
  font: 700 8px/1 var(--font-mono);
}

.battery-wire {
  top: 31px;
  left: 46px;
  width: 32px;
  border-top: 3px solid #4a463a;
}

.telegraph-key {
  position: absolute;
  top: 98px;
  right: 18px;
  width: 145px;
  height: 112px;
  background: transparent;
  touch-action: none;
  user-select: none;
}

.telegraph-key:not(:disabled) {
  cursor: pointer;
}

.telegraph-key:focus-visible {
  outline: 2px solid #d9a34c;
  outline-offset: 3px;
}

.key-base,
.key-contact,
.key-lever,
.key-lever i,
.key-lever b {
  position: absolute;
  display: block;
}

.key-base {
  inset: auto 4px 5px;
  height: 26px;
  border: 3px solid #6c6655;
  background: #24251d;
  box-shadow: 4px 4px 0 #050605;
}

.key-contact {
  bottom: 30px;
  width: 10px;
  height: 20px;
  border: 2px solid #86795e;
  background: #3c392d;
}

.contact-left {
  left: 34px;
}

.contact-right {
  right: 27px;
}

.key-lever {
  left: 29px;
  bottom: 51px;
  width: 103px;
  height: 12px;
  border: 3px solid #968462;
  background: #4e4939;
  transform: rotate(-7deg);
  transform-origin: 15% 50%;
  transition: transform 55ms steps(2);
}

.key-lever i {
  left: 9px;
  bottom: -14px;
  width: 12px;
  height: 29px;
  border: 3px solid #756c58;
  border-radius: 50%;
  background: #282a22;
}

.key-lever b {
  right: -8px;
  top: -25px;
  width: 39px;
  height: 25px;
  border: 3px solid #75664c;
  border-radius: 50%;
  background: #1b1b17;
  box-shadow: inset 0 -6px #2c281f;
}

.telegraph-key.pressed .key-lever {
  transform: rotate(4deg);
}

.telegraph-key.pressed .contact-right {
  border-color: #ffd071;
  background: #d58e35;
  box-shadow: 0 0 13px #e5a13e;
}

.machine-state {
  position: absolute;
  inset: auto 15px 15px;
  display: flex;
  justify-content: space-between;
  color: #59574b;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.machine-state strong {
  color: #8c836e;
}

.energized .machine-state strong {
  color: #e1a54c;
}

.distance-label {
  position: absolute;
  z-index: 4;
  top: calc(49% - 38px);
  text-align: center;
}

.distance-a {
  left: 29%;
}

.distance-b {
  right: 28%;
}

.distance-label span,
.distance-label strong {
  display: block;
}

.distance-label span {
  color: #5f5b4f;
  font: 600 8px/1 var(--font-cn);
}

.distance-label strong {
  margin-top: 5px;
  color: #8a7047;
  font: 700 8px/1 var(--font-mono);
}

.relay-machine {
  border-color: #6b593a;
  background: #15130f;
}

.relay-cutaway {
  position: relative;
  height: 186px;
  margin-top: 10px;
  border: 1px solid #3f3b31;
  background: #0c0e0b;
}

.coil {
  position: absolute;
  top: 72px;
  left: 20px;
  width: 88px;
  height: 54px;
  border: 3px solid #69563b;
  background: repeating-linear-gradient(90deg, #3a2d1d 0 5px, #a0612c 5px 8px, #2b251c 8px 13px);
  transition: filter 60ms steps(2);
}

.coil strong {
  position: absolute;
  inset: 50% auto auto 50%;
  color: #b58349;
  font: 700 8px/1 var(--font-mono);
  transform: translate(-50%, -50%);
}

.coil-wire {
  position: absolute;
  left: -22px;
  top: 22px;
  width: 22px;
  border-top: 3px solid #5b4c36;
}

.iron-core {
  position: absolute;
  top: 87px;
  left: 28px;
  width: 112px;
  height: 24px;
  border: 3px solid #727166;
  background: #30332e;
}

.relay-armature {
  position: absolute;
  top: 40px;
  right: 40px;
  width: 108px;
  height: 13px;
  border: 3px solid #838173;
  background: #363832;
  transform: rotate(-9deg);
  transform-origin: right center;
  transition: transform 75ms steps(3);
}

.relay-armature span {
  position: absolute;
  right: -10px;
  top: -9px;
  width: 18px;
  height: 27px;
  border: 3px solid #6d6d63;
  border-radius: 50%;
  background: #22251f;
}

.relay-contact {
  position: absolute;
  right: 124px;
  width: 12px;
  height: 12px;
  border: 2px solid #837657;
  border-radius: 50%;
  background: #39362c;
}

.fixed-contact {
  top: 61px;
}

.moving-contact {
  top: 48px;
}

.local-battery {
  position: absolute;
  right: 15px;
  bottom: 20px;
  width: 42px;
  height: 48px;
  display: grid;
  place-items: center;
  color: #6f6753;
  border: 3px solid #5c584a;
  font: 700 7px/1 var(--font-mono);
}

.local-loop {
  position: absolute;
  right: 52px;
  width: 76px;
  border-top: 3px solid #454338;
}

.loop-top {
  top: 66px;
}

.loop-bottom {
  bottom: 42px;
}

.magnetic-field {
  position: absolute;
  inset: 54px auto auto 8px;
  width: 126px;
  height: 92px;
  opacity: 0;
}

.magnetic-field span {
  position: absolute;
  inset: 0;
  border: 1px dashed #e4a547;
  border-radius: 50%;
}

.magnetic-field span:nth-child(2) {
  inset: 10px;
}

.magnetic-field span:nth-child(3) {
  inset: 20px;
}

.energized .coil {
  filter: brightness(1.5) drop-shadow(0 0 8px rgba(225, 146, 52, 0.6));
}

.energized .relay-armature {
  transform: rotate(1deg);
}

.energized .relay-contact {
  border-color: #ffd170;
  background: #e49f3c;
  box-shadow: 0 0 11px #e49f3c;
}

.energized .local-loop {
  border-color: #e2a144;
  box-shadow: 0 -2px 6px rgba(226, 161, 68, 0.5);
}

.energized .magnetic-field {
  opacity: 0.72;
  animation: magnetic-pulse 700ms ease-in-out infinite;
}

.relay-readout {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 9px;
  border: 1px solid #3f3b31;
}

.relay-readout div {
  min-width: 0;
  display: grid;
  gap: 4px;
  padding: 7px;
  border-right: 1px solid #3f3b31;
}

.relay-readout div:last-child {
  border-right: 0;
}

.relay-readout span {
  color: #5e5a4d;
  font: 600 7px/1 var(--font-cn);
}

.relay-readout strong {
  color: #8c826d;
  font: 700 9px/1 var(--font-cn);
}

.energized .relay-readout strong {
  color: #e1a54c;
}

.sounder {
  position: absolute;
  top: 78px;
  left: 18px;
  width: 82px;
  height: 118px;
}

.sounder-base,
.sounder-post,
.sounder-lever,
.sounder-stop {
  position: absolute;
  display: block;
}

.sounder-base {
  inset: auto 0 0;
  height: 20px;
  border: 3px solid #6a6554;
  background: #282921;
}

.sounder-post {
  left: 13px;
  bottom: 18px;
  width: 16px;
  height: 72px;
  border: 3px solid #6c6758;
  background: #303129;
}

.sounder-lever {
  left: 20px;
  top: 28px;
  width: 64px;
  height: 10px;
  border: 3px solid #84785e;
  background: #4b4638;
  transform: rotate(-11deg);
  transform-origin: left center;
  transition: transform 55ms steps(2);
}

.sounder-lever i {
  position: absolute;
  right: -5px;
  top: 7px;
  width: 10px;
  height: 29px;
  border: 3px solid #756c57;
  background: #2b2c25;
}

.sounder-stop {
  right: -7px;
  top: 64px;
  width: 15px;
  height: 15px;
  border: 3px solid #7c704f;
  background: #39362b;
}

.energized .sounder-lever {
  transform: rotate(5deg);
}

.energized .sounder-stop {
  border-color: #e8b159;
  box-shadow: 0 0 10px rgba(232, 177, 89, 0.55);
}

.paper-machine {
  position: absolute;
  top: 92px;
  right: 13px;
  width: 105px;
  height: 102px;
  overflow: hidden;
  border: 2px solid #5c584b;
  background: #181a15;
}

.paper-roll {
  position: absolute;
  top: 7px;
  right: 9px;
  width: 31px;
  height: 31px;
  border: 5px solid #b9aa82;
  border-radius: 50%;
  background: #35342b;
}

.paper-tape {
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 12px;
  height: 34px;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 8px;
  overflow: hidden;
  color: #4a3b28;
  background: #bbae86;
  font: 800 12px/1 var(--font-mono);
}

.paper-tape i {
  font-style: normal;
}

.paper-needle {
  position: absolute;
  left: 45px;
  top: 30px;
  width: 5px;
  height: 33px;
  background: #655d49;
  transform: rotate(8deg);
  transform-origin: top center;
  transition: transform 55ms steps(2);
}

.energized .paper-needle {
  transform: rotate(-5deg);
}

.energized .paper-tape {
  animation: tape-shift 460ms steps(4) infinite;
}

.circuit-story {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr auto 1fr;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  border-bottom: 1px solid #3b382f;
  background: #0e100d;
}

.circuit-story div {
  min-width: 0;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 8px;
  padding: 8px;
  border: 1px solid #33342d;
}

.circuit-story div > span {
  grid-row: 1 / 3;
  align-self: center;
  color: #6c593b;
  font: 800 11px/1 var(--font-mono);
}

.circuit-story strong,
.circuit-story small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.circuit-story strong {
  color: #898373;
  font: 600 9px/1 var(--font-cn);
}

.circuit-story small {
  color: #50544b;
  font: 500 8px/1 var(--font-cn);
}

.circuit-story div.active {
  border-color: #8a6a3a;
  background: #19160f;
}

.circuit-story div.active strong,
.circuit-story div.active > span {
  color: #dda74e;
}

.circuit-story > i {
  color: #625c4e;
  font: 700 16px/1 var(--font-mono);
}

.mode-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-bottom: 1px solid #3d392f;
  background: #0c0e0c;
}

.mode-tabs button {
  min-height: 54px;
  color: #6f6b5d;
  border-right: 1px solid #38362e;
  font: 700 11px/1 var(--font-cn);
  letter-spacing: 0.08em;
}

.mode-tabs button:last-child {
  border-right: 0;
}

.mode-tabs button span {
  margin-right: 9px;
  color: #514c40;
  font-family: var(--font-mono);
}

.mode-tabs button:hover,
.mode-tabs button:focus-visible {
  color: #e0c58e;
  outline: 1px solid #80653a;
  outline-offset: -4px;
}

.mode-tabs button.active {
  color: #edc875;
  background: #19160f;
  box-shadow: inset 0 -3px #c88b3a;
}

.control-deck {
  display: grid;
  grid-template-columns: minmax(300px, 0.8fr) minmax(480px, 1.2fr);
}

.operation-panel,
.analyzer-panel {
  min-width: 0;
  padding: 24px;
}

.operation-panel {
  border-right: 1px solid #38362e;
  background: #0b0e0c;
}

.analyzer-panel {
  background: #0d100d;
}

.panel-heading,
.tape-label {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  color: #6c695c;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.14em;
}

.panel-heading span:last-child,
.tape-label span:last-child {
  color: #4c4d43;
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
  border: 2px solid #5b5545;
  background: #0c0e0b;
}

.message-input-wrap:focus-within {
  border-color: #a17b43;
  box-shadow: 0 0 0 2px #2c2417;
}

.message-input-wrap input {
  min-width: 0;
  color: #d0bd91;
  outline: none;
  background: transparent;
  font: 800 16px/1 var(--font-mono);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.message-input-wrap input::placeholder {
  color: #49473e;
}

.input-cursor {
  color: #c58d3e;
  animation: cursor-blink 1.2s steps(1) infinite;
}

.input-hint,
.input-warning {
  min-height: 28px;
  padding-top: 8px;
  font: 500 10px/1.5 var(--font-cn);
}

.input-hint {
  color: #56594f;
}

.input-warning {
  color: #d59c55;
}

.speed-control {
  margin-top: 16px;
}

.speed-control legend {
  margin-bottom: 9px;
  color: #6c695c;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.speed-control > div {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: 1px solid #454238;
}

.speed-control label {
  position: relative;
  min-height: 49px;
  display: grid;
  place-content: center;
  gap: 5px;
  text-align: center;
  border-right: 1px solid #454238;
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
  color: #898373;
  font: 600 11px/1 var(--font-cn);
}

.speed-control small {
  color: #535248;
  font: 600 8px/1 var(--font-mono);
}

.speed-control label:has(input:checked) {
  background: #1a170f;
  box-shadow: inset 0 -2px #aa7c3d;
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
  color: #aaa18e;
  border: 1px solid #575143;
  background: #151610;
  font: 700 10px/1 var(--font-cn);
  letter-spacing: 0.1em;
  box-shadow: 3px 3px 0 #050605;
}

.control-button:hover:not(:disabled),
.control-button:focus-visible:not(:disabled) {
  color: #f2d595;
  border-color: #b78640;
  outline: none;
  transform: translate(-1px, -1px);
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
  color: #7a7568;
  border-style: dashed;
  background: transparent;
}

.control-button.full {
  width: 100%;
  margin-top: 14px;
}

.manual-guide {
  margin-top: 14px;
  color: #777568;
  font: 400 12px/1.7 var(--font-cn);
}

.manual-guide strong {
  color: #d4b16c;
}

.manual-key-button {
  position: relative;
  width: 100%;
  min-height: 126px;
  margin-top: 15px;
  padding-top: 66px;
  color: #d8bd82;
  border: 2px solid #7f653b;
  background: #17150f;
  box-shadow: inset 0 0 0 5px #0d0e0b, 5px 5px 0 #050605;
  touch-action: none;
  user-select: none;
}

.manual-key-cap,
.manual-key-bar {
  position: absolute;
  display: block;
}

.manual-key-cap {
  top: 15px;
  left: calc(50% + 42px);
  width: 42px;
  height: 27px;
  border: 3px solid #79684c;
  border-radius: 50%;
  background: #24231d;
}

.manual-key-bar {
  top: 44px;
  left: calc(50% - 63px);
  width: 126px;
  height: 10px;
  border: 3px solid #8a795a;
  background: #494537;
  transform: rotate(-7deg);
  transform-origin: left center;
}

.manual-key-button.pressed {
  border-color: #efb458;
  background: #211a10;
  transform: translate(3px, 3px);
  box-shadow: inset 0 0 0 5px #4a3318, 2px 2px 0 #050605, 0 0 20px rgba(222, 157, 64, 0.2);
}

.manual-key-button.pressed .manual-key-bar {
  transform: rotate(3deg);
}

.manual-key-button strong,
.manual-key-button small {
  display: block;
}

.manual-key-button strong {
  font: 800 14px/1 var(--font-cn);
}

.manual-key-button small {
  margin-top: 8px;
  font: 600 9px/1 var(--font-mono);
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
  color: #6e6b60;
  border: 1px solid #454238;
  font: 700 9px/1 var(--font-cn);
}

.manual-code output {
  color: #ddb164;
  font: 800 20px/1 var(--font-mono);
  letter-spacing: 0.18em;
}

.relay-monitor {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin-top: 14px;
  border: 1px solid #454238;
}

.relay-monitor div {
  min-width: 0;
  min-height: 64px;
  display: grid;
  align-content: center;
  gap: 8px;
  padding: 0 10px;
  border-right: 1px solid #454238;
}

.relay-monitor div:last-child {
  border-right: 0;
}

.relay-monitor span {
  color: #5b594e;
  font: 600 8px/1 var(--font-cn);
}

.relay-monitor strong {
  color: #747367;
  font: 800 10px/1 var(--font-mono);
}

.relay-monitor div.active {
  background: #19160f;
  box-shadow: inset 0 -2px #c68938;
}

.relay-monitor div.active strong {
  color: #e3aa4f;
}

.current-signal {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin-top: 14px;
  border: 1px solid #454238;
  background: #0a0d0a;
}

.current-signal div {
  min-height: 68px;
  display: grid;
  align-content: center;
  gap: 8px;
  padding: 0 12px;
  border-right: 1px solid #3a382f;
}

.current-signal div:last-child {
  border-right: 0;
}

.current-signal span {
  color: #57564c;
  font: 600 8px/1 var(--font-cn);
}

.current-signal strong {
  color: #b7ad96;
  font: 800 17px/1 var(--font-mono);
}

.current-signal strong.live {
  color: #e3aa4f;
}

.tape-block,
.telegram-output-block {
  margin-top: 17px;
}

.signal-tape {
  min-height: 49px;
  display: flex;
  align-items: center;
  gap: 2px;
  margin-top: 8px;
  padding: 7px;
  overflow-x: auto;
  color: #493b29;
  border: 1px solid #5a5344;
  background: #a99d79;
  scrollbar-color: #665f4f #918666;
  scrollbar-width: thin;
}

.signal-tape span {
  flex: 0 0 calc(var(--units) * 14px);
  height: 27px;
  display: grid;
  place-items: center;
  color: #4d3b23;
  border: 1px solid rgba(76, 60, 37, 0.18);
  font: 800 13px/1 var(--font-mono);
}

.signal-tape span.off {
  background: rgba(69, 57, 39, 0.08);
}

.signal-tape span.current {
  color: #17120b;
  outline: 2px solid #8b5626;
  background: #d69942;
}

.signal-tape.manual {
  color: #4d3b23;
  font: 800 15px/1 var(--font-mono);
  letter-spacing: 0.15em;
}

.telegram-output {
  min-height: 67px;
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 8px;
  padding: 12px 14px;
  overflow-x: auto;
  color: #c9bd98;
  border: 2px solid #5b5545;
  background: #0a0d0a;
  font: 800 clamp(18px, 2vw, 24px)/1 var(--font-mono);
  letter-spacing: 0.14em;
  white-space: pre;
}

.telegram-output .received {
  color: #bfc9a8;
}

.telegram-output .sending {
  min-width: 30px;
  min-height: 34px;
  display: inline-grid;
  place-items: center;
  color: #211606;
  outline: 2px solid #f0b44e;
  background: #d89a3f;
}

.telegram-output .empty {
  color: #4a4941;
  font-size: 10px;
}

.telegram-output i {
  flex: 0 0 8px;
  width: 8px;
  height: 25px;
  background: #b3945e;
  animation: cursor-blink 1s steps(1) infinite;
}

.telegram-output-block p {
  min-height: 21px;
  padding-top: 7px;
  color: #56574e;
  font: 600 9px/1.4 var(--font-cn);
}

.relay-principle {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 20px 24px;
  color: #777468;
  border-top: 1px solid #454238;
  background: #11120f;
}

.relay-principle > span {
  flex: 0 0 auto;
  width: 25px;
  height: 25px;
  display: grid;
  place-items: center;
  color: #d3a14f;
  border: 1px solid #8a6835;
  font: 800 12px/1 var(--font-mono);
}

.relay-principle strong {
  color: #c2b89f;
  font: 700 11px/1 var(--font-cn);
  letter-spacing: 0.08em;
}

.relay-principle p {
  margin-top: 6px;
  font: 400 11px/1.65 var(--font-cn);
}

@keyframes current-flow {
  to { background-position: 46px 0; }
}

@keyframes magnetic-pulse {
  50% { transform: scale(1.04); opacity: 0.4; }
}

@keyframes tape-shift {
  50% { background-position: -16px 0; }
}

@keyframes cursor-blink {
  50% { opacity: 0; }
}

@media (max-width: 1180px) {
  .relay-scene {
    grid-template-columns: minmax(170px, 0.8fr) minmax(250px, 1.1fr) minmax(170px, 0.8fr);
    gap: 28px;
    padding-inline: 24px;
  }

  .long-line-left { left: 24%; width: 14%; }
  .long-line-right { right: 23%; width: 14%; }
  .distance-label { display: none; }
}

@media (max-width: 960px) {
  .relay-scene {
    min-height: auto;
    grid-template-columns: 1fr;
    gap: 24px;
    padding: 28px 24px;
  }

  .machine {
    width: min(440px, 100%);
    margin: 0 auto;
  }

  .long-line {
    display: none;
  }

  .circuit-story {
    grid-template-columns: 1fr 1fr;
  }

  .circuit-story > i {
    display: none;
  }

  .control-deck {
    grid-template-columns: 1fr;
  }

  .operation-panel {
    border-right: 0;
    border-bottom: 1px solid #38362e;
  }
}

@media (max-width: 680px) {
  .instrument-bar {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
  }

  .instrument-actions {
    width: 100%;
    justify-content: space-between;
  }

  .relay-scene {
    padding: 20px 12px;
  }

  .machine {
    height: 292px;
  }

  .circuit-story {
    grid-template-columns: 1fr;
  }

  .operation-panel,
  .analyzer-panel {
    padding: 18px 14px;
  }

  .relay-monitor {
    grid-template-columns: repeat(2, 1fr);
  }

  .relay-monitor div:nth-child(2) {
    border-right: 0;
  }

  .relay-monitor div:nth-child(-n + 2) {
    border-bottom: 1px solid #454238;
  }

  .current-signal {
    grid-template-columns: 1fr 1fr;
  }

  .current-signal div:nth-child(2) {
    border-right: 0;
  }

  .current-signal div:last-child {
    grid-column: 1 / -1;
    min-height: 52px;
    border-top: 1px solid #3a382f;
  }

  .relay-principle {
    padding: 18px 14px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .energized .long-line span,
  .energized .magnetic-field,
  .energized .paper-tape,
  .input-cursor,
  .telegram-output i {
    animation: none;
  }

  .key-lever,
  .relay-armature,
  .sounder-lever,
  .paper-needle {
    transition: none;
  }
}
</style>
