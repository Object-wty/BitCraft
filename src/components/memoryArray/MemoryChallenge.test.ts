import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MemoryChallenge from './MemoryChallenge.vue'

describe('MemoryChallenge', () => {
  it('completes the guided random-access read/write mission', async () => {
    const wrapper = mount(MemoryChallenge)

    await wrapper.get('[data-testid="challenge-address-3"]').trigger('click')
    await wrapper.get('[data-testid="challenge-data-2A"]').trigger('click')
    await wrapper.get('[data-testid="challenge-write"]').trigger('click')

    await wrapper.get('[data-testid="challenge-address-14"]').trigger('click')
    await wrapper.get('[data-testid="challenge-data-C5"]').trigger('click')
    await wrapper.get('[data-testid="challenge-write"]').trigger('click')

    await wrapper.get('[data-testid="challenge-address-3"]').trigger('click')
    await wrapper.get('[data-testid="challenge-data-FF"]').trigger('click')
    await wrapper.get('[data-testid="challenge-write"]').trigger('click')

    await wrapper.get('[data-testid="challenge-address-14"]').trigger('click')
    expect(wrapper.get('[data-testid="memory-challenge-status"]').text()).toContain('MISSION COMPLETE')
    expect(wrapper.get('[data-testid="memory-challenge-status"]').text()).toContain('通过地址直接找到任意一个字节')
  })
})
