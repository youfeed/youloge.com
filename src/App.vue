<template>
    <!-- 全站左右布局:左侧固定导航 + 右侧内容区 -->
    <div class="flex min-h-screen bg-white">
        <!-- 左侧导航:手机抽屉 / 中屏图标 / 大屏完整 -->
        <aside
            class="fixed inset-y-0 left-0 z-40 flex h-screen w-56 shrink-0 flex-col border-r border-gray-200 bg-white transition-all duration-200"
            :class="[
                state.drawerOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
                state.collapsed ? 'md:w-16' : 'md:w-56',
            ]">
            <!-- Logo + 展开/折叠按钮:中屏折叠时隐藏 Logo,避免挤压 -->
            <div class="flex h-14 items-center gap-2 border-b border-gray-100 px-3"
                :class="state.collapsed ? 'md:justify-center md:px-0' : ''">
                <!-- 中屏/大屏:切换图标与完整模式 -->
                <button type="button" class="hidden shrink-0 rounded-md p-1 hover:bg-gray-100 md:block"
                    :title="state.collapsed ? '展开导航' : '折叠导航'" @click="toggleCollapsed">
                    <img :src="logo" alt="Youloge" class="h-6 w-6 shrink-0" />
                </button>
                <router-link to="/" class="flex min-w-0 flex-1 items-center gap-2 no-underline"
                    :class="state.collapsed ? 'md:hidden' : ''" @click="closeDrawer">
                    <!-- <img :src="logo" alt="Youloge" class="h-7 w-7 shrink-0" /> -->
                    <span class="text-lg font-bold text-gray-900 md:hidden">Youloge</span>
                    <span v-if="!state.collapsed" class="hidden truncate text-lg font-bold text-gray-700 md:inline">
                        Youloge<sup class="text-gray-400 text-xs">v{{version}}</sup>
                    </span>
                </router-link>
            </div>
            <!-- 导航列表 -->
            <nav class="flex-1 space-y-1 overflow-y-auto px-2 py-3">
                <router-link v-for="item in publicMenus" :key="item.path" :to="item.path"
                    class="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-600 no-underline hover:bg-gray-100"
                    :class="{ 'bg-blue-50 font-semibold text-blue-600': isActive(item.path) }" :title="item.label"
                    @click="closeDrawer">
                    <i :style="useIcon(item.icon, 20)" class="shrink-0"></i>
                    <span class="md:hidden">{{ item.label }}</span>
                    <span v-if="!state.collapsed" class="hidden truncate md:inline">{{ item.label }}</span>
                </router-link>
            </nav>
            <!-- 登录后扩展菜单:底部对齐,紧贴账号区 -->
            <template v-if="isLogin">
                <div class="border-t border-gray-100 px-2 py-2">
                    <router-link v-for="item in userMenus" :key="item.path" :to="item.path"
                        class="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-600 no-underline hover:bg-gray-100"
                        :class="{ 'bg-blue-50 font-semibold text-blue-600': isActive(item.path) }" :title="item.label"
                        @click="closeDrawer">
                        <i :style="useIcon(item.icon, 20)" class="shrink-0"></i>
                        <span class="md:hidden">{{ item.label }}</span>
                        <span v-if="!state.collapsed" class="hidden truncate md:inline">{{ item.label }}</span>
                    </router-link>
                    <div v-if="state.moreOpen" class="hidden space-y-1 md:block">
                        <!-- 展开项分隔线,区分更多菜单与上方入口 -->
                        <div class="border-t border-gray-100"></div>
                        <router-link v-for="item in moreMenus" :key="item.path" :to="item.path"
                            class="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-500 no-underline hover:bg-gray-100"
                            :class="[
                                state.collapsed ? 'md:justify-center md:px-0' : '',
                                { 'bg-blue-50 font-semibold text-blue-600': isActive(item.path) },
                            ]" :title="item.label" @click="closeDrawer">
                            <i :style="useIcon(item.icon, 20)" class="shrink-0"></i>
                            <span class="md:hidden">{{ item.label }}</span>
                            <span v-if="!state.collapsed" class="hidden truncate md:inline">{{ item.label }}</span>
                        </router-link>
                    </div>
                    <!-- 手机抽屉内展示更多子菜单 -->
                    <div v-if="state.moreOpen" class="space-y-1 md:hidden">
                        <!-- 展开项分隔线,区分更多菜单与上方入口 -->
                        <div class="border-t border-gray-100"></div>
                        <router-link v-for="item in moreMenus" :key="item.path" :to="item.path"
                            class="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-500 no-underline hover:bg-gray-100"
                            @click="closeDrawer">
                            <i :style="useIcon(item.icon, 20)" class="shrink-0"></i>
                            <span>{{ item.label }}</span>
                        </router-link>
                    </div>
                </div>
            </template>
            <!-- 底部:未登录引导登录 / 已登录账号信息;中屏折叠时隐藏避免挤压 -->
            <div class="border-t border-gray-100 p-3" :class="state.collapsed ? 'md:px-0' : ''">
                <button v-if="!isLogin" type="button"
                    class="flex w-full items-center justify-center rounded-md bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
                    :class="state.collapsed ? 'md:px-0' : ''" title="登录" @click="onLogin">
                    <!-- 手机抽屉与展开模式:文字 -->
                    <span class="md:hidden">登录</span>
                    <span v-if="!state.collapsed" class="hidden md:inline">登录</span>
                    <!-- 折叠模式:仅图标 -->
                    <span v-if="state.collapsed" class="hidden md:inline-flex">
                        <i :style="useIcon('mdi-light:account', 20)"></i>
                    </span>
                </button>
                <div v-else class="flex items-center justify-center" @click="state.moreOpen = !state.moreOpen">
                    <!-- 用户资料:点击展开/收起更多菜单 -->
                    <button type="button"
                        class="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left hover:bg-gray-50"
                        :class="state.collapsed ? 'md:hidden' : ''" :title="moreLabel">
                        <img :src="useImage(stateProfile.avatar, '80')" alt="avatar"
                            class="h-9 w-9 shrink-0 rounded-full border border-gray-200" />
                        <div v-if="!state.collapsed" class="hidden min-w-0 flex-1 md:block">
                            <div class="truncate text-sm font-semibold text-gray-900">{{ stateProfile.name }}</div>
                            <div class="truncate text-xs text-gray-400">@{{ stateProfile.user }}</div>
                        </div>
                        <div class="min-w-0 flex-1 md:hidden">
                            <div class="truncate text-sm font-semibold text-gray-900">{{ stateProfile.name }}</div>
                            <div class="truncate text-xs text-gray-400">@{{ stateProfile.user }}</div>
                        </div>
                    </button>
                    <!-- 更多菜单状态:点击展开/收起,收起导航时整行居中 -->
                    <button type="button"
                        class="flex shrink-0 items-center justify-center rounded-md px-3 py-2 hover:bg-gray-100"
                        :class="state.collapsed ? 'md:w-full md:px-0' : ''" :title="moreLabel">
                        <i
                            :style="useIcon(state.moreOpen ? 'mdi-light:unfold-less-horizontal' : 'mdi-light:unfold-more-horizontal', 18)"></i>
                    </button>
                </div>
            </div>
        </aside>
        <!-- 手机遮罩 -->
        <div v-if="state.drawerOpen" class="fixed inset-0 z-30 bg-black/40 md:hidden" @click="closeDrawer"></div>
        <!-- 手机底部导航:仅一级页面展示,上滚展开胶囊,下滚缩成一团,点击可主动展开 -->
        <div v-if="showTabbar"
            class="pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-20 flex md:hidden">
            <nav class="pointer-events-auto flex h-12 items-center rounded-full border border-gray-200/80 bg-white/95 shadow-lg backdrop-blur transition-all duration-300 ease-out"
                :class="state.tabbarExpanded ? 'w-full justify-around gap-1 overflow-x-auto px-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden' : 'w-12 px-0'"
                @click="expandTabbar">
                <!-- 收缩态:仅显示当前入口,点击展开 -->
                <button v-if="!state.tabbarExpanded" type="button"
                    class="relative flex h-full w-full items-center justify-center rounded-full"
                    title="展开导航" @click.stop="expandTabbar">
                    <i :style="useIcon(activeTabbar.icon, 20)" class="text-gray-900"></i>
                    <span class="absolute right-1 top-1 h-2 w-2 rounded-full bg-blue-500"></span>
                </button>
                <!-- 展开态:横向图标列表 -->
                <template v-else>
                    <router-link v-for="item in tabbarMenus" :key="item.path" :to="item.path"
                        class="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-600 no-underline"
                        :class="isActive(item.path) ? 'bg-gray-100 text-gray-900' : ''"
                        :title="tabbarLabel(item.label)" @click="closeDrawer">
                        <i :style="useIcon(item.icon, 20)"></i>
                        <span v-if="isActive(item.path)" class="absolute right-1 top-1 h-2 w-2 rounded-full bg-blue-500"></span>
                    </router-link>
                    <button v-if="!isLogin" type="button"
                        class="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-blue-600"
                        title="登录" @click="onLogin">
                        <i :style="useIcon('mdi-light:account', 20)"></i>
                    </button>
                </template>
            </nav>
        </div>
        <!-- 右侧内容 -->
        <main class="min-w-0 flex-1" :class="state.collapsed ? 'md:ml-16' : 'md:ml-56'">
            <RouterView />
        </main>
    </div>
</template>
<script setup>
import { toRefs } from 'vue';

// 全局左右布局:侧栏导航与内容区
const stateProfile = storeProfile();
const route = useRoute();
// Logo 使用 useLogo 生成,避免重复创建 Blob
const logo = useLogo({ width: 112, height: 112 });
const state = reactive({
    version: __VERSION__,
    drawerOpen: false,
    // 图标模式:中屏默认收起,大屏登录后展开;未登录宣传页默认收起
    collapsed: true,
    moreOpen: false,
    // 手机底部导航:上滚展开,下滚缩成一团
    tabbarExpanded: true,
});
const {version} = toRefs(state)
// 公共菜单:所有访客可见
const publicMenus = [
    { label: '贴文 Feed', path: '/feed', icon: 'material-symbols-light:rss-feed' },
    { label: '笔记 Note', path: '/note', icon: 'material-symbols-light:stylus-note-outline' },
    { label: '视频 Video', path: '/video', icon: 'material-symbols-light:slow-motion-video' },
    { label: '文章 Article', path: '/article', icon: 'mdi-light:file' },
    { label: '云盘 Drive', path: '/drive', icon: 'mdi-light:cloud' },
    { label: '商品 Goods', path: '/goods', icon: 'mdi-light:cart' },
];
// 登录态菜单
const userMenus = [
    { label: '聊天 Chat', path: '/chat', icon: 'mdi-light:message' },
    { label: '历史 History', path: '/history', icon: 'mdi:history' },
    { label: '我的 Mine', path: '/mine', icon: 'mdi-light:account' },
];
// 更多折叠菜单
const moreMenus = [
    { label: '邮件 Mail', path: '/mail', icon: 'mdi-light:email' },
    { label: '钱包 Wallet', path: '/wallet', icon: 'mdi-light:wallet' },
    { label: '密钥 Apikey', path: '/apikey', icon: 'mdi-light:lock' },
    { label: '订单 Orders', path: '/orders', icon: 'mdi-light:cart' },
    { label: '设置 Setting', path: '/setting', icon: 'mdi-light:information' },
];
// 是否登录
const isLogin = computed(() => Boolean(stateProfile.uuid));
// 手机底部导航:登录后展示全部入口,未登录仅展示公共入口
const tabbarMenus = computed(() => isLogin.value
    ? [...publicMenus, ...userMenus, ...moreMenus]
    : [...publicMenus]);
// 双语菜单标签:手机 tabbar 只展示中文部分
const tabbarLabel = (label) => String(label).split(/\s+/)[0];
// 更多按钮文案:展开时提示收起,收起时提示查看更多
const moreLabel = computed(() => state.moreOpen ? '收起更多' : '查看更多');
// 菜单高亮:首页精确匹配,其余按前缀匹配
const isActive = (path) => path === '/' ? route.path === '/' : route.path === path || route.path.startsWith(`${path}/`);
// 手机底部导航仅一级页面展示,/note/:uuid 等详情页隐藏
const showTabbar = computed(() => route.path.replace(/\/+$/, '').split('/').filter(Boolean).length <= 1);
// 收缩态展示当前命中的导航入口,无命中时取首个
const activeTabbar = computed(() => tabbarMenus.value.find((item) => isActive(item.path)) ?? tabbarMenus.value[0]);
// 主动展开手机底部导航
const expandTabbar = () => {
    state.tabbarExpanded = true;
};
// 滚动联动:上滚或回到顶部展开,下滚缩成一团
let lastTabbarY = 0;
let tabbarTicking = false;
const onTabbarScroll = () => {
    if (tabbarTicking) {
        return;
    }
    tabbarTicking = true;
    requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y <= 40 || y < lastTabbarY - 4) {
            state.tabbarExpanded = true;
        } else if (y > lastTabbarY + 4) {
            state.tabbarExpanded = false;
        }
        lastTabbarY = y;
        tabbarTicking = false;
    });
};
// 按屏幕宽度与登录状态设置默认模式:中屏图标,大屏已登录完整
const syncCollapsed = () => {
    state.collapsed = !(window.innerWidth >= 1024 && isLogin.value);
};
// 切换图标/完整模式
const toggleCollapsed = () => {
    state.collapsed = !state.collapsed;
};
// 关闭手机抽屉
const closeDrawer = () => {
    state.drawerOpen = false;
};
// 登录
const youPlus = YouPlus();
const onLogin = () => {
    youPlus.useLogin().then(profile => {
        stateProfile.login(profile);
    }).catch(err => {
        useMessage().warning(err?.msg ?? '登录失败');
    });
};
onMounted(() => {
    syncCollapsed();
    lastTabbarY = window.scrollY;
    window.addEventListener('resize', syncCollapsed);
    window.addEventListener('scroll', onTabbarScroll, { passive: true });
});
onUnmounted(() => {
    window.removeEventListener('resize', syncCollapsed);
    window.removeEventListener('scroll', onTabbarScroll);
});
</script>
