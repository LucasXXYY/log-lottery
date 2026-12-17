import type { IPersonConfig, IPrizeConfig } from '@/types/storeType'
import { describe, expect, it } from 'vitest'
import { eligibleParticipants, nextDrawCount } from '@/views/Home/participants'
import { initTableData } from '@/views/Home/utils/table'

describe('temporary draw participants', () => {
    const people = [
        { id: 0, name: 'Alex', isWin: false, prizeId: [] },
        { id: 1, name: 'Alex', isWin: false, prizeId: [] },
        { id: 2, isWin: true, prizeId: ['previous'] },
        { id: 3, isWin: true, prizeId: ['current'] },
    ] as IPersonConfig[]
    const prize = { id: 'current', isAll: false } as IPrizeConfig

    it('keeps the original pool when no list is specified', () => {
        expect(eligibleParticipants(people, prize)).toEqual(people.slice(0, 2))
    })

    it('uses selected IDs even for identical names and excludes previous winners', () => {
        expect(eligibleParticipants(people, { ...prize, participantIds: ['0', '2'] })).toEqual([people[0]])
    })

    it('allows winners of other prizes only when selected and repeat wins are enabled', () => {
        const draw = { ...prize, isAll: true, participantIds: ['2', '3'] }
        expect(eligibleParticipants(people, draw)).toEqual([people[2]])
    })

    it('counts normalized employee IDs once and excludes duplicate rows of a winner', () => {
        const roster = [
            { ...people[0], uid: ' qa-01 ' },
            { ...people[1], uid: 'ＱＡ-01' },
        ]
        expect(eligibleParticipants(roster, prize)).toEqual([roster[0]])
        roster[1].isWin = true
        roster[1].prizeId = ['current']
        expect(eligibleParticipants(roster, prize)).toEqual([])
        expect(eligibleParticipants(roster, { ...prize, isAll: true })).toEqual([])
    })

    it('never falls back to everyone for empty or removed selections', () => {
        expect(eligibleParticipants(people, { ...prize, participantIds: [] })).toEqual([])
        expect(eligibleParticipants(people, { ...prize, participantIds: ['missing'] })).toEqual([])
    })

    it('preserves original IDs when filling every display card', () => {
        const roster = Array.from({ length: 8 }, (_, index) => ({ ...people[0], id: index + 10 }))
        initTableData({ allPersonList: roster, rowCount: 1 })
        expect(eligibleParticipants(roster, { ...prize, participantIds: ['10'] })).toEqual([roster[0]])
    })
})

it('draws fixed batches and caps the last draw at the remaining count', () => {
    const prize = { count: 5, batchSize: 2, isUsedCount: 0 } as IPrizeConfig
    expect([0, 2, 4].map(isUsedCount => nextDrawCount({ ...prize, isUsedCount }))).toEqual([2, 2, 1])
})
