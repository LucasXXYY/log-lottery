import { createPinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import { defaultTemporaryPrize } from '@/store/data'
import { usePrizeConfig } from '@/store/prizeConfig'
import PrizeList from '@/views/Home/components/PrizeList/parts/OfficialPrizeList/index.vue'

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))
vi.mock('@/components/ImageSync/index.vue', () => ({ default: { render: () => null } }))

function temporary(id: string) {
    return { ...structuredClone(defaultTemporaryPrize), id, name: id, isShow: true }
}

it('switches prizes, preserves completed draws and restores the last regular prize after deletion', async () => {
    const store = usePrizeConfig(createPinia())
    const regular = store.getPrizeConfig[1]
    regular.isUsedCount = 1
    store.setCurrentPrize(regular)
    store.saveTemporaryPrize(temporary('A'))
    store.saveTemporaryPrize(temporary('B'))
    const root = document.createElement('div')
    const app = createApp({
        render: () => h(PrizeList, {
            currentPrize: store.getCurrentPrize,
            temporaryPrizes: store.getTemporaryPrizes,
            localPrizeList: store.getPrizeConfig,
            onActivate: store.setCurrentPrize,
            onRemove: store.deleteTemporaryPrize,
        }),
    })
    app.component('SvgIcon', { render: () => null })
    app.mount(root)
    try {
        expect(root.querySelectorAll('li')).toHaveLength(store.getPrizeConfig.length + 2)
        root.querySelector<HTMLButtonElement>('button[title="A"]')!.click()
        expect(store.getCurrentPrize.id).toBe('A')
        store.getCurrentPrize.isUsedCount = 1
        store.getCurrentPrize.isUsed = true
        store.updatePrizeConfig(store.getCurrentPrize)
        await nextTick()
        expect(store.getCurrentPrize).toBe(regular)
        expect(root.querySelector<HTMLButtonElement>('button[title="A"]')!.disabled).toBe(true)
        root.querySelector<HTMLButtonElement>('button[title="B"]')!.click()
        await nextTick()
        root.querySelector<HTMLButtonElement>('.current-prize button[aria-label="tooltip.delete"]')!.click()
        await nextTick()
        expect(store.getCurrentPrize).toBe(regular)
        expect(regular.isUsedCount).toBe(1)
        expect(root.querySelector('.current-prize')?.textContent).toContain(regular.name)
        expect(store.getTemporaryPrizes.map(item => item.id)).toEqual(['A'])
    }
    finally {
        app.unmount()
    }
})

it('migrates a saved single draw and rebinds the active prize after reload', () => {
    const store = usePrizeConfig(createPinia())
    store.$patch({ prizeConfig: { temporaryPrize: { ...temporary('legacy'), participantIds: undefined } } })
    store.restoreCurrentPrize()
    expect(store.getCurrentPrize.participantIds).toEqual([])
    store.saveTemporaryPrize({ ...temporary('next'), participantIds: ['123'] })
    const restored = usePrizeConfig(createPinia())
    restored.$patch(JSON.parse(JSON.stringify(store.$state)))
    restored.restoreCurrentPrize()
    expect(restored.getTemporaryPrizes.map(item => item.id)).toEqual(['next', 'legacy'])
    expect(restored.getCurrentPrize).toBe(restored.getTemporaryPrizes[0])
    expect(restored.getCurrentPrize.participantIds).toEqual(['123'])
    restored.deleteTemporaryPrize('legacy')
    expect(restored.getCurrentPrize.id).toBe('next')
})
