<template>
    <!-- 视频发布窗口:草稿由 storeVideo 统一维护 -->
    <Teleport to="body">
        <div v-if="visible" class="fixed inset-0 z-[10000] flex flex-col bg-[#f6f6f8] text-gray-900">
            <header class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-5">
                <div class="flex min-w-0 items-center gap-2">
                    <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" @click="onClose">
                        <span class="text-lg leading-none">×</span>
                    </button>
                    <span class="truncate text-sm font-medium text-gray-800">发布视频</span>
                </div>
                <button type="button" :disabled="!stateVideo.canPublish"
                    class="h-7 shrink-0 rounded-full bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400"
                    @click="onPublish">发布视频</button>
            </header>
            <div class="flex-1 overflow-y-auto">
                <div class="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
                    <!-- 视频文件:上传成功后才写入草稿 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-3 flex items-center justify-between gap-2 text-xs">
                            <span class="min-w-0 truncate text-gray-500">视频文件 · 支持常见视频格式，上传完成后可填写信息</span>
                            <span class="shrink-0 text-gray-400">{{ videoSizeText }}</span>
                        </div>
                        <div v-if="stateVideo.material"
                            class="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2">
                            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-500">
                                <i :style="useIcon('mdi:video', 18)"></i>
                            </span>
                            <div class="min-w-0 flex-1">
                                <div class="truncate text-sm text-gray-700">{{ videoLabel }}</div>
                                <div class="mt-1 text-xs text-gray-400">
                                    {{ stateVideo.material.mime || 'video' }} · {{ stateVideo.material.progress ?? 0 }}%
                                </div>
                            </div>
                            <button type="button"
                                class="shrink-0 rounded-full p-1 text-gray-400 hover:bg-red-50 hover:text-rose-500"
                                title="移除视频" aria-label="移除视频" @click="onRemoveVideo">×</button>
                        </div>
                        <button v-else type="button" :disabled="uploadingVideo"
                            class="flex h-32 w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 text-gray-400 hover:border-blue-300 hover:text-blue-500 disabled:text-gray-300"
                            @click="onChooseVideo">
                            <i :style="useIcon('mdi:upload', 28)"></i>
                            <span class="mt-2 text-sm">{{ uploadingVideo ? '视频上传中...' : '点击选择视频文件' }}</span>
                        </button>
                    </section>
                    <!-- 封面图:第一张作为列表与详情页封面 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-3 flex items-center justify-between gap-2 text-xs">
                            <span class="min-w-0 truncate text-gray-500">封面图 · 建议 16:9 竖版或横版清晰图片</span>
                            <span class="shrink-0 text-gray-400">{{ stateVideo.poster ? '已设置' : '未设置' }}</span>
                        </div>
                        <div v-if="stateVideo.poster" class="relative w-40 overflow-hidden rounded-lg border border-gray-200">
                            <img :src="useImage(stateVideo.poster, 300)" alt="视频封面" class="aspect-video w-full object-cover" />
                            <button type="button"
                                class="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/50 text-xs text-white"
                                @click="onRemovePoster">×</button>
                        </div>
                        <button v-else type="button" :disabled="uploadingPoster"
                            class="flex h-24 w-40 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 text-gray-400 hover:border-blue-300 hover:text-blue-500 disabled:text-gray-300"
                            @click="onChoosePoster">
                            <i :style="useIcon('mdi:image-plus', 24)"></i>
                            <span class="mt-1 text-xs">{{ uploadingPoster ? '封面上传中...' : '添加封面' }}</span>
                        </button>
                    </section>
                    <!-- 标题与描述 -->
                    <section class="space-y-4 rounded-xl bg-white p-4 shadow-sm">
                        <div>
                            <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                                <span class="text-gray-500">标题 · 至少 2 个字符</span>
                                <span class="text-gray-400">{{ stateVideo.title.length }}/60</span>
                            </div>
                            <input v-model="stateVideo.title" type="text" maxlength="60" placeholder="输入视频标题"
                                class="w-full rounded-lg border border-gray-200 px-3 py-2 text-base font-semibold outline-none focus:border-blue-500" />
                        </div>
                        <div>
                            <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                                <span class="text-gray-500">描述 · 选填</span>
                                <span class="text-gray-400">{{ stateVideo.description.length }}/500</span>
                            </div>
                            <textarea v-model="stateVideo.description" rows="4" maxlength="500"
                                placeholder="介绍视频内容、亮点与观看须知"
                                class="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm leading-6 outline-none focus:border-blue-500"></textarea>
                        </div>
                    </section>
                    <!-- 标签 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                            <span class="text-gray-500">标签话题 · 最多 7 个，便于观众发现</span>
                            <span class="text-gray-400">{{ stateVideo.keywords.length }}/7</span>
                        </div>
                        <div
                            class="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 focus-within:border-blue-500">
                            <span v-for="(item, index) in stateVideo.keywords"
                                :key="item.uuid || `${keywordLabel(item)}-${index}`"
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
        <!-- 本地文件选择:视频与封面分开上传 -->
        <input ref="videoInput" type="file" accept="video/*" class="hidden" @change="onVideoChange" />
        <input ref="posterInput" type="file" accept="image/*" class="hidden" @change="onPosterChange" />
    </Teleport>
</template>
<script setup>
// 视频发布窗口:草稿由 storeVideo 统一维护,上传成功后才写入素材标识
// 运行中的 dev server 未扫描到新 store 文件时显式导入兜底,重启后可移除
const visible = defineModel('visible');
const emit = defineEmits(['published']);
const stateVideo = storeVideo();
const videoInput = ref(null);
const posterInput = ref(null);
const keywordText = ref('');
const keywordAdding = ref(false);
const uploadingVideo = ref(false);
const uploadingPoster = ref(false);
// 已上传视频展示文案
const videoLabel = computed(() => stateVideo.material?.name ?? stateVideo.material?.title ?? '视频文件');
// 已上传视频大小
const videoSizeText = computed(() => stateVideo.material?.size ? useBytes(stateVideo.material.size) : '未选择');
// 标签展示:兼容字符串与对象
const keywordLabel = (item) => typeof item === 'string' ? item : (item?.name ?? item?.uuid ?? '');
// 标签是否已存在
const isKeywordExists = (value) => stateVideo.keywords.some((item) => keywordLabel(item) === value);
// 新增标签:先调用 keywords/info 校验,status=1 才写入草稿
const onAddKeyword = async () => {
    if (keywordAdding.value) {
        return;
    }
    const value = String(keywordText.value ?? '').trim().replace(/^#/, '');
    if (!value) {
        return;
    }
    if (stateVideo.keywords.length >= 7) {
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
        stateVideo.keywords.push({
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
    stateVideo.keywords.splice(index, 1);
};
// 选择视频文件
const onChooseVideo = () => {
    videoInput.value?.click();
};
// 选择封面图
const onChoosePoster = () => {
    posterInput.value?.click();
};
// 上传视频:申请上传地址后以 FormData 直传,并回填 uuid
const onVideoChange = async (event) => {
    const file = Array.from(event.target.files ?? [])[0];
    event.target.value = '';
    if (!file) {
        return;
    }
    if (!String(file.type ?? '').startsWith('video/')) {
        useMessage().warning('请选择视频文件');
        return;
    }
    uploadingVideo.value = true;
    const entry = {
        uuid: '',
        etag: '',
        name: file.name,
        title: file.name,
        size: file.size,
        mime: file.type || 'video',
        progress: 0,
    };
    stateVideo.material = entry;
    try {
        await uploadFile(file, 'video', entry);
        stateVideo.uuid = entry.uuid;
        useMessage().success('视频上传成功');
    } catch (err) {
        stateVideo.material = null;
        stateVideo.uuid = '';
        useMessage().error(err?.message ?? '视频上传失败');
    } finally {
        uploadingVideo.value = false;
    }
};
// 上传封面图:成功后将 etag 写入草稿 poster
const onPosterChange = async (event) => {
    const file = Array.from(event.target.files ?? [])[0];
    event.target.value = '';
    if (!file) {
        return;
    }
    if (!String(file.type ?? '').startsWith('image/')) {
        useMessage().warning('请选择图片文件');
        return;
    }
    uploadingPoster.value = true;
    const entry = { uuid: '', etag: '', progress: 0 };
    try {
        await uploadFile(file, 'image', entry);
        stateVideo.poster = entry.etag;
        useMessage().success('封面上传成功');
    } catch (err) {
        useMessage().error(err?.message ?? '封面上传失败');
    } finally {
        uploadingPoster.value = false;
    }
};
// 上传单个文件:成功后回填素材 uuid 与 etag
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
// 移除视频素材
const onRemoveVideo = () => {
    stateVideo.material = null;
    stateVideo.uuid = '';
};
// 移除封面图
const onRemovePoster = () => {
    stateVideo.poster = '';
};
// 关闭窗口
const onClose = () => {
    visible.value = false;
};
// 发布视频:storeVideo 负责提交与重置草稿
const onPublish = async () => {
    try {
        await stateVideo.publish();
        useMessage().success('视频发布成功');
        emit('published');
        visible.value = false;
    } catch (err) {
        useMessage().error(err?.message ?? '视频发布失败');
    }
};
// 打开窗口时锁定页面滚动
watch(visible, (value) => {
    document.body.style.overflow = value ? 'hidden' : '';
});
onUnmounted(() => {
    document.body.style.overflow = '';
});
</script>
