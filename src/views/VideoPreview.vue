<template>
    <!-- 视频详情:抖音式全屏播放 + 右侧互动栏 -->
    <div ref="pageRef" class="relative flex h-screen w-full overflow-hidden bg-black text-white">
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
                <video ref="videoRef" :poster="posterSrc" class="h-full w-full cursor-pointer object-contain" autoplay muted
                    playsinline preload="auto" controlslist="nodownload" @click="togglePlay" @timeupdate="onTimeUpdate"
                    @loadedmetadata="onLoadedMetadata" @volumechange="onVolumeChange" @play="playing = true"
                    @pause="playing = false" @ended="playing = false"></video>
                <!-- 渐变遮罩 -->
                <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40"></div>
                <!-- 暂停时中央播放按钮 -->
                <button v-if="!playing" type="button" aria-label="播放"
                    class="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/60"
                    @click="togglePlay"><i :style="useIcon('mdi:play', 32)"></i></button>
                <!-- 顶部:左上关闭,右上分集与清晰度 -->
                <div class="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-4">
                    <button type="button" aria-label="关闭"
                        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/30 text-lg leading-none text-white hover:bg-black/50"
                        @click="router.back()">×</button>
                    <select v-if="materialList.length > 1" v-model.number="activeMaterialIndex"
                        class="max-w-[7rem] rounded-full bg-black/30 px-2 py-1.5 text-xs text-white outline-none"
                        title="选择分集">
                        <option v-for="(item, index) in materialList" :key="item?.uuid ?? index" :value="index">
                            第 {{ index + 1 }} 集
                        </option>
                    </select>
                </div>
                <!-- 右侧互动栏:抖音式竖排 -->
                <div class="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center gap-5">
                    <div class="relative mb-1">
                        <img :src="useImage(data.account?.avatar, '80')" alt="avatar"
                            class="h-11 w-11 rounded-full border-2 border-white object-cover" />
                        <YouFollow :uuid="data.account?.uuid" v-slot="{ status }">
                            <span v-if="status === 0"
                                class="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-rose-500 px-2 py-0.5 text-[10px]">关注</span>
                            <span v-else-if="status === 1"
                                class="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-white/60 px-2 py-0.5 text-[10px]">已关注</span>
                        </YouFollow>
                    </div>
                    <button type="button" class="flex flex-col items-center gap-1" @click="onLike">
                        <span class="text-3xl leading-none" :class="liked ? 'text-rose-500' : 'text-white'">♥</span>
                        <span class="text-[11px]">{{ formatCount(likeCount) }}</span>
                    </button>
                    <button type="button" class="flex flex-col items-center gap-1" @click="onComment">
                        <span class="text-3xl leading-none">💬</span>
                        <span class="text-[11px]">{{ formatCount(commentCount) }}</span>
                    </button>
                    <button v-login="onFavorite" type="button" class="flex flex-col items-center gap-1">
                        <span class="text-3xl leading-none" :class="isFavorited ? 'text-amber-400' : 'text-white'">★</span>
                        <span class="text-[11px]">{{ formatCount(favoriteCount) }}</span>
                    </button>
                    <button v-copy="sharetext" type="button" class="flex flex-col items-center gap-1">
                        <span class="text-3xl leading-none">↗</span>
                        <span class="text-[11px]">{{ formatCount(shareCount) }}</span>
                    </button>
                </div>
                <!-- 底部信息:作者/文案/标签/合集 -->
                <div class="absolute inset-x-0 bottom-24 z-10 max-w-[calc(100%-5rem)] px-4">
                    <div class="text-sm font-semibold">@{{ authorName }}</div>
                    <div class="mt-0.5 text-xs text-white/70">{{ useTimeago(data.created) }}</div>
                    <h1 class="mt-2 text-base font-semibold leading-snug">{{ data.title }}</h1>
                    <p class="mt-1 line-clamp-2 whitespace-pre-wrap text-sm leading-relaxed text-white/85">
                        {{ data.description }}
                    </p>
                    <div v-if="keywords.length" class="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs text-white/80">
                        <button v-for="keyword in keywords" :key="keyword" type="button"
                            class="hover:text-white" @click="onLabel(keyword)">#{{ keyword }}</button>
                    </div>
                    <div v-if="materialList.length > 1"
                        class="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-white/80">
                        合集 · 共 {{ materialList.length }} 集 · 当前第 {{ activeMaterialIndex + 1 }} 集
                    </div>
                </div>
                <!-- 底部控制条:进度单独一行,控制项分列两端 -->
                <div class="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 to-transparent px-4 pb-3 pt-6">
                    <input type="range" min="0" max="100" step="0.1" :value="progress"
                        class="h-1.5 w-full cursor-pointer accent-white" title="播放进度" @input="onSeek" />
                    <div class="mt-2 flex items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <span class="text-[11px] tabular-nums text-white/80">
                                {{ formatTime(currentTime) }} / {{ formatTime(duration) }}
                            </span>
                            <div class="flex items-center gap-2">
                                <button type="button" class="text-white" :title="muted ? '取消静音' : '静音'" @click="toggleMute">
                                    <i :style="useIcon(muted ? 'mdi:volume-mute' : 'mdi:volume-high', 16)"></i>
                                </button>
                                <input type="range" min="0" max="1" step="0.05" :value="volume"
                                    class="h-1 w-16 cursor-pointer accent-white" title="音量" @input="onVolumeInput" />
                            </div>
                        </div>
                        <div class="flex items-center gap-2">
                            <div v-if="qualityOptions.length > 1" class="relative">
                                <button type="button"
                                    class="flex items-center rounded-full bg-black/35 px-2 py-1 text-[11px] text-white/90 ring-1 ring-white/10 backdrop-blur-sm transition hover:bg-black/55"
                                    :title="`清晰度：${activeQualityLabel}`" @click.stop="toggleMenu('quality')">
                                    {{ activeQualityLabel }}
                                </button>
                                <div v-if="openMenu === 'quality'"
                                    class="absolute bottom-full right-0 mb-2 w-28 rounded-xl border border-white/10 bg-neutral-900/95 p-1 shadow-xl shadow-black/50 backdrop-blur"
                                    @click.stop>
                                    <div class="px-2 py-1 text-[10px] tracking-wide text-white/40">清晰度</div>
                                    <button v-for="item in qualityOptions" :key="item.value" type="button"
                                        class="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] transition hover:bg-white/10"
                                        :class="item.value === activeQuality ? 'text-white' : 'text-white/70'"
                                        @click.stop="selectQuality(item.value)">
                                        <span>{{ item.label }}</span>
                                        <span v-if="item.value === activeQuality" class="text-emerald-400">✓</span>
                                    </button>
                                </div>
                            </div>
                            <div class="relative">
                                <button type="button"
                                    class="flex items-center gap-1 rounded-full bg-black/35 px-2 py-1 text-[11px] text-white/90 ring-1 ring-white/10 backdrop-blur-sm transition hover:bg-black/55"
                                    :title="`倍速：${playbackRate}x`" @click.stop="toggleMenu('rate')">
                                    <i :style="useIcon('mdi:speedometer', 14)"></i>
                                    <span>{{ playbackRate }}x</span>
                                </button>
                                <div v-if="openMenu === 'rate'"
                                    class="absolute bottom-full right-0 mb-2 w-24 rounded-xl border border-white/10 bg-neutral-900/95 p-1 shadow-xl shadow-black/50 backdrop-blur"
                                    @click.stop>
                                    <div class="px-2 py-1 text-[10px] tracking-wide text-white/40">播放倍速</div>
                                    <button v-for="rate in playbackRates" :key="rate" type="button"
                                        class="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] transition hover:bg-white/10"
                                        :class="rate === playbackRate ? 'text-white' : 'text-white/70'"
                                        @click.stop="selectRate(rate)">
                                        <span>{{ rate }}x</span>
                                        <span v-if="rate === playbackRate" class="text-emerald-400">✓</span>
                                    </button>
                                </div>
                            </div>
                            <button type="button" class="text-white" :title="fullscreen ? '退出全屏' : '全屏'"
                                @click="toggleFullscreen">
                                <i :style="useIcon(fullscreen ? 'mdi:fullscreen-exit' : 'mdi:fullscreen', 16)"></i>
                            </button>
                        </div>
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
    // 分集索引与清晰度:对应 material 数组下标和 links 的键
    activeMaterialIndex: 0,
    qualityKey: '',
    // 自绘播放控制条状态
    currentTime: 0,
    duration: 0,
    muted: true,
    volume: 1,
    playing: false,
    playbackRate: 1,
    fullscreen: false,
    // 底部控制条当前展开的弹层
    openMenu: '',
}), { err, msg, data, panelOpen, liked, activeMaterialIndex, qualityKey, currentTime, duration, muted, volume, playing, playbackRate, fullscreen, openMenu } = toRefs(state);
// 页面根节点:全屏作用于整个详情页,保留互动栏与控制条
const pageRef = ref(null);
// 视频元素:hls.js 需要直接挂载原生 video
const videoRef = ref(null);
// hls.js 实例:切换分集/清晰度时销毁重建
let hlsInstance = null;
let hlsLoader = null;
// 图片标识:兼容字符串与素材对象
const imageKey = (entry) => {
    if (typeof entry === 'string') {
        return entry;
    }
    return entry?.etag ?? entry?.key ?? '';
};
// 分集列表:仅保留带播放源的 material
const materialList = computed(() => {
    const list = Array.isArray(data.value.material) ? data.value.material : [];
    return list.filter((item) => item?.links && Object.keys(item.links).length > 0);
});
// 当前分集
const currentMaterial = computed(() => materialList.value[activeMaterialIndex.value] ?? materialList.value[0] ?? null);
// 清晰度选项:links 的键即点播源,m3u8 由播放器按清晰度切换
const qualityOptions = computed(() => {
    const links = currentMaterial.value?.links ?? {};
    return Object.entries(links)
        .filter(([, url]) => Boolean(url))
        .map(([key]) => ({ value: key, label: qualityLabel(key) }));
});
// 清晰度文案
const qualityLabel = (key) => ({
    original: '原画',
    '1080p': '1080P',
    '720p': '720P',
    '480p': '480P',
    '360p': '360P',
}[key] ?? String(key ?? '').toUpperCase());
// 当前清晰度:切换分集后回退到第一个可用源
const activeQuality = computed(() => qualityOptions.value.some((item) => item.value === qualityKey.value)
    ? qualityKey.value
    : (qualityOptions.value[0]?.value ?? ''));
// 当前清晰度文案
const activeQualityLabel = computed(() => qualityOptions.value.find((item) => item.value === activeQuality.value)?.label ?? '清晰度');
// 播放地址
const videoSrc = computed(() => currentMaterial.value?.links?.[activeQuality.value] ?? data.value.href ?? data.value.url ?? '');
// 播放进度百分比
const progress = computed(() => {
    const total = Number(duration.value ?? 0);
    if (!Number.isFinite(total) || total <= 0) {
        return 0;
    }
    return Math.min(100, Math.max(0, Number(currentTime.value ?? 0) / total * 100));
});
// 封面:直接使用 image.etag
const posterSrc = computed(() => {
    const key = imageKey(data.value.image);
    return key ? useImage(key, 0) : '';
});
// 作者昵称
const authorName = computed(() => data.value.account?.name ?? 'Youloge 用户');
// 点赞数:本地交互叠加
const likeCount = computed(() => Number(data.value.likes_count ?? 0) + (liked.value ? 1 : 0));
// 评论数
const commentCount = computed(() => Number(data.value.discuss_count ?? data.value.stat?.reply ?? 0));
// 收藏数
const favoriteCount = computed(() => Number(data.value.stat?.picks ?? 0));
// 分享数
const shareCount = computed(() => Number(data.value.stat?.share ?? 0));
// 数量格式化:超过一万显示 x.x万
const formatCount = (value) => {
    const count = Number(value ?? 0);
    return count >= 10000 ? `${(count / 10000).toFixed(1)}万` : String(count);
};
// 可选倍速
const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2];
// 切换自定义菜单:再次点击同一入口时收起
const toggleMenu = (name) => {
    openMenu.value = openMenu.value === name ? '' : name;
};
// 选择清晰度后关闭菜单,播放源由 videoSrc 监听器重建
const selectQuality = (value) => {
    qualityKey.value = value;
    openMenu.value = '';
};
// 选择倍速后关闭菜单,倍速由 playbackRate 监听器同步
const selectRate = (rate) => {
    playbackRate.value = rate;
    openMenu.value = '';
};
// 点击控制条以外的区域时收起菜单
const onDocumentClick = () => {
    openMenu.value = '';
};
// 关键词:兼容字符串与 {uuid,name} 对象
const keywords = computed(() => {
    const list = Array.isArray(data.value.keywords) ? data.value.keywords : [];
    return list.map((item) => typeof item === 'string' ? item : (item?.name ?? '')).filter(Boolean);
});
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
// 加载 hls.js:m3u8 在不支持原生 HLS 的浏览器中需要 hls.js
const loadHls = () => {
    if (window.Hls) {
        return Promise.resolve(window.Hls);
    }
    if (hlsLoader) {
        return hlsLoader;
    }
    hlsLoader = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://web.sdk.qcloud.com/player/tcplayer/release/v4.2.1/libs/hls.min.0.13.2m.js';
        script.onload = () => resolve(window.Hls);
        script.onerror = () => {
            hlsLoader = null;
            reject(new Error('HLS 播放器加载失败'));
        };
        document.head.appendChild(script);
    });
    return hlsLoader;
};
// 挂载播放源:m3u8 优先走 hls.js,其余格式直接交给 video
const setupPlayer = async (src) => {
    const video = videoRef.value;
    if (!video || !src) {
        return;
    }
    state.currentTime = 0;
    state.duration = 0;
    state.playing = false;
    if (hlsInstance) {
        hlsInstance.destroy();
        hlsInstance = null;
    }
    const isM3u8 = /\.m3u8(?:[?#]|$)/i.test(src);
    if (!isM3u8 || video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
        video.load();
        video.play().catch(() => {});
        return;
    }
    try {
        const Hls = await loadHls();
        // 加载脚本期间可能已切换分集或清晰度,避免挂载过期地址
        if (!videoRef.value || videoSrc.value !== src) {
            return;
        }
        hlsInstance = new Hls({ enableWorker: true });
        hlsInstance.loadSource(src);
        hlsInstance.attachMedia(video);
        hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
            video.play().catch(() => {});
        });
        hlsInstance.on(Hls.Events.ERROR, (event, data) => {
            if (!data?.fatal) {
                return;
            }
            hlsInstance?.destroy();
            hlsInstance = null;
            useMessage().error('视频加载失败');
        });
    } catch (err) {
        useMessage().error(err?.message ?? '播放器加载失败');
    }
};
// 切换分集时重置到该分集的第一个可用清晰度
watch(currentMaterial, (material) => {
    qualityKey.value = Object.keys(material?.links ?? {})[0] ?? '';
});
// 播放地址变化后重新挂载
watch(videoSrc, (src) => {
    nextTick(() => setupPlayer(src));
});
// 倍速变化后同步到视频元素
watch(playbackRate, (rate) => {
    if (videoRef.value) {
        videoRef.value.playbackRate = Number(rate) || 1;
    }
});
// 时间格式化:mm:ss
const formatTime = (value) => {
    const total = Math.max(0, Math.floor(Number(value ?? 0)));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};
// 播放/暂停
const togglePlay = () => {
    const video = videoRef.value;
    if (!video) {
        return;
    }
    if (video.paused) {
        video.play().catch(() => {});
    } else {
        video.pause();
    }
};
// 拖动进度条
const onSeek = (event) => {
    const video = videoRef.value;
    const total = Number(duration.value ?? 0);
    if (!video || !Number.isFinite(total) || total <= 0) {
        return;
    }
    const percent = Math.min(100, Math.max(0, Number(event.target.value ?? 0)));
    video.currentTime = total * percent / 100;
    currentTime.value = video.currentTime;
};
// 静音切换
const toggleMute = () => {
    const video = videoRef.value;
    if (!video) {
        return;
    }
    video.muted = !video.muted;
    muted.value = video.muted;
};
// 全屏切换:整页全屏,而非仅 video 元素
const toggleFullscreen = () => {
    if (document.fullscreenElement) {
        document.exitFullscreen?.();
        return;
    }
    pageRef.value?.requestFullscreen?.();
};
// 同步全屏状态
const onFullscreenChange = () => {
    fullscreen.value = Boolean(document.fullscreenElement);
};
// 同步视频事件
const onTimeUpdate = (event) => {
    currentTime.value = event.target.currentTime;
};
const onLoadedMetadata = (event) => {
    duration.value = Number(event.target.duration ?? 0);
};
const onVolumeChange = (event) => {
    muted.value = Boolean(event.target.muted);
    volume.value = Number(event.target.volume ?? 1);
};
// 音量滑块:拖到 0 自动静音,拖回大于 0 自动取消静音
const onVolumeInput = (event) => {
    const value = Math.min(1, Math.max(0, Number(event.target.value ?? 1)));
    const video = videoRef.value;
    if (video) {
        video.volume = value;
        video.muted = value === 0;
    }
    volume.value = value;
    muted.value = value === 0;
};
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
    state.activeMaterialIndex = 0;
    state.qualityKey = '';
    state.openMenu = '';
    loadMetadata();
});
onMounted(() => {
    state.uuid = String(route.params.uuid ?? '');
    loadMetadata();
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('click', onDocumentClick);
});
onUnmounted(() => {
    if (hlsInstance) {
        hlsInstance.destroy();
        hlsInstance = null;
    }
    document.removeEventListener('fullscreenchange', onFullscreenChange);
    document.removeEventListener('click', onDocumentClick);
});
</script>
