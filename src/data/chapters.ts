export type ChapterStatus = 'active' | 'locked'

export interface ChapterItem {
  id: string
  number: string
  title: string
  path: string
  status: ChapterStatus
}

export const chapters: ChapterItem[] = [
  {
    id: 'flashlight',
    number: '01',
    title: '手电筒通信',
    path: '/chapter/flashlight',
    status: 'active',
  },
  {
    id: 'telegraph-relay',
    number: '02',
    title: '电报机与继电器',
    path: '/chapter/telegraph-relay',
    status: 'active',
  },
  {
    id: 'decimal-binary',
    number: '03',
    title: '十进制与二进制',
    path: '/chapter/decimal-binary',
    status: 'active',
  },
  {
    id: 'logic-gates',
    number: '04',
    title: '与门、或门与逻辑符号',
    path: '/chapter/logic-gates',
    status: 'active',
  },
  {
    id: 'binary-adder',
    number: '05',
    title: '二进制加法器',
    path: '/chapter/binary-adder',
    status: 'active',
  },
  {
    id: 'binary-subtractor',
    number: '06',
    title: '二进制减法器',
    path: '/chapter/binary-subtractor',
    status: 'active',
  },
  {
    id: 'feedback-memory',
    number: '07',
    title: '反馈与一位记忆',
    path: '/chapter/feedback-memory',
    status: 'active',
  },
  {
    id: 'clock-flip-flops',
    number: '08',
    title: '时钟与边沿触发器',
    path: '/chapter/clock-flip-flops',
    status: 'active',
  },
  {
    id: 'memory-array',
    number: '09',
    title: '字节、地址与存储器',
    path: '/chapter/memory-array',
    status: 'active',
  },
  {
    id: 'automatic-operation',
    number: '10',
    title: '自动操作与累加器',
    path: '/chapter/automatic-operation',
    status: 'active',
  },
  {
    id: 'alu',
    number: '11',
    title: '算术逻辑单元',
    path: '/chapter/alu',
    status: 'active',
  },
  {
    id: 'registers-buses',
    number: '12',
    title: '寄存器与总线',
    path: '/chapter/registers-buses',
    status: 'active',
  },
  {
    id: 'cpu-control-signals',
    number: '13',
    title: 'CPU 控制信号',
    path: '/chapter/cpu-control-signals',
    status: 'active',
  },
  {
    id: 'build-a-cpu',
    number: '14',
    title: '手搓 CPU',
    path: '/chapter/build-a-cpu',
    status: 'active',
  },
]
