<template>
    <!-- 公共个人中心:资料头部 + 内容分类 Tab + 子页面 -->
    <div class="min-h-screen bg-gray-50 text-gray-900">
        <div v-if="err === 0" class="flex h-64 items-center justify-center">
            <div class="i-line-md:loading-twotone-loop text-3xl text-gray-400"></div>
        </div>
        <div v-else-if="err !== 200" class="flex h-64 flex-col items-center justify-center gap-3 text-center">
            <div class="text-sm text-gray-500">{{ msg }}</div>
            <button type="button"
                class="rounded-full border border-gray-300 px-4 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
                @click="loadProfile">重试</button>
        </div>
        <template v-else>
            <header class="border-b border-gray-200 bg-white">
                <div class="mx-auto max-w-5xl px-4 py-6 sm:px-6">
                    <div class="flex flex-wrap items-center justify-between gap-4">
                        <div class="flex min-w-0 items-center gap-3">
                            <img :src="useImage(profile.avatar, '80')" :alt="profile.name"
                                class="h-14 w-14 shrink-0 rounded-full border border-gray-200 object-cover" />
                            <div class="min-w-0">
                                <div class="flex flex-wrap items-center gap-2">
                                    <h1 class="truncate text-lg font-bold text-gray-900">{{ profile.name }}</h1>
                                    <span class="truncate text-sm text-gray-400">@{{ profile.user }}</span>
                                </div>
                                <div class="mt-1 truncate text-xs text-gray-400">
                                    {{ profile.uuid }} · {{ profile.mail }} · {{ profile.created }}
                                </div>
                            </div>
                        </div>
                        <div class="flex shrink-0 items-center gap-2">
                            <router-link :to="{ path: '/chat', query: { uuid: profile.uuid } }"
                                class="shrink-0 rounded-full border border-gray-300 px-4 py-1.5 text-sm text-gray-600 no-underline transition-colors hover:bg-gray-100">
                                聊天
                            </router-link>
                            <!-- 关注入口:由 YouFollow 提供登录与状态判断 -->
                            <YouFollow :uuid="profile.uuid" v-slot="{ status }">
                                <button type="button"
                                    class="shrink-0 rounded-full px-4 py-1.5 text-sm transition-colors"
                                    :class="status === 1 ? 'border border-gray-300 text-gray-500' : 'bg-blue-600 text-white hover:bg-blue-700'">
                                    {{ followText(status) }}
                                </button>
                            </YouFollow>
                        </div>
                    </div>
                    <!-- 内容分类导航 -->
                    <nav class="mt-5 flex gap-2 overflow-x-auto">
                        <router-link v-for="item in tabs" :key="item.key" :to="tabPath(item.key)"
                            class="whitespace-nowrap rounded-full px-3 py-1.5 text-sm no-underline transition-colors"
                            :class="isActive(item.key) ? 'bg-blue-600 font-semibold text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'">
                            {{ item.label }}
                        </router-link>
                    </nav>
                </div>
            </header>
            <main class="mx-auto max-w-5xl px-4 py-6 sm:px-6">
                <RouterView v-slot="{ Component }">
                    <component :is="Component" :key="route.fullPath" :profile="profile" />
                </RouterView>
            </main>
        </template>
    </div>
</template>
<script setup>
// 公共个人中心:加载公开资料,并把资料传递给各内容子页面
const route = useRoute();
const state = reactive({
    err: 0,
    msg: '',
    profile: {},
});
const { err, msg, profile } = toRefs(state);
// 内容分类
const tabs = [
    { key: 'home', label: '主页' },
    { key: 'article', label: '文章' },
    { key: 'feed', label: '贴文' },
    { key: 'note', label: '笔记' },
    { key: 'video', label: '视频' },
    { key: 'drive', label: '云盘' },
];
// 当前用户的根路径
const basePath = computed(() => `/${route.params.user ?? 'youloge'}`);
// 分类地址
const tabPath = (key) => key === 'home' ? basePath.value : `${basePath.value}/${key}`;
// 当前分类是否激活
const isActive = (key) => key === 'home'
    ? route.path === basePath.value
    : route.path === `${basePath.value}/${key}`;
// 关注按钮文案
const followText = (status) => {
    if (status === 1) {
        return '已关注';
    }
    if (status === -1) {
        return '处理中';
    }
    return '关注';
};
// 加载公开资料
const loadProfile = () => {
    state.err = 0;
    state.msg = '';
    const user = String(route.params.user ?? '');
    if (!user) {
        state.err = 404;
        state.msg = '用户未指定';
        return;
    }
    apiFetch('profile/user', { user }).then((result) => {
        state.profile = result ?? {};
        state.err = 200;
        document.title = `${state.profile.name ?? user} - Youloge.com`;
    }).catch((err) => {
        state.err = err?.code ?? 404;
        state.msg = err?.message ?? '用户未注册';
    });
};
watch(() => route.params.user, () => {
    loadProfile();
});
onMounted(() => {
    loadProfile();
});
</script>
