<script setup lang="ts">
import ExtensionComponent from './components/ExtensionComponent.vue'
import ImagePicker from "./components/ImagePicker.vue";
import { Ref, ref } from "vue";
import { loadValue, saveValue } from "./utils/storage";

const DEFAULT_PICTURE = "./mountain_bg.jpg";

const selectedPicture: Ref<string> = ref(DEFAULT_PICTURE);

const handleSelectedImage = (picture: string) => {
  selectedPicture.value = picture;
  saveValue("sync", "selectedPicture", picture);
};

loadValue<string>("sync", "selectedPicture").then((picture) => {
  if (picture) {
    selectedPicture.value = picture;
  }
});
</script>

<template>
  <div class="absolute top-0 left-0 w-full h-full bg-cover bg-center" :style="{ backgroundImage: `url(${selectedPicture})` }">
    <div class="ml-14 mt-14 w-60 h-60 absolute">
        <image-picker @selectedPicture="handleSelectedImage" />
    </div>
    <extension-component/>
  </div>
</template>

<style>
html, body {
  background: black;
  margin: 0;
  padding: 0;
}
</style>
