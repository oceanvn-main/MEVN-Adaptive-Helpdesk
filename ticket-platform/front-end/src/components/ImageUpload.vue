<!--
  ImageUpload.vue — Drag-and-drop image upload component
  
  Role: Provides a drop zone for uploading images to tickets/answers.
        Supports drag-and-drop, click-to-browse, preview thumbnails,
        and client-side file size validation (max 5MB).
  
  Used by: TicketForm.vue (attach images to tickets)
  
  Props:
    - modelValue (Array) : v-model — array of uploaded image URLs
  
  Emits:
    - update:modelValue  : When images are added/removed (v-model pattern)
    - preview(url)       : When user clicks a thumbnail to preview
-->
<template>
    <div class="image-upload-wrapper">
        <!-- Drop zone -->
        <div
            class="drop-zone"
            :class="{ 'drag-over': isDragging }"
            @dragover.prevent="isDragging = true"
            @dragleave="isDragging = false"
            @drop.prevent="handleDrop"
            @click="$refs.fileInput.click()"
        >
            <i class="cloud upload icon"></i>
            <span v-if="!uploading">Drop images here or click to browse</span>
            <span v-else>Uploading...</span>
            <input
                ref="fileInput"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                multiple
                style="display: none;"
                @change="handleFileSelect"
            />
        </div>

        <!-- Preview thumbnails -->
        <div class="preview-list" v-if="images.length > 0">
            <div class="preview-item" v-for="(img, index) in images" :key="index">
                <img :src="getFullUrl(img)" alt="Preview" @click="$emit('preview', img)" />
                <button class="remove-btn" @click="removeImage(index)" title="Remove image">
                    <i class="times icon"></i>
                </button>
            </div>
        </div>

        <!-- Error message -->
        <div class="upload-error" v-if="error">
            <i class="exclamation triangle icon"></i> {{ error }}
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';

export default {
    name: 'ImageUpload',
    props: {
        modelValue: { type: Array, default: () => [] }   // v-model — array of image URLs
    },
    emits: ['update:modelValue', 'preview'],
    data() {
        return {
            isDragging: false,
            uploading: false,
            error: ''
        };
    },
    computed: {
        images() {
            return this.modelValue || [];
        }
    },
    methods: {
        getFullUrl(url) {
            // If URL starts with /uploads, prepend server base
            if (url.startsWith('/uploads')) {
                return 'http://localhost:5000' + url;
            }
            return url;
        },

        async handleDrop(event) {
            this.isDragging = false;
            const files = event.dataTransfer.files;
            await this.uploadFiles(files);
        },

        async handleFileSelect(event) {
            const files = event.target.files;
            await this.uploadFiles(files);
            event.target.value = '';  // reset so same file can be selected again
        },

        async uploadFiles(files) {
            this.error = '';
            this.uploading = true;

            for (const file of files) {
                // Validate on client side too
                if (file.size > 5 * 1024 * 1024) {
                    this.error = `${file.name} is too large (max 5MB)`;
                    continue;
                }

                try {
                    const result = await api.uploadImage(file);
                    if (result && result.url) {
                        const updated = [...this.images, result.url];
                        this.$emit('update:modelValue', updated);
                    }
                } catch (err) {
                    this.error = `Failed to upload ${file.name}`;
                }
            }

            this.uploading = false;
        },

        removeImage(index) {
            const updated = this.images.filter((_, i) => i !== index);
            this.$emit('update:modelValue', updated);
        }
    }
};
</script>

<style scoped>
.image-upload-wrapper {
    margin-top: 4px;
}
.drop-zone {
    border: 2px dashed #ccc;
    border-radius: 6px;
    padding: 20px;
    text-align: center;
    cursor: pointer;
    color: #888;
    transition: all 0.2s;
}
.drop-zone:hover {
    border-color: #4a90d9;
    color: #4a90d9;
}
.drop-zone.drag-over {
    border-color: #2185d0;
    background: #f0f7ff;
    color: #2185d0;
}
.drop-zone i {
    font-size: 1.5em;
    margin-right: 6px;
}
.preview-list {
    display: flex;
    gap: 8px;
    margin-top: 10px;
    flex-wrap: wrap;
}
.preview-item {
    position: relative;
    width: 80px;
    height: 80px;
    border-radius: 4px;
    overflow: hidden;
    border: 1px solid #ddd;
}
.preview-item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    cursor: pointer;
}
.remove-btn {
    position: absolute;
    top: 2px;
    right: 2px;
    background: rgba(0,0,0,0.6);
    color: white;
    border: none;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 0.7em;
    padding: 0;
}
.remove-btn:hover {
    background: rgba(220,0,0,0.8);
}
.upload-error {
    margin-top: 6px;
    color: #db2828;
    font-size: 0.9em;
}
</style>
