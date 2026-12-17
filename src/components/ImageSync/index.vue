<script setup lang='ts'>
import type { IFileData } from '../FileUpload/type'
import type { IImage } from '@/types/storeType'
import localforage from 'localforage'
import { ref, watch } from 'vue'

interface IProps {
    imgItem: IImage
}
const props = defineProps<IProps>()
const imageDbStore = localforage.createInstance({
    name: 'imgStore',
})

const imgUrl = ref('')

watch(() => props.imgItem, async (item, _, onCleanup) => {
    imgUrl.value = ''
    let active = true
    let objectUrl = ''
    onCleanup(() => {
        active = false
        if (objectUrl)
            URL.revokeObjectURL(objectUrl)
    })
    const source = item.url === 'Storage'
        ? (await imageDbStore.getItem<IFileData>(item.id))?.data
        : item.url
    if (!active || !source)
        return
    if (typeof source === 'string') {
        imgUrl.value = source
        return
    }
    objectUrl = URL.createObjectURL(source instanceof Blob ? source : new Blob([source]))
    imgUrl.value = objectUrl
}, { immediate: true })
</script>

<template>
  <img v-if="imgUrl" :src="imgUrl" :alt="imgItem.name" class="object-cover h-full rounded-xl">
</template>

<style lang='scss' scoped>

</style>
