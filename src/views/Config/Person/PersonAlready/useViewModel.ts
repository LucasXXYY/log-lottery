import type { IPersonConfig } from '@/types/storeType'
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import useStore from '@/store'
import { winnerPrizes } from '@/utils/prize'
import { tableColumns } from './columns'

export function useViewModel() {
    const { personConfig, prizeConfig } = useStore()
    const { getAlreadyPersonList: winners, getAlreadyPersonDetail: history } = storeToRefs(personConfig)
    const alreadyPersonList = computed(() => winners.value.map(person => ({
        ...person,
        activity: person.prizeName.join(' / '),
        award: winnerPrizes(person, prizeConfig.prizesById).join(' / '),
    })))
    const alreadyPersonDetail = computed(() => {
        // 旧版的明细表有时只保存了同一人的第一次中奖。
        const byId = new Map(history.value.map(person => [person.id, person]))
        for (const winner of winners.value) {
            byId.set(winner.id, winner)
        }
        return Array.from(byId.values()).flatMap((winner) => {
            const prizes = winnerPrizes(winner, prizeConfig.prizesById)
            return winner.prizeName.map((activity, index) => ({
                ...winner,
                rowKey: `${winner.id}-${index}`,
                activity,
                award: prizes[index],
                wonAt: winner.prizeTime[index],
            }))
        })
    })

    const isDetail = ref(false)
    function handleMoveNotPerson(row: IPersonConfig) {
        personConfig.moveAlreadyToNot(row)
    }

    const tableColumnsList = tableColumns({ showPrizeTime: false, handleDeletePerson: handleMoveNotPerson })
    const tableColumnsDetail = tableColumns({ showPrizeTime: true, handleDeletePerson: handleMoveNotPerson })
    return {
        alreadyPersonList,
        alreadyPersonDetail,
        isDetail,
        tableColumnsList,
        tableColumnsDetail,
    }
}
