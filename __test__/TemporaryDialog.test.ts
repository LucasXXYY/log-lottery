import type { IPrizeConfig } from '@/types/storeType'
import { expect, it, vi } from 'vitest'
import { createApp, nextTick, reactive } from 'vue'
import { createI18n } from 'vue-i18n'
import { dialogZhCn } from '@/locales/modules/dialog'
import useStore from '@/store'
import { defaultTemporaryPrize } from '@/store/data'
import TemporaryDialog from '@/views/Home/components/PrizeList/parts/TemporaryDialog.vue'

vi.mock('@/components/ImageSync/index.vue', () => ({ default: { props: ['imgItem'], template: '<img :alt="imgItem.name">' } }))
vi.mock('@/store', () => ({
    default: () => ({
        prizeConfig: { prizeConfig: { temporaryNames: ['游戏一', '活动二'] } },
        personConfig: {
            getAllPersonList: [
                { id: 0, name: 'Alex', department: 'Sales', isWin: false, prizeId: [] },
                { id: 1, name: 'Sam', department: 'Support', isWin: false, prizeId: [] },
                { id: 2, name: 'Lee', isWin: true, prizeId: ['previous'] },
                { id: 3, name: 'Kim', isWin: true, prizeId: ['previous', 'this'] },
            ],
        },
    }),
}))

it('requires enough selected participants and keeps the selection across searches', async () => {
    const prize = reactive({
        ...structuredClone(defaultTemporaryPrize),
        id: 'this',
        name: 'Test',
        count: 2,
        batchSize: 1,
        isUsedCount: 0,
        picture: {},
        separateCount: { countList: [] },
    } as IPrizeConfig)
    const root = document.createElement('div')
    document.body.append(root)
    const app = createApp(TemporaryDialog, {
        temporaryPrize: prize,
        localImageList: [{ id: '1', name: '耳机.png', url: 'Storage' }],
        submitTemporaryPrize: vi.fn(),
    })
    app.use(createI18n({ legacy: false, locale: 'zhCn', messages: { zhCn: { dialog: dialogZhCn, button: { confirm: '确认', cancel: '取消', add: '添加', delete: '删除' } } } }))
    app.mount(root)
    try {
        const confirm = root.querySelector<HTMLButtonElement>('#temporary-prize-dialog .modal-action button')!
        expect(prize.participantIds).toEqual([])
        const summary = () => root.querySelector('[aria-live=polite]')?.textContent
        expect(summary()).toBeUndefined()
        expect(confirm.disabled).toBe(true)
        expect(root.querySelectorAll('section div label')).toHaveLength(4)
        expect(root.querySelectorAll('section input:disabled')).toHaveLength(2)
        const rows = root.querySelectorAll('.person-row')
        expect(rows[0].querySelector('.win-marks')).toBeNull()
        expect(rows[0].textContent).toContain('未中奖')
        expect(rows[2].querySelectorAll('.avatar')).toHaveLength(1)
        expect(rows[3].querySelector('.win-marks')?.getAttribute('aria-label')).toBe('已中奖 2 次')
        expect(Array.from(rows[3].querySelectorAll('.avatar'), mark => mark.textContent?.trim())).toEqual(['奖', '奖'])
        const picture = root.querySelector<HTMLSelectElement>('#temporary-prize')!
        expect(picture.options[1].textContent?.trim()).toBe('耳机')
        picture.selectedIndex = 1
        picture.dispatchEvent(new Event('change'))
        await nextTick()
        expect(root.querySelector('img')?.alt).toBe('耳机.png')
        root.querySelector<HTMLInputElement>('section input[type=checkbox]')!.click()
        await nextTick()
        expect(root.querySelectorAll('section input:disabled')).toHaveLength(1)
        expect(confirm.disabled).toBe(true)
        const search = root.querySelector<HTMLInputElement>('input[type=search]')!
        for (const keyword of ['Sales', 'Sam']) {
            search.value = keyword
            search.dispatchEvent(new Event('input'))
            await nextTick()
            expect(root.querySelectorAll('section div label input')).toHaveLength(1)
            root.querySelector<HTMLInputElement>('section div label input')!.click()
            await nextTick()
        }
        expect(prize.participantIds).toEqual(['0', '1'])
        expect(confirm.disabled).toBe(false)
        root.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')[1].click()
        expect(prize.name).toBe('活动二')
        const manage = root.querySelector<HTMLButtonElement>('button[aria-expanded]')!
        manage.click()
        await nextTick()
        const preset = root.querySelector<HTMLInputElement>('#temporary-name')!
        preset.value = '现场问答'
        preset.dispatchEvent(new Event('input'))
        await nextTick()
        preset.form!.requestSubmit()
        await nextTick()
        manage.click()
        await nextTick()
        root.querySelectorAll<HTMLButtonElement>('.draw-body > div > button[aria-pressed]')[2].click()
        expect(prize.name).toBe('现场问答')
        const batch = root.querySelector<HTMLInputElement>('input[inputmode=numeric]')!
        expect(batch.value).toBe('1')
        for (const input of ['2', '1.5', '2e2', '-1']) {
            batch.value = input
            batch.dispatchEvent(new Event('input'))
            await nextTick()
            expect(prize.batchSize).toBe(2)
        }
        const [all, matches, clear] = root.querySelectorAll<HTMLButtonElement>('section button')
        expect(summary()).toBe('已选 2 人，剩余 2 个中奖名额')
        clear.click()
        await nextTick()
        expect(prize.participantIds).toEqual([])
        expect(confirm.disabled).toBe(true)
        expect(summary()).toBeUndefined()
        matches.click()
        await nextTick()
        expect(prize.participantIds).toEqual(['1'])
        expect(summary()).toBe('已选 1 人，剩余 2 个中奖名额')
        expect(confirm.disabled).toBe(true)
        all.click()
        await nextTick()
        expect(summary()).toBe('已选 3 人，剩余 2 个中奖名额')
        search.value = ''
        search.dispatchEvent(new Event('input'))
        await nextTick()
        expect(prize.participantIds).toEqual(['0', '1', '2'])
        expect(confirm.disabled).toBe(false)
        const previousWinner = root.querySelector<HTMLInputElement>('input[type=checkbox][value="2"]')!
        expect(previousWinner.checked).toBe(true)
        const allowPrevious = root.querySelector<HTMLInputElement>('section input[type=checkbox]')!
        allowPrevious.click()
        await nextTick()
        expect(previousWinner.disabled).toBe(true)
        expect(previousWinner.checked).toBe(false)
        expect(prize.participantIds).toEqual(['0', '1'])
        expect(summary()).toBe('已选 2 人，剩余 2 个中奖名额')
        allowPrevious.click()
        await nextTick()
        expect(previousWinner.checked).toBe(false)
        batch.value = '0'
        batch.dispatchEvent(new Event('input'))
        await nextTick()
        expect(confirm.disabled).toBe(true)
    }
    finally {
        app.unmount()
        root.remove()
    }
})

it.each([20, 100])('keeps selections across searches in a roster of %i people', async (size) => {
    const people = Array.from({ length: size }, (_, id) => ({
        id,
        name: `Person ${id}`,
        department: id % 2 ? 'Sales' : 'Support',
        isWin: false,
        prizeId: [],
    }))
    vi.spyOn(await import('@/store'), 'default').mockReturnValueOnce({
        ...useStore(),
        personConfig: { getAllPersonList: people },
    } as ReturnType<typeof useStore>)
    const prize = reactive(structuredClone(defaultTemporaryPrize))
    const root = document.createElement('div')
    const app = createApp(TemporaryDialog, { temporaryPrize: prize, localImageList: [], submitTemporaryPrize: vi.fn() })
    app.use(createI18n({ legacy: false, locale: 'zhCn', messages: { zhCn: { dialog: dialogZhCn, button: { confirm: '确认', cancel: '取消', add: '添加', delete: '删除' } } } }))
    app.mount(root)
    try {
        const rows = () => root.querySelectorAll('.person-row')
        const search = root.querySelector<HTMLInputElement>('input[type=search]')!
        const [all, matches, clear, selectedOnly] = root.querySelectorAll<HTMLButtonElement>('section button')
        expect(rows()).toHaveLength(size)
        search.value = 'Sales'
        search.dispatchEvent(new Event('input'))
        await nextTick()
        matches.click()
        await nextTick()
        search.value = ''
        search.dispatchEvent(new Event('input'))
        selectedOnly.click()
        await nextTick()
        expect(rows()).toHaveLength(size / 2)
        expect(rows()[0].textContent).toContain('Sales')
        all.click()
        await nextTick()
        expect(prize.participantIds).toHaveLength(size)
        clear.click()
        await nextTick()
        expect(selectedOnly.getAttribute('aria-pressed')).toBe('false')
        expect(rows()).toHaveLength(size)
        expect(root.querySelector('[aria-live=polite]')).toBeNull()
    }
    finally {
        app.unmount()
        vi.restoreAllMocks()
    }
})
