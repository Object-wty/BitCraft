<script setup lang="ts">
const props = withDefaults(defineProps<{
  active: boolean
  label: string
  hint?: string
  danger?: boolean
}>(), {
  hint: '按住时为 1，松开回到 0',
  danger: false,
})

const emit = defineEmits<{
  press: []
  release: []
}>()

let engaged = false

function press() {
  if (engaged) return
  engaged = true
  emit('press')
}

function release() {
  if (!engaged) return
  engaged = false
  emit('release')
}

function keydown(event: KeyboardEvent) {
  if (event.key !== ' ' && event.key !== 'Enter') return
  event.preventDefault()
  press()
}

function keyup(event: KeyboardEvent) {
  if (event.key !== ' ' && event.key !== 'Enter') return
  event.preventDefault()
  release()
}
</script>

<template>
  <button
    type="button"
    class="momentary-button"
    :class="{ active: props.active, danger: props.danger }"
    :aria-pressed="props.active"
    @pointerdown.prevent="press"
    @pointerup.prevent="release"
    @pointercancel="release"
    @pointerleave="release"
    @keydown="keydown"
    @keyup="keyup"
    @blur="release"
  >
    <span>{{ label }}</span>
    <i aria-hidden="true"><b /></i>
    <strong>{{ active ? '1 / PRESSED' : '0 / RELEASED' }}</strong>
    <small>{{ hint }}</small>
  </button>
</template>

<style scoped>
.momentary-button {
  min-height: 86px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 7px 12px;
  padding: 12px;
  color: #758279;
  border: 1px solid #3c493f;
  background: #0d130f;
  text-align: left;
  touch-action: none;
  user-select: none;
}
.momentary-button:hover,
.momentary-button:focus-visible { color: #dfad55; border-color: #916c38; outline: none; }
.momentary-button span { font: 800 9px/1 var(--font-mono); letter-spacing: .08em; }
.momentary-button strong { color: #8a968d; font: 800 10px/1 var(--font-mono); }
.momentary-button small { color: #556259; font: 600 8px/1.3 var(--font-cn); }
.momentary-button > i {
  grid-row: 1 / 4;
  grid-column: 2;
  width: 45px;
  height: 45px;
  display: grid;
  place-items: center;
  border: 3px solid #505e54;
  border-radius: 50%;
  background: #1a211c;
  box-shadow: 0 5px 0 #080b09;
}
.momentary-button > i b { width: 24px; height: 24px; border-radius: 50%; background: #68766c; }
.momentary-button.active { color: #e5b157; border-color: #a1773b; background: #19160e; }
.momentary-button.active > i { transform: translateY(4px); box-shadow: 0 1px 0 #080b09; }
.momentary-button.active > i b { background: #ffdd7e; box-shadow: 0 0 15px rgba(255, 211, 111, .58); }
.momentary-button.active strong { color: #edb75b; }
.momentary-button.danger { border-color: #714941; }
.momentary-button.danger.active { color: #e58f79; border-color: #a85d4c; background: #1b110f; }
.momentary-button.danger.active > i b { background: #ee9b7d; box-shadow: 0 0 15px rgba(226, 120, 91, .5); }

@media (prefers-reduced-motion: reduce) {
  .momentary-button.active > i { transform: none; }
  .momentary-button.active > i b { box-shadow: none; }
}
</style>

