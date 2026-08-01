import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import LogicGatesLab from './LogicGatesLab.vue'

function installCanvasMock() {
  const context = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    closePath: vi.fn(),
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    fillText: vi.fn(),
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )
}

describe('LogicGatesLab', () => {
  it('让串联与并联开关正确控制电流和灯泡', async () => {
    const wrapper = mount(LogicGatesLab)

    expect(wrapper.get('[data-testid="and-output"]').text()).toBe('Y=0')
    await wrapper.get('[data-testid="and-a"]').trigger('click')
    expect(wrapper.get('[data-testid="and-output"]').text()).toBe('Y=0')
    await wrapper.get('[data-testid="and-b"]').trigger('click')
    expect(wrapper.get('[data-testid="and-output"]').text()).toBe('Y=1')
    expect(wrapper.get('[data-testid="and-card"] .circuit-diagram').attributes('data-output')).toBe('1')

    expect(wrapper.get('[data-testid="or-output"]').text()).toBe('Y=0')
    await wrapper.get('[data-testid="or-b"]').trigger('click')
    expect(wrapper.get('[data-testid="or-output"]').text()).toBe('Y=1')
    expect(wrapper.get('[data-testid="or-card"] .circuit-diagram').attributes('data-output')).toBe('1')
    wrapper.unmount()
  })

  it('用常开与常闭触点演示缓冲和取反', async () => {
    const wrapper = mount(LogicGatesLab)

    expect(wrapper.get('[data-testid="buffer-output"]').text()).toBe('Y=0')
    expect(wrapper.get('[data-testid="not-output"]').text()).toBe('Y=1')

    await wrapper.get('[data-testid="buffer-a"]').trigger('click')
    await wrapper.get('[data-testid="not-a"]').trigger('click')
    expect(wrapper.get('[data-testid="buffer-output"]').text()).toBe('Y=1')
    expect(wrapper.get('[data-testid="not-output"]').text()).toBe('Y=0')
    expect(wrapper.get('[data-testid="not-card"] .relay-contact').classes()).not.toContain('closed')
    wrapper.unmount()
  })

  it('同步工作台的输入、符号、真值表和输出', async () => {
    installCanvasMock()
    const wrapper = mount(LogicGatesLab)

    expect(wrapper.get('[data-testid="active-truth-row"]').text()).toContain('000')
    await wrapper.get('[data-testid="work-a"]').trigger('click')
    await wrapper.get('[data-testid="work-b"]').trigger('click')
    expect(wrapper.get('[data-testid="work-output"]').text()).toBe('1')
    expect(wrapper.get('[data-testid="active-truth-row"]').text()).toContain('111')

    await wrapper.get('[data-testid="view-symbol"]').trigger('click')
    const canvas = wrapper.get('canvas')
    expect(canvas.attributes('aria-label')).toContain('与门逻辑符号')
    expect(canvas.attributes('aria-label')).toContain('输出 Y 为 1')

    await wrapper.get('[data-testid="work-gate-not"]').trigger('click')
    expect(wrapper.find('[data-testid="work-b"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="work-output"]').text()).toBe('0')
    expect(wrapper.get('[data-testid="active-truth-row"]').text()).toContain('10')
    wrapper.unmount()
    vi.restoreAllMocks()
  })

  it('按固定顺序完成四个逻辑门练习', async () => {
    const wrapper = mount(LogicGatesLab)

    await wrapper.get('[data-testid="practice-gate-and"]').trigger('click')
    await wrapper.get('[data-testid="practice-a"]').trigger('click')
    await wrapper.get('[data-testid="practice-b"]').trigger('click')
    expect(wrapper.text()).toContain('与门只有在 A=1、B=1 时输出 1')
    await wrapper.get('[data-testid="practice-next"]').trigger('click')

    await wrapper.get('[data-testid="practice-gate-or"]').trigger('click')
    await wrapper.get('[data-testid="practice-a"]').trigger('click')
    await wrapper.get('[data-testid="practice-b"]').trigger('click')
    expect(wrapper.text()).toContain('或门只有在 A=0、B=0 时输出 0')
    await wrapper.get('[data-testid="practice-next"]').trigger('click')

    await wrapper.get('[data-testid="practice-gate-not"]').trigger('click')
    await wrapper.get('[data-testid="practice-a"]').trigger('click')
    expect(wrapper.text()).toContain('反向器收到 0，会输出相反的 1')
    await wrapper.get('[data-testid="practice-next"]').trigger('click')

    await wrapper.get('[data-testid="practice-gate-buffer"]').trigger('click')
    await wrapper.get('[data-testid="practice-a"]').trigger('click')
    expect(wrapper.text()).toContain('缓冲器原样传递输入')
    await wrapper.get('[data-testid="practice-next"]').trigger('click')

    expect(wrapper.get('[data-testid="practice-complete"]').text()).toContain('TRAINING COMPLETE')
    wrapper.unmount()
  })
})
