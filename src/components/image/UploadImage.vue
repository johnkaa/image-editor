<script setup lang="ts">
import { computed, ref } from "vue";
import { useImageStore } from "@/stores/image";

const image = ref<File | File[]>();
const imageStore = useImageStore();

const selectedImage = computed(() =>
  Array.isArray(image.value) ? image.value[0] : image.value,
);

const applyImage = () => {
  if (selectedImage.value) {
    imageStore.setImage(selectedImage.value);
  }
};
</script>

<template>
  <div class="upload-image">
    <VFileUpload v-model="image" filter-by-type="image/*" max-width="382" />
    <VBtn
      :disabled="!selectedImage"
      class="apply-button"
      variant="elevated"
      @click="applyImage"
    >
      Apply
    </VBtn>
  </div>
</template>

<style scoped lang="scss">
.upload-image {
  display: grid;
  gap: 16px;
  max-width: 382px;
}

.apply-button {
  background-color: #0f172a !important;
  color: #ffffff !important;
  width: 100%;
}

.apply-button.v-btn--disabled {
  background-color: #475569 !important;
  color: #e2e8f0 !important;
  opacity: 1;
}
</style>
