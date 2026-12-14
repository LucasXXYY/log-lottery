import type { IImage, IPersonConfig, IPrizeConfig } from '@/types/storeType'

export function prizeLabel(picture?: IImage) {
    return picture?.name?.replace(/\.(?:png|jpe?g|gif|webp|svg|bmp|avif|ico)$/i, '').trim() ?? ''
}

export function winnerPrizes(person: IPersonConfig, prizes: Map<string, IPrizeConfig>) {
    return person.prizeName.map((_, index) => {
        const saved = person.prizeItems?.[index]
        return (saved ?? prizeLabel(prizes.get(String(person.prizeId[index]))?.picture)) || '—'
    })
}
