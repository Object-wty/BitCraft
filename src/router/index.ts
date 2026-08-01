import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      redirect: '/chapter/flashlight',
    },
    {
      path: '/chapter/flashlight',
      name: 'flashlight',
      component: () => import('../views/FlashlightChapter.vue'),
      meta: {
        chapterNumber: '01',
        chapterTitle: '手电筒通信',
      },
    },
    {
      path: '/chapter/telegraph-relay',
      name: 'telegraph-relay',
      component: () => import('../views/TelegraphRelayChapter.vue'),
      meta: {
        chapterNumber: '02',
        chapterTitle: '电报机与继电器',
      },
    },
    {
      path: '/chapter/decimal-binary',
      name: 'decimal-binary',
      component: () => import('../views/DecimalBinaryChapter.vue'),
      meta: {
        chapterNumber: '03',
        chapterTitle: '十进制与二进制',
      },
    },
    {
      path: '/chapter/logic-gates',
      name: 'logic-gates',
      component: () => import('../views/LogicGatesChapter.vue'),
      meta: {
        chapterNumber: '04',
        chapterTitle: '与门、或门与逻辑符号',
      },
    },
    {
      path: '/chapter/binary-adder',
      name: 'binary-adder',
      component: () => import('../views/BinaryAdderChapter.vue'),
      meta: {
        chapterNumber: '05',
        chapterTitle: '二进制加法器',
      },
    },
    {
      path: '/chapter/binary-subtractor',
      name: 'binary-subtractor',
      component: () => import('../views/BinarySubtractorChapter.vue'),
      meta: {
        chapterNumber: '06',
        chapterTitle: '二进制减法器',
      },
    },
    {
      path: '/chapter/feedback-memory',
      name: 'feedback-memory',
      component: () => import('../views/FeedbackMemoryChapter.vue'),
      meta: {
        chapterNumber: '07',
        chapterTitle: '反馈与一位记忆',
      },
    },
    {
      path: '/chapter/clock-flip-flops',
      name: 'clock-flip-flops',
      component: () => import('../views/ClockFlipFlopsChapter.vue'),
      meta: {
        chapterNumber: '08',
        chapterTitle: '时钟与边沿触发器',
      },
    },
    {
      path: '/chapter/memory-array',
      name: 'memory-array',
      component: () => import('../views/MemoryArrayChapter.vue'),
      meta: {
        chapterNumber: '09',
        chapterTitle: '字节、地址与存储器',
      },
    },
    {
      path: '/chapter/automatic-operation',
      name: 'automatic-operation',
      component: () => import('../views/AutomaticOperationChapter.vue'),
      meta: {
        chapterNumber: '10',
        chapterTitle: '自动操作与累加器',
      },
    },
    {
      path: '/chapter/alu',
      name: 'alu',
      component: () => import('../views/AluChapter.vue'),
      meta: {
        chapterNumber: '11',
        chapterTitle: '算术逻辑单元',
      },
    },
    {
      path: '/chapter/registers-buses',
      name: 'registers-buses',
      component: () => import('../views/RegistersBusesChapter.vue'),
      meta: {
        chapterNumber: '12',
        chapterTitle: '寄存器与总线',
      },
    },
    {
      path: '/chapter/cpu-control-signals',
      name: 'cpu-control-signals',
      component: () => import('../views/CpuControlSignalsChapter.vue'),
      meta: {
        chapterNumber: '13',
        chapterTitle: 'CPU 控制信号',
      },
    },
    {
      path: '/chapter/build-a-cpu',
      name: 'build-a-cpu',
      component: () => import('../views/BuildCpuChapter.vue'),
      meta: {
        chapterNumber: '14',
        chapterTitle: '手搓 CPU',
      },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/chapter/flashlight',
    },
  ],
})

export default router
