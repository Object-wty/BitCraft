import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CPU_CONNECTIONS, CPU_MODULES, completeCpuAssembly } from '../../lib/cpuAssembly'
import AssemblyTestBench from './AssemblyTestBench.vue'
import CourseCompletion from './CourseCompletion.vue'
import CpuAssemblyLab from './CpuAssemblyLab.vue'
import ModulePlacementWorkbench from './ModulePlacementWorkbench.vue'

afterEach(() => vi.useRealTimers())

describe('ModulePlacementWorkbench', () => {
  it('supports drag and drop while rejecting the wrong fixed slot', async () => {
    const wrapper = mount(ModulePlacementWorkbench, { props:{ assembly:{ stage:'placement',placements:{},connections:[] } } })
    const data = new Map<string,string>()
    const dataTransfer = {
      effectAllowed:'none',
      setData:(type:string,value:string) => data.set(type,value),
      getData:(type:string) => data.get(type) ?? '',
    }
    await wrapper.get('[data-testid="part-ram"]').trigger('dragstart',{ dataTransfer })
    await wrapper.get('[data-testid="slot-alu"]').trigger('drop',{ dataTransfer })
    expect(wrapper.get('[data-testid="placement-status"]').text()).toContain('放错位置')
    await wrapper.get('[data-testid="slot-ram"]').trigger('drop',{ dataTransfer })
    expect(wrapper.emitted('update')).toHaveLength(1)
  })
})

describe('CpuAssemblyLab', () => {
  it('moves through placement and all three colour-coded wiring stages', async () => {
    const wrapper = mount(CpuAssemblyLab)
    for (const module of CPU_MODULES) {
      await wrapper.get(`[data-testid="part-${module.id}"]`).trigger('click')
      await wrapper.get(`[data-testid="${module.slotId}"]`).trigger('click')
    }
    expect(wrapper.get('[data-testid="placement-continue"]').attributes('disabled')).toBeUndefined()
    await wrapper.get('[data-testid="placement-continue"]').trigger('click')

    for (const kind of ['address','data','control'] as const) {
      for (const connection of CPU_CONNECTIONS.filter((item) => item.kind===kind)) {
        await wrapper.get(`[data-testid="port-${connection.source}"]`).trigger('click')
        await wrapper.get(`[data-testid="port-${connection.target}"]`).trigger('click')
      }
      const continueButton=wrapper.get(`[data-testid="wiring-continue-${kind}"]`)
      expect(continueButton.attributes('disabled')).toBeUndefined()
      await continueButton.trigger('click')
    }
    expect(wrapper.find('[data-testid="assembly-test-bench"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('25 / 25 WIRES')
  })
})

describe('AssemblyTestBench', () => {
  it('keeps CPU state still when a physical wire is missing, then continues after repair', async () => {
    const complete = completeCpuAssembly()
    const broken = { ...complete, connections:complete.connections.filter((id) => id!=='data-bus-opcode') }
    const wrapper = mount(AssemblyTestBench,{ props:{ assembly:broken } })
    await wrapper.get('[data-testid="assembled-step"]').trigger('click')
    expect(wrapper.get('[data-testid="assembled-pc"]').text()).toBe('0000')
    expect(wrapper.get('[data-testid="assembled-status"]').text()).toContain('CPU 状态没有改变')

    await wrapper.setProps({ assembly:complete })
    await wrapper.get('[data-testid="assembled-step"]').trigger('click')
    expect(wrapper.get('[data-testid="assembled-status"]').text()).not.toContain('CPU 状态没有改变')
  })

  it('runs the fully wired real program to HLT and 1D4C', async () => {
    const wrapper = mount(AssemblyTestBench,{ props:{ assembly:completeCpuAssembly() } })
    for (let step=0; step<80; step+=1) {
      const button=wrapper.get('[data-testid="assembled-step"]')
      if (button.attributes('disabled')!==undefined) break
      await button.trigger('click')
    }
    expect(wrapper.get('[data-testid="assembled-result"]').text()).toBe('1D4C')
    expect(wrapper.get('[data-testid="assembled-status"]').text()).toContain('7500')
    expect(wrapper.emitted('complete')).toHaveLength(1)
  })

  it('pauses automatic execution and clears the interval on unmount', async () => {
    vi.useFakeTimers()
    const wrapper = mount(AssemblyTestBench,{ props:{ assembly:completeCpuAssembly() } })
    await wrapper.get('[data-testid="assembled-run"]').trigger('click')
    await vi.advanceTimersByTimeAsync(1000)
    await wrapper.get('[data-testid="assembled-run"]').trigger('click')
    const pc=wrapper.get('[data-testid="assembled-pc"]').text()
    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.get('[data-testid="assembled-pc"]').text()).toBe(pc)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('CourseCompletion', () => {
  it('shows all fourteen chapters and exposes rerun and disassemble actions', async () => {
    const wrapper=mount(CourseCompletion)
    expect(wrapper.findAll('.chapter-path article')).toHaveLength(14)
    expect(wrapper.text()).toContain('BITCRAFT COMPLETE · FROM LIGHT TO CPU')
    await wrapper.get('[data-testid="completion-rerun"]').trigger('click')
    await wrapper.get('[data-testid="completion-disassemble"]').trigger('click')
    expect(wrapper.emitted('rerun')).toHaveLength(1)
    expect(wrapper.emitted('disassemble')).toHaveLength(1)
  })
})
