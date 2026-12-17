<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const names = defineModel<string[]>({ required: true })
const newName = ref('')
const canAdd = computed(() => newName.value.trim().length > 0 && !names.value.includes(newName.value.trim()))

function addName() {
    if (canAdd.value) {
        names.value = [...names.value, newName.value.trim()]
        newName.value = ''
    }
}
</script>

<template>
  <form class="flex flex-wrap items-center gap-3 rounded-xl bg-base-200 p-4" @submit.prevent="addName">
    <label for="temporary-name" class="font-semibold">{{ t('dialog.namePresets') }}</label>
    <input id="temporary-name" v-model="newName" class="input input-sm" :placeholder="t('dialog.enterName')">
    <button class="btn btn-sm btn-primary" :disabled="!canAdd">
      {{ t('button.add') }}
    </button>
    <div v-if="names.length" class="flex w-full flex-wrap gap-2">
      <span v-for="(name, index) in names" :key="name" class="badge badge-soft badge-primary h-auto max-w-full py-1">
        <span class="break-all">{{ name }}</span>
        <button type="button" class="cursor-pointer px-1" :aria-label="`${t('button.delete')} ${name}`" @click="names = names.filter((_, i) => i !== index)">
          ×
        </button>
      </span>
    </div>
  </form>
</template>
