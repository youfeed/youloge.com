<template>
    <!-- 用户内容列表:按路由类型展示文章/贴文/笔记/视频/云盘 -->
    <section>
        <div class="mb-4 flex items-center justify-between">
            <h2 class="text-base font-semibold text-gray-900">{{ config.title }}</h2>
            <span v-if="!loading" class="text-xs text-gray-400">{{ list.length }} 条内容</span>
        </div>
        <div v-if="loading" class="rounded-xl border border-gray-200 bg-white py-20 text-center text-sm text-gray-400">
            加载中...
        </div>
        <div v-else-if="error" class="rounded-xl border border-gray-200 bg-white py-20 text-center text-sm text-gray-500">
            {{ error }}
        </div>
        <div v-else-if="!list.length"
            class="rounded-xl border border-gray-200 bg-white py-20 text-center text-sm text-gray-400">
            该用户还没有发布{{ config.title }}
        </div>
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <article v-for="item in list" :key="`${type}-${item.uuid}`"
                class="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                <router-link :to="detailPath(item)" class="block no-underline">
                    <div class="relative aspect-video overflow-hidden bg-gray-100">
                        <img v-if="coverKey(item)" :src="useImage(coverKey(item), 300)" :alt="titleOf(item)"
                            class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                        <div v-else class="flex h-full items-center justify-center text-4xl text-gray-300">★</div>
                    </div>
                    <div class="p-3">
                        <h3 class="line-clamp-2 text-sm font-medium leading-snug text-gray-900">{{ titleOf(item) }}</h3>
                        <p class="mt-1 text-xs text-gray-400">{{ authorOf(item) }} · {{ useTimeago(item.created) }}</p>
                    </div>
                </router-link>
            </article>
        </div>
    </section>
</template>
<script setup>
// 用户内容子页面:由路由 meta 决定内容类型,按当前用户过滤搜索结果
const route = useRoute();
const props = defineProps({
    profile: { type: Object, default: () => ({}) },
});
const state = reactive({
    list: [],
    loading: true,
    error: '',
});
const { list, loading, error } = toRefs(state);
// 各内容类型的数据源与详情路由
const contentConfig = {
    article: { title: '文章', api: 'search/article', params: { q: '*', offset: 0, limit: 50 }, listKey: 'hits', path: 'article' },
    feed: { title: '贴文', api: 'discuss/feed', params: { mode: 'tweet', cursor: '', limit: 50 }, listKey: 'data', path: 'feed' },
    note: { title: '笔记', api: 'search/notes', params: { q: '*', offset: 0, limit: 50 }, listKey: 'hits', path: 'note' },
    video: { title: '视频', api: 'search/video', params: { q: '*', offset: 0, limit: 50 }, listKey: 'hits', path: 'video' },
    drive: { title: '云盘', api: 'search/drive', params: { q: '*', offset: 0, limit: 50 }, listKey: 'hits', path: 'drive' },
};
// 当前内容类型
const type = computed(() => String(route.meta.contentType ?? 'article'));
// 当前类型配置
const config = computed(() => contentConfig[type.value] ?? contentConfig.article);
// 作者数字 ID:article 的 account 是数字,其余类型是对象
const authorUuid = (item) => typeof item?.account === 'object' ? item.account?.uuid : item?.account;
// 作者用户名
const authorUser = (item) => typeof item?.account === 'object' ? item.account?.user : item?.user;
// 是否属于当前用户
const isMine = (item) => {
    const uuid = String(props.profile?.uuid ?? '');
    const user = String(route.params.user ?? props.profile?.user ?? '');
    return (uuid !== '' && String(authorUuid(item) ?? '') === uuid)
        || (user !== '' && String(authorUser(item) ?? '') === user)
        || (user !== '' && String(item?.user ?? '') === user);
};
// 图片标识:兼容字符串与素材对象
const imageKey = (entry) => {
    if (typeof entry === 'string') {
        return entry;
    }
    return entry?.etag ?? entry?.key ?? entry?.url ?? '';
};
// 封面:贴文取第一张配图,其余类型取封面字段
const coverKey = (item) => {
    if (type.value === 'feed') {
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
    if (type.value === 'feed') {
        return contentText(item) || '未命名贴文';
    }
    return String(item.title ?? item.description ?? `${config.value.title} #${item.uuid}`);
};
// 作者文案
const authorOf = (item) => {
    if (typeof item?.account === 'object') {
        return item.account?.name ?? item.account?.user ?? props.profile?.name ?? 'Youloge 用户';
    }
    return props.profile?.name ?? route.params.user ?? 'Youloge 用户';
};
// 详情地址
const detailPath = (item) => {
    const user = authorUser(item) ?? route.params.user ?? 'youloge';
    return `/${user}/${config.value.path}/${item.uuid}`;
};
// 加载并过滤当前用户内容
const loadList = () => {
    state.loading = true;
    state.error = '';
    apiFetch(config.value.api, { ...config.value.params }).then((result) => {
        const raw = config.value.listKey === 'data' ? result?.data : result?.hits;
        const rows = Array.isArray(raw) ? raw : [];
        state.list = rows.filter(isMine);
    }).catch((err) => {
        state.error = err?.message ?? '内容加载失败';
        state.list = [];
    }).finally(() => {
        state.loading = false;
    });
};
watch([type, () => props.profile?.uuid], () => {
    loadList();
}, { immediate: true });
</script>
