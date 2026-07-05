import { ref } from "vue";
import { defineStore } from "pinia";
import type { ImageOperations } from "@/types/imageOptions";

const createDefaultOperations = (): ImageOperations => ({
  crop: {
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  },
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: false,
  sepia: false,
});

export const useImageStore = defineStore("image", () => {
  const image = ref<File | null>(null);
  const operations = ref<ImageOperations>(createDefaultOperations());

  const setImage = (file: File) => {
    image.value = file;
    operations.value = createDefaultOperations();
  };

  const clearImage = () => {
    image.value = null;
    operations.value = createDefaultOperations();
  };

  const resetOperations = () => {
    operations.value = createDefaultOperations();
  };

  return {
    image,
    operations,
    setImage,
    clearImage,
    resetOperations,
  };
});
