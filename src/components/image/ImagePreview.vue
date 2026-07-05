<script setup lang="ts">
import Cropper, { type CropperSelection } from "cropperjs";
import { computed, nextTick, onUnmounted, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useImageStore } from "@/stores/image";
import type { ExportedOperations, ImageOperations } from "@/types/imageOptions";

const cropperTemplate = `
  <cropper-canvas background>
    <cropper-image></cropper-image>
    <cropper-shade hidden></cropper-shade>
    <cropper-handle action="select" plain></cropper-handle>
    <cropper-selection initial-coverage="0.7" movable resizable>
      <cropper-grid role="grid" bordered covered></cropper-grid>
      <cropper-crosshair centered></cropper-crosshair>
      <cropper-handle action="move" theme-color="rgba(255, 255, 255, 0.35)"></cropper-handle>
      <cropper-handle action="n-resize"></cropper-handle>
      <cropper-handle action="e-resize"></cropper-handle>
      <cropper-handle action="s-resize"></cropper-handle>
      <cropper-handle action="w-resize"></cropper-handle>
      <cropper-handle action="ne-resize"></cropper-handle>
      <cropper-handle action="nw-resize"></cropper-handle>
      <cropper-handle action="se-resize"></cropper-handle>
      <cropper-handle action="sw-resize"></cropper-handle>
    </cropper-selection>
  </cropper-canvas>
`;

const imageStore = useImageStore();
const { image, operations } = storeToRefs(imageStore);

const imageRef = ref<HTMLImageElement>();
const objectUrl = ref<string>();
const cropper = ref<Cropper>();
const viewOriginal = ref(false);
const cropInfo = ref({ x: 0, y: 0, width: 0, height: 0 });
const imageSize = ref({ width: 1, height: 1 });

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const activeFilter = computed(() =>
  viewOriginal.value ? "none" : filterValue(operations.value),
);
const cropperHostStyle = computed(() => {
  const aspectRatio = imageSize.value.width / imageSize.value.height;
  const maxWidth =
    aspectRatio >= 1 ? "100%" : `${Math.round(640 * aspectRatio)}px`;

  return {
    "--cropper-aspect-ratio": `${imageSize.value.width} / ${imageSize.value.height}`,
    "--cropper-max-width": maxWidth,
    "--preview-filter": activeFilter.value,
  };
});

const filterValue = (ops: ImageOperations) =>
  [
    `brightness(${ops.brightness}%)`,
    `contrast(${ops.contrast}%)`,
    `saturate(${ops.saturation}%)`,
    `grayscale(${ops.grayscale ? 100 : 0}%)`,
    `sepia(${ops.sepia ? 100 : 0}%)`,
  ].join(" ");

const revokeObjectUrl = () => {
  if (objectUrl.value) {
    URL.revokeObjectURL(objectUrl.value);
    objectUrl.value = undefined;
  }
};

const destroyCropper = () => {
  cropper.value?.destroy();
  cropper.value = undefined;
};

const getSelection = () => cropper.value?.getCropperSelection() ?? null;

const readCropInfo = (rect: CropRect) => {
  cropInfo.value = {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
  operations.value.crop = { ...cropInfo.value };
};

const selectionToRect = (selection: CropperSelection): CropRect => ({
  x: selection.x,
  y: selection.y,
  width: selection.width,
  height: selection.height,
});

const updateCropInfo = () => {
  const selection = getSelection();

  if (!selection) {
    return;
  }

  const cropperSelection = selection as CropperSelection;
  readCropInfo(selectionToRect(cropperSelection));
};

const initCropper = async () => {
  await nextTick();
  destroyCropper();

  if (!imageRef.value) {
    return;
  }

  cropper.value = new Cropper(imageRef.value, {
    container: ".cropper-host",
    template: cropperTemplate,
  });

  await nextTick();
  const selection = getSelection();

  cropper.value.getCropperCanvas()?.addEventListener("actionend", updateCropInfo);
  selection?.addEventListener("change", updateCropInfo);
  updateCropInfo();
};

const loadImageSize = (url: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const previewImage = new Image();

    previewImage.onload = () => {
      resolve({
        width: previewImage.naturalWidth,
        height: previewImage.naturalHeight,
      });
    };
    previewImage.onerror = reject;
    previewImage.src = url;
  });

watch(
  image,
  async (newImage) => {
    destroyCropper();
    revokeObjectUrl();

    if (!newImage) {
      return;
    }

    const nextObjectUrl = URL.createObjectURL(newImage);

    objectUrl.value = nextObjectUrl;
    imageSize.value = await loadImageSize(nextObjectUrl);
    await initCropper();
  },
  { immediate: true },
);

const resetOperations = async () => {
  imageStore.resetOperations();
  viewOriginal.value = false;
  getSelection()?.$reset();
  await nextTick();
  updateCropInfo();
};

const clearImage = () => {
  imageStore.clearImage();
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  });
};

const applyCanvasFilter = (canvas: HTMLCanvasElement, ops: ImageOperations) => {
  const filteredCanvas = document.createElement("canvas");
  const context = filteredCanvas.getContext("2d");

  if (!context) {
    return canvas;
  }

  filteredCanvas.width = canvas.width;
  filteredCanvas.height = canvas.height;
  context.filter = filterValue(ops);
  context.drawImage(canvas, 0, 0);

  return filteredCanvas;
};

const getExportImageName = () => {
  const sourceName = image.value?.name ?? "image";
  const baseName = sourceName.replace(/\.[^.]+$/, "");

  return `edited-${baseName}.png`;
};

const getCroppedCanvas = async () => {
  const selection = getSelection() as CropperSelection | null;

  if (!selection) {
    return null;
  }

  updateCropInfo();

  return selection.$toCanvas();
};

const exportImage = async () => {
  if (!image.value) {
    return;
  }

  const croppedCanvas = await getCroppedCanvas();

  if (!croppedCanvas) {
    return;
  }

  const outputCanvas = applyCanvasFilter(croppedCanvas, operations.value);
  outputCanvas.toBlob((blob) => {
    if (blob) {
      downloadBlob(blob, getExportImageName());
    }
  }, "image/png");
};

const exportOperations = () => {
  if (!image.value) {
    return;
  }

  updateCropInfo();

  const payload: ExportedOperations = {
    version: 1,
    source: {
      name: image.value.name,
      type: image.value.type,
      size: image.value.size,
    },
    operations: {
      crop: { ...operations.value.crop },
      brightness: operations.value.brightness,
      contrast: operations.value.contrast,
      saturation: operations.value.saturation,
      grayscale: operations.value.grayscale,
      sepia: operations.value.sepia,
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });

  downloadBlob(blob, "image-operations.json");
};

onUnmounted(() => {
  destroyCropper();
  revokeObjectUrl();
});
</script>

<template>
  <div class="image-editor">
    <section class="preview-panel" aria-label="Image cropper">
      <div
        class="cropper-host"
        :style="cropperHostStyle"
      >
        <img
          v-if="objectUrl"
          ref="imageRef"
          :alt="image?.name ?? 'Selected image'"
          :src="objectUrl"
          class="source-image"
        />
      </div>

      <div class="image-meta">
        <strong>{{ image?.name }}</strong>
        <span>
          Crop: {{ cropInfo.width }} x {{ cropInfo.height }} at
          {{ cropInfo.x }}, {{ cropInfo.y }}
        </span>
      </div>

      <div class="editor-actions">
        <VBtn color="primary" variant="elevated" @click="exportImage">
          Export image
        </VBtn>
        <VBtn variant="tonal" @click="exportOperations">
          Export JSON
        </VBtn>
        <VBtn variant="outlined" @click="clearImage">
          Change image
        </VBtn>
      </div>
    </section>

    <section class="controls-panel" aria-label="Image controls">
      <div class="control-section">
        <div class="section-heading">
          <span>Crop</span>
          <small>Drag or resize the frame on the image</small>
        </div>

        <div class="crop-readout">
          <div>
            <span>Position</span>
            <strong>{{ cropInfo.x }}, {{ cropInfo.y }}</strong>
          </div>
          <div>
            <span>Size</span>
            <strong>{{ cropInfo.width }} x {{ cropInfo.height }}</strong>
          </div>
        </div>
      </div>

      <VDivider />

      <div class="control-section">
        <div class="section-heading">
          <span>Tone</span>
          <small>Live preview, exported into the final image</small>
        </div>

        <label class="slider-control">
          <span class="control-label">Brightness</span>
          <VSlider
            v-model="operations.brightness"
            class="control-slider"
            color="primary"
            hide-details
            max="200"
            min="0"
            step="1"
          />
          <span class="control-value">{{ operations.brightness }}%</span>
        </label>

        <label class="slider-control">
          <span class="control-label">Contrast</span>
          <VSlider
            v-model="operations.contrast"
            class="control-slider"
            color="primary"
            hide-details
            max="200"
            min="0"
            step="1"
          />
          <span class="control-value">{{ operations.contrast }}%</span>
        </label>

        <label class="slider-control">
          <span class="control-label">Saturation</span>
          <VSlider
            v-model="operations.saturation"
            class="control-slider"
            color="primary"
            hide-details
            max="200"
            min="0"
            step="1"
          />
          <span class="control-value">{{ operations.saturation }}%</span>
        </label>
      </div>

      <VDivider />

      <div class="control-section">
        <div class="section-heading">
          <span>Filters</span>
          <small>Optional output effects</small>
        </div>

        <label class="switch-control">
          <div>
            <span class="control-label">Greyscale</span>
            <small>Remove color information</small>
          </div>
          <VSwitch
            v-model="operations.grayscale"
            color="primary"
            hide-details
            inset
          />
        </label>

        <label class="switch-control">
          <div>
            <span class="control-label">Sepia</span>
            <small>Warm print-like toning</small>
          </div>
          <VSwitch
            v-model="operations.sepia"
            color="primary"
            hide-details
            inset
          />
        </label>
      </div>

      <VDivider />

      <div class="control-actions">
        <label class="switch-control">
          <div>
            <span class="control-label">View original</span>
            <small>Temporarily ignore tone and filters</small>
          </div>
          <VSwitch v-model="viewOriginal" color="primary" hide-details inset />
        </label>

        <VBtn class="reset-button" variant="tonal" @click="resetOperations">
          Reset edits
        </VBtn>
      </div>
    </section>
  </div>
</template>

<style scoped lang="scss">
.image-editor {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 24px;
  align-items: start;
  width: min(100%, 1180px);
}

.preview-panel,
.controls-panel {
  display: grid;
  gap: 16px;
}

.cropper-host {
  width: min(100%, var(--cropper-max-width));
  aspect-ratio: var(--cropper-aspect-ratio);
  overflow: hidden;
  background-color: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
}

.cropper-host :deep(cropper-canvas) {
  width: 100%;
  height: 100%;
}

.cropper-host :deep(cropper-image) {
  filter: var(--preview-filter);
}

.source-image {
  display: block;
  max-width: 100%;
}

.image-meta {
  display: grid;
  gap: 4px;
  color: #e2e8f0;
  overflow-wrap: anywhere;
}

.image-meta span {
  color: #94a3b8;
}

.editor-actions {
  display: grid;
  gap: 10px;
}

.editor-actions :deep(.v-btn) {
  min-height: 42px;
}

.controls-panel {
  gap: 20px;
  padding: 18px;
  background-color: #f8fafc;
  border: 1px solid #d6dee8;
  border-radius: 8px;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
}

.control-section {
  display: grid;
  gap: 14px;
}

.section-heading {
  display: grid;
  gap: 2px;
  color: #0f172a;
}

.section-heading span {
  font-weight: 700;
}

.section-heading small,
.switch-control small {
  color: #64748b;
  display: block;
  font-size: 0.78rem;
  line-height: 1.35;
}

.crop-readout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.crop-readout div {
  display: grid;
  gap: 2px;
  padding: 10px;
  background-color: #eef2f7;
  border-radius: 8px;
}

.crop-readout span {
  color: #64748b;
  font-size: 0.78rem;
}

.crop-readout strong {
  color: #172033;
  font-size: 0.95rem;
}

.slider-control {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr) 48px;
  gap: 12px;
  align-items: center;
}

.control-label {
  color: #172033;
  display: block;
  font-weight: 600;
}

.control-slider {
  min-width: 0;
}

.control-value {
  color: #475569;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.switch-control {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  min-height: 44px;
}

.switch-control > div {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.control-actions {
  display: grid;
  gap: 12px;
}

.reset-button {
  color: #172033;
  justify-self: stretch;
}

:deep(.v-slider-track__background) {
  opacity: 0.35;
}

:deep(.v-switch .v-label),
:deep(.v-slider .v-label) {
  display: none;
}

@media (max-width: 900px) {
  .image-editor {
    grid-template-columns: 1fr;
  }

  .cropper-host {
    width: 100%;

    :deep(cropper-canvas) {
      height: 100%;
    }
  }
}
</style>
