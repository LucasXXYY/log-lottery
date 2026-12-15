import type { Separate } from '@/types/storeType'
import { expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import EditSeparateDialog from '@/components/NumberSeparate/EditSeparateDialog.vue'
import { dialogZhCn } from '@/locales/modules/dialog'

it('reopens saved rounds and submits the original batch format only when the totals agree', async () => {
    const total = ref(0)
    const saved = [1, 2, 2].map((count, index) => ({ id: String(index + 1), count, isUsedCount: 0 }))
    const submit = vi.fn<(rounds: Separate[]) => void>()
    const root = document.createElement('div')
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300)
    const app = createApp({
        render: () => h(EditSeparateDialog, { totalNumber: total.value, separatedNumber: saved, onSubmitData: submit }),
    })
    app.use(createI18n({ legacy: false, locale: 'zhCn', messages: { zhCn: { dialog: dialogZhCn, button: { confirm: '确认' } } } }))
    document.body.append(root)
    app.mount(root)

    try {
        const dialog = root.querySelector('dialog')!
        dialog.showModal = () => dialog.setAttribute('open', '')
        dialog.close = () => dialog.removeAttribute('open')
        total.value = 5
        await nextTick()
        await nextTick()

        const fields = () => [...root.querySelectorAll<HTMLInputElement>('input[aria-label]')]
        expect(fields().map(field => field.valueAsNumber)).toEqual([1, 2, 2])
        const roundCount = root.querySelector<HTMLInputElement>('input[required]:not([aria-label])')!
        roundCount.value = '2'
        roundCount.dispatchEvent(new Event('change', { bubbles: true }))
        await nextTick()
        expect(fields().map(field => field.valueAsNumber)).toEqual([3, 2])

        const [first, second] = fields()
        first.value = '2'
        first.dispatchEvent(new Event('input', { bubbles: true }))
        await nextTick()
        expect(root.querySelector('button')?.disabled).toBe(true)
        second.value = '3'
        second.dispatchEvent(new Event('input', { bubbles: true }))
        await nextTick()
        expect(root.querySelector('button')?.disabled).toBe(false)
        root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
        expect(submit).toHaveBeenCalledWith([
            { id: '1', count: 2, isUsedCount: 0 },
            { id: '2', count: 3, isUsedCount: 0 },
        ])
        expect(saved.map(round => round.count)).toEqual([1, 2, 2])
    }
    finally {
        app.unmount()
        root.remove()
        height.mockRestore()
    }
})
