<script setup lang="ts">
import Header from "./components/Header.vue";
import ImageContainer from "./components/image/ImageContainer.vue";
</script>

<template>
  <VApp>
    <Header />
    <VMain>
      <VContainer fluid>
        <ImageContainer />
      </VContainer>
    </VMain>
  </VApp>
</template>

<style scoped></style>
