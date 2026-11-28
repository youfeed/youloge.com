<template>
    <!-- 视频详情:抖音式全屏播放 + 右侧互动栏 -->
    <div class="relative flex h-screen w-full overflow-hidden bg-black text-white">
        <!-- 加载中 -->
        <div v-if="err === 0" class="flex h-full w-full items-center justify-center">
            <div class="i-line-md:loading-twotone-loop text-4xl text-gray-400"></div>
        </div>
        <!-- 加载失败 -->
        <div v-else-if="err !== 200" class="flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center">
            <div class="text-sm text-gray-300">{{ msg || '视频加载失败' }}</div>
            <button type="button" class="rounded-full border border-white/30 px-5 py-2 text-sm hover:bg-white/10"
                @click="loadMetadata">重试</button>
        </div>
        <template v-else>
            <!-- 视频区域 -->
            <div class="relative h-full min-w-0 flex-1">
                <video :src="videoSrc" :poster="posterSrc" class="h-full w-full object-contain" controls autoplay muted
                    playsinline preload="auto" controlslist="nodownload"></video>
                <!-- 渐变遮罩 -->
                <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40"></div>
                <!-- 顶部返回 -->
                <div class="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
                    <button type="button" class="rounded-full bg-black/30 px-3 py-1.5 text-sm hover:bg-black/50"
                        @click="router.back()">← 返回</button>
                    <button type="button" class="rounded-full bg-black/30 px-3 py-1.5 text-sm hover:bg-black/50"
                        @click="onComment">评论</button>
                </div>
                <!-- 右侧互动栏 -->
                <div class="absolute bottom-28 right-4 z-10 flex flex-col items-center gap-5">
                    <div class="relative mb-2">
                        <img :src="useImage(data.account?.avatar, '80')" alt="avatar"
                            class="h-12 w-12 rounded-full border-2 border-white object-cover" />
                        <YouFollow :uuid="data.account?.uuid" v-slot="{ status }">
                            <span v-if="status === 0"
                                class="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-rose-500 px-2 py-0.5 text-[10px]">关注</span>
                            <span v-else-if="status === 1"
                                class="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-white/60 px-2 py-0.5 text-[10px]">已关注</span>
                        </YouFollow>
                    </div>
                    <button type="button" class="flex flex-col items-center gap-1" @click="onLike">
                        <span class="text-3xl leading-none" :class="liked ? 'text-rose-500' : 'text-white'">♥</span>
                        <span class="text-xs">{{ likeCount }}</span>
                    </button>
                    <button type="button" class="flex flex-col items-center gap-1" @click="onComment">
                        <span class="text-3xl leading-none">💬</span>
                        <span class="text-xs">{{ data.discuss_count ?? 0 }}</span>
                    </button>
                    <button v-login="onFavorite" type="button" class="flex flex-col items-center gap-1">
                        <span class="text-3xl leading-none" :class="isFavorited ? 'text-amber-400' : 'text-white'">★</span>
                        <span class="text-xs">收藏</span>
                    </button>
                    <button v-copy="sharetext" type="button" class="flex flex-col items-center gap-1">
                        <span class="text-3xl leading-none">↗</span>
                        <span class="text-xs">分享</span>
                    </button>
                </div>
                <!-- 底部信息 -->
                <div class="absolute inset-x-0 bottom-0 z-10 p-5 pb-7 pr-20">
                    <div class="flex items-center gap-3">
                        <img :src="useImage(data.account?.avatar, '80')" alt="avatar"
                            class="h-10 w-10 rounded-full border border-white/70 object-cover" />
                        <div class="min-w-0">
                            <div class="truncate text-sm font-semibold">@{{ authorName }}</div>
                            <div class="text-xs text-white/70">
                                @{{ authorUser }} · {{ useTimeago(data.created) }} · {{ viewCount }} 次观看
                            </div>
                        </div>
                    </div>
                    <h1 class="mt-3 text-lg font-bold leading-snug">#{{ data.title }}</h1>
                    <p class="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-white/85">
                        {{ data.description }}
                    </p>
                    <div v-if="keywords.length" class="mt-2 flex flex-wrap gap-2">
                        <button v-for="keyword in keywords" :key="keyword" type="button"
                            class="rounded-full bg-white/15 px-2 py-0.5 text-xs text-white/80 hover:bg-white/25"
                            @click="onLabel(keyword)">#{{ keyword }}</button>
                    </div>
                </div>
            </div>
            <!-- 评论侧栏 -->
            <aside :class="panelOpen ? 'w-full sm:w-[360px]' : 'w-0'"
                class="shrink-0 overflow-hidden bg-white text-gray-900 transition-all duration-300">
                <div v-if="panelOpen" class="flex h-full w-full flex-col sm:w-[360px]">
                    <div class="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 px-4">
                        <span class="text-sm font-medium">评论</span>
                        <button type="button" class="rounded-full p-1 text-gray-500 hover:bg-gray-100" @click="onComment">
                            <span class="text-lg leading-none">×</span>
                        </button>
                    </div>
                    <div class="min-h-0 flex-1 overflow-y-auto p-4">
                        <YouDiscuss :key="discussUuid" type="video" :uuid="discussUuid" :cursor="discussCursor" />
                    </div>
                </div>
            </aside>
        </template>
    </div>
</template>
<script setup>
// 视频详情页:抖音式全屏播放,底部展示信息,右侧互动并展开评论
const route = useRoute();
const router = useRouter();
const stateSubscribe = storeSubscribe();
const state = reactive({
    uuid: '',
    err: 0,
    msg: '',
    data: {},
    panelOpen: false,
    liked: false,
});
const { err, msg, data, panelOpen, liked } = toRefs(state);
// 图片标识:兼容字符串与素材对象
const imageKey = (entry) => {
    if (typeof entry === 'string') {
        return entry;
    }
    return entry?.etag ?? entry?.key ?? '';
};
// 播放地址
const videoSrc = computed(() => {
    const material = Array.isArray(data.value.material) ? data.value.material : [];
    const video = material.find((item) => imageKey(item) && item?.type !== 'image');
    return data.value.href ?? data.value.url ?? imageKey(video) ?? '';
});
// 封面
const posterSrc = computed(() => {
    const key = imageKey(data.value.poster);
    return key ? useImage(key, 0) : '';
});
// 作者用户名
const authorUser = computed(() => data.value.account?.user ?? route.params.user ?? 'youloge');
// 作者昵称
const authorName = computed(() => data.value.account?.name ?? 'Youloge 用户');
// 观看数
const viewCount = computed(() => data.value.counter?.views ?? data.value.views ?? 0);
// 点赞数:本地交互叠加
const likeCount = computed(() => Number(data.value.likes_count ?? 0) + (liked.value ? 1 : 0));
// 关键词
const keywords = computed(() => Array.isArray(data.value.keywords) ? data.value.keywords : []);
// 是否已收藏
const isFavorited = computed(() => stateSubscribe.filter('video', state.uuid) === 1);
// 评论组件参数
const discussUuid = computed(() => String(state.uuid ?? data.value.uuid ?? ''));
const discussCursor = computed(() => String(route.query.cursor ?? ''));
// 分享文本
const sharetext = computed(() => [
    `视频：${data.value.title ?? ''}`,
    `网址：${typeof window === 'undefined' ? '' : window.location.href}`,
].join('\r\n'));
// 点赞:本地状态切换
const onLike = () => {
    liked.value = !liked.value;
};
// 收藏/取消收藏:走订阅 store
const onFavorite = () => {
    if (!state.uuid) {
        return;
    }
    if (isFavorited.value) {
        stateSubscribe.cancel('video', state.uuid);
    } else {
        stateSubscribe.collect('video', state.uuid);
    }
};
// 打开/关闭评论面板
const onComment = () => {
    panelOpen.value = !panelOpen.value;
};
// 关键词跳转
const onLabel = (keyword) => {
    router.push({ path: '/video/search', query: { label: keyword } });
};
// 加载视频详情
const loadMetadata = () => {
    state.err = 0;
    state.msg = '';
    apiFetch('video/info', { uuid: state.uuid }).then((result) => {
        state.data = result ?? {};
        state.err = 200;
        document.title = `${state.data.title ?? '视频详情'} - Youloge.com`;
    }).catch((err) => {
        state.err = err?.code ?? 500;
        state.msg = err?.message ?? '视频加载失败';
    });
};
watch(() => route.params.uuid, () => {
    state.uuid = String(route.params.uuid ?? '');
    state.panelOpen = false;
    state.liked = false;
    loadMetadata();
});
onMounted(() => {
    state.uuid = String(route.params.uuid ?? '');
    loadMetadata();
});
</script>
