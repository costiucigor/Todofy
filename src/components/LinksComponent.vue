<script setup lang="ts">
import { ref, onMounted } from "vue";
import { onClickOutside } from "@vueuse/core";

interface Link {
  name: string;
  url: string;
}

const links = ref<Link[]>([]);
const showDropDown = ref(false);
const showAddLinkForm = ref(false);
const showEditLinkForm = ref(-1);
const editName = ref("");
const editUrl = ref("");
const newLinkName = ref("");
const newLinkUrl = ref("");
const dropdown = ref<HTMLElement | null>(null);

onClickOutside(dropdown, () => {
  showDropDown.value = false;
});

// Without a scheme "google.com" resolves relative to chrome-extension://<id>/
const normalizeUrl = (url: string) => {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

// Load links from local storage on component mount
onMounted(() => {
  loadLinksFromStorage();
});

const deleteLink = (index: number) => {
  links.value.splice(index, 1);
  saveLinksToStorage();
};

const updateLink = (index: number) => {
  const linkToUpdate = links.value[index];
  linkToUpdate.name = editName.value.trim();
  linkToUpdate.url = normalizeUrl(editUrl.value);
  saveLinksToStorage();
};

const onFormSubmit = () => {
  if (!newLinkName.value.trim() || !newLinkUrl.value.trim()) {
    return;
  }

  links.value.push({
    name: newLinkName.value.trim(),
    url: normalizeUrl(newLinkUrl.value),
  });
  saveLinksToStorage();

  newLinkName.value = "";
  newLinkUrl.value = "";
  showAddLinkForm.value = false;
};

const onEditFormSubmit = (index: number) => {
  if (!editName.value.trim() || !editUrl.value.trim()) {
    return;
  }

  updateLink(index);
  showEditLinkForm.value = -1;
};

const editLink = (index: number) => {
  const link = links.value[index];
  editName.value = link.name;
  editUrl.value = link.url;
  showEditLinkForm.value = index;
};

const saveLinksToStorage = () => {
  const serializedLinks = JSON.stringify(links.value);
  localStorage.setItem("links", serializedLinks);
};

const loadLinksFromStorage = () => {
  const serializedLinks = localStorage.getItem("links");
  if (serializedLinks) {
    links.value = JSON.parse(serializedLinks);
  }
};
</script>

<template>
  <div class="relative">
    <div ref="dropdown" class="relative ml-4">
      <button
          type="button"
          @click="showDropDown = !showDropDown"
          :class="{'text-black border-black': showDropDown, 'text-white': !showDropDown}"
          class="px-2 py-1 rounded border"
      >
        Links
      </button>
      <ul v-if="showDropDown" tabindex="0" @click="showDropDown = false" class="absolute z-10 bg-white py-2 mt-2 w-64 rounded-lg shadow-lg" style="right: 0;">
        <li v-for="(link, index) in links" :key="index" class="px-4 py-2">
          <a :href="link.url" rel="noopener noreferrer" class="text-blue-500">{{ link.name }}</a>
          <button @click.stop="editLink(index)" class="ml-2 text-gray-500 hover:text-gray-700">Edit</button>
          <button @click.stop="deleteLink(index)" class="ml-2 text-gray-500 hover:text-gray-700">Delete</button>
        </li>
        <li class="border-t border-gray-200 px-4 py-2">
          <button
              type="button"
              @click.stop="showAddLinkForm = !showAddLinkForm"
              class="text-gray-500 hover:text-gray-700"
          >
            + New Link
          </button>
        </li>
      </ul>
    </div>

    <div class="relative">
      <form
          v-if="showAddLinkForm || showEditLinkForm >= 0"
          @submit.prevent="showEditLinkForm >= 0 ? onEditFormSubmit(showEditLinkForm) : onFormSubmit()"
          class="absolute top-0 right-0 mt-2 mr-2 w-64 bg-white rounded-lg p-4 shadow-lg z-10"
      >
        <div class="mb-4">
          <div v-if="showEditLinkForm >= 0 || showAddLinkForm" class="mb-4">
            <template v-if="showEditLinkForm >= 0">
              <label class="block text-gray-700 font-bold mb-2" for="edit-link-name">Name:</label>
              <input
                  class="appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  id="edit-link-name"
                  v-model="editName"
                  type="text"
                  required
                  @click.stop
              />
              <label class="block text-gray-700 font-bold mb-2" for="edit-link-url">URL:</label>
              <input
                  class="appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  id="edit-link-url"
                  v-model="editUrl"
                  type="text"
                  required
                  @click.stop
              />
            </template>
            <template v-else>
              <label class="block text-gray-700 font-bold mb-2" for="new-link-name">Name:</label>
              <input
                  class="appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  id="new-link-name"
                  v-model="newLinkName"
                  type="text"
                  required
                  @click.stop
              />
              <label class="block text-gray-700 font-bold mb-2" for="new-link-url">URL:</label>
              <input
                  class="appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  id="new-link-url"
                  v-model="newLinkUrl"
                  type="text"
                  required
                  @click.stop
              />
            </template>
          </div>
          <button
              type="submit"
              class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          >
            {{ showEditLinkForm >= 0 ? "Update" : "Add" }}
          </button>
          <button
              type="button"
              @click="showAddLinkForm = false; showEditLinkForm = -1; editName = ''; editUrl = ''"
              class="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline ml-2"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

