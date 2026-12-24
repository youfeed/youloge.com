<template>
    <!-- 未登录宣传页:主视觉 + 能力导航 + 价值说明,导航由全局侧栏提供 -->
    <div class="min-h-screen bg-white font-sans text-gray-900">
        <!-- 英雄区域:浅色渐变,与全站配色一致 -->
        <section class="relative overflow-hidden border-b border-gray-100 bg-gradient-to-br from-blue-50 via-white to-sky-50">
            <div class="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-200/30 blur-3xl"></div>
            <div class="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-sky-200/25 blur-3xl"></div>
            <div class="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
                <div class="mx-auto max-w-4xl text-center">
                    <div
                        class="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-4 py-1.5 text-xs tracking-[0.18em] text-blue-600 backdrop-blur-sm">
                        <img :src="logo" alt="Youloge" class="h-5 w-5" />
                        <span>YOULOGE · 开放服务平台</span>
                    </div>
                    <h1 class="mt-7 text-4xl font-bold leading-tight text-gray-900 md:text-5xl">
                        为开发者与创作者打造的<br class="hidden md:block" />
                        <span
                            class="bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-500 bg-clip-text text-transparent">
                            轻量内容服务平台
                        </span>
                    </h1>
                    <p class="mx-auto mt-5 max-w-2xl text-base leading-8 text-gray-600 md:text-lg">
                        统一账号、内容发布、资源分享与开放接口，用一套能力连接你的产品与服务。
                    </p>
                    <p class="mt-3 text-xs tracking-[0.3em] text-blue-500">快速 · 开放 · 易集成</p>
                    <!-- 行动召唤 -->
                    <div class="mt-9 flex flex-wrap justify-center gap-3">
                        <button type="button"
                            class="rounded-md bg-blue-600 px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-700"
                            @click="onLogin">
                            立即登录
                        </button>
                        <router-link to="/video"
                            class="rounded-md border border-gray-200 bg-white px-7 py-2.5 text-sm font-medium text-gray-700 no-underline transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/40">
                            浏览内容
                        </router-link>
                        <a href="https://docs.youloge.com/" target="_blank" rel="noopener"
                            class="rounded-md px-5 py-2.5 text-sm font-medium text-gray-600 no-underline transition hover:text-blue-600">
                            查看文档 →
                        </a>
                    </div>
                </div>
            </div>
        </section>
        <!-- 内容导航 -->
        <section class="border-b border-gray-100 bg-white">
            <div class="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-8 sm:grid-cols-4 sm:px-6 lg:px-8">
                <router-link v-for="item in quickLinks" :key="item.path" :to="item.path"
                    class="group flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3 no-underline transition hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-sm">
                    <span>
                        <span class="block text-sm font-semibold text-gray-900">{{ item.label }}</span>
                        <span class="mt-0.5 block text-xs text-gray-400">{{ item.desc }}</span>
                    </span>
                    <span
                        class="text-lg text-gray-300 transition group-hover:translate-x-1 group-hover:text-blue-500">→</span>
                </router-link>
            </div>
        </section>
        <!-- 特性展示 -->
        <section id="features" class="py-14 md:py-20">
            <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div class="text-center">
                    <div class="text-xs font-semibold tracking-[0.3em] text-blue-500">WHY YOULOGE</div>
                    <h2 class="mt-3 text-2xl font-bold text-gray-900 md:text-3xl">为什么选择 Youloge?</h2>
                    <p class="mx-auto mt-3 max-w-2xl text-sm leading-7 text-gray-500">
                        开放接口、内容分发、资源共享与账户能力，保持简单、可控、可组合。
                    </p>
                </div>
                <div class="mx-auto mt-10 grid max-w-5xl gap-5 md:grid-cols-2">
                    <div
                        class="group rounded-2xl border border-gray-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md">
                        <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
                            <i :style="useIcon('carbon:code', 26, '#2563eb')"></i>
                        </div>
                        <h3 class="mt-5 text-lg font-semibold text-gray-900">
                            <a href="https://s.apifox.cn/7302e0d5-18da-4730-adc5-4b532b346923" target="_blank"
                                rel="noopener" class="text-inherit no-underline">API 接口 →</a>
                        </h3>
                        <p class="mt-2 text-sm leading-6 text-gray-500">开放全部接口，统一请求方式与鉴权模型，接入成本更低。</p>
                    </div>
                    <div
                        class="group rounded-2xl border border-gray-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md">
                        <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
                            <i :style="useIcon('carbon:mac-command', 26, '#2563eb')"></i>
                        </div>
                        <h3 class="mt-5 text-lg font-semibold text-gray-900">
                            <a href="https://docs.youloge.com/" target="_blank" rel="noopener"
                                class="text-inherit no-underline">文档中心 →</a>
                        </h3>
                        <p class="mt-2 text-sm leading-6 text-gray-500">配套组件、示例与开发指南，帮助你快速完成集成。</p>
                    </div>
                    <router-link to="/note"
                        class="group rounded-2xl border border-gray-200 bg-white p-7 no-underline shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md">
                        <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
                            <i :style="useIcon('material-symbols-light:stylus-note-outline', 28, '#2563eb')"></i>
                        </div>
                        <h3 class="mt-5 text-lg font-semibold text-gray-900">内容生态 →</h3>
                        <p class="mt-2 text-sm leading-6 text-gray-500">文章、笔记、视频与贴文统一组织，让内容更容易被发现。</p>
                    </router-link>
                    <router-link to="/drive"
                        class="group rounded-2xl border border-gray-200 bg-white p-7 no-underline shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md">
                        <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
                            <i :style="useIcon('mdi-light:cloud', 26, '#2563eb')"></i>
                        </div>
                        <h3 class="mt-5 text-lg font-semibold text-gray-900">资源共享 →</h3>
                        <p class="mt-2 text-sm leading-6 text-gray-500">资源发布、检索与预览形成闭环，分享更高效。</p>
                    </router-link>
                </div>
            </div>
        </section>
        <!-- 平台价值 -->
        <section class="border-y border-gray-100 bg-gray-50 py-14 md:py-20">
            <div class="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
                <div>
                    <div class="text-xs font-semibold tracking-[0.3em] text-blue-500">PLATFORM</div>
                    <h2 class="mt-3 text-2xl font-bold text-gray-900 md:text-3xl">一套基建，支撑多种服务场景</h2>
                    <p class="mt-4 text-sm leading-7 text-gray-500">
                        从身份鉴权到内容分发，从资源存储到开发密钥，Youloge 将常用能力沉淀为可直接调用的服务。
                    </p>
                    <ul class="mt-6 space-y-3 text-sm text-gray-600">
                        <li v-for="item in advantages" :key="item" class="flex items-start gap-3">
                            <span
                                class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs text-blue-600">✓</span>
                            <span>{{ item }}</span>
                        </li>
                    </ul>
                </div>
                <div class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div class="grid grid-cols-2 gap-3">
                        <div v-for="item in capabilities" :key="item.label"
                            class="rounded-xl border border-gray-100 bg-gray-50/70 p-5">
                            <div class="text-sm font-semibold text-gray-900">{{ item.label }}</div>
                            <div class="mt-2 text-xs leading-5 text-gray-500">{{ item.desc }}</div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
        <!-- 底部行动召唤 -->
        <section class="py-14 md:py-20">
            <div
                class="mx-auto max-w-6xl rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-sky-50 px-6 py-12 text-center sm:px-10">
                <h2 class="text-2xl font-bold text-gray-900 md:text-3xl">从一个账号开始，接入完整服务</h2>
                <p class="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-600">
                    登录后即可使用内容发布、钱包、密钥、资源与消息能力。
                </p>
                <button type="button"
                    class="mt-7 rounded-md bg-blue-600 px-8 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-700"
                    @click="onLogin">
                    立即登录
                </button>
            </div>
        </section>
        <!-- 页脚 -->
        <footer class="border-t border-gray-200 bg-white">
            <div
                class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-gray-500 sm:flex-row sm:px-6 lg:px-8">
                <div class="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 sm:justify-start">
                    <span>© {{ year }} Youloge.com 版权所有</span>
                    <a href="https://beian.miit.gov.cn/" class="text-gray-500 no-underline hover:text-blue-600"
                        target="_blank">
                        皖ICP备19004549号
                    </a>
                    <span>皖公安备 34112402000344</span>
                </div>
                <div class="flex items-center gap-3 font-mono text-gray-400">
                    <span>V.{{ version }}</span>
                    <span :title="new Date(parseInt(updated, 16) * 1000).toLocaleString()">B.{{ updated }}</span>
                </div>
            </div>
        </footer>
    </div>
</template>
<script setup>
// 未登录宣传页:登录与浏览入口,导航统一由 YouLayout 侧栏承载
const state = reactive({
    version: __VERSION__,
    updated: __UPDATED__,
    year: new Date().getFullYear(),
}), { version, updated, year } = toRefs(state);
const { warning } = useMessage();
const youPlus = YouPlus();
const logo = useLogo({ width: 96, height: 96 });
// 快捷内容入口
const quickLinks = [
    { path: '/article', label: '文章', desc: '技术与实践' },
    { path: '/note', label: '笔记', desc: '灵感与记录' },
    { path: '/video', label: '视频', desc: '影像与课程' },
    { path: '/drive', label: '资源', desc: '文件与分享' },
];
// 平台优势
const advantages = [
    '统一账号体系，跨服务免重复登录',
    '开放 API 与开发密钥，便于二次集成',
    '内容、资源与消息能力即开即用',
];
// 能力矩阵
const capabilities = [
    { label: '账户', desc: '资料、头像与登录状态统一管理' },
    { label: '内容', desc: '文章、笔记、视频与贴文发布' },
    { label: '资源', desc: '素材上传、封面与云盘分享' },
    { label: '开发', desc: 'API 密钥、防火墙与访问策略' },
];
// 打开登录
const onLogin = () => {
    youPlus.useLogin().then(profile => {
        useStorage('profile', profile);
        location.reload();
    }).catch(err => {
        warning(err?.msg ?? '登录失败');
    });
};
</script>
