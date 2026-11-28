<template>
    <!-- 个人中心:当前登录用户的资料概览与快捷入口 -->
    <div class="min-h-screen bg-gray-50 py-8">
        <div class="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
            <!-- 未登录引导 -->
            <section v-if="!isLogin" class="rounded-lg border border-gray-200 bg-white p-6 text-center">
                <p class="text-sm text-gray-500">登录后即可查看个人中心。</p>
                <button type="button"
                    class="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                    @click="onLogin">登录</button>
            </section>
            <template v-else>
                <!-- 资料概览 -->
                <section class="rounded-lg border border-gray-200 bg-white">
                    <div class="flex flex-wrap items-center gap-4 border-b border-gray-100 px-6 py-5">
                        <img :src="useImage(stateProfile.avatar, '80')" alt="avatar"
                            class="h-16 w-16 shrink-0 rounded-full border border-gray-200 object-cover" />
                        <div class="min-w-0 flex-1">
                            <h1 class="text-lg font-bold text-gray-900">个人中心</h1>
                            <div class="mt-1 truncate text-sm text-gray-600">
                                {{ stateProfile.name }} · @{{ stateProfile.user }}
                            </div>
                            <div class="mt-1 truncate text-xs text-gray-400">
                                {{ stateProfile.uuid }} · {{ stateProfile.mail }}
                            </div>
                        </div>
                    </div>
                    <div class="flex flex-wrap gap-2 px-6 py-4">
                        <router-link to="/"
                            class="rounded-full border border-gray-300 px-4 py-1.5 text-sm text-gray-600 no-underline hover:bg-gray-100">
                            返回首页
                        </router-link>
                    </div>
                </section>
                <!-- 快捷入口 -->
                <section class="rounded-lg border border-gray-200 bg-white">
                    <div class="border-b border-gray-100 px-6 py-4">
                        <h2 class="text-base font-bold text-gray-900">快捷入口</h2>
                    </div>
                    <div class="grid grid-cols-2 gap-3 p-6 sm:grid-cols-3">
                        <router-link v-for="item in shortcuts" :key="item.path" :to="item.path"
                            class="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-700 no-underline transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700">
                            <i :style="useIcon(item.icon, 18)" class="shrink-0"></i>
                            <span class="truncate">{{ item.label }}</span>
                        </router-link>
                    </div>
                </section>
            </template>
        </div>
    </div>
</template>
<script setup>
// 个人中心:展示当前用户资料,集中提供内容与账户快捷入口
const stateProfile = storeProfile();
const isLogin = computed(() => Boolean(stateProfile.uuid));
const homePath = computed(() => `/${stateProfile.user || stateProfile.uuid || 'youloge'}`);
const shortcuts = computed(() => [
    { label: '我的主页', path: homePath.value, icon: 'mdi:account' },
    { label: '我的贴文', path: `${homePath.value}/feed`, icon: 'mdi:note-text' },
    { label: '我的笔记', path: `${homePath.value}/note`, icon: 'mdi:notebook' },
    { label: '我的视频', path: `${homePath.value}/video`, icon: 'mdi:video' },
    { label: '我的文章', path: `${homePath.value}/article`, icon: 'mdi:file-document' },
    { label: '我的云盘', path: `${homePath.value}/drive`, icon: 'mdi:cloud' },
    { label: '我的收藏', path: '/history', icon: 'mdi:heart' },
    { label: '聊天', path: '/chat', icon: 'mdi:chat' },
    { label: '账户设置', path: '/setting', icon: 'mdi:cog' },
]);
// 登录
const youPlus = YouPlus();
const onLogin = () => {
    youPlus.useLogin().then((profile) => {
        stateProfile.login(profile);
    }).catch((err) => {
        useMessage().warning(err?.msg ?? '登录失败');
    });
};
</script>
