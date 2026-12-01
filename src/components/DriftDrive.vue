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
                    @click="onPublish">提交审核</button>
            </header>
            <div class="flex-1 overflow-y-auto">
                <div class="mx-auto max-w-4xl space-y-4 px-4 py-5 sm:px-6">
                    <!-- 资源文件:可折叠面板,面板头含说明与添加文件按钮 -->
                    <section class="overflow-hidden rounded-xl bg-white shadow-sm">
                        <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
                            <button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-left"
                                @click="materialOpen = !materialOpen">
                                <i :style="useIcon(materialOpen ? 'mdi:chevron-up' : 'mdi:chevron-down', 16)"
                                    class="shrink-0 text-gray-400"></i>
                                <span class="shrink-0 text-sm font-medium text-gray-800">资源文件</span>
                                <span class="min-w-0 truncate text-xs text-gray-400">
                                    至少 1 个，左侧拖拽排序，最多 99 个 · {{ stateDrive.material.length + uploadingMaterials.length }}/99
                                </span>
                            </button>
                            <button type="button"
                                class="shrink-0 rounded-full bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400"
                                :disabled="stateDrive.material.length + uploadingMaterials.length >= 99"
                                @click="onChooseMaterial">添加文件</button>
                        </div>
                        <div v-if="materialOpen" class="space-y-2 p-4">
                            <div v-for="(item, index) in stateDrive.material" :key="`${item.uuid}-${index}`" draggable="true"
                                class="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 transition-opacity"
                                :class="materialDragIndex === index ? 'opacity-50' : ''"
                                @dragstart="materialDragIndex = index" @dragover.prevent @drop.prevent="onMaterialDrop(index)"
                                @dragend="materialDragIndex = -1">
                                <span class="w-5 shrink-0 cursor-grab select-none text-center text-base leading-none text-gray-400"
                                    title="按住拖拽排序">⠿</span>
                                <div class="min-w-0 flex-1">
                                    <div class="truncate text-sm text-gray-700">{{ fileLabel(item) }}</div>
                                    <div class="mt-1 text-xs text-gray-400">{{ useBytes(item.size ?? 0) }} · {{ fileType(item) }}</div>
                                </div>
                                <button type="button"
                                    class="shrink-0 rounded-full p-1 text-gray-400 hover:bg-red-50 hover:text-rose-500"
                                    title="删除文件" aria-label="删除文件" @click="onRemoveMaterial(index)">×</button>
                            </div>
                            <div v-for="item in uploadingMaterials" :key="item.uid"
                                class="flex items-center gap-3 rounded-lg border border-dashed border-blue-200 bg-blue-50/40 px-3 py-2">
                                <span class="w-5 shrink-0 text-center text-base leading-none text-blue-300">⠿</span>
                                <div class="min-w-0 flex-1">
                                    <div class="truncate text-sm text-gray-700">{{ item.name }}</div>
                                    <div class="mt-1 text-xs text-gray-400">
                                        {{ useBytes(item.size ?? 0) }} · {{ fileType(item) }} · 上传中 {{ item.progress ?? 0 }}%
                                    </div>
                                    <div class="mt-2 h-1 overflow-hidden rounded-full bg-blue-100">
                                        <div class="h-full rounded-full bg-blue-500 transition-all" :style="{ width: `${item.progress ?? 0}%` }"></div>
                                    </div>
                                </div>
                                <button type="button"
                                    class="shrink-0 rounded-full p-1 text-gray-400 hover:bg-red-50 hover:text-rose-500"
                                    title="取消上传" aria-label="取消上传" @click="onCancelUpload(item)">×</button>
                            </div>
                        </div>
                    </section>
                    <!-- 封面图 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                            <span class="min-w-0 truncate text-gray-500">封面图 · 至少 1 张，第 1 张作为封面，拖拽可排序</span>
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
                    <!-- 标题 + 标签话题 + 描述说明:合并为一个信息面板 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="mb-4 text-sm font-medium text-gray-800">资源信息</div>
                        <div class="space-y-4">
                            <div>
                                <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                                    <span class="min-w-0 truncate text-gray-500">标题 · 至少需要 6 个字符</span>
                                    <span class="shrink-0 text-gray-400">{{ stateDrive.title.length }}/64</span>
                                </div>
                                <input v-model="stateDrive.title" type="text" maxlength="64"
                                    placeholder="请输入资源标题（至少 6 个字符，最多 64 个字）"
                                    class="w-full rounded-lg border border-gray-200 px-3 py-2 text-base font-semibold outline-none focus:border-blue-500" />
                            </div>
                            <div>
                                <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                                    <span class="min-w-0 truncate text-gray-500">标签话题 · 至少填写一个，添加精准话题更容易被发现</span>
                                    <span class="shrink-0 text-gray-400">{{ stateDrive.keywords.length }}/7</span>
                                </div>
                                <div
                                    class="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 focus-within:border-blue-500">
                                    <span v-for="(item, index) in stateDrive.keywords"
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
                            </div>
                            <div>
                                <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                                    <span class="min-w-0 truncate text-gray-500">描述说明 · 可填写，好的描述更容易被搜索到</span>
                                    <span class="shrink-0 text-gray-400">{{ stateDrive.description.length }}/144</span>
                                </div>
                                <textarea v-model="stateDrive.description" rows="3" maxlength="144"
                                    placeholder="介绍资源内容、版本与适用人群"
                                    class="h-24 w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm leading-6 outline-none focus:border-blue-500"></textarea>
                            </div>
                        </div>
                    </section>
                    <!-- 销售价格:左侧说明,右侧输入售价,自动计算佣金、平台与分成 -->
                    <section class="rounded-xl bg-white p-4 shadow-sm">
                        <div class="flex items-center justify-between gap-3">
                            <div class="min-w-0">
                                <div class="text-xs text-gray-500">销售价格 · 填写售价后自动拆分收益</div>
                                <div class="mt-1 text-[10px] text-gray-400">支持 0.01 至 5000</div>
                            </div>
                            <div class="flex w-40 shrink-0 items-center rounded-lg border border-gray-200 focus-within:border-blue-500">
                                <span class="shrink-0 pl-3 text-xs text-gray-500">售价：</span>
                                <input :value="stateDrive.amount" type="text" inputmode="decimal" placeholder="0.00"
                                    class="min-w-0 flex-1 border-0 bg-transparent px-2 py-2 text-right text-sm font-semibold text-gray-900 outline-none"
                                    @input="onAmountInput" @blur="onAmountBlur" />
                            </div>
                        </div>
                        <div class="mt-3 grid grid-cols-3 gap-2">
                            <div class="rounded-lg bg-blue-50 p-3">
                                <div class="text-xs text-blue-600">佣金 · 开发者 10%</div>
                                <div class="mt-1 text-sm font-semibold text-blue-700">#{{ amountBreakdown.commission }} RGB</div>
                            </div>
                            <div class="rounded-lg bg-gray-50 p-3">
                                <div class="text-xs text-gray-500">平台 · 抽成 60%</div>
                                <div class="mt-1 text-sm font-semibold text-gray-700">#{{ amountBreakdown.platform }} RGB</div>
                            </div>
                            <div class="rounded-lg bg-emerald-50 p-3">
                                <div class="text-xs text-emerald-600">分成 · 30%</div>
                                <div class="mt-1 text-sm font-semibold text-emerald-700">#{{ amountBreakdown.share }} RGB</div>
                            </div>
                        </div>
                        <div class="mt-3 flex items-center justify-between gap-2 text-xs">
                            <span class="text-gray-400">售价 #{{ amountBreakdown.price }} RGB</span>
                            <span class="font-medium text-gray-700">实际结算：{{ amountBreakdown.settlement }}</span>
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
const MAX_MATERIAL = 99;
// 售价拆分比例:开发者佣金、平台抽成、分成
const COMMISSION_RATE = 0.1;
const PLATFORM_RATE = 0.6;
const SHARE_RATE = 0.3;
const state = reactive({
    keywordText: '',
    keywordAdding: false,
    dragIndex: -1,
    materialDragIndex: -1,
    materialOpen: true,
    uploadingMaterials: [],
    uploadingMaterial: 0,
    uploadingGallery: 0,
}), { keywordText, keywordAdding, dragIndex, materialDragIndex, materialOpen, uploadingMaterials, uploadingMaterial, uploadingGallery } = toRefs(state);
const materialInput = ref(null);
const galleryInput = ref(null);
// 金额格式化:固定两位小数
const formatAmount = (value) => Number(value || 0).toFixed(2);
// 售价输入:只保留数字与一个小数点,最多两位小数
const onAmountInput = (event) => {
    let value = String(event.target.value ?? '').replace(/[^\d.]/g, '');
    const [integer, ...rest] = value.split('.');
    value = rest.length ? `${integer}.${rest.join('').slice(0, 2)}` : integer;
    stateDrive.amount = value;
    event.target.value = value;
};
// 售价失焦:自动补齐两位小数并限制有效范围
const onAmountBlur = () => {
    const value = Number(stateDrive.amount);
    const amount = Number.isFinite(value) ? Math.min(5000, Math.max(0.01, value)) : 0.01;
    stateDrive.amount = amount.toFixed(2);
};
// 按售价自动计算佣金、平台与分成
const amountBreakdown = computed(() => {
    const price = Math.max(0, Number(stateDrive.amount) || 0);
    const commission = price * COMMISSION_RATE;
    const platform = price * PLATFORM_RATE;
    const share = price * SHARE_RATE;
    return {
        price: formatAmount(price),
        commission: formatAmount(commission),
        platform: formatAmount(platform),
        share: formatAmount(share),
        settlement: formatAmount(share),
    };
});
// 文件展示文案:兼容本地上传与历史草稿
const fileLabel = (item) => item?.name ?? item?.title ?? item?.uuid ?? '资源文件';
// 文件类型展示:从 mime 中提取易读后缀
const fileType = (item) => {
    const mime = String(item?.mime ?? '').trim();
    if (!mime || mime === 'drive') {
        return '文件';
    }
    const subtype = mime.split('/')[1] ?? mime;
    return subtype.toUpperCase();
};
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
    if (stateDrive.material.length + state.uploadingMaterials.length >= MAX_MATERIAL) {
        useMessage().warning(`最多上传 ${MAX_MATERIAL} 个资源文件`);
        return;
    }
    state.materialOpen = true;
    materialInput.value?.click();
};
// 选择资源文件:上传中先进入本地队列,成功后才写入草稿
const onMaterialChange = async (event) => {
    const remaining = Math.max(0, MAX_MATERIAL - stateDrive.material.length - state.uploadingMaterials.length);
    const files = Array.from(event.target.files ?? []).slice(0, remaining);
    event.target.value = '';
    if (!files.length) {
        return;
    }
    const tasks = files.map((file) => ({
        file,
        pending: {
            uid: crypto.randomUUID(),
            uuid: '',
            etag: '',
            name: file.name,
            title: file.name,
            size: file.size,
            mime: file.type || 'drive',
            progress: 0,
            cancelled: false,
        },
    }));
    tasks.forEach(({ pending }) => state.uploadingMaterials.push(pending));
    uploadingMaterial.value += tasks.length;
    for (const { file, pending } of tasks) {
        try {
            await uploadFile(file, 'drive', pending);
            if (pending.cancelled) {
                continue;
            }
            stateDrive.material.push({
                uuid: pending.uuid,
                etag: pending.etag,
                name: pending.name,
                title: pending.name,
                size: pending.size,
                mime: pending.mime,
                progress: 100,
            });
        } catch (err) {
            if (!pending.cancelled) {
                useMessage().error(err?.message ?? '资源上传失败');
            }
        } finally {
            const index = state.uploadingMaterials.indexOf(pending);
            if (index >= 0) {
                state.uploadingMaterials.splice(index, 1);
            }
            uploadingMaterial.value -= 1;
        }
    }
};
// 删除已上传的资源文件
const onRemoveMaterial = (index) => {
    stateDrive.material.splice(index, 1);
};
// 取消上传中的资源文件:完成后不再写入草稿
const onCancelUpload = (pending) => {
    pending.cancelled = true;
    const index = state.uploadingMaterials.indexOf(pending);
    if (index >= 0) {
        state.uploadingMaterials.splice(index, 1);
    }
};
// 资源文件拖拽排序
const onMaterialDrop = (index) => {
    const from = materialDragIndex.value;
    if (from < 0 || from >= stateDrive.material.length || from === index) {
        return;
    }
    const [item] = stateDrive.material.splice(from, 1);
    stateDrive.material.splice(index, 0, item);
    materialDragIndex.value = -1;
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
