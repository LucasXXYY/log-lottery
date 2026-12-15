import type { IPersonConfig, IPrizeConfig } from '@/types/storeType'
import { SINGLE_TIME_MAX_PERSON_COUNT } from '@/constant/config'
import { participantUid } from '@/utils'

export function eligibleParticipants(people: IPersonConfig[], prize: IPrizeConfig) {
    const selected = prize.participantIds && new Set(prize.participantIds)
    const hasWon = (person: IPersonConfig) => prize.isAll ? Boolean(person.prizeId?.includes(String(prize.id))) : person.isWin
    const blocked = new Set(people.filter(hasWon).map(person => participantUid(person.uid)).filter(Boolean))
    const seen = new Set<string>()
    return people.filter((person) => {
        const uid = participantUid(person.uid)
        if ((selected && !selected.has(String(person.id))) || hasWon(person))
            return false
        if (uid && (blocked.has(uid) || seen.has(uid)))
            return false
        if (uid)
            seen.add(uid)
        return true
    })
}

export function confirmedPrizeCount(people: IPersonConfig[], prizeId: IPrizeConfig['id']) {
    return people.reduce((total, person) => total + (person.prizeId?.filter(id => id === String(prizeId)).length ?? 0), 0)
}

export function nextDrawCount(prize: IPrizeConfig) {
    const remaining = prize.count - prize.isUsedCount
    const batch = prize.separateCount?.enable
        ? prize.separateCount.countList.find(item => item.isUsedCount < item.count)
        : undefined
    const size = batch ? batch.count - batch.isUsedCount : prize.batchSize ?? remaining
    return Math.min(size, remaining, SINGLE_TIME_MAX_PERSON_COUNT)
}
