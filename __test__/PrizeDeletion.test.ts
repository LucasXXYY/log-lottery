import { createPinia, setActivePinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import { usePrizeConfig as usePrizeStore } from '@/store/prizeConfig'
import { usePrizeConfig as usePrizeSettings } from '@/views/Config/Prize/usePrizeConfig'

vi.mock('localforage', () => ({
    default: { createInstance: () => ({ keys: async () => [] }) },
}))
vi.mock('vue-toast-notification', () => ({
    useToast: () => ({ success: vi.fn() }),
}))
vi.mock('@/locales/i18n', () => ({
    default: { global: { t: (key: string) => key } },
}))
vi.mock('@/store', () => ({
    default: () => ({ globalConfig: {}, prizeConfig: usePrizeStore() }),
}))

it('keeps deleted regular prizes out of later saves and restores only defaults on reset', async () => {
    setActivePinia(createPinia())
    const store = usePrizeStore()
    const defaultPrizes = store.getPrizeConfig.map(prize => prize.id)
    const activePrize = store.getCurrentPrize
    const grandPrize = store.getPrizeConfig.find(prize => prize.name === '特等奖')!
    let settings!: ReturnType<typeof usePrizeSettings>
    const app = createApp({
        setup() {
            settings = usePrizeSettings()
            return () => null
        },
    })
    app.mount(document.createElement('div'))

    try {
        settings.delItem(grandPrize)
        expect(settings.prizeList.value.map(prize => prize.id)).not.toContain(grandPrize.id)
        await nextTick()
        expect(store.getPrizeConfig.map(prize => prize.id)).not.toContain(grandPrize.id)
        expect(store.getCurrentPrize.id).toBe(activePrize.id)

        settings.addPrize()
        const customPrize = settings.prizeList.value.at(-1)!
        customPrize.name = 'Custom prize to delete'
        await nextTick()
        settings.delItem(customPrize)
        settings.delItem(activePrize)
        expect(settings.prizeList.value.map(prize => prize.id)).not.toContain(customPrize.id)
        await nextTick()
        expect(store.getCurrentPrize.id).toBe(settings.prizeList.value[0].id)

        settings.prizeList.value[0].name = 'Edited remaining prize'
        await nextTick()
        const savedIds = store.getPrizeConfig.map(prize => prize.id)
        expect(savedIds).not.toContain(grandPrize.id)
        expect(savedIds).not.toContain(customPrize.id)
        expect(savedIds).not.toContain(activePrize.id)

        settings.resetDefault()
        await nextTick()
        expect(store.getPrizeConfig.map(prize => prize.id)).toEqual(defaultPrizes)
        expect(settings.prizeList.value.map(prize => prize.id)).toEqual(defaultPrizes)
    }
    finally {
        app.unmount()
    }
})
