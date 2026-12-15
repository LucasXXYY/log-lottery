import { createPinia, setActivePinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import { defaultPersonList, defaultTemporaryPrize } from '@/store/data'
import { usePersonConfig } from '@/store/personConfig'
import { usePrizeConfig } from '@/store/prizeConfig'
import { useViewModel } from '@/views/Config/Person/PersonAlready/useViewModel'

vi.mock('@/locales/i18n', () => ({ default: { global: { t: (key: string) => key } } }))
vi.mock('@/utils/dexie', () => ({
    IndexDb: class {
        dbStore = { on: vi.fn(), version: () => ({ stores: () => ({ upgrade: vi.fn() }) }) }

        getDataSortedByDateTime = async () => []
        getAllData = async () => []
        updateData = vi.fn()
        putData = vi.fn()
        deleteData = vi.fn()
    },
}))
vi.mock('@/store', () => ({ default: () => ({ personConfig: usePersonConfig(), prizeConfig: usePrizeConfig() }) }))

it('pairs each activity with its original prize even after deleting the draw', async () => {
    setActivePinia(createPinia())
    const people = usePersonConfig()
    const prizes = usePrizeConfig()
    const { alreadyPersonList, alreadyPersonDetail } = useViewModel()
    await Promise.resolve()
    const person = { ...structuredClone(defaultPersonList[0]), uuid: 'test' }
    people.personConfig.allPersonList.push(person)
    const first = prizes.getPrizeConfig[0]
    person.prizeName.push(first.name)
    person.prizeId.push(String(first.id))
    person.prizeTime.push('2026-12-14 00:00:00')
    person.isWin = true
    const draw = { ...structuredClone(defaultTemporaryPrize), id: 'a', name: '游戏一', picture: { id: 'x', name: '耳机.png', url: 'Storage' } }
    prizes.saveTemporaryPrize(draw)
    people.addAlreadyPersonList([person], draw)
    draw.picture.name = '音箱.jpg'
    prizes.deleteTemporaryPrize(draw.id)
    people.addAlreadyPersonList([person], { ...draw, id: 'b', name: '游戏二' })
    expect(alreadyPersonList.value[0].award).toBe('三等奖 / 耳机 / 音箱')
    expect(alreadyPersonDetail.value.map(row => [row.activity, row.award])).toEqual([
        [first.name, '三等奖'],
        ['游戏一', '耳机'],
        ['游戏二', '音箱'],
    ])
    people.moveAlreadyToNot(person)
    expect(alreadyPersonDetail.value).toEqual([])
    expect(person.prizeItems).toEqual([])
})
