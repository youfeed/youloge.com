<template>
    <!-- 笔记详情:展示封面、正文、素材与评论 -->
    <div class="min-h-screen bg-gray-50 font-sans text-gray-900">
        <header class="sticky top-0 z-20 border-b border-gray-200 bg-white/90 backdrop-blur-sm">
            <div class="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
                <router-link to="/note" class="text-sm text-gray-600 no-underline hover:text-blue-600">
                    ← 返回笔记
                </router-link>
                <div class="flex items-center gap-2">
                    <button v-login="onFavorite" type="button"
                        class="rounded-full px-3 py-1 text-xs transition-colors"
                        :class="isFavorited ? 'bg-rose-50 text-rose-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'">
                        {{ isFavorited ? '已收藏' : '收藏' }}
                    </button>
                    <span class="text-sm text-gray-400">笔记详情</span>
                </div>
            </div>
        </header>
        <main class="mx-auto max-w-3xl px-4 py-8 sm:px-6">
            <div v-if="loading" class="rounded-xl border border-gray-200 bg-white p-6">
                <div class="animate-pulse space-y-4">
                    <div class="h-64 rounded bg-gray-200"></div>
                    <div class="h-6 w-2/3 rounded bg-gray-200"></div>
                    <div class="h-4 w-full rounded bg-gray-100"></div>
                    <div class="h-4 w-5/6 rounded bg-gray-100"></div>
                </div>
            </div>
            <div v-else-if="error" class="flex flex-col items-center gap-4 py-20 text-center">
                <div class="text-sm text-gray-500">{{ error }}</div>
                <button type="button"
                    class="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
                    @click="loadInfo">重试</button>
            </div>
            <article v-else-if="info.uuid" class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <img v-if="posterKey" :src="useImage(posterKey, 0)" :alt="info.title"
                    class="max-h-[520px] w-full bg-gray-100 object-contain" />
                <div class="px-5 py-6 sm:px-8">
                    <h1 class="text-xl font-bold leading-snug text-gray-900 sm:text-2xl">{{ info.title }}</h1>
                    <p class="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                        {{ info.description }}
                    </p>
                    <!-- 作者与元数据 -->
                    <div class="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
                        <img :src="useImage(info.account?.avatar, '80')" alt="avatar"
                            class="h-8 w-8 rounded-full border border-gray-200" />
                        <router-link :to="`/${authorUser}`"
                            class="text-sm font-medium text-gray-800 no-underline hover:text-blue-600">
                            {{ authorName }}
                        </router-link>
                        <span class="text-xs text-gray-400">{{ useTimeago(info.updated ?? info.created) }}</span>
                        <span v-if="locationText" class="text-xs text-gray-400">{{ locationText }}</span>
                        <span class="text-xs text-gray-400">{{ info.likes_count ?? 0 }} 赞</span>
                        <span class="text-xs text-gray-400">{{ info.discuss_count ?? 0 }} 评论</span>
                    </div>
                    <!-- 标签 -->
                    <div v-if="keywords.length" class="mt-4 flex flex-wrap gap-2">
                        <span v-for="keyword in keywords" :key="keyword"
                            class="rounded-sm bg-gray-100 px-2 py-1 text-xs text-gray-500">#{{ keyword }}</span>
                    </div>
                </div>
                <!-- 素材 -->
                <div v-if="materialImages.length" class="border-t border-gray-100 px-5 py-5 sm:px-8">
                    <div class="mb-3 text-sm font-medium text-gray-800">图片</div>
                    <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        <img v-for="(src, index) in materialImages" :key="`${src}-${index}`"
                            :src="useImage(src, 300)" :alt="`笔记图片 ${index + 1}`"
                            class="h-40 w-full rounded-md object-cover" />
                    </div>
                </div>
            </article>
            <!-- 评论区 -->
            <section v-if="info.uuid" class="mt-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <YouDiscuss :key="discussUuid" type="notes" :uuid="discussUuid" :cursor="discussCursor" />
            </section>
            <div v-else-if="!loading && !error && !info.uuid" class="py-20 text-center text-sm text-gray-400">未找到笔记</div>
        </main>
    </div>
</template>
<script setup>
// 笔记详情页:读取 notes/info 展示笔记内容与评论
const route = useRoute();
const state = reactive({
    params: {},
    loading: true,
    error: '',
    info: {},
});
const { loading, error, info } = toRefs(state);
// 图片标识:兼容字符串与素材对象
const imageKey = (entry) => {
    if (typeof entry === 'string') {
        return entry;
    }
    return entry?.etag ?? entry?.key ?? '';
};
// 封面
const posterKey = computed(() => imageKey(info.value.poster));
// 作者用户名
const authorUser = computed(() => info.value.account?.user ?? state.params.user ?? 'youloge');
// 作者昵称
const authorName = computed(() => info.value.account?.name ?? 'Youloge 用户');
// 地理位置
const locationText = computed(() => {
    const metadata = info.value.metadata;
    return [metadata?.city, metadata?.country].filter(Boolean).join(' · ');
});
// 关键词
const keywords = computed(() => Array.isArray(info.value.keywords) ? info.value.keywords : []);
// 素材图片:排除已作为封面展示的图片
const materialImages = computed(() => {
    if (!Array.isArray(info.value.material)) {
        return [];
    }
    return info.value.material.map(imageKey).filter((key) => key && key !== posterKey.value);
});
// 评论组件使用的笔记 UUID
const discussUuid = computed(() => String(state.params.uuid ?? info.value.uuid ?? ''));
// 评论初始游标:支持从 query 指定 cursor
const discussCursor = computed(() => String(route.query.cursor ?? ''));
const stateSubscribe = storeSubscribe();
// 是否已收藏
const isFavorited = computed(() => stateSubscribe.filter('note', discussUuid.value) === 1);
// 收藏/取消收藏
const onFavorite = () => {
    const uuid = discussUuid.value;
    if (!uuid) {
        return;
    }
    if (isFavorited.value) {
        stateSubscribe.cancel('note', uuid);
    } else {
        stateSubscribe.collect('note', uuid);
    }
};
// 加载笔记详情
const loadInfo = () => {
    state.loading = true;
    state.error = '';
    apiFetch('notes/info', { uuid: state.params.uuid }).then((result) => {
        state.info = result ?? {};
        document.title = `${state.info.title ?? '笔记详情'} - Youloge.com`;
    }).catch((err) => {
        state.error = err?.msg ?? err?.message ?? '笔记加载失败';
    }).finally(() => {
        state.loading = false;
    });
};
watch(() => route.params.uuid, () => {
    state.params = { ...route.params };
    loadInfo();
});
onMounted(() => {
    state.params = { ...route.params };
    loadInfo();
});
</script>
