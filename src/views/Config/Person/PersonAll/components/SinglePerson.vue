<script setup lang='ts'>
import type { PersonDraft } from '../useViewModel'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PersonAvatar from '@/components/PersonAvatar.vue'

defineProps<{
    editingAvatar: boolean
    saving: boolean
}>()
const emit = defineEmits<{ save: [], cancel: [] }>()

const { t } = useI18n()
const person = defineModel<PersonDraft>('singlePersonData', { required: true })
const invalidImage = ref(false)
const fileName = computed(() => person.value.avatarFile instanceof File ? person.value.avatarFile.name : '')

function selectImage(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file)
        return
    invalidImage.value = !file.type.startsWith('image/')
    if (!invalidImage.value)
        person.value = { ...person.value, avatar: '', avatarFile: file }
}

function removeAvatar() {
    invalidImage.value = false
    person.value = { ...person.value, avatar: '', avatarFile: undefined }
}
</script>

<template>
  <form class="p-4" @submit.prevent="emit('save')">
    <fieldset class="fieldset" :disabled="saving">
      <h2 v-if="editingAvatar" class="text-base font-semibold">
        {{ t('table.editAvatar') }} · {{ person.name }}
      </h2>
      <template v-else>
        <label class="fieldset">
          <span class="label">{{ t('table.number') }}<span class="text-red-500">*</span></span>
          <input v-model="person.uid" required type="text" class="input validator" :placeholder="t('table.number')">
        </label>
        <label class="fieldset">
          <span class="label">{{ t('table.name') }}<span class="text-red-500">*</span></span>
          <input v-model="person.name" type="text" class="input validator" :placeholder="t('table.name')" required>
          <span class="validator-hint hidden">{{ t('error.personNameEmpty') }}</span>
        </label>
        <label class="fieldset">
          <span class="label">{{ t('table.department') }}</span>
          <input v-model="person.department" type="text" class="input validator" :placeholder="t('table.department')">
        </label>
        <label class="fieldset">
          <span class="label">{{ t('table.identity') }}</span>
          <input v-model="person.identity" type="text" class="input validator" :placeholder="t('table.identity')">
        </label>
      </template>
      <div class="flex items-center gap-3 pt-2">
        <PersonAvatar :avatar="person.avatar" :file="person.avatarFile" />
        <button v-if="person.avatar || person.avatarFile" type="button" class="btn btn-ghost btn-xs" @click="removeAvatar">
          {{ t('table.removeAvatar') }}
        </button>
      </div>
      <div class="flex items-center gap-2">
        <label class="btn btn-outline btn-sm focus-within:outline-2 focus-within:outline-offset-2">
          {{ t('table.uploadAvatar') }}
          <input type="file" accept="image/*" class="sr-only" @change="selectImage">
        </label>
        <span v-if="fileName" :title="fileName" class="truncate">{{ fileName }}</span>
      </div>
      <p v-if="invalidImage" class="text-error" role="alert">
        {{ t('error.notImage') }}
      </p>
      <label v-if="!person.avatarFile" class="fieldset">
        <span class="label">{{ t('table.avatarUrl') }}</span>
        <input v-model="person.avatar" type="text" class="input w-full" :placeholder="t('table.avatarUrl')">
      </label>
      <button class="btn btn-neutral mt-4" type="submit">
        {{ t('button.confirm') }}
      </button>
      <button class="btn btn-ghost mt-1" type="button" @click="emit('cancel')">
        {{ t('button.cancel') }}
      </button>
    </fieldset>
  </form>
</template>
