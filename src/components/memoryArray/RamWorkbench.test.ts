import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import RamWorkbench from './RamWorkbench.vue'

describe('RamWorkbench', () => {
  it('reads immediately and writes only after the write pulse', async () => {
    const wrapper = mount(RamWorkbench)
    expect(wrapper.get('[data-testid="ram-output-hex"]').text()).toContain('00')

    await wrapper.get('[data-testid="ram-write"]').trigger('click')
    expect(wrapper.get('[data-testid="ram-output-hex"]').text()).toContain('2A')

    await wrapper.get('[data-testid="memory-cell-14"]').trigger('click')
    expect(wrapper.get('[data-testid="ram-output-hex"]').text()).toContain('00')
    expect(wrapper.find('[data-testid="cell-magnifier"]').exists()).toBe(true)

    await wrapper.get('[data-testid="memory-cell-3"]').trigger('click')
    expect(wrapper.get('[data-testid="ram-output-hex"]').text()).toContain('2A')
  })

  it('clears all stored bytes', async () => {
    const wrapper = mount(RamWorkbench)
    await wrapper.get('[data-testid="ram-write"]').trigger('click')
    await wrapper.get('[data-testid="ram-clear"]').trigger('click')
    expect(wrapper.get('[data-testid="ram-output-hex"]').text()).toContain('00')
    expect(wrapper.findAll('.memory-grid > button').every((cell) => cell.text().includes('0x00'))).toBe(true)
  })

  it('loads sample bytes for address exploration', async () => {
    const wrapper = mount(RamWorkbench)
    await wrapper.get('[data-testid="ram-demo"]').trigger('click')
    await wrapper.get('[data-testid="memory-cell-0"]').trigger('click')
    expect(wrapper.get('[data-testid="ram-output-hex"]').text()).toContain('2A')
    await wrapper.get('[data-testid="memory-cell-14"]').trigger('click')
    expect(wrapper.get('[data-testid="ram-output-hex"]').text()).toContain('C5')
  })
})
