<template>
    <!-- 贴文发布窗口:正文与配图草稿由 storeFeed 维护 -->
    <Teleport to="body">
        <div v-if="visible" class="fixed inset-0 z-[10000] flex flex-col bg-[#f6f6f8] text-gray-900">
            <header class="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-5">
                <div class="flex items-center gap-3">
                    <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" @click="onClose">
                        <span class="text-lg leading-none">×</span>
                    </button>
                    <span class="text-sm font-medium text-gray-800">发布贴文</span>
                </div>
                <button type="button" :disabled="!stateFeed.canPublish"
                    class="rounded-full bg-blue-600 px-6 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400"
                    @click="onPublish">立即发布</button>
            </header>
            <div class="flex-1 overflow-y-auto">
                <div class="mx-auto max-w-2xl px-4 py-4 sm:px-6">
                    <!-- 轻量发布框:正文 + 图片,类似推特/微博 -->
                    <section class="rounded-2xl bg-white p-4 shadow-sm">
                        <textarea v-model="stateFeed.content" maxlength="280" rows="5"
                            placeholder="分享此刻的想法，让更多人看见"
                            class="w-full resize-none bg-transparent text-base leading-7 text-gray-700 placeholder:text-gray-300 outline-none"></textarea>
                        <div class="mt-2 flex items-center justify-between text-xs text-gray-400">
                            <span>最多 9 张图片</span>
                            <span>{{ stateFeed.content.length }}/280</span>
                        </div>
                        <div class="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                            <div v-for="(item, index) in stateFeed.material" :key="`${item.uuid}-${index}`" draggable="true"
                                class="group relative h-20 w-20 cursor-move overflow-hidden rounded-lg border border-gray-200"
                                @dragstart="dragIndex = index" @dragover.prevent @drop.prevent="onDrop(index)">
                                <img v-if="item.etag" :src="useImage(item.etag, 80)" :alt="item.etag"
                                    class="h-full w-full object-cover" />
                                <div v-else class="flex h-full w-full items-center justify-center bg-gray-100 text-xs text-gray-400">
                                    上传中
                                </div>
                                <div v-if="(item.progress ?? 100) < 100"
                                    class="absolute inset-0 flex items-center justify-center bg-black/40 text-xs text-white">
                                    {{ item.progress ?? 0 }}%
                                </div>
                                <span v-if="index === 0"
                                    class="absolute left-0 top-0 bg-black/60 px-1.5 py-0.5 text-[10px] text-white">封面</span>
                                <button type="button"
                                    class="absolute right-1 top-1 h-5 w-5 rounded-full bg-black/50 text-xs text-white"
                                    @click="onRemoveMaterial(index)">×</button>
                            </div>
                            <button v-if="stateFeed.material.length < 9" type="button"
                                :disabled="uploadingCount > 0"
                                class="flex h-20 w-20 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 text-gray-400 hover:border-blue-300 hover:text-blue-500 disabled:text-gray-300"
                                @click="onChooseFiles">
                                <i :style="useIcon('mdi-light:plus', 24)"></i>
                                <span class="mt-1 text-xs">{{ uploadingCount > 0 ? '上传中...' : '添加' }}</span>
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        </div>
        <!-- 本地图片选择:选择后直接上传 -->
        <input ref="fileInput" type="file" accept="image/*" multiple class="hidden" @change="onFileChange" />
    </Teleport>
</template>
<script setup>
// 贴文发布窗口:正文与配图草稿由 storeFeed 统一维护
const visible = defineModel('visible');
const emit = defineEmits(['published']);
const stateFeed = storeFeed();
const fileInput = ref(null);
const dragIndex = ref(-1);
const uploadingCount = ref(0);
// 打开本地图片选择
const onChooseFiles = () => {
    const remaining = 9 - stateFeed.material.length - uploadingCount.value;
    if (remaining <= 0) {
        useMessage().warning('最多选择 9 张图片');
        return;
    }
    fileInput.value?.click();
};
// 选择本地图片后直接上传
const onFileChange = (event) => {
    const remaining = 9 - stateFeed.material.length - uploadingCount.value;
    const files = Array.from(event.target.files ?? []).slice(0, remaining);
    event.target.value = '';
    files.forEach((file) => uploadFile(file));
};
// 上传单张图片:先申请上传地址,再以 FormData 上传文件
const uploadFile = async (file) => {
    if (stateFeed.material.length >= 9) {
        return;
    }
    const entry = { uuid: '', type: 'image', etag: '', size: file.size, name: file.name, progress: 0 };
    stateFeed.material.push(entry);
    uploadingCount.value += 1;
    try {
        const result = await apiFetch('material/create', { type: 'image', size: file.size });
        if (!result?.url) {
            throw new Error('上传地址获取失败');
        }
        entry.uuid = result.uuid ?? '';
        entry.etag = result.etag ?? result.key ?? '';
        await new Promise((resolve, reject) => {
            const formData = new FormData();
            formData.append('file', file, file.name);
            const xhr = new XMLHttpRequest();
            xhr.open('POST', result.url, true);
            xhr.upload.onprogress = (progressEvent) => {
                if (progressEvent.lengthComputable) {
                    entry.progress = Math.round(progressEvent.loaded / progressEvent.total * 100);
                }
            };
            xhr.onload = () => {
                let body = {};
                try {
                    body = JSON.parse(xhr.responseText);
                } catch {
                    // 上传接口可能只返回状态,没有 JSON
                }
                const uploaded = body.result ?? body;
                entry.uuid = uploaded.uuid ?? entry.uuid;
                entry.etag = uploaded.etag ?? uploaded.key ?? entry.etag;
                entry.progress = 100;
                if (xhr.status >= 200 && xhr.status < 300) {
                    resolve();
                } else {
                    reject(new Error('上传失败'));
                }
            };
            xhr.onerror = () => reject(new Error('上传失败'));
            xhr.send(formData);
        });
    } catch (err) {
        const index = stateFeed.material.indexOf(entry);
        if (index >= 0) {
            stateFeed.material.splice(index, 1);
        }
        useMessage().error(err?.message ?? '图片上传失败');
    } finally {
        uploadingCount.value -= 1;
    }
};
// 删除配图
const onRemoveMaterial = (index) => {
    stateFeed.material.splice(index, 1);
};
// 拖拽排序
const onDrop = (index) => {
    if (dragIndex.value < 0 || dragIndex.value === index) {
        return;
    }
    const [item] = stateFeed.material.splice(dragIndex.value, 1);
    stateFeed.material.splice(index, 0, item);
    dragIndex.value = -1;
};
// 关闭窗口
const onClose = () => {
    visible.value = false;
};
// 发布贴文
const onPublish = async () => {
    if (await stateFeed.publish()) {
        emit('published');
        visible.value = false;
    }
};
// 打开时锁定页面滚动
watch(visible, (value) => {
    document.body.style.overflow = value ? 'hidden' : '';
});
onUnmounted(() => {
    document.body.style.overflow = '';
});
</script>
