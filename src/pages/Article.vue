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
            <input v-model="state.keyword" type="search" placeholder="搜索文章"
                class="w-40 rounded-full border border-gray-300 py-1.5 pl-3 pr-9 text-sm outline-none focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden sm:w-56" />
            <button type="submit"
                class="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-gray-500 hover:text-blue-600"
                title="搜索" aria-label="搜索">
                <i :style="useIcon('mdi-light:magnify', 16)"></i>
            </button>
        </form>
        <button type="button"
            class="shrink-0 whitespace-nowrap rounded-full bg-blue-600 px-4 py-1.5 text-sm text-white hover:bg-blue-700"
            v-login="()=>visible = true">发布文章</button>
    </header>
    <!-- 文章列表 -->
    <div class="mx-auto mt-8 max-w-3xl px-4 sm:px-6 md:px-8">
        <div v-if="state.loading" class="py-16 text-center text-sm text-gray-400">加载中...</div>
        <div v-else-if="!state.list.length" class="py-16 text-center text-sm text-gray-400">暂无文章</div>
        <div v-else class="flex flex-col gap-2 rounded-xl bg-white p-6 shadow-md">
            <div v-for="item in state.list" :key="item.uuid"
                class="article flex w-full border-b border-gray-200 py-4">
                <div v-if="item.poster" class="mr-2 h-14 w-14">
                    <img :src="useImage(item.poster, '80')" :alt="item.title" class="h-14 w-14 rounded-sm" />
                </div>
                <div class="flex-1">
                    <div class="line-clamp-1">
                        <router-link :to="detailPath(item)" class="text-gray-900">{{ item.title }}</router-link>
                    </div>
                    <div class="line-clamp-2">
                        <div class="text-sm text-gray-600">
                            <router-link :to="detailPath(item)" class="text-gray-900">{{ item.description }}</router-link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <!-- 发布文章弹窗 -->
        <DraftNews v-model:visible="visible" @published="loadList" />
    </div>
</template>
<script setup>
// 公共文章页:顶部菜单栏(含搜索框) + 文章列表
const state = reactive({
    keyword: '',
    tab: 'all',
    tabs: [
        { key: 'all', label: '推荐' },
        { key: 'tech', label: '科技' },
        { key: 'life', label: '生活' },
        { key: 'world', label: '国际' },
    ],
    list: [],
    loading: true,
    visible: false,
}), { keyword, tab, tabs, list, loading, visible } = toRefs(state);
const route = useRoute();
const router = useRouter();
// 详情页地址
const detailPath = (item) => `/${item.user ?? 'youloge'}/article/${item.uuid}`;
// 加载文章列表
const loadList = () => {
    state.loading = true;
    const q = route.query.q ?? '*';
    apiFetch('search/article', { q, offset: 0, limit: 20 }).then(({ hits = [] }) => {
        state.list = hits;
        state.loading = false;
    }).catch(() => {
        state.list = [];
        state.loading = false;
    });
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
