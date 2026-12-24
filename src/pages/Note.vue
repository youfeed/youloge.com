<template>
    <!-- 笔记列表页:搜索框 + 笔记卡片 -->
    <div class="min-h-screen bg-gray-50 font-sans">
        <header class="sticky top-0 z-10 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur-sm">
            <!-- 小中屏默认态:左侧标题,右侧搜索图标与发布按钮 -->
            <div v-if="!searchOpen" class="flex items-center gap-3 lg:hidden">
                <div class="min-w-0 flex-1">
                    <h1 class="truncate text-base font-semibold text-gray-900">笔记</h1>
                    <p class="truncate text-xs text-gray-400">记录灵感，分享见闻</p>
                </div>
                <button type="button" class="shrink-0 rounded-full p-2 text-gray-500 hover:bg-gray-100"
                    title="搜索" aria-label="搜索" @click="openSearch">
                    <i :style="useIcon('mdi-light:magnify', 20)"></i>
                </button>
                <button type="button"
                    class="shrink-0 whitespace-nowrap rounded-full bg-blue-600 px-4 py-1.5 text-sm text-white hover:bg-blue-700"
                    v-login="()=>visible = true">发布笔记</button>
            </div>
            <!-- 小中屏搜索态:取消按钮 + 输入框 + 搜索按钮占满整行 -->
            <form v-else class="relative flex items-center gap-2 lg:hidden" @submit.prevent="onSearch">
                <button type="button" class="shrink-0 rounded-full p-1 text-xl leading-none text-gray-500 hover:bg-gray-100"
                    title="取消搜索" aria-label="取消搜索" @click="closeSearch">×</button>
                <input ref="searchInput" v-model="keyword" type="search" placeholder="搜索笔记"
                    class="min-w-0 flex-1 rounded-full border border-gray-300 py-1.5 pl-3 pr-9 text-sm outline-none focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden" />
                <button type="submit"
                    class="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-gray-500 hover:text-blue-600"
                    title="搜索" aria-label="搜索">
                    <i :style="useIcon('mdi-light:magnify', 16)"></i>
                </button>
            </form>
            <!-- 大屏完整态 -->
            <div class="hidden lg:flex lg:w-full lg:flex-wrap lg:items-center lg:gap-3">
                <div class="shrink-0">
                    <h1 class="text-base font-semibold text-gray-900">笔记</h1>
                    <p class="text-xs text-gray-400">记录灵感，分享见闻</p>
                </div>
                <form class="relative flex w-56 items-center" @submit.prevent="onSearch">
                    <input v-model="keyword" type="search" placeholder="搜索笔记"
                        class="w-full rounded-full border border-gray-300 py-1.5 pl-3 pr-9 text-sm outline-none focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden" />
                    <button type="submit"
                        class="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-gray-500 hover:text-blue-600"
                        title="搜索" aria-label="搜索">
                        <i :style="useIcon('mdi-light:magnify', 16)"></i>
                    </button>
                </form>
                <button type="button"
                    class="ml-auto shrink-0 whitespace-nowrap rounded-full bg-blue-600 px-4 py-1.5 text-sm text-white hover:bg-blue-700"
                    v-login="()=>visible = true">发布笔记</button>
            </div>
        </header>
        <main class="mx-auto max-w-5xl px-4 py-8 sm:px-6 md:px-8">
            <div v-if="loading" class="py-16 text-center text-sm text-gray-400">加载中...</div>
            <div v-else-if="error" class="flex flex-col items-center gap-4 py-16 text-center">
                <div class="text-sm text-gray-500">{{ error }}</div>
                <button type="button"
                    class="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
                    @click="loadList()">重试</button>
            </div>
            <div v-else-if="!list.length" class="py-16 text-center text-sm text-gray-400">暂无笔记</div>
            <template v-else>
                <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <router-link v-for="item in list" :key="item.uuid" :to="detailPath(item)"
                        class="block overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm hover:border-blue-300">
                        <img v-if="posterOf(item)" :src="useImage(posterOf(item), 150)" :alt="item.title"
                            class="h-40 w-full object-cover" />
                        <div class="p-4">
                            <h2 class="line-clamp-2 text-base font-semibold text-gray-900">{{ item.title }}</h2>
                            <p class="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">
                                {{ item.description }}
                            </p>
                            <div class="mt-3 flex items-center gap-2">
                                <img :src="useImage(item.account?.avatar, '80')" alt="avatar"
                                    class="h-6 w-6 rounded-full border border-gray-200" />
                                <span class="truncate text-xs text-gray-700">{{ authorName(item) }}</span>
                                <span class="ml-auto shrink-0 text-xs text-gray-400">
                                    {{ useTimeago(item.updated ?? item.created) }}
                                </span>
                            </div>
                            <div v-if="locationText(item) || keywordsOf(item).length"
                                class="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                                <span v-if="locationText(item)">{{ locationText(item) }}</span>
                                <span v-for="tag in keywordsOf(item)" :key="tag"
                                    class="rounded-sm bg-gray-100 px-2 py-1 text-gray-500">#{{ tag }}</span>
                            </div>
                        </div>
                    </router-link>
                </div>
                <div v-if="hasMore" class="mt-8 text-center">
                    <button type="button"
                        class="rounded-md border border-gray-300 px-5 py-2 text-sm text-gray-600 hover:bg-white disabled:text-gray-300"
                        :disabled="loadingMore" @click="loadList(true)">
                        {{ loadingMore ? '加载中...' : '加载更多' }}
                    </button>
                </div>
            </template>
        </main>
        <!-- 发布笔记弹窗 -->
        <DraftNote v-model:visible="visible" />
    </div>
</template>
<script setup>
// 公共笔记页:读取 search/notes 展示笔记卡片,搜索作为 query 参数(?q=)由页面处理
const state = reactive({
    keyword: '',
    list: [],
    offset: 0,
    limit: 12,
    total: 0,
    loading: true,
    loadingMore: false,
    requesting: false,
    error: '',
    visible: false,
    searchOpen: false,
});
const { keyword, list, loading, loadingMore, error, visible, searchOpen } = toRefs(state);
// 搜索输入框:展开搜索态后自动聚焦
const searchInput = ref(null);
const route = useRoute();
const router = useRouter();
// 是否还有下一页
const hasMore = computed(() => state.list.length < state.total);
// 详情页地址
const detailPath = (item) => `/${item.account?.user ?? item.user ?? 'youloge'}/note/${item.uuid}`;
// 封面图:兼容 etag 字符串与素材对象
const posterOf = (item) => {
    const poster = item?.poster;
    if (typeof poster === 'string') {
        return poster;
    }
    return poster?.etag ?? '';
};
// 作者昵称
const authorName = (item) => item?.account?.name ?? 'Youloge 用户';
// 地理位置
const locationText = (item) => [item?.metadata?.city, item?.metadata?.country].filter(Boolean).join(' · ');
// 关键词列表
const keywordsOf = (item) => Array.isArray(item?.keywords) ? item.keywords : [];
// 加载笔记列表
const loadList = (append = false) => {
    // requesting 独立记录请求状态,避免初始 loading=true 拦截首次加载
    if (state.requesting) {
        return;
    }
    state.requesting = true;
    if (append) {
        state.loadingMore = true;
    } else {
        state.loading = true;
        state.error = '';
        state.offset = 0;
        state.list = [];
    }
    const offset = append ? state.offset : 0;
    apiFetch('search/notes', { q: route.query.q ?? '*', offset, limit: state.limit }).then(({ hits = [], estimatedTotalHits = 0 }) => {
        hits.forEach((hit) => {
            if (!state.list.some((item) => item.uuid === hit.uuid)) {
                state.list.push(hit);
            }
        });
        state.offset = offset + hits.length;
        state.total = estimatedTotalHits || state.list.length;
    }).catch((err) => {
        state.error = err?.message ?? '笔记加载失败';
    }).finally(() => {
        state.loading = false;
        state.loadingMore = false;
        state.requesting = false;
    });
};
// 展开小中屏搜索态并聚焦输入框
const openSearch = () => {
    state.searchOpen = true;
    nextTick(() => searchInput.value?.focus());
};
// 收起小中屏搜索态
const closeSearch = () => {
    state.searchOpen = false;
};
// 提交搜索:写入 query 参数
const onSearch = () => {
    router.push({ path: route.path, query: state.keyword ? { q: state.keyword } : {} });
};
onMounted(() => {
    state.keyword = route.query.q ?? '';
    loadList();
});
watch(() => route.query.q, (q) => {
    state.keyword = q ?? '';
    loadList();
});
</script>
