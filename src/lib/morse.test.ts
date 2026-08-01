import { describe, expect, it } from 'vitest'
import {
  buildBinarySamples,
  buildSignalSteps,
  classifyPress,
  decodeMorse,
  encodeCharacter,
  normalizeMessage,
} from './morse'

describe('摩尔斯编码工具', () => {
  it('规范化消息并报告不支持的字符', () => {
    expect(normalizeMessage('  sos 2?中  ')).toEqual({
      normalized: 'SOS 2',
      invalidCharacters: ['?', '中'],
      wasTruncated: false,
    })
  })

  it('限制消息长度', () => {
    expect(normalizeMessage('ABCDEFGHIJ', 4)).toMatchObject({
      normalized: 'ABCD',
      wasTruncated: true,
    })
  })

  it('在字符与摩尔斯码之间双向转换', () => {
    expect(encodeCharacter('s')).toBe('...')
    expect(decodeMorse('---')).toBe('O')
    expect(decodeMorse('..--')).toBe('?')
  })

  it('生成标准的点、划和字符间隔', () => {
    const steps = buildSignalSteps('EE')

    expect(steps.map(({ state, units, kind, revealAfter }) => ({ state, units, kind, revealAfter })))
      .toEqual([
        { state: 'on', units: 1, kind: 'dot', revealAfter: undefined },
        { state: 'off', units: 3, kind: 'letter-gap', revealAfter: 'E' },
        { state: 'on', units: 1, kind: 'dot', revealAfter: 'E' },
      ])
  })

  it('在单词之间生成七单位的熄灭间隔', () => {
    const wordGap = buildSignalSteps('A B').find((step) => step.kind === 'word-gap')

    expect(wordGap).toMatchObject({
      state: 'off',
      units: 7,
      revealAfter: 'A ',
    })
  })

  it('将每个时间单位展开为亮灭采样', () => {
    const steps = buildSignalSteps('A')
    const samples = buildBinarySamples(steps)

    expect(samples.map((sample) => sample.state)).toEqual(['on', 'off', 'on', 'on', 'on'])
  })

  it('用两个时间单位作为短按与长按的分界', () => {
    expect(classifyPress(639, 320)).toBe('.')
    expect(classifyPress(640, 320)).toBe('-')
  })
})
