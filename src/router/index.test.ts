import { describe, expect, it } from 'vitest'
import { chapters } from '../data/chapters'
import router from './index'

describe('logic gates chapter route', () => {
  it('在章节目录和路由中注册第四章', () => {
    expect(chapters.find((chapter) => chapter.id === 'logic-gates')).toMatchObject({
      id: 'logic-gates',
      number: '04',
      title: '与门、或门与逻辑符号',
      path: '/chapter/logic-gates',
      status: 'active',
    })

    const resolved = router.resolve('/chapter/logic-gates')
    expect(resolved.name).toBe('logic-gates')
    expect(resolved.meta).toMatchObject({
      chapterNumber: '04',
      chapterTitle: '与门、或门与逻辑符号',
    })
  })

  it('在章节目录和路由中注册第五章', () => {
    expect(chapters.find((chapter) => chapter.id === 'binary-adder')).toMatchObject({
      id: 'binary-adder',
      number: '05',
      title: '二进制加法器',
      path: '/chapter/binary-adder',
      status: 'active',
    })

    const resolved = router.resolve('/chapter/binary-adder')
    expect(resolved.name).toBe('binary-adder')
    expect(resolved.meta).toMatchObject({
      chapterNumber: '05',
      chapterTitle: '二进制加法器',
    })
  })

  it('在章节目录和路由中注册第六章', () => {
    expect(chapters.find((chapter) => chapter.id === 'binary-subtractor')).toMatchObject({
      id: 'binary-subtractor',
      number: '06',
      title: '二进制减法器',
      path: '/chapter/binary-subtractor',
      status: 'active',
    })

    const resolved = router.resolve('/chapter/binary-subtractor')
    expect(resolved.name).toBe('binary-subtractor')
    expect(resolved.meta).toMatchObject({
      chapterNumber: '06',
      chapterTitle: '二进制减法器',
    })
  })

  it('在章节目录和路由中注册第七章', () => {
    expect(chapters.find((chapter) => chapter.id === 'feedback-memory')).toMatchObject({
      id: 'feedback-memory',
      number: '07',
      title: '反馈与一位记忆',
      path: '/chapter/feedback-memory',
      status: 'active',
    })

    const resolved = router.resolve('/chapter/feedback-memory')
    expect(resolved.name).toBe('feedback-memory')
    expect(resolved.meta).toMatchObject({
      chapterNumber: '07',
      chapterTitle: '反馈与一位记忆',
    })
  })

  it('在章节目录和路由中注册第八章', () => {
    expect(chapters.find((item) => item.id === 'clock-flip-flops')).toMatchObject({
      id: 'clock-flip-flops',
      number: '08',
      title: '时钟与边沿触发器',
      path: '/chapter/clock-flip-flops',
      status: 'active',
    })

    const resolved = router.resolve('/chapter/clock-flip-flops')
    expect(resolved.name).toBe('clock-flip-flops')
    expect(resolved.meta).toMatchObject({
      chapterNumber: '08',
      chapterTitle: '时钟与边沿触发器',
    })
  })

  it('在章节目录和路由中注册第九章', () => {
    const chapter = chapters.find((item) => item.id === 'memory-array')
    expect(chapter).toMatchObject({
      number: '09',
      title: '字节、地址与存储器',
      path: '/chapter/memory-array',
      status: 'active',
    })

    const route = router.getRoutes().find((item) => item.name === 'memory-array')
    expect(route).toBeDefined()
    expect(route?.path).toBe('/chapter/memory-array')
    expect(route?.meta).toMatchObject({
      chapterNumber: '09',
      chapterTitle: '字节、地址与存储器',
    })
  })

  it('在章节目录和路由中注册第十章', () => {
    const chapter = chapters.find((item) => item.id === 'automatic-operation')
    expect(chapter).toMatchObject({
      number: '10',
      title: '自动操作与累加器',
      path: '/chapter/automatic-operation',
      status: 'active',
    })

    const route = router.getRoutes().find((item) => item.name === 'automatic-operation')
    expect(route).toBeDefined()
    expect(route?.path).toBe('/chapter/automatic-operation')
    expect(route?.meta).toMatchObject({
      chapterNumber: '10',
      chapterTitle: '自动操作与累加器',
    })
  })

  it('在章节目录和路由中注册第十一章', () => {
    const chapter = chapters.find((item) => item.id === 'alu')
    expect(chapter).toMatchObject({
      number: '11',
      title: '算术逻辑单元',
      path: '/chapter/alu',
      status: 'active',
    })

    const route = router.getRoutes().find((item) => item.name === 'alu')
    expect(route).toBeDefined()
    expect(route?.path).toBe('/chapter/alu')
    expect(route?.meta).toMatchObject({
      chapterNumber: '11',
      chapterTitle: '算术逻辑单元',
    })
  })

  it('在章节目录和路由中注册第十二章', () => {
    const chapter = chapters.find((item) => item.id === 'registers-buses')
    expect(chapter).toMatchObject({
      number: '12',
      title: '寄存器与总线',
      path: '/chapter/registers-buses',
      status: 'active',
    })

    const route = router.getRoutes().find((item) => item.name === 'registers-buses')
    expect(route).toBeDefined()
    expect(route?.path).toBe('/chapter/registers-buses')
    expect(route?.meta).toMatchObject({
      chapterNumber: '12',
      chapterTitle: '寄存器与总线',
    })
  })

  it('在章节目录和路由中注册第十三章', () => {
    const chapter = chapters.find((item) => item.id === 'cpu-control-signals')
    expect(chapter).toMatchObject({
      number: '13',
      title: 'CPU 控制信号',
      path: '/chapter/cpu-control-signals',
      status: 'active',
    })

    const route = router.getRoutes().find((item) => item.name === 'cpu-control-signals')
    expect(route).toBeDefined()
    expect(route?.path).toBe('/chapter/cpu-control-signals')
    expect(route?.meta).toMatchObject({
      chapterNumber: '13',
      chapterTitle: 'CPU 控制信号',
    })
  })

  it('在章节目录和路由中注册最终第十四章', () => {
    const chapter = chapters.find((item) => item.id === 'build-a-cpu')
    expect(chapter).toMatchObject({
      number: '14',
      title: '手搓 CPU',
      path: '/chapter/build-a-cpu',
      status: 'active',
    })

    const route = router.getRoutes().find((item) => item.name === 'build-a-cpu')
    expect(route).toBeDefined()
    expect(route?.path).toBe('/chapter/build-a-cpu')
    expect(route?.meta).toMatchObject({
      chapterNumber: '14',
      chapterTitle: '手搓 CPU',
    })
    expect(chapters).toHaveLength(14)
  })
})
