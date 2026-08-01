<script setup lang="ts">
import { computed } from 'vue'
import {
  evaluateGate,
  gateDefinitions,
  type BinaryState,
  type GateType,
} from '../../lib/logicGates'

const props = defineProps<{
  type: GateType
  inputA: BinaryState
  inputB?: BinaryState
}>()

const definition = computed(() => gateDefinitions[props.type])
const output = computed(() => evaluateGate(props.type, props.inputA, props.inputB ?? 0))
const accessibleLabel = computed(() => {
  if (definition.value.arity === 2) {
    return `${definition.value.name}实体电路，输入 A ${props.inputA}，输入 B ${props.inputB ?? 0}，输出 Y ${output.value}`
  }
  return `${definition.value.name}继电器电路，输入 A ${props.inputA}，输出 Y ${output.value}`
})
</script>

<template>
  <div
    class="circuit-diagram"
    :class="[`gate-${type}`, { powered: output === 1 }]"
    role="img"
    :aria-label="accessibleLabel"
    :data-output="output"
  >
    <div class="diagram-status">
      <span>{{ definition.arity === 2 ? 'BATTERY + SWITCH NETWORK' : 'ISOLATED RELAY CIRCUITS' }}</span>
      <strong :class="{ on: output === 1 }">CURRENT {{ output === 1 ? 'FLOWING' : 'STOPPED' }}</strong>
    </div>

    <div v-if="definition.arity === 2" class="switch-circuit">
      <div class="battery-station">
        <span class="battery" aria-hidden="true"><i /><i /></span>
        <small>POWER</small>
      </div>

      <div v-if="type === 'and'" class="switch-network series-network">
        <div class="path-line">
          <span class="wire" :class="{ live: output === 1 }" />
          <span class="contact" :class="{ closed: inputA === 1 }">
            <i class="contact-node left" /><i class="contact-blade" /><i class="contact-node right" />
            <b>A={{ inputA }}</b>
          </span>
          <span class="wire" :class="{ live: output === 1 }" />
          <span class="contact" :class="{ closed: inputB === 1 }">
            <i class="contact-node left" /><i class="contact-blade" /><i class="contact-node right" />
            <b>B={{ inputB }}</b>
          </span>
          <span class="wire" :class="{ live: output === 1 }" />
        </div>
        <small class="network-name">SERIES / 串联通路</small>
      </div>

      <div v-else class="switch-network parallel-network">
        <div class="branch" :class="{ conducting: inputA === 1 }">
          <span class="wire" :class="{ live: inputA === 1 }" />
          <span class="contact" :class="{ closed: inputA === 1 }">
            <i class="contact-node left" /><i class="contact-blade" /><i class="contact-node right" />
            <b>A={{ inputA }}</b>
          </span>
          <span class="wire" :class="{ live: inputA === 1 }" />
        </div>
        <div class="branch" :class="{ conducting: inputB === 1 }">
          <span class="wire" :class="{ live: inputB === 1 }" />
          <span class="contact" :class="{ closed: inputB === 1 }">
            <i class="contact-node left" /><i class="contact-blade" /><i class="contact-node right" />
            <b>B={{ inputB }}</b>
          </span>
          <span class="wire" :class="{ live: inputB === 1 }" />
        </div>
        <small class="network-name">PARALLEL / 并联支路</small>
      </div>

      <div class="lamp-station">
        <span class="lamp" :class="{ on: output === 1 }" aria-hidden="true"><i /></span>
        <strong>Y={{ output }}</strong>
        <small>{{ output ? '灯泡点亮' : '灯泡熄灭' }}</small>
      </div>
      <span class="return-rail" :class="{ live: output === 1 }" aria-hidden="true" />
    </div>

    <div v-else class="relay-circuit">
      <div class="control-side" :class="{ energized: inputA === 1 }">
        <span class="side-label">INPUT CIRCUIT</span>
        <div class="control-path">
          <span class="mini-battery" aria-hidden="true">+ −</span>
          <span class="control-wire" :class="{ live: inputA === 1 }" />
          <span class="coil" :class="{ on: inputA === 1 }" aria-hidden="true">
            <i v-for="turn in 5" :key="turn" />
          </span>
        </div>
        <strong>A={{ inputA }}</strong>
        <small>{{ inputA ? '线圈已通电' : '线圈未通电' }}</small>
      </div>

      <div class="relay-mechanism" :class="{ energized: inputA === 1 }">
        <span class="isolation-line" aria-hidden="true" />
        <span class="armature" aria-hidden="true"><i /></span>
        <div class="relay-contact" :class="{ closed: output === 1 }" aria-hidden="true">
          <i class="relay-fixed" />
          <i class="relay-moving" />
        </div>
        <strong>{{ type === 'buffer' ? 'NO / 常开' : 'NC / 常闭' }}</strong>
        <small>{{ output ? '触点闭合' : '触点断开' }}</small>
      </div>

      <div class="output-side" :class="{ energized: output === 1 }">
        <span class="side-label">OUTPUT CIRCUIT</span>
        <span class="output-wire" :class="{ live: output === 1 }" aria-hidden="true" />
        <span class="lamp" :class="{ on: output === 1 }" aria-hidden="true"><i /></span>
        <strong>Y={{ output }}</strong>
        <small>{{ output ? '独立电路接通' : '独立电路断开' }}</small>
      </div>
    </div>

    <output class="sr-only" data-testid="diagram-output">{{ output }}</output>
  </div>
</template>

<style scoped>
.circuit-diagram {
  position: relative;
  min-width: 0;
  min-height: 266px;
  overflow: hidden;
  color: #9ca89e;
  border: 1px solid #39473d;
  background:
    linear-gradient(rgba(111, 139, 117, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(111, 139, 117, 0.04) 1px, transparent 1px),
    #090e0b;
  background-size: 24px 24px;
}

.diagram-status {
  min-height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 13px;
  border-bottom: 1px solid #2c3830;
  background: rgba(12, 18, 14, 0.88);
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

.diagram-status span {
  color: #526158;
}

.diagram-status strong {
  color: #6d7b70;
}

.diagram-status strong.on {
  color: #e2ae55;
  text-shadow: 0 0 10px rgba(226, 174, 85, 0.45);
}

.switch-circuit {
  position: relative;
  min-height: 225px;
  display: grid;
  grid-template-columns: 80px minmax(220px, 1fr) 92px;
  align-items: center;
  gap: 9px;
  padding: 18px 20px 47px;
}

.battery-station,
.lamp-station {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: center;
  gap: 7px;
}

.battery {
  width: 52px;
  height: 69px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid #536057;
  background: #111712;
  box-shadow: 4px 4px 0 #050705;
}

.battery i {
  display: block;
  width: 3px;
  height: 37px;
  background: #bd9f62;
}

.battery i:last-child {
  height: 23px;
  background: #778379;
}

.battery-station small,
.lamp-station small,
.network-name {
  color: #58655c;
  font: 700 8px/1.4 var(--font-mono);
  text-align: center;
}

.switch-network {
  position: relative;
  z-index: 2;
  min-width: 0;
}

.path-line,
.branch {
  display: flex;
  align-items: center;
}

.path-line {
  min-height: 66px;
}

.wire {
  position: relative;
  min-width: 18px;
  height: 3px;
  flex: 1;
  overflow: hidden;
  background: #455249;
}

.wire.live,
.control-wire.live,
.output-wire.live,
.return-rail.live {
  background: #d89b43;
  box-shadow: 0 0 9px rgba(216, 155, 67, 0.48);
}

.wire.live::after,
.control-wire.live::after,
.output-wire.live::after,
.return-rail.live::after {
  content: '';
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(90deg, transparent 0 10px, #ffe19a 10px 15px, transparent 15px 23px);
  animation: current-flow 540ms linear infinite;
}

.contact {
  position: relative;
  width: 68px;
  height: 48px;
  flex: 0 0 68px;
}

.contact-node {
  position: absolute;
  top: 21px;
  width: 8px;
  height: 8px;
  border: 2px solid #8a968c;
  border-radius: 50%;
  background: #0d120f;
}

.contact-node.left { left: 3px; }
.contact-node.right { right: 3px; }

.contact-blade {
  position: absolute;
  left: 10px;
  top: 24px;
  width: 48px;
  height: 3px;
  background: #aeb6ac;
  transform: rotate(-18deg);
  transform-origin: left center;
  transition: transform 150ms steps(3, end);
}

.contact.closed .contact-blade {
  background: #e5b35b;
  transform: rotate(0);
}

.contact b {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -4px;
  color: #7d897f;
  font: 700 9px/1 var(--font-mono);
  text-align: center;
}

.contact.closed b {
  color: #e0ad53;
}

.network-name {
  display: block;
  margin-top: 12px;
}

.parallel-network {
  display: grid;
  gap: 12px;
  padding: 8px 0;
  border-left: 3px solid #536057;
  border-right: 3px solid #536057;
}

.parallel-network:has(.conducting) {
  border-color: #d89b43;
}

.branch .wire:first-child,
.branch .wire:last-child {
  flex: 1;
}

.lamp {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border: 4px solid #4d5951;
  border-radius: 50%;
  background: #171d18;
  box-shadow: inset 0 0 0 5px #0a0e0b;
}

.lamp i {
  width: 21px;
  height: 21px;
  display: block;
  border-radius: 50%;
  background: #39453c;
}

.lamp.on {
  border-color: #edbf66;
  background: #c98531;
  box-shadow: inset 0 0 0 5px #6b461e, 0 0 28px rgba(239, 177, 75, 0.56);
}

.lamp.on i {
  background: #ffe89a;
  box-shadow: 0 0 13px #ffe89a;
}

.lamp-station strong,
.control-side > strong,
.output-side > strong {
  color: #8b978e;
  font: 800 12px/1 var(--font-mono);
}

.powered .lamp-station strong,
.output-side.energized > strong {
  color: #edbc62;
}

.return-rail {
  position: absolute;
  z-index: 1;
  right: 66px;
  bottom: 28px;
  left: 59px;
  height: 3px;
  background: #455249;
}

.return-rail::before,
.return-rail::after {
  content: '';
  position: absolute;
  bottom: 0;
  width: 3px;
  height: 73px;
  background: inherit;
  box-shadow: inherit;
}

.return-rail::before { left: 0; }
.return-rail::after { right: 0; }

.relay-circuit {
  min-height: 225px;
  display: grid;
  grid-template-columns: minmax(150px, 1fr) 150px minmax(150px, 1fr);
  align-items: stretch;
}

.control-side,
.output-side,
.relay-mechanism {
  position: relative;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  padding: 20px 14px;
}

.side-label {
  position: absolute;
  top: 13px;
  left: 13px;
  color: #536158;
  font: 700 8px/1 var(--font-mono);
  letter-spacing: 0.1em;
}

.control-path {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 17px;
}

.mini-battery {
  color: #9f8f68;
  font: 800 11px/1 var(--font-mono);
}

.control-wire,
.output-wire {
  position: relative;
  width: 34px;
  height: 3px;
  overflow: hidden;
  background: #465249;
}

.coil {
  display: flex;
  gap: 2px;
  padding: 8px;
  border: 1px solid #4b584e;
  background: #0e140f;
}

.coil i {
  width: 7px;
  height: 30px;
  border: 2px solid #725b38;
  border-radius: 50%;
}

.coil.on i {
  border-color: #d69a43;
  box-shadow: 0 0 7px rgba(214, 154, 67, 0.42);
}

.control-side small,
.output-side small,
.relay-mechanism small {
  color: #5b675e;
  font: 600 9px/1.4 var(--font-cn);
}

.control-side.energized > strong {
  color: #dba34d;
}

.relay-mechanism {
  border-right: 1px dashed #344038;
  border-left: 1px dashed #344038;
  background: rgba(14, 19, 15, 0.72);
}

.isolation-line {
  position: absolute;
  top: 18px;
  bottom: 18px;
  left: 50%;
  border-left: 1px dashed #465249;
}

.armature {
  position: relative;
  width: 73px;
  height: 30px;
}

.armature i {
  position: absolute;
  left: 4px;
  top: 15px;
  width: 65px;
  height: 5px;
  background: #8c978e;
  transform: rotate(-10deg);
  transform-origin: left center;
  transition: transform 170ms steps(3, end);
}

.relay-mechanism.energized .armature i {
  background: #c49b55;
  transform: rotate(8deg);
}

.relay-contact {
  position: relative;
  width: 78px;
  height: 38px;
}

.relay-fixed,
.relay-moving {
  position: absolute;
  top: 17px;
  height: 4px;
  background: #69766c;
}

.relay-fixed {
  right: 3px;
  width: 25px;
}

.relay-moving {
  left: 3px;
  width: 50px;
  transform: rotate(-14deg);
  transform-origin: left center;
  transition: transform 150ms steps(3, end);
}

.relay-contact.closed .relay-moving {
  background: #dc9e45;
  transform: rotate(0);
}

.relay-mechanism strong {
  color: #c4b58e;
  font: 800 10px/1 var(--font-mono);
}

.output-side {
  border-left: 3px solid transparent;
}

.output-side.energized {
  border-left-color: #b77d32;
  background: rgba(90, 58, 21, 0.12);
}

@keyframes current-flow {
  to { transform: translateX(23px); }
}

@media (max-width: 720px) {
  .switch-circuit {
    grid-template-columns: 58px minmax(190px, 1fr) 65px;
    padding-right: 10px;
    padding-left: 10px;
  }

  .battery {
    width: 42px;
  }

  .lamp {
    width: 45px;
    height: 45px;
  }

  .contact {
    width: 55px;
    flex-basis: 55px;
  }

  .contact-blade {
    width: 35px;
  }

  .relay-circuit {
    grid-template-columns: 1fr;
  }

  .relay-mechanism {
    min-height: 150px;
    border: 1px dashed #344038;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wire.live::after,
  .control-wire.live::after,
  .output-wire.live::after,
  .return-rail.live::after {
    animation: none;
    background: transparent;
  }

  .contact-blade,
  .armature i,
  .relay-moving {
    transition: none;
  }
}
</style>
