<template>
    <!-- 顶部菜单栏:小屏搜索图标 / 搜索态,sm 以上完整搜索框 -->
    <header
        class="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur-sm">
        <!-- 小屏搜索态:关闭搜索 + 搜索框 + 搜索按钮 -->
        <form v-if="searchOpen" class="relative flex w-full items-center gap-2 sm:hidden" @submit.prevent="onSearch">
            <button type="button" class="shrink-0 rounded-full p-1 text-xl leading-none text-gray-500 hover:bg-gray-100"
                title="关闭搜索" aria-label="关闭搜索" @click="closeSearch">×</button>
            <input ref="searchInput" v-model="state.keyword" type="search" placeholder="搜索云盘资源"
                class="min-w-0 flex-1 rounded-full border border-gray-300 py-1.5 pl-3 pr-9 text-sm outline-none focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden" />
            <button type="submit"
                class="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-gray-500 hover:text-blue-600"
                title="搜索" aria-label="搜索">
                <i :style="useIcon('mdi-light:magnify', 16)"></i>
            </button>
        </form>
        <!-- 小屏常规态:分类导航 + 搜索图标 + 发布按钮 -->
        <div v-else class="flex w-full items-center gap-2 sm:hidden">
            <nav class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                <button v-for="item in state.tabs" :key="item.key" type="button"
                    class="whitespace-nowrap rounded-md px-3 py-1.5 text-sm hover:bg-gray-100"
                    :class="item.key === state.tab ? 'bg-blue-50 font-semibold text-blue-600' : 'text-gray-600'"
                    @click="state.tab = item.key">
                    {{ item.label }}
                </button>
            </nav>
            <button type="button" class="shrink-0 rounded-full p-2 text-gray-500 hover:bg-gray-100"
                title="搜索" aria-label="搜索" @click="openSearch">
                <i :style="useIcon('mdi-light:magnify', 20)"></i>
            </button>
            <button type="button"
                class="shrink-0 whitespace-nowrap rounded-full bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
                v-login="() => state.visible = true">发布资源</button>
        </div>
        <!-- 大屏完整态:分类导航 + 搜索框 + 发布按钮 -->
        <div class="hidden w-full items-center gap-3 sm:flex">
            <nav class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                <button v-for="item in state.tabs" :key="item.key" type="button"
                    class="whitespace-nowrap rounded-md px-3 py-1.5 text-sm hover:bg-gray-100"
                    :class="item.key === state.tab ? 'bg-blue-50 font-semibold text-blue-600' : 'text-gray-600'"
                    @click="state.tab = item.key">
                    {{ item.label }}
                </button>
            </nav>
            <form class="relative flex items-center" @submit.prevent="onSearch">
                <input v-model="state.keyword" type="search" placeholder="搜索云盘资源"
                    class="w-40 rounded-full border border-gray-300 py-1.5 pl-3 pr-9 text-sm outline-none focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden lg:w-56" />
                <button type="submit"
                    class="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-gray-500 hover:text-blue-600"
                    title="搜索" aria-label="搜索">
                    <i :style="useIcon('mdi-light:magnify', 16)"></i>
                </button>
            </form>
            <button type="button"
                class="shrink-0 whitespace-nowrap rounded-full bg-blue-600 px-4 py-1.5 text-sm text-white hover:bg-blue-700"
                v-login="() => state.visible = true">发布资源</button>
        </div>
    </header>
    <!-- 云盘资源列表 -->
    <div class="mx-auto mt-8 max-w-6xl px-4 sm:px-6 md:px-8">
        <div v-if="state.loading" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="n in 6" :key="n"
                class="animate-pulse overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div class="aspect-[16/10] bg-gray-100"></div>
                <div class="space-y-3 p-4">
                    <div class="h-4 w-3/4 rounded bg-gray-100"></div>
                    <div class="h-3 w-full rounded bg-gray-100"></div>
                    <div class="h-3 w-1/2 rounded bg-gray-100"></div>
                </div>
            </div>
        </div>
        <div v-else-if="!state.list.length"
            class="rounded-xl border border-gray-200 bg-white py-20 text-center text-sm text-gray-400 shadow-sm">
            暂无资源
        </div>
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <router-link v-for="item in state.list" :key="item.uuid" :to="detailPath(item)"
                class="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
                <div class="aspect-[16/10] overflow-hidden bg-gray-100">
                    <img v-if="coverKey(item)" :src="useImage(coverKey(item), 300)" :alt="item.title"
                        class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    <div v-else class="flex h-full items-center justify-center gap-2 text-gray-400">
                        <i :style="useIcon('mdi:image-off-outline', 24)"></i>
                        <span class="text-xs">暂无封面</span>
                    </div>
                </div>
                <div class="flex min-w-0 flex-1 flex-col p-4">
                    <div class="flex items-start justify-between gap-2">
                        <h3 class="line-clamp-2 text-sm font-semibold leading-6 text-gray-900 group-hover:text-blue-600">
                            {{ item.title }}
                        </h3>
                        <span class="shrink-0 text-sm font-semibold text-red-500">#{{ item.amount }} RGB</span>
                    </div>
                    <p class="mt-2 line-clamp-2 text-xs leading-5 text-gray-500">
                        {{ item.description || '暂无描述' }}
                    </p>
                    <div v-if="item.keywords?.length" class="mt-3 flex flex-wrap gap-1.5">
                        <span v-for="keyword in item.keywords" :key="keyword"
                            class="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-500">#{{ keyword }}</span>
                    </div>
                    <div class="mt-auto flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-gray-400">
                        <span class="flex min-w-0 items-center gap-1.5">
                            <img v-if="item.account?.avatar" :src="useImage(item.account.avatar, 80)" alt="头像"
                                class="h-5 w-5 shrink-0 rounded-full" />
                            <span class="truncate">{{ item.account?.name }}@{{ item.account?.user }}</span>
                        </span>
                        <span class="shrink-0">{{ useTimeago(item.updated ?? item.created) }}</span>
                    </div>
                </div>
            </router-link>
        </div>
    </div>
    <!-- 发布资源窗口:草稿由 storeDrive 维护 -->
    <DriftDrive v-model:visible="state.visible" @published="loadList" />
</template>
<script setup>
// 公共云盘页:顶部菜单栏(含搜索框) + 资源列表
const state = reactive({
    keyword: '',
    tab: 'all',
    tabs: [
        { key: 'all', label: '全部' },
        { key: 'doc', label: '文档' },
        { key: 'media', label: '影音' },
        { key: 'other', label: '其他' },
    ],
    list: [],
    loading: true,
    visible: false,
    searchOpen: false,
}), { keyword, tab, tabs, list, loading, searchOpen } = toRefs(state);
const route = useRoute();
const router = useRouter();
// 搜索输入框:展开搜索态后自动聚焦
const searchInput = ref(null);
// 展开小屏搜索态并聚焦输入框
const openSearch = () => {
    state.searchOpen = true;
    nextTick(() => searchInput.value?.focus());
};
// 收起小屏搜索态
const closeSearch = () => {
    state.searchOpen = false;
};
// 详情页地址
const detailPath = (item) => `/${item.account?.user ?? item.user ?? 'youloge'}/drive/${item.uuid}`;
// 列表封面标识:兼容 image 字符串与 etag 对象
const coverKey = (item) => typeof item?.image === 'string'
    ? item.image
    : (item?.image?.etag ?? '');
// 加载资源列表
const loadList = () => {
    state.loading = true;
    const q = route.query.q ?? '*';
    apiFetch('search/drive', { q, offset: 0, limit: 20 }).then(({ hits = [] }) => {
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
