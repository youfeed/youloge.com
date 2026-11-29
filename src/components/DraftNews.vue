<template>
    <!-- 文章发布窗口:标题、正文编辑器与发布设置 -->
    <Teleport to="body">
        <div v-if="visible" class="fixed inset-0 z-[10000] flex flex-col bg-white text-gray-900">
            <header class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-5">
                <div class="flex min-w-0 items-center gap-2">
                    <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" @click="onClose">
                        <span class="text-lg leading-none">×</span>
                    </button>
                    <span class="truncate text-sm font-medium text-gray-800">发布文章</span>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                    <!-- 保存草稿 + 历史版本下拉 -->
                    <div class="relative flex h-7 items-stretch" v-outside="() => snapshotOpen = false">
                        <button type="button"
                            class="h-7 rounded-l-full bg-gray-100 px-3 text-xs text-gray-700 hover:bg-gray-200"
                            @click="onSaveDraft">保存草稿</button>
                        <button type="button"
                            class="flex h-7 w-7 items-center justify-center rounded-r-full border-l border-gray-200 bg-gray-100 px-0 text-gray-600 hover:bg-gray-200"
                            title="历史草稿" @click="snapshotOpen = !snapshotOpen">
                            <i :style="useIcon(snapshotOpen ? 'mdi:chevron-up' : 'mdi:chevron-down', 14)"></i>
                        </button>
                        <div v-if="snapshotOpen"
                            class="absolute right-0 top-full z-20 mt-2 w-72 rounded-lg border border-gray-200 bg-white p-2 shadow-lg">
                            <div v-if="!stateNews.snapshot.length" class="px-2 py-3 text-center text-xs text-gray-400">
                                暂无历史草稿
                            </div>
                            <div v-else class="max-h-64 space-y-1 overflow-y-auto">
                                <div v-for="item in stateNews.snapshot" :key="item.etag"
                                    class="flex items-center gap-2 rounded-md px-2 py-2 hover:bg-gray-50">
                                    <span class="min-w-0 flex-1 truncate text-xs text-gray-600" :title="item.etag">
                                        {{ snapshotLabel(item) }}
                                    </span>
                                    <button type="button" class="shrink-0 rounded p-1 text-blue-600 hover:bg-blue-50"
                                        title="导入该草稿" @click="onImportSnapshot(item.etag)">
                                        <i :style="useIcon('mdi:download', 16)"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <button type="button" :disabled="!stateNews.canPublish"
                        class="h-7 rounded-full bg-blue-600 px-3.5 text-xs font-medium text-white hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400"
                        @click="onPublish">提交审核</button>
                </div>
            </header>
            <div class="flex-1 overflow-y-auto">
                <div class="mx-auto max-w-4xl space-y-4 px-4 py-5 sm:px-6">
                    <input v-model="stateNews.title" type="text" maxlength="64" placeholder="请输入标题（最多 64 个字）"
                        class="w-full rounded-lg border border-gray-200 px-3 py-2 text-lg font-semibold outline-none focus:border-blue-500" />
                    <!-- 复用本地 TinyMCE 编辑器,正文变化实时写入草稿 -->
                    <YouEditor v-model="stateNews.content" @autosave="onAutosave" />
                    <section class="space-y-3 rounded-xl border border-gray-200 p-4">
                        <div class="text-sm font-medium text-gray-800">发布设置</div>
                        <!-- 上排:左侧封面占位图,右侧多行描述 -->
                        <div class="flex flex-col gap-3 sm:flex-row">
                            <div class="w-24 shrink-0">
                                <button type="button"
                                    class="flex h-24 w-24 items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-gray-50 text-gray-400 hover:border-blue-400 hover:text-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                                    title="选择封面" :disabled="uploading" @click="onChoosePoster">
                                    <img v-if="stateNews.poster" :src="useImage(stateNews.poster, 80)" alt="封面"
                                        class="h-full w-full object-cover" />
                                    <span v-else class="flex flex-col items-center gap-1 text-xs">
                                        <span class="text-2xl leading-none">+</span>
                                        <span>封面</span>
                                    </span>
                                </button>
                                <button type="button"
                                    class="mt-1 w-24 text-center text-xs text-blue-600 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                                    :disabled="uploading" @click="onChoosePoster">{{ posterText }}</button>
                            </div>
                            <div class="min-w-0 flex-1">
                                <textarea :value="stateNews.description" rows="3" maxlength="143"
                                placeholder="添加文章描述，让更多人了解内容（少于 144 字）"
                                class="h-24 w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm leading-6 outline-none focus:border-blue-500"
                                @input="onDescriptionInput"></textarea>
                                <div class="mb-1 flex items-center justify-between gap-2 text-xs">
                                    <span class="min-w-0 truncate text-gray-500">描述 · 好的描述更容易被搜索到</span>
                                    <span class="shrink-0 text-gray-400">{{ descriptionLength }}/143</span>
                                </div>
                            </div>
                        </div>
                        <!-- 下排:左侧已输入标签,右侧输入框 -->
                        <div>
                            <div class="mb-1 flex items-center justify-between gap-2 text-xs">
                                <span class="min-w-0 truncate text-gray-500">标签话题 · 添加精准话题，让更多人发现你的文章</span>
                                <span class="shrink-0 text-gray-400">{{ stateNews.keywords.length }}/7</span>
                            </div>
                            <div
                                class="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 focus-within:border-blue-500">
                                <span v-for="(item, index) in stateNews.keywords" :key="keywordLabel(item) || index"
                                    class="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs text-blue-600">
                                    #{{ keywordLabel(item) }}
                                    <button type="button" class="text-gray-400 hover:text-rose-500"
                                        @click="onRemoveKeyword(index)">×</button>
                                </span>
                                <input v-model="keywordText" type="text" placeholder="输入标签，回车添加"
                                    class="min-w-[120px] flex-1 border-0 py-1 text-xs text-gray-600 outline-none placeholder:text-gray-300"
                                    @keydown.enter.prevent="onAddKeyword()" />
                                <button type="button"
                                    class="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-600 hover:bg-blue-100"
                                    @click="onAddKeyword()">添加</button>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
        <!-- 本地封面图片选择:选择后直接上传 -->
        <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onPosterChange" />
    </Teleport>
</template>
<script setup>
// 文章发布窗口:草稿由 storeNews 统一维护,编辑器复用 YouEditor
const visible = defineModel('visible');
const emit = defineEmits(['published']);
const stateNews = storeNews();
const keywordText = ref('');
const snapshotOpen = ref(false);
const fileInput = ref(null);
const uploading = ref(false);
// 封面按钮文案:上传中显示状态
const posterText = computed(() => uploading.value ? '上传中...' : (stateNews.poster ? '更换封面' : '选择封面'));
// 描述最多 143 字,确保严格小于 144
const DESCRIPTION_MAX = 143;
const descriptionLength = computed(() => Math.min(DESCRIPTION_MAX, String(stateNews.description ?? '').length));
// 历史草稿中的超长描述回填时同步截断
watch(() => stateNews.description, (value) => {
    const text = String(value ?? '');
    if (text.length > DESCRIPTION_MAX) {
        stateNews.description = text.slice(0, DESCRIPTION_MAX);
    }
}, { immediate: true });
// 描述输入:超出上限时截断,兼容粘贴与程序回填
const onDescriptionInput = (event) => {
    const value = String(event.target.value ?? '').slice(0, DESCRIPTION_MAX);
    stateNews.description = value;
    if (event.target.value !== value) {
        event.target.value = value;
    }
};
// 标签展示:兼容字符串与对象,避免历史草稿格式不一致
const keywordLabel = (item) => typeof item === 'string' ? item : (item?.name ?? item?.uuid ?? '');
// 标签是否已存在
const isKeywordExists = (value) => stateNews.keywords.some((item) => keywordLabel(item) === value);
// 添加标签:先调用 keywords/info 校验,status=1 才写入草稿
const onAddKeyword = async (name = keywordText.value) => {
    const value = String(name ?? '').trim().replace(/^#/, '');
    if (!value) {
        return;
    }
    if (stateNews.keywords.length >= 7) {
        useMessage().warning('最多添加 7 个标签');
        return;
    }
    if (isKeywordExists(value)) {
        useMessage().info('标签已存在');
        keywordText.value = '';
        return;
    }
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
        const keyword = String(info.name ?? value).trim();
        if (isKeywordExists(keyword)) {
            useMessage().info('标签已存在');
            keywordText.value = '';
            return;
        }
        stateNews.keywords.push(keyword);
        keywordText.value = '';
    } catch (err) {
        useMessage().error(err?.message ?? '标签校验失败');
    }
};
// 删除标签
const onRemoveKeyword = (index) => {
    stateNews.keywords.splice(index, 1);
};
// 打开本地封面图片选择
const onChoosePoster = () => {
    if (uploading.value) {
        return;
    }
    fileInput.value?.click();
};
// 选择封面图片后直接上传:先申请上传地址,再以 FormData 上传文件
const onPosterChange = async (event) => {
    const [file] = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!file) {
        return;
    }
    if (!file.type.startsWith('image/')) {
        useMessage().warning('请选择图片文件');
        return;
    }
    uploading.value = true;
    try {
        const result = await apiFetch('material/create', { type: 'image', size: file.size });
        if (!result?.url) {
            throw new Error('上传地址获取失败');
        }
        const etag = await new Promise((resolve, reject) => {
            const formData = new FormData();
            formData.append('file', file, file.name);
            const xhr = new XMLHttpRequest();
            xhr.open('POST', result.url, true);
            xhr.onload = () => {
                let body = {};
                try {
                    body = JSON.parse(xhr.responseText);
                } catch {
                    // 上传接口可能只返回状态,没有 JSON
                }
                if (xhr.status < 200 || xhr.status >= 300) {
                    reject(new Error(body?.error?.message ?? '上传失败'));
                    return;
                }
                const uploaded = body.result ?? body;
                resolve(uploaded?.etag ?? uploaded?.key ?? result.etag ?? result.key ?? '');
            };
            xhr.onerror = () => reject(new Error('上传失败'));
            xhr.send(formData);
        });
        if (!etag) {
            throw new Error('上传结果缺少图片标识');
        }
        stateNews.poster = etag;
        useMessage().success('封面上传成功');
    } catch (err) {
        useMessage().error(err?.message ?? '封面上传失败');
    } finally {
        uploading.value = false;
    }
};
// 保存草稿:手动写入一个新快照
const onSaveDraft = async () => {
    await stateNews.sync();
};
// 快照主键缩短:保留前后各 6 位
const shortEtag = (value, length = 6) => {
    const text = String(value ?? '');
    return text.length > length * 2 ? `${text.slice(0, length)}…${text.slice(-length)}` : text;
};
// 快照列表文案:短主键 + 相对时间
const snapshotLabel = (item) => {
    const time = Number(item?.time) || Date.now();
    const date = new Date(time);
    const relative = Number.isNaN(date.getTime())
        ? '--'
        : useTimeago(date.toLocaleString('zh-CN', { hour12: false }));
    return `${shortEtag(item?.etag)} · ${relative}`;
};
// 导入快照到当前草稿
const onImportSnapshot = async (etag) => {
    if (await stateNews.importSnapshot(etag)) {
        snapshotOpen.value = false;
    }
};
// 编辑器自动保存
const onAutosave = async () => {
    // sync 内部负责上传、提示与快照记录
    await stateNews.sync();
};
// 关闭窗口
const onClose = () => {
    visible.value = false;
};
// 提交审核:确认后提交,避免误操作与违规内容
const onPublish = () => {
    useDialog({
        title: '提交审核确认',
        content: '作品提交后，一旦通过审核无法再修改。请确认内容合规，禁止发布违法内容。',
    }).then(async () => {
        if (await stateNews.publish()) {
            emit('published');
            visible.value = false;
        }
    }).catch(() => {});
};
// 打开时确保草稿已创建并锁定页面滚动
watch(visible, (value) => {
    document.body.style.overflow = value ? 'hidden' : '';
    if (value && !stateNews.uuid) {
        stateNews.ensureDraft().catch((err) => useMessage().error(err?.message ?? '草稿创建失败'));
    }
});
onUnmounted(() => {
    document.body.style.overflow = '';
});
</script>
