<template>
    <!-- 笔记发布窗口:仿小红书全屏编辑页,草稿由 storeNote 维护 -->
    <Teleport to="body">
        <div v-if="visible" class="fixed inset-0 z-[10000] flex flex-col bg-[#f6f6f8] text-gray-900">
            <!-- 顶部栏 -->
            <header class="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-5">
                <div class="flex items-center gap-3">
                    <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" @click="onClose">
                        <span class="text-lg leading-none">×</span>
                    </button>
                    <span class="text-sm font-medium text-gray-800">发布笔记</span>
                </div>
                <button type="button" :disabled="!stateNote.canPublish"
                    class="rounded-full bg-gradient-to-r from-pink-400 to-rose-400 px-6 py-1.5 text-sm font-medium text-white shadow-sm hover:from-pink-500 hover:to-rose-500 disabled:from-gray-200 disabled:to-gray-200 disabled:text-gray-400"
                    @click="onPublish">立即发布</button>
            </header>
            <!-- 编辑区 -->
            <div class="flex-1 overflow-y-auto">
                <div class="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-6">
                    <!-- 图片/视频 -->
                    <section class="rounded-2xl bg-white p-5 shadow-sm">
                        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div class="text-xs font-medium text-gray-800">
                                图片/视频·拖拽排序（第1个为封面，最多9个，{{ stateNote.material.length }}/9）
                            </div>
                            <button type="button"
                                class="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-pink-500 px-3 py-1.5 text-xs font-medium text-white"
                                @click="onTextToImage">
                                <span class="text-xs leading-none">✨</span>文生图
                            </button>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            <div v-for="(item, index) in stateNote.material" :key="`${item.uuid}-${index}`" draggable="true"
                                class="group relative h-24 w-24 cursor-move overflow-hidden rounded-lg border border-gray-200"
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
                                    class="absolute right-1 top-1 hidden h-5 w-5 rounded-full bg-black/50 text-xs text-white group-hover:block"
                                    @click="onRemoveMaterial(index)">×</button>
                            </div>
                            <button v-if="stateNote.material.length < 9" type="button"
                                :disabled="uploadingCount > 0"
                                class="flex h-24 w-24 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-200 text-gray-400 hover:border-pink-300 hover:text-pink-400 disabled:text-gray-300"
                                @click="onChooseFiles">
                                <i :style="useIcon('mdi-light:plus', 28)"></i>
                                <span class="mt-1 text-xs">{{ uploadingCount > 0 ? '上传中...' : '添加' }}</span>
                            </button>
                        </div>
                    </section>
                    <!-- 标题 -->
                    <section class="rounded-2xl bg-white p-5 shadow-sm">
                        <div class="flex items-center gap-3">
                            <input v-model="stateNote.title" type="text" maxlength="60" placeholder="输入标题..."
                                class="min-w-0 flex-1 bg-transparent text-xl font-semibold text-gray-800 placeholder:text-gray-300 outline-none" />
                            <button type="button"
                                class="inline-flex shrink-0 items-center gap-1 rounded-full border border-gray-200 px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-50"
                                @click="onComplianceCheck">
                                <i :style="useIcon('mdi-light:information', 14)"></i>合规检查
                            </button>
                        </div>
                    </section>
                    <!-- 正文 -->
                    <section class="rounded-2xl bg-white p-5 shadow-sm">
                        <textarea v-model="stateNote.description" maxlength="1000" rows="12"
                            placeholder="输入正文描述，真诚有价值的分享予人温暖"
                            class="w-full resize-none bg-transparent text-sm leading-7 text-gray-700 placeholder:text-gray-300 outline-none"></textarea>
                        <div class="mt-2 flex items-center justify-between text-xs text-gray-400">
                            <button type="button" class="inline-flex items-center gap-1 hover:text-pink-400"
                                @click="onInsertSymbol('😊')">
                                <span class="text-sm leading-none">☺</span>表情
                            </button>
                            <span>{{ stateNote.description.length }}/1000</span>
                        </div>
                    </section>
                    <!-- 标签:已输入标签在前,输入框在后 -->
                    <section class="rounded-2xl bg-white p-5 shadow-sm">
                        <div class="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 focus-within:border-pink-400">
                            <span v-for="(item, index) in stateNote.keywords" :key="item.uuid || `${keywordLabel(item)}-${index}`"
                                class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs"
                                :class="item.status === 0 ? 'bg-rose-50 text-rose-500' : 'bg-pink-50 text-pink-500'"
                                :title="item.status === 0 ? '标签不合规' : '标签正常'">
                                #{{ keywordLabel(item) }}
                                <button type="button" class="cursor-pointer leading-none" @click="onRemoveKeywordByItem(item)">×</button>
                            </span>
                            <input v-model="keywordText" type="text" placeholder="输入标签，回车添加"
                                class="min-w-[120px] flex-1 border-0 bg-transparent py-1 text-xs text-gray-600 outline-none placeholder:text-gray-300"
                                @keydown.enter.prevent="onAddKeyword()" />
                            <button type="button" class="rounded-full bg-pink-50 px-3 py-1 text-xs text-pink-500 hover:bg-pink-100"
                                @click="onAddKeyword()">添加</button>
                        </div>
                        <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                            <span class="text-xs text-gray-400">推荐</span>
                            <button v-for="tag in suggestedTags" :key="tag" type="button"
                                class="rounded-full px-3 py-1 text-xs transition-colors"
                                :class="isTagSelected(tag) ? 'bg-pink-50 text-pink-500' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'"
                                @click="onToggleTag(tag)">#{{ tag }}</button>
                        </div>
                    </section>
                    <!-- 内容设置 -->
                    <section class="overflow-hidden rounded-2xl bg-white shadow-sm">
                        <div class="flex items-center justify-between px-5 py-4">
                            <span class="text-sm font-medium text-gray-800">内容设置</span>
                            <button type="button" class="inline-flex items-center gap-1 text-xs text-gray-400"
                                @click="settingsOpen = !settingsOpen">
                                {{ settingsOpen ? '收起' : '展开' }}
                                <i :style="useIcon(settingsOpen ? 'mdi:chevron-up' : 'mdi:chevron-down', 14)"></i>
                            </button>
                        </div>
                        <div v-if="settingsOpen" class="border-t border-gray-100">
                            <div v-for="item in settingItems" :key="item.key"
                                class="flex items-center gap-3 border-b border-gray-100 px-5 py-4 last:border-0">
                                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" :class="item.bg">
                                    <i :style="useIcon(item.icon, 18)" :class="item.color"></i>
                                </span>
                                <div class="min-w-0 flex-1">
                                    <div class="text-sm font-medium text-gray-800">{{ item.title }}</div>
                                    <div class="mt-0.5 truncate text-xs text-gray-400">{{ item.description }}</div>
                                </div>
                                <button type="button" class="relative h-5 w-9 shrink-0 rounded-full transition-colors"
                                    :class="isDeclared(item.key) ? 'bg-pink-400' : 'bg-gray-200'"
                                    @click="onToggleDeclare(item.key)">
                                    <span class="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all"
                                        :class="isDeclared(item.key) ? 'left-[18px]' : 'left-0.5'"></span>
                                </button>
                            </div>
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
// 笔记发布窗口:仿小红书编辑页,草稿由 storeNote 统一维护
const visible = defineModel('visible');
const stateNote = storeNote();
const keywordText = ref('');
const settingsOpen = ref(true);
const dragIndex = ref(-1);
const fileInput = ref(null);
const uploadingCount = ref(0);
// 推荐标签
const suggestedTags = ['技术分享', '学习笔记', '生活随笔', '读书摘录', '灵感记录', '旅行见闻', '美食记录', '工作复盘'];
// 内容设置项
const settingItems = [
    { key: 'original', title: '原创声明', description: '声明内容为本人原创，开启后将展示原创标识', icon: 'mdi-light:information', bg: 'bg-orange-50', color: 'text-orange-500' },
    { key: 'ai', title: 'AI 生成声明', description: '内容由 AI 辅助或生成，开启后将展示 AI 标识', icon: 'mdi:cog', bg: 'bg-violet-50', color: 'text-violet-500' },
    { key: 'sensitive', title: '内容敏感声明', description: '包含成人内容，仅限 18 周岁以上用户浏览', icon: 'mdi-light:information', bg: 'bg-red-50', color: 'text-red-500' },
    { key: 'reprint', title: '转载声明', description: '内容转载自其他来源，非本人原创创作', icon: 'mdi-light:clipboard-text', bg: 'bg-blue-50', color: 'text-blue-500' },
    { key: 'fiction', title: '虚构声明', description: '内容为虚构创作，请勿与现实关联对号入座', icon: 'mdi:file-document', bg: 'bg-emerald-50', color: 'text-emerald-500' },
];
// 标签展示:兼容字符串与对象
const keywordLabel = (item) => typeof item === 'string' ? item : (item?.name ?? item?.uuid ?? '');
// 标签是否已选中
const isTagSelected = (tag) => stateNote.keywords.some((item) => keywordLabel(item) === tag);
// 切换推荐标签:已选中则移除,否则走接口校验后添加
const onToggleTag = (tag) => {
    const index = stateNote.keywords.findIndex((item) => keywordLabel(item) === tag);
    if (index >= 0) {
        stateNote.keywords.splice(index, 1);
        return;
    }
    onAddKeyword(tag);
};
// 新增标签:请求 keywords/info 校验,按 {uuid,name,status} 存入草稿
const onAddKeyword = async (name = keywordText.value) => {
    const value = String(name ?? '').trim().replace(/^#/, '');
    if (!value) {
        return;
    }
    if (isTagSelected(value)) {
        useMessage().info('标签已存在');
        keywordText.value = '';
        return;
    }
    if (stateNote.keywords.length >= 7) {
        useMessage().warning('最多添加 7 个标签');
        return;
    }
    try {
        const result = await apiFetch('keywords/info', { name: value });
        const info = result?.keyword ?? result?.data ?? result ?? {};
        stateNote.keywords.push({
            uuid: info.uuid ?? '',
            name: info.name ?? value,
            status: Number(info.status ?? 1),
        });
        keywordText.value = '';
        if (Number(info.status) === 0) {
            useMessage().warning('标签不合规，请谨慎使用');
        }
    } catch (err) {
        useMessage().error(err?.message ?? '标签校验失败');
    }
};
// 删除自定义标签
const onRemoveKeywordByItem = (item) => {
    const index = stateNote.keywords.indexOf(item);
    if (index >= 0) {
        stateNote.keywords.splice(index, 1);
    }
};
// 声明是否已开启:兼容字符串与对象
const isDeclared = (key) => stateNote.declare.some((item) => (typeof item === 'string' ? item : item?.key) === key);
// 切换声明
const onToggleDeclare = (key) => {
    const index = stateNote.declare.findIndex((item) => (typeof item === 'string' ? item : item?.key) === key);
    if (index >= 0) {
        stateNote.declare.splice(index, 1);
    } else {
        stateNote.declare.push(key);
    }
};
// 打开本地图片选择
const onChooseFiles = () => {
    const remaining = 9 - stateNote.material.length - uploadingCount.value;
    if (remaining <= 0) {
        useMessage().warning('最多选择 9 个素材');
        return;
    }
    fileInput.value?.click();
};
// 选择本地图片后直接上传
const onFileChange = (event) => {
    const remaining = 9 - stateNote.material.length - uploadingCount.value;
    const files = Array.from(event.target.files ?? []).slice(0, remaining);
    event.target.value = '';
    files.forEach((file) => uploadFile(file));
};
// 上传单张图片:先申请上传地址,再以 FormData 上传文件
const uploadFile = async (file) => {
    if (stateNote.material.length >= 9) {
        return;
    }
    const entry = { uuid: '', type: 'image', etag: '', size: file.size, name: file.name, progress: 0 };
    stateNote.material.push(entry);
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
        const index = stateNote.material.indexOf(entry);
        if (index >= 0) {
            stateNote.material.splice(index, 1);
        }
        useMessage().error(err?.message ?? '图片上传失败');
    } finally {
        uploadingCount.value -= 1;
    }
};
// 删除配图
const onRemoveMaterial = (index) => {
    stateNote.material.splice(index, 1);
};
// 拖拽排序
const onDrop = (index) => {
    if (dragIndex.value < 0 || dragIndex.value === index) {
        return;
    }
    const [item] = stateNote.material.splice(dragIndex.value, 1);
    stateNote.material.splice(index, 0, item);
    dragIndex.value = -1;
};
// 在正文末尾插入符号
const onInsertSymbol = (symbol) => {
    stateNote.description += symbol;
};
// 文生图与合规检查暂为占位入口
const onTextToImage = () => useMessage().info('文生图功能后续接入');
const onComplianceCheck = () => useMessage().info('合规检查功能后续接入');
// 关闭窗口
const onClose = () => {
    visible.value = false;
};
// 发布笔记
const onPublish = async () => {
    if (await stateNote.publish()) {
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
