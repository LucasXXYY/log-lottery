import type { Separate } from '@/types/storeType'
import { expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import EditSeparateDialog from '@/components/NumberSeparate/EditSeparateDialog.vue'
import { dialogZhCn } from '@/locales/modules/dialog'

it('reopens saved rounds and submits the original batch format only when the totals agree', async () => {
    const total = ref(0)
    const saved = [1, 2, 2].map((count, index) => ({ id: String(index + 1), count, isUsedCount: 0 }))
    const submit = vi.fn<(total: number, rounds: Separate[]) => void>()
    const cancel = vi.fn()
    const root = document.createElement('div')
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300)
    const app = createApp({
        render: () => h(EditSeparateDialog, { totalNumber: total.value, separatedNumber: saved, onSubmitData: submit, onCancel: cancel }),
    })
    app.use(createI18n({ legacy: false, locale: 'zhCn', messages: { zhCn: { dialog: dialogZhCn, button: { confirm: '确认', cancel: '取消' } } } }))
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

        const totalInput = [...root.querySelectorAll<HTMLInputElement>('input[required]:not([aria-label])')][1]
        totalInput.value = '7'
        totalInput.dispatchEvent(new Event('change', { bubbles: true }))
        await nextTick()
        expect(fields().map(field => field.valueAsNumber)).toEqual([4, 3])
        expect(saved.map(round => round.count)).toEqual([1, 2, 2])

        const [first, second] = fields()
        first.value = '3'
        first.dispatchEvent(new Event('input', { bubbles: true }))
        await nextTick()
        expect(root.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true)
        second.value = '4'
        second.dispatchEvent(new Event('input', { bubbles: true }))
        await nextTick()
        expect(root.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(false)
        root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
        expect(submit).toHaveBeenCalledWith(7, [
            { id: '1', count: 3, isUsedCount: 0 },
            { id: '2', count: 4, isUsedCount: 0 },
        ])
        total.value = 6
        await nextTick()
        root.querySelector<HTMLButtonElement>('button[type=button]')!.click()
        expect(cancel).toHaveBeenCalledOnce()
        expect(submit).toHaveBeenCalledOnce()
        expect(saved.map(round => round.count)).toEqual([1, 2, 2])
    }
    finally {
        app.unmount()
        root.remove()
        height.mockRestore()
    }
})
