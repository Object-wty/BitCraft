<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  CPU_MODULES,
  placeCpuModule,
  removeCpuModule,
  type CpuAssemblyState,
  type CpuModuleId,
} from '../../lib/cpuAssembly'

const props = defineProps<{ assembly: CpuAssemblyState }>()
const emit = defineEmits<{
  update: [state: CpuAssemblyState]
  continue: []
}>()

const selected = ref<CpuModuleId | null>(null)
const history = ref<CpuModuleId[]>([])
const status = ref('从左侧部件箱选择一个盒子，再选择机箱中同名插槽。也可以直接拖放。')
const hinted = ref<CpuModuleId | null>(null)

const placedCount = computed(() => Object.keys(props.assembly.placements).length)
const allPlaced = computed(() => placedCount.value === CPU_MODULES.length)
const remainingModules = computed(() => CPU_MODULES.filter((module) => !props.assembly.placements[module.id]))

function selectModule(moduleId: CpuModuleId) {
  selected.value = moduleId
  hinted.value = null
  const module = CPU_MODULES.find((item) => item.id === moduleId)!
  status.value = `已拿起 ${module.name}。现在选择它的固定插槽。`
}

function place(moduleId: CpuModuleId, slotId: string) {
  const result = placeCpuModule(props.assembly, moduleId, slotId)
  status.value = result.success
    ? `${CPU_MODULES.find((item) => item.id === moduleId)?.name} 已吸附并锁定。`
    : result.error ?? '无法放置。'
  if (result.success && result.state !== props.assembly) {
    history.value.push(moduleId)
    emit('update', result.state)
  }
  selected.value = null
  hinted.value = null
}

function activateSlot(slotId: string) {
  if (!selected.value) {
    status.value = '先从部件箱选择一个部件。'
    return
  }
  place(selected.value, slotId)
}

function onDrop(event: DragEvent, slotId: string) {
  const moduleId = event.dataTransfer?.getData('text/plain') as CpuModuleId
  if (moduleId) place(moduleId, slotId)
}

function onDragStart(event: DragEvent, moduleId: CpuModuleId) {
  event.dataTransfer?.setData('text/plain', moduleId)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
  selectModule(moduleId)
}

function undo() {
  const moduleId = history.value.pop()
  if (!moduleId) {
    status.value = '还没有可以撤销的放置。'
    return
  }
  emit('update', removeCpuModule(props.assembly, moduleId))
  status.value = `已把 ${CPU_MODULES.find((item) => item.id === moduleId)?.name} 放回部件箱。`
}

function reset() {
  let next = props.assembly
  for (const module of CPU_MODULES) next = removeCpuModule(next, module.id)
  history.value = []
  selected.value = null
  hinted.value = null
  emit('update', next)
  status.value = '机箱已清空。'
}

function hint() {
  const module = remainingModules.value[0]
  if (!module) {
    status.value = '所有部件都在正确位置，可以进入地址接线。'
    return
  }
  hinted.value = module.id
  selected.value = module.id
  status.value = `提示：${module.name}${module.neighbor}。对应插槽正在闪烁。`
}
</script>

<template>
  <div class="placement-workbench" data-testid="placement-workbench">
    <aside class="parts-bin" aria-label="CPU 部件箱">
      <header><span>PARTS BIN</span><strong>{{ remainingModules.length }} PARTS LEFT</strong></header>
      <div class="parts-list">
        <button
          v-for="module in CPU_MODULES"
          :key="module.id"
          type="button"
          draggable="true"
          :disabled="Boolean(assembly.placements[module.id])"
          :class="{ selected:selected===module.id, hinted:hinted===module.id }"
          :data-testid="`part-${module.id}`"
          @click="selectModule(module.id)"
          @pointerdown="selectModule(module.id)"
          @dragstart="onDragStart($event,module.id)"
        >
          <b>{{ module.shortName }}</b><span>{{ module.name }}</span><small>{{ module.role }}</small>
        </button>
      </div>
    </aside>

    <section class="chassis" aria-label="CPU 固定机箱">
      <header><div><span>BITCRAFT FIXED CHASSIS</span><strong>每个插槽的线路位置已经固定</strong></div><b>{{ placedCount }} / 10 INSTALLED</b></header>
      <div class="slot-grid">
        <button
          v-for="module in CPU_MODULES"
          :key="module.slotId"
          type="button"
          class="module-slot"
          :class="{ filled:assembly.placements[module.id], target:selected===module.id, hinted:hinted===module.id }"
          :data-testid="module.slotId"
          @click="activateSlot(module.slotId)"
          @dragover.prevent
          @drop.prevent="onDrop($event,module.slotId)"
        >
          <template v-if="assembly.placements[module.id]"><span>{{ module.shortName }}</span><strong>{{ module.name }}</strong><small>LOCKED / {{ module.role }}</small></template>
          <template v-else><span>SLOT</span><strong>{{ module.shortName }}</strong><small>{{ module.neighbor }}</small></template>
        </button>
      </div>
      <div class="chassis-legend"><span><i class="address" />16-BIT ADDRESS ZONE</span><span><i class="data" />8-BIT DATA ZONE</span><span><i class="control" />CONTROL ZONE</span></div>
    </section>

    <footer class="workbench-footer">
      <p aria-live="polite" data-testid="placement-status">{{ status }}</p>
      <div><button type="button" @click="undo">撤销上一步</button><button type="button" @click="reset">全部拆除</button><button type="button" @click="hint">提示一个部件</button><button type="button" class="continue" data-testid="placement-continue" :disabled="!allPlaced" @click="emit('continue')">锁定机箱 · 开始接线 →</button></div>
    </footer>
  </div>
</template>

<style scoped>
.placement-workbench{display:grid;grid-template-columns:270px minmax(0,1fr);border:1px solid #344139;background:#080d0a}.parts-bin{border-right:1px solid #344139;background:#0d120f}.parts-bin header,.chassis>header{min-height:54px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border-bottom:1px solid #303c34}.parts-bin header span,.chassis header span{color:#66736b;font:800 7px/1 var(--font-mono);letter-spacing:.13em}.parts-bin header strong,.chassis header strong{color:#aeb5a8;font:700 8px/1.3 var(--font-cn)}.parts-list{display:grid;gap:6px;padding:9px}.parts-list button{min-height:58px;display:grid;grid-template-columns:45px 1fr;align-items:center;gap:4px 8px;padding:8px;color:#78857c;border:1px solid #354139;background:#0a100c;text-align:left;touch-action:none}.parts-list b{grid-row:1/3;display:grid;place-items:center;height:38px;color:#d4a04a;border:1px solid #745a34;font:900 9px/1 var(--font-mono)}.parts-list span{color:#b7baaa;font:700 9px/1.2 var(--font-cn)}.parts-list small{font:600 7px/1.3 var(--font-cn)}.parts-list button:hover,.parts-list button:focus-visible,.parts-list button.selected{color:#d7ad62;border-color:#8b6838;background:#19150d;outline:none}.parts-list button.hinted{box-shadow:inset 3px 0 #d7a34a}.parts-list button:disabled{opacity:.35}.chassis{min-width:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.018) 0 1px,transparent 1px 4px),#090e0b}.chassis>header>div{display:grid;gap:6px}.chassis>header>b{padding:7px;color:#d4a04a;border:1px solid #735932;font:800 7px/1 var(--font-mono)}.slot-grid{display:grid;grid-template-columns:repeat(4,minmax(125px,1fr));gap:9px;padding:13px}.module-slot{min-height:104px;display:grid;place-items:center;align-content:center;gap:8px;padding:10px;color:#56635b;border:1px dashed #3b483f;background:#0b100d;text-align:center;touch-action:none}.module-slot span{font:800 7px/1 var(--font-mono);letter-spacing:.12em}.module-slot strong{color:#7d897f;font:900 13px/1.2 var(--font-mono)}.module-slot small{font:600 7px/1.35 var(--font-cn)}.module-slot.target{color:#d6a24b;border-color:#8c6837;background:#18150d}.module-slot.hinted{animation:slot-pulse 800ms steps(2,end) infinite}.module-slot.filled{color:#77877b;border-style:solid;border-color:#536653;background:#111812;box-shadow:inset 0 3px #708a69}.module-slot.filled strong{color:#d0cfba}.slot-grid .module-slot:nth-child(9),.slot-grid .module-slot:nth-child(10){grid-column:span 2;min-height:76px}.chassis-legend{display:flex;flex-wrap:wrap;gap:14px;padding:0 13px 13px;color:#68756c;font:700 7px/1 var(--font-mono)}.chassis-legend span{display:flex;align-items:center;gap:6px}.chassis-legend i{width:22px;height:3px;background:#678c70}.chassis-legend i.data{background:#c18a39}.chassis-legend i.control{background:#805d81}.workbench-footer{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px;border-top:1px solid #344139;background:#0e140f}.workbench-footer p{color:#89958c;font:600 9px/1.5 var(--font-cn)}.workbench-footer>div{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}.workbench-footer button{padding:9px 11px;color:#7d8a80;border:1px solid #3c4940;background:#0a0f0c;font:700 8px/1 var(--font-cn)}.workbench-footer button.continue{color:#211608;border-color:#d3a04a;background:#c28b39}.workbench-footer button:disabled{color:#505b54;border-color:#303a33;background:#0e130f}.workbench-footer button:focus-visible{outline:2px solid #e0b45f;outline-offset:2px}@keyframes slot-pulse{50%{box-shadow:inset 0 0 0 3px #a77739}}@media(max-width:980px){.placement-workbench{grid-template-columns:1fr}.parts-bin{border-right:0;border-bottom:1px solid #344139}.parts-list{grid-template-columns:repeat(2,1fr)}.workbench-footer{align-items:flex-start;flex-direction:column}.workbench-footer>div{justify-content:flex-start}}@media(max-width:640px){.parts-list{grid-template-columns:1fr}.slot-grid{min-width:720px}.chassis{overflow-x:auto}.workbench-footer>div{display:grid;grid-template-columns:repeat(2,1fr);width:100%}.workbench-footer button.continue{grid-column:1/-1}}@media(prefers-reduced-motion:reduce){.module-slot.hinted{animation:none;outline:2px solid #a77739}}
</style>
