<script setup lang="ts">
import { useImageStore } from "@/stores/image";
import UploadImage from "./UploadImage.vue";
import ImagePreview from "./ImagePreview.vue";

const imageStore = useImageStore();
</script>

<template>
  <section class="image-container">
    <ImagePreview v-if="imageStore.image" />
    <UploadImage v-else />
  </section>
</template>

<style scoped lang="scss">
.image-container {
  display: grid;
  justify-items: center;
  padding-block: 24px;
}
</style>
