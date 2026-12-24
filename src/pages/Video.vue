<template>
    <!-- 顶部菜单栏 -->
    <header
        class="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur-sm">
        <nav class="flex items-center gap-1 overflow-x-auto">
            <button v-for="item in state.tabs" :key="item.key" type="button"
                class="whitespace-nowrap rounded-md px-3 py-1.5 text-sm hover:bg-gray-100"
                :class="item.key === state.tab ? 'bg-blue-50 font-semibold text-blue-600' : 'text-gray-600'"
                @click="state.tab = item.key">
                {{ item.label }}
            </button>
        </nav>
        <form class="relative flex items-center" @submit.prevent="onSearch">
            <input v-model="state.keyword" type="search" placeholder="搜索视频"
                class="w-40 rounded-full border border-gray-300 py-1.5 pl-3 pr-9 text-sm outline-none focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden sm:w-56" />
            <button type="submit"
                class="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-gray-500 hover:text-blue-600"
                title="搜索" aria-label="搜索">
                <i :style="useIcon('mdi-light:magnify', 16)"></i>
            </button>
        </form>
        <button type="button"
            class="shrink-0 whitespace-nowrap rounded-full bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 sm:px-4"
            v-login="() => visible = true">发布视频</button>
    </header>
    <!-- 视频宫格 -->
    <div class="m-2 sm:m-4 md:m-8">
        <div v-if="state.loading" class="py-16 text-center text-sm text-gray-400">加载中...</div>
        <div v-else-if="!state.list.length" class="py-16 text-center text-sm text-gray-400">暂无视频</div>
        <div v-else
            class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            <div v-for="item in state.list" :key="item.uuid" class="video-card group">
                <router-link :to="detailPath(item)">
                    <div class="relative mb-3 aspect-video overflow-hidden rounded-lg bg-gray-100">
                        <img :src="useImage(item.image?.etag, 169)" :alt="item.title"
                            class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    </div>
                </router-link>
                <router-link :to="detailPath(item)"
                    class="mb-1 line-clamp-2 font-medium group-hover:text-blue-600">{{ item.title }}</router-link>
                <div class="flex items-center gap-2 text-sm text-gray-500">
                    <span class="line-clamp-1">{{ authorName(item) }}</span>
                    <span class="shrink-0 text-xs text-gray-400">{{ useTimeago(item.updated ?? item.created) }}</span>
                </div>
            </div>
        </div>
    </div>
    <!-- 发布视频弹窗 -->
    <DraftVideo v-model:visible="visible" @published="loadList" />
</template>
<script setup>
// 公共视频页:顶部菜单栏(含搜索框) + 视频宫格
const state = reactive({
    keyword: '',
    tab: 'all',
    tabs: [
        { key: 'all', label: '推荐' },
        { key: 'new', label: '最新' },
        { key: 'hot', label: '热门' },
    ],
    list: [],
    loading: true,
    visible: false,
}), { keyword, tab, tabs, list, loading, visible } = toRefs(state);
const route = useRoute();
const router = useRouter();
// 详情页地址
const detailPath = (item) => `/${item.user ?? item.account?.user ?? 'youloge'}/video/${item.uuid}`;
// 发布人昵称
const authorName = (item) => item.account?.name ?? 'Youloge 用户';
// 加载视频列表
const loadList = () => {
    state.loading = true;
    const q = route.query.q ?? '*';
    apiFetch('search/video', { q, offset: 0, limit: 20 }).then(({ hits = [] }) => {
        state.list = hits;
        state.loading = false;
    }).catch(() => {
        state.list = [];
        state.loading = false;
    });
};
// 提交搜索:写入 query 参数,由页面内部处理列表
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
