import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SmallAdderLessons from './SmallAdderLessons.vue'

function installCanvasMock() {
  const context = {
    setTransform: vi.fn(), clearRect: vi.fn(), save: vi.fn(), restore: vi.fn(),
    beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), fill: vi.fn(),
    closePath: vi.fn(), bezierCurveTo: vi.fn(), quadraticCurveTo: vi.fn(), arc: vi.fn(),
    fillText: vi.fn(), fillRect: vi.fn(), strokeRect: vi.fn(),
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D)
}

describe('SmallAdderLessons', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    installCanvasMock()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('比较 OR 与 XOR 的不同输出', async () => {
    const wrapper = mount(SmallAdderLessons)
    expect(wrapper.get('[data-testid="xor-output"]').text()).toBe('0')

    await wrapper.get('[data-testid="xor-a"]').trigger('click')
    expect(wrapper.get('[data-testid="xor-output"]').text()).toBe('1')
    expect(wrapper.get('[data-testid="or-compare-output"]').text()).toBe('1')

    await wrapper.get('[data-testid="xor-b"]').trigger('click')
    expect(wrapper.get('[data-testid="xor-output"]').text()).toBe('0')
    expect(wrapper.get('[data-testid="or-compare-output"]').text()).toBe('1')
    wrapper.unmount()
  })

  it('同步半加器的和与进位灯', async () => {
    const wrapper = mount(SmallAdderLessons)
    await wrapper.get('[data-testid="half-a"]').trigger('click')
    expect(wrapper.get('[data-testid="half-sum"]').text()).toBe('1')
    expect(wrapper.get('[data-testid="half-carry"]').text()).toBe('0')

    await wrapper.get('[data-testid="half-b"]').trigger('click')
    expect(wrapper.get('[data-testid="half-sum"]').text()).toBe('0')
    expect(wrapper.get('[data-testid="half-carry"]').text()).toBe('1')
    expect(wrapper.text()).toContain('左灯 1 × 2 + 右灯 0 × 1 = 2')
    wrapper.unmount()
  })

  it('逐阶段展示全加器并在卸载时清理计时器', async () => {
    const wrapper = mount(SmallAdderLessons)

    expect(wrapper.get('[data-testid="full-sum"]').text()).toBe('0')
    expect(wrapper.get('[data-testid="full-carry"]').text()).toBe('0')
    expect(wrapper.text()).toContain('一个全加器一次只负责二进制加法中的一列')
    expect(wrapper.text()).not.toContain('先从具体情景看')

    await wrapper.get('[data-testid="full-a"]').trigger('click')
    await wrapper.get('[data-testid="full-b"]').trigger('click')
    await wrapper.get('[data-testid="full-ci"]').trigger('click')

    expect(wrapper.get('[data-testid="full-sum"]').text()).toBe('1')
    expect(wrapper.get('[data-testid="full-carry"]').text()).toBe('1')
    expect(wrapper.text()).toContain('C1=1')
    expect(wrapper.text()).toContain('C2=0')
    expect(wrapper.text()).toContain('正好等于三盏输入灯中亮灯的数量')
    expect(vi.getTimerCount()).toBeGreaterThan(0)

    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
