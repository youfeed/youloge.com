<template>
    <!-- 我的收藏:按内容类型展示用户收藏的贴文、笔记、视频与云盘 -->
    <div class="min-h-screen bg-gray-50 text-gray-900">
        <header class="border-b border-gray-200 bg-white">
            <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 class="text-xl font-bold text-gray-900">我的收藏</h1>
                        <p class="mt-1 text-xs text-gray-400">贴文、笔记、视频与云盘内容</p>
                    </div>
                    <button v-if="!isLogin" v-login="() => {}" type="button"
                        class="rounded-full bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">登录查看收藏</button>
                </div>
                <!-- 类型筛选 -->
                <nav class="mt-5 flex gap-2 overflow-x-auto">
                    <button v-for="item in tabs" :key="item.key" type="button"
                        class="whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors"
                        :class="item.key === tab ? 'bg-blue-600 font-semibold text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'"
                        @click="state.tab = item.key">
                        {{ item.label }}
                        <span class="ml-1 text-xs opacity-70">{{ counts[item.key] }}</span>
                    </button>
                </nav>
            </div>
        </header>
        <main class="mx-auto max-w-6xl px-4 py-6 sm:px-6">
            <div v-if="!isLogin" class="rounded-xl border border-gray-200 bg-white py-20 text-center">
                <div class="text-4xl text-gray-300">★</div>
                <p class="mt-3 text-sm text-gray-500">登录后即可查看你收藏的内容</p>
            </div>
            <template v-else>
                <div v-if="loading" class="py-20 text-center text-sm text-gray-400">加载中...</div>
                <div v-else-if="!visibleList.length" class="rounded-xl border border-gray-200 bg-white py-20 text-center">
                    <div class="text-4xl text-gray-300">☆</div>
                    <p class="mt-3 text-sm text-gray-500">当前分类下暂无收藏</p>
                </div>
                <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    <article v-for="item in visibleList" :key="`${item.type}-${item.collectUuid}`"
                        class="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                        <router-link :to="detailPath(item)" class="block no-underline">
                            <div class="relative aspect-video overflow-hidden bg-gray-100">
                                <img v-if="coverKey(item)" :src="useImage(coverKey(item), 300)" :alt="titleOf(item)"
                                    class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                <div v-else class="flex h-full items-center justify-center text-4xl text-gray-300">
                                    {{ iconOf(item.type) }}
                                </div>
                                <span class="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
                                    {{ typeLabel(item.type) }}
                                </span>
                            </div>
                            <div class="p-3">
                                <h2 class="line-clamp-2 text-sm font-medium leading-snug text-gray-900">{{ titleOf(item) }}</h2>
                                <p class="mt-1 line-clamp-1 text-xs text-gray-400">{{ authorOf(item) }} · {{ useTimeago(item.created) }}</p>
                            </div>
                        </router-link>
                        <div class="flex items-center justify-between border-t border-gray-100 px-3 py-2">
                            <span class="text-[11px] text-gray-400">#{{ item.collectUuid }}</span>
                            <button type="button" class="text-xs text-gray-400 hover:text-rose-500" @click="onRemove(item)">
                                取消收藏
                            </button>
                        </div>
                    </article>
                </div>
            </template>
        </main>
    </div>
</template>
<script setup>
// 我的收藏:读取订阅 store 中的贴文/笔记/视频/云盘列表并批量补全详情
const stateSubscribe = storeSubscribe();
const stateProfile = storeProfile();
const state = reactive({
    tab: 'all',
    list: [],
    loading: true,
});
const { tab, list, loading } = toRefs(state);
// 筛选项
const tabs = [
    { key: 'all', label: '全部' },
    { key: 'feed', label: '贴文' },
    { key: 'note', label: '笔记' },
    { key: 'video', label: '视频' },
    { key: 'drive', label: '云盘' },
];
// 内容类型对应的批量详情接口
const endpointOf = (type) => ({
    feed: 'discuss/info',
    note: 'notes/info',
    video: 'video/info',
    drive: 'drive/info',
})[type] ?? `${type}/info`;
// 内容类型文案
const typeLabel = (type) => ({
    feed: '贴文',
    note: '笔记',
    video: '视频',
    drive: '云盘',
})[type] ?? '内容';
// 无封面时的占位图标
const iconOf = (type) => ({
    feed: '📝',
    note: '📒',
    video: '▶',
    drive: '☁',
})[type] ?? '★';
// 是否登录
const isLogin = computed(() => Boolean(stateProfile.uuid));
// 收藏原始列表:按订阅 store 的写入顺序倒序展示
const rawList = computed(() => {
    const groups = [
        { type: 'feed', uuids: stateSubscribe.feed ?? [] },
        { type: 'note', uuids: stateSubscribe.note ?? [] },
        { type: 'video', uuids: stateSubscribe.video ?? [] },
        { type: 'drive', uuids: stateSubscribe.drive ?? [] },
    ];
    return groups.flatMap((group) => group.uuids.map((entry) => ({
        type: group.type,
        uuid: entry?.uuid ?? entry,
    }))).reverse();
});
// 各分类数量
const counts = computed(() => {
    const result = { all: rawList.value.length, feed: 0, note: 0, video: 0, drive: 0 };
    rawList.value.forEach((item) => {
        if (result[item.type] !== undefined) {
            result[item.type] += 1;
        }
    });
    return result;
});
// 当前分类下的详情列表
const visibleList = computed(() => state.tab === 'all'
    ? state.list
    : state.list.filter((item) => item.type === state.tab));
// 图片标识:兼容字符串与素材对象
const imageKey = (entry) => {
    if (typeof entry === 'string') {
        return entry;
    }
    return entry?.etag ?? entry?.key ?? entry?.url ?? '';
};
// 封面:贴文取第一张配图,其余类型取封面字段
const coverKey = (item) => {
    if (item.type === 'feed') {
        const material = Array.isArray(item.material) ? item.material : [];
        return imageKey(material[0]);
    }
    return imageKey(item.poster ?? item.image ?? item.cover);
};
// 贴文正文
const contentText = (item) => {
    const content = item?.content;
    if (Array.isArray(content)) {
        return content.map((block) => typeof block === 'string' ? block : (block?.text ?? '')).join('\n');
    }
    return String(content ?? '');
};
// 卡片标题
const titleOf = (item) => {
    if (item.type === 'feed') {
        return contentText(item) || '未命名贴文';
    }
    return String(item.title ?? item.description ?? `${typeLabel(item.type)} #${item.collectUuid}`);
};
// 作者文案
const authorOf = (item) => item.account?.name ?? item.account?.user ?? stateProfile.user ?? 'Youloge 用户';
// 详情地址
const detailPath = (item) => {
    const user = item.account?.user ?? stateProfile.user ?? 'youloge';
    return `/${user}/${item.type}/${item.collectUuid}`;
};
// 取消收藏:同步移除本地列表
const onRemove = (item) => {
    stateSubscribe.cancel(item.type, item.collectUuid);
    state.list = state.list.filter((entry) => !(entry.type === item.type && String(entry.collectUuid) === String(item.collectUuid)));
};
// 批量补全收藏详情
const loadList = () => {
    state.loading = true;
    state.list = [];
    const groups = {};
    rawList.value.forEach((item) => {
        if (!groups[item.type]) {
            groups[item.type] = [];
        }
        groups[item.type].push(item);
    });
    const tasks = Object.entries(groups).map(([type, items]) => {
        const batch = items.map((item) => ({ uuid: item.uuid }));
        return apiBatch(endpointOf(type), batch).then((response) => {
            const rows = Array.isArray(response) ? response : [];
            rows.forEach((row, index) => {
                const result = row?.result;
                const target = batch[index];
                if (!result || !target) {
                    return;
                }
                state.list.push({ ...result, type, collectUuid: target.uuid });
            });
        }).catch(() => {});
    });
    Promise.all(tasks).finally(() => {
        state.loading = false;
    });
};
// 订阅 store 加载完成后再补全详情
watch(() => stateSubscribe.status, (status) => {
    if (status === 1) {
        loadList();
    }
}, { immediate: true });
</script>
