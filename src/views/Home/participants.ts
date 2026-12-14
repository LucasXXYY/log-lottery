import type { IPersonConfig, IPrizeConfig } from '@/types/storeType'
import { SINGLE_TIME_MAX_PERSON_COUNT } from '@/constant/config'

export function eligibleParticipants(people: IPersonConfig[], prize: IPrizeConfig) {
    const selected = prize.participantIds && new Set(prize.participantIds)
    return people.filter((person) => {
        if (selected && !selected.has(String(person.id))) {
            return false
        }
        return prize.isAll ? !person.prizeId.includes(prize.id as string) : !person.isWin
    })
}

export function nextDrawCount(prize: IPrizeConfig) {
    const remaining = prize.count - prize.isUsedCount
    const batch = prize.separateCount?.enable
        ? prize.separateCount.countList.find(item => item.isUsedCount < item.count)
        : undefined
    const size = batch ? batch.count - batch.isUsedCount : prize.batchSize ?? remaining
    return Math.min(size, remaining, SINGLE_TIME_MAX_PERSON_COUNT)
}
