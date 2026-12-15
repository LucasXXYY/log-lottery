import { expect, it, vi } from 'vitest'
import { createApp, h, nextTick, reactive, toRefs } from 'vue'
import { LotteryStatus } from '@/views/Home/type'
import { useViewModel } from '@/views/Home/useViewModel'

vi.mock('pinia', () => ({ storeToRefs: (store: object) => toRefs(store) }))
vi.mock('@/locales/i18n', () => ({ default: { global: { t: vi.fn() } } }))
vi.mock('vue-toast-notification', () => ({ useToast: () => ({ open: vi.fn() }) }))
vi.mock('canvas-confetti', () => ({ default: vi.fn() }))

const stores = {
    personConfig: reactive({
        getAllPersonList: [
            { id: 1, name: 'Alice', uid: 'A', isWin: false },
            { id: 2, name: 'Bob', isWin: false, avatarFile: new Blob(['image'], { type: 'image/png' }) },
            { id: 3, name: 'Chris', uid: 'C', isWin: false },
        ],
    }),
    prizeConfig: reactive({ getCurrentPrize: { participantIds: ['1'] as string[] | undefined, count: 1, isUsedCount: 0 } }),
    globalConfig: reactive({
        getPatternList: [],
        getWinMusic: false,
        getDefiniteTime: 0,
        getLuckyColor: '#abcdef',
        getPatterColor: '#123456',
        getCardColor: '#123456',
        getCardSize: { width: 100, height: 100 },
        getRowCount: 2,
        getTextSize: 16,
        getTextColor: '#ffffff',
        getIsShowAvatar: true,
    }),
}

vi.mock('@/store', () => ({ default: () => stores }))

it('uses the selected roster on mount, on edits and on every animation tick', async () => {
    vi.useFakeTimers()
    const createObjectURL = vi.fn(() => 'blob:avatar')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL }))
    const root = document.createElement('div')
    let draw: ReturnType<typeof useViewModel>
    const app = createApp({
        setup() {
            draw = useViewModel()
            return () => h('div', { ref: draw.containerRef })
        },
    })
    const names = () => new Set(Array.from(root.querySelectorAll('.card-name'), node => node.textContent))
    try {
        app.mount(root)
        expect(draw!.tableData.value[4].avatarFile).toBe(stores.personConfig.getAllPersonList[1].avatarFile)
        expect(draw!.tableData.value[4]).not.toBe(draw!.tableData.value[1])
        expect(names()).toEqual(new Set(['Alice']))
        expect(root.querySelector('.card-avatar')?.hasAttribute('hidden')).toBe(true)
        stores.prizeConfig.getCurrentPrize = { ...stores.prizeConfig.getCurrentPrize, participantIds: ['2'] }
        await nextTick()
        expect(names()).toEqual(new Set(['Bob']))
        expect(root.querySelector('.card-avatar')?.getAttribute('src')).toBe('blob:avatar')
        expect(root.querySelector('.card-id')?.textContent).toBe('')
        const ready = draw!.enterLottery()
        vi.advanceTimersByTime(2200)
        await ready
        await draw!.startLottery()
        vi.advanceTimersByTime(600)
        expect(names()).toEqual(new Set(['Bob']))
        draw!.stopLottery()
        vi.advanceTimersByTime(1400)
        expect(root.querySelector('.lucky-element-card .card-name')?.textContent).toBe('Bob')
        expect(root.querySelector('.lucky-element-card .card-avatar')?.getAttribute('src')).toBe('blob:avatar')
        draw!.quitLottery()
        expect(draw!.currentStatus.value).toBe(LotteryStatus.ready)
        expect(root.querySelector('.lucky-element-card')).toBeNull()
        expect(stores.prizeConfig.getCurrentPrize.isUsedCount).toBe(0)
        draw!.startLottery()
        vi.advanceTimersByTime(2300)
        expect(draw!.currentStatus.value).toBe(LotteryStatus.running)
        draw!.stopLottery()
        vi.advanceTimersByTime(1400)
        expect(draw!.currentStatus.value).toBe(LotteryStatus.end)
        draw!.quitLottery()
        stores.prizeConfig.getCurrentPrize.participantIds = []
        await nextTick()
        vi.advanceTimersByTime(400)
        expect(names()).toEqual(new Set(['']))
        expect(root.querySelector('.card-avatar')?.hasAttribute('hidden')).toBe(true)
        expect(root.querySelector('.card-avatar')?.hasAttribute('src')).toBe(false)
        stores.prizeConfig.getCurrentPrize.participantIds = undefined
        await nextTick()
        expect(names()).toEqual(new Set(['Alice', 'Bob', 'Chris']))
        expect(createObjectURL).toHaveBeenCalledTimes(1)
    }
    finally {
        app.unmount()
        await nextTick()
        vi.useRealTimers()
        vi.unstubAllGlobals()
    }
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:avatar')
})
