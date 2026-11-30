<template>
    <!-- 云盘资源发布窗口:草稿由 storeDrive 统一维护 -->
    <Teleport to="body">
        <div v-if="visible" class="fixed inset-0 z-[10000] flex flex-col bg-[#f6f6f8] text-gray-900">
            <header class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-5">
                <div class="flex min-w-0 items-center gap-2">
                    <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" @click="onClose">
                        <span class="text-lg leading-none">×</span>
                    </button>
                    <span class="truncate text-sm font-medium text-gray-800">发布资源</span>
                </div>
                <button type="button" :disabled="!stateDrive.canPublish"
                    class="h-7 rounded-full bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400"
                    @click="onPublish">立即发布</button>
            </header>
            <div class="flex-1 overflow-y-auto">
                <div class="mx-auto max-w-4xl space-y-4 px-4 py-5 sm:px-6">
                    <!-- 资源文件 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                            <span class="min-w-0 truncate text-gray-500">资源文件 · 上传需要分享的云盘文件</span>
                            <span class="shrink-0 text-gray-400">{{ stateDrive.material.length }}/9</span>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <div v-for="(item, index) in stateDrive.material" :key="`${item.uuid}-${index}`"
                                class="relative flex h-20 w-28 flex-col items-center justify-center overflow-hidden rounded-lg border border-gray-200 px-2">
                                <span class="line-clamp-2 text-center text-xs text-gray-600">{{ fileLabel(item) }}</span>
                                <span class="mt-1 text-[10px] text-gray-400">{{ useBytes(item.size ?? 0) }}</span>
                                <div v-if="(item.progress ?? 100) < 100"
                                    class="absolute inset-0 flex items-center justify-center bg-black/40 text-xs text-white">
                                    {{ item.progress ?? 0 }}%
                                </div>
                                <button type="button"
                                    class="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 text-xs text-white"
                                    @click="onRemoveMaterial(index)">×</button>
                            </div>
                            <button v-if="stateDrive.material.length < 9" type="button"
                                :disabled="uploadingMaterial > 0"
                                class="flex h-20 w-28 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 text-gray-400 hover:border-blue-300 hover:text-blue-500 disabled:text-gray-300"
                                @click="onChooseMaterial">
                                <i :style="useIcon('mdi-light:plus', 24)"></i>
                                <span class="mt-1 text-xs">{{ uploadingMaterial > 0 ? '上传中...' : '添加资源' }}</span>
                            </button>
                        </div>
                    </section>
                    <!-- 封面图 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                            <span class="min-w-0 truncate text-gray-500">封面图 · 第 1 张作为封面，拖拽可排序</span>
                            <span class="shrink-0 text-gray-400">{{ stateDrive.gallerys.length }}/9</span>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <div v-for="(item, index) in stateDrive.gallerys" :key="`${item.uuid || item.etag}-${index}`"
                                draggable="true" class="group relative h-20 w-20 cursor-move overflow-hidden rounded-lg border border-gray-200"
                                @dragstart="dragIndex = index" @dragover.prevent @drop.prevent="onDrop(index)">
                                <img v-if="item.etag || item.uuid" :src="useImage(item.etag || item.uuid, 80)" alt="封面图"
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
                                    class="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 text-xs text-white"
                                    @click="onRemoveGallery(index)">×</button>
                            </div>
                            <button v-if="stateDrive.gallerys.length < 9" type="button"
                                :disabled="uploadingGallery > 0"
                                class="flex h-20 w-20 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 text-gray-400 hover:border-blue-300 hover:text-blue-500 disabled:text-gray-300"
                                @click="onChooseGallery">
                                <i :style="useIcon('mdi-light:plus', 24)"></i>
                                <span class="mt-1 text-xs">{{ uploadingGallery > 0 ? '上传中...' : '添加' }}</span>
                            </button>
                        </div>
                    </section>
                    <!-- 标题 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                            <span class="min-w-0 truncate text-gray-500">标题 · 好的标题更容易被搜索到</span>
                            <span class="shrink-0 text-gray-400">{{ stateDrive.title.length }}/64</span>
                        </div>
                        <input v-model="stateDrive.title" type="text" maxlength="64" placeholder="请输入资源标题（最多 64 个字）"
                            class="w-full rounded-lg border border-gray-200 px-3 py-2 text-base font-semibold outline-none focus:border-blue-500" />
                    </section>
                    <!-- 描述 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                            <span class="min-w-0 truncate text-gray-500">描述说明 · 好的描述更容易被搜索到</span>
                            <span class="shrink-0 text-gray-400">{{ stateDrive.description.length }}/144</span>
                        </div>
                        <textarea v-model="stateDrive.description" rows="3" maxlength="144"
                            placeholder="介绍资源内容、版本与适用人群"
                            class="h-24 w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm leading-6 outline-none focus:border-blue-500"></textarea>
                    </section>
                    <!-- 销售价格 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-2 text-xs text-gray-500">销售价格 · 支持 0.01 至 5000</div>
                        <input v-model="stateDrive.amount" type="number" min="0.01" max="5000" step="0.01"
                            placeholder="请输入售价"
                            class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-500" />
                    </section>
                    <!-- 标签话题 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                            <span class="min-w-0 truncate text-gray-500">标签话题 · 添加精准话题，让更多人发现你的资源</span>
                            <span class="shrink-0 text-gray-400">{{ stateDrive.keywords.length }}/7</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 focus-within:border-blue-500">
                            <span v-for="(item, index) in stateDrive.keywords" :key="item.uuid || `${keywordLabel(item)}-${index}`"
                                class="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs text-blue-600">
                                #{{ keywordLabel(item) }}
                                <button type="button" class="text-gray-400 hover:text-rose-500"
                                    @click="onRemoveKeyword(index)">×</button>
                            </span>
                            <input v-model="keywordText" type="text" placeholder="输入标签，回车添加"
                                class="min-w-[120px] flex-1 border-0 py-1 text-xs text-gray-600 outline-none placeholder:text-gray-300"
                                @keydown.enter.prevent="onAddKeyword()" />
                            <button type="button" :disabled="keywordAdding"
                                class="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-600 hover:bg-blue-100 disabled:text-gray-400"
                                @click="onAddKeyword()">{{ keywordAdding ? '校验中' : '添加' }}</button>
                        </div>
                    </section>
                </div>
            </div>
        </div>
        <!-- 本地文件选择:资源文件与封面图分开上传 -->
        <input ref="materialInput" type="file" multiple class="hidden" @change="onMaterialChange" />
        <input ref="galleryInput" type="file" accept="image/*" multiple class="hidden" @change="onGalleryChange" />
    </Teleport>
</template>
<script setup>
// 云盘资源发布窗口:草稿由 storeDrive 统一维护,上传后写入对象数组
const visible = defineModel('visible');
const emit = defineEmits(['published']);
const stateDrive = storeDrive();
const state = reactive({
    keywordText: '',
    keywordAdding: false,
    dragIndex: -1,
    uploadingMaterial: 0,
    uploadingGallery: 0,
}), { keywordText, keywordAdding, dragIndex, uploadingMaterial, uploadingGallery } = toRefs(state);
const materialInput = ref(null);
const galleryInput = ref(null);
// 文件展示文案:兼容本地上传与历史草稿
const fileLabel = (item) => item?.name ?? item?.title ?? item?.uuid ?? '资源文件';
// 标签展示:兼容字符串与对象
const keywordLabel = (item) => typeof item === 'string' ? item : (item?.name ?? item?.uuid ?? '');
// 标签是否已存在
const isKeywordExists = (value) => stateDrive.keywords.some((item) => keywordLabel(item) === value);
// 添加标签:先调用 keywords/info 校验,status=1 才写入草稿
const onAddKeyword = async () => {
    if (keywordAdding.value) {
        return;
    }
    const value = String(keywordText.value ?? '').trim().replace(/^#/, '');
    if (!value) {
        return;
    }
    if (stateDrive.keywords.length >= 7) {
        useMessage().warning('最多添加 7 个标签');
        return;
    }
    if (isKeywordExists(value)) {
        useMessage().info('标签已存在');
        keywordText.value = '';
        return;
    }
    keywordAdding.value = true;
    try {
        const result = await apiFetch('keywords/info', { name: value });
        const payload = result?.keyword ?? result?.data ?? result ?? {};
        // 兼容 {status:1,keyword:{...}} 与直接返回标签对象两种结构
        const info = payload?.status === undefined && result?.status !== undefined
            ? { ...payload, status: result.status }
            : payload;
        if (Number(info.status) !== 1) {
            useMessage().warning('标签不合规，无法添加');
            return;
        }
        const name = String(info.name ?? value).trim();
        if (isKeywordExists(name)) {
            useMessage().info('标签已存在');
            keywordText.value = '';
            return;
        }
        stateDrive.keywords.push({
            uuid: info.uuid ?? '',
            name,
            status: Number(info.status),
        });
        keywordText.value = '';
    } catch (err) {
        useMessage().error(err?.message ?? '标签校验失败');
    } finally {
        keywordAdding.value = false;
    }
};
// 删除标签
const onRemoveKeyword = (index) => {
    stateDrive.keywords.splice(index, 1);
};
// 打开本地资源文件选择
const onChooseMaterial = () => {
    if (stateDrive.material.length >= 9) {
        useMessage().warning('最多上传 9 个资源文件');
        return;
    }
    materialInput.value?.click();
};
// 选择资源文件后逐个上传
const onMaterialChange = async (event) => {
    const remaining = Math.max(0, 9 - stateDrive.material.length - uploadingMaterial.value);
    const files = Array.from(event.target.files ?? []).slice(0, remaining);
    event.target.value = '';
    if (!files.length) {
        return;
    }
    uploadingMaterial.value += files.length;
    for (const file of files) {
        const entry = {
            uuid: '',
            etag: '',
            name: file.name,
            title: file.name,
            size: file.size,
            mime: file.type || 'drive',
            progress: 0,
        };
        stateDrive.material.push(entry);
        try {
            await uploadFile(file, 'drive', entry);
        } catch (err) {
            const index = stateDrive.material.indexOf(entry);
            if (index >= 0) {
                stateDrive.material.splice(index, 1);
            }
            useMessage().error(err?.message ?? '资源上传失败');
        } finally {
            uploadingMaterial.value -= 1;
        }
    }
};
// 删除资源文件
const onRemoveMaterial = (index) => {
    stateDrive.material.splice(index, 1);
};
// 打开本地封面图选择
const onChooseGallery = () => {
    if (stateDrive.gallerys.length >= 9) {
        useMessage().warning('最多上传 9 张封面图');
        return;
    }
    galleryInput.value?.click();
};
// 选择封面图后逐个上传
const onGalleryChange = async (event) => {
    const remaining = Math.max(0, 9 - stateDrive.gallerys.length - uploadingGallery.value);
    const files = Array.from(event.target.files ?? []).slice(0, remaining);
    event.target.value = '';
    if (!files.length) {
        return;
    }
    uploadingGallery.value += files.length;
    for (const file of files) {
        const entry = {
            uuid: '',
            etag: '',
            name: file.name,
            title: file.name,
            size: file.size,
            mime: file.type || 'image',
            progress: 0,
        };
        stateDrive.gallerys.push(entry);
        try {
            await uploadFile(file, 'image', entry);
        } catch (err) {
            const index = stateDrive.gallerys.indexOf(entry);
            if (index >= 0) {
                stateDrive.gallerys.splice(index, 1);
            }
            useMessage().error(err?.message ?? '封面上传失败');
        } finally {
            uploadingGallery.value -= 1;
        }
    }
};
// 删除封面图
const onRemoveGallery = (index) => {
    stateDrive.gallerys.splice(index, 1);
};
// 封面图拖拽排序:第 1 张作为封面
const onDrop = (index) => {
    if (dragIndex.value < 0 || dragIndex.value >= stateDrive.gallerys.length || dragIndex.value === index) {
        return;
    }
    const [item] = stateDrive.gallerys.splice(dragIndex.value, 1);
    stateDrive.gallerys.splice(index, 0, item);
    dragIndex.value = -1;
};
// 上传单个文件:申请上传地址后以 FormData 直传,并回填 uuid
const uploadFile = async (file, type, entry) => {
    const result = await apiFetch('material/create', { type, size: file.size });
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
            entry.uuid = uploaded?.uuid ?? entry.uuid;
            entry.etag = uploaded?.etag ?? uploaded?.key ?? entry.etag;
            entry.progress = 100;
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
            } else {
                reject(new Error(uploaded?.error?.message ?? '上传失败'));
            }
        };
        xhr.onerror = () => reject(new Error('上传失败'));
        xhr.send(formData);
    });
    if (!entry.uuid) {
        throw new Error('上传结果缺少素材标识');
    }
};
// 关闭窗口
const onClose = () => {
    visible.value = false;
};
// 发布资源:storeDrive 负责提交与重置草稿
const onPublish = async () => {
    try {
        await stateDrive.publish();
        useMessage().success('资源发布成功');
        emit('published');
        visible.value = false;
    } catch (err) {
        useMessage().error(err?.message ?? '资源发布失败');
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
