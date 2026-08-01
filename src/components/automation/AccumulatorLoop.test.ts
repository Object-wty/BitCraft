import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import AccumulatorLoop from './AccumulatorLoop.vue'

describe('AccumulatorLoop', () => {
  it('feeds each saved result back into the next addition', async () => {
    const wrapper = mount(AccumulatorLoop)
    await wrapper.get('[data-testid="acc-add-store"]').trigger('click')
    expect(wrapper.get('[data-testid="acc-value"]').text()).toContain('3')
    await wrapper.get('[data-testid="acc-preset-5"]').trigger('click')
    await wrapper.get('[data-testid="acc-add-store"]').trigger('click')
    expect(wrapper.get('[data-testid="acc-value"]').text()).toContain('8')
    await wrapper.get('[data-testid="acc-preset-7"]').trigger('click')
    await wrapper.get('[data-testid="acc-add-store"]').trigger('click')
    expect(wrapper.get('[data-testid="acc-value"]').text()).toContain('15')
  })
})
