<template>
    <div class="mx-auto flex min-h-screen w-full max-w-screen-lg flex-col gap-3 p-3 sm:p-4">
        <!-- 页头说明:平台邮箱仅支持收件 -->
        <header class="shrink-0 rounded-lg border border-gray-200 bg-white px-4 py-3">
            <h1 class="text-base font-semibold text-gray-900">我的邮箱</h1>
            <p class="mt-1 text-xs leading-5 text-gray-500">
                平台分配的邮箱仅能收取邮件，您的地址为
                <span class="font-medium text-blue-600">{{ mailAddress }}</span>
                ，目前暂不能使用。
            </p>
        </header>
        <!-- 邮件主面板:左侧列表 + 右侧详情,高度占满剩余视口 -->
        <div class="flex min-h-0 flex-1 overflow-hidden rounded-lg border border-gray-200 bg-white">
            <!-- 左侧邮件列表 -->
            <aside class="flex w-64 shrink-0 flex-col border-r border-gray-200 bg-gray-50 sm:w-72">
                <div class="flex h-12 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-3">
                    <span class="text-sm font-medium text-gray-800">邮件列表</span>
                    <button type="button" class="rounded p-1 text-gray-500 hover:bg-gray-100" title="刷新" @click="loadMailList">
                        <i class="i-tdesign-refresh"></i>
                    </button>
                </div>
                <div class="min-h-0 flex-1 overflow-y-auto">
                    <div v-if="!list.length" class="p-4 text-center text-xs text-gray-400">暂无邮件</div>
                    <button v-for="item in list" :key="item.uuid" type="button"
                        class="block w-full border-b border-gray-100 px-3 py-2.5 text-left transition-colors"
                        :class="selected?.uuid === item.uuid ? 'bg-blue-50' : 'hover:bg-gray-100'"
                        @click="onDetail(item)">
                        <div class="truncate text-sm font-medium"
                            :class="selected?.uuid === item.uuid ? 'text-blue-700' : 'text-gray-800'">
                            {{ item.subject || '(无主题)' }}
                        </div>
                        <div class="mt-1 truncate text-xs text-gray-400">{{ mailMeta(item) }}</div>
                    </button>
                </div>
            </aside>
            <!-- 右侧邮件详情 -->
            <main class="flex min-w-0 flex-1 flex-col">
                <div class="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4">
                    <div class="min-w-0">
                        <div class="truncate text-sm font-medium text-gray-800">
                            {{ eml.subject || selected?.subject || '邮件详情' }}
                        </div>
                        <div class="mt-0.5 truncate text-xs text-gray-400">{{ detailMeta }}</div>
                    </div>
                    <button v-if="eml.raw" type="button"
                        class="shrink-0 rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50"
                        @click="showRaw = !showRaw">
                        {{ showRaw ? '正文' : '原文' }}
                    </button>
                </div>
                <div class="min-h-0 flex-1 overflow-y-auto p-4">
                    <div v-if="loading" class="flex h-full items-center justify-center text-sm text-gray-400">
                        正在解析邮件...
                    </div>
                    <div v-else-if="error" class="rounded-lg bg-rose-50 p-4 text-sm text-rose-600">{{ error }}</div>
                    <template v-else-if="selected">
                        <pre v-if="showRaw" class="whitespace-pre-wrap break-words text-xs leading-6 text-gray-600">{{ eml.raw }}</pre>
                        <div v-else-if="eml.html" class="break-words text-sm leading-7 text-gray-700" v-html="eml.html"></div>
                        <pre v-else class="whitespace-pre-wrap break-words text-sm leading-7 text-gray-700">{{ eml.plain || '邮件正文为空' }}</pre>
                    </template>
                    <div v-else class="flex h-full items-center justify-center text-sm text-gray-400">
                        请选择左侧邮件查看详情
                    </div>
                </div>
            </main>
        </div>
    </div>
</template>
<script setup>
// 邮件管理页面:左侧列表、右侧详情,点击后拉取原始邮件并解析
const MAIL_DETAIL_PATH = 'mail/detail';
const stateProfile = storeProfile();
const state = reactive({
    list: [],
    cursor: {},
    selected: null,
    loading: false,
    error: '',
    showRaw: false,
    eml: {
        from: '',
        to: '',
        subject: '',
        date: '',
        plain: '',
        html: '',
        raw: '',
    },
}), { list, selected, loading, error, showRaw, eml } = toRefs(state);
// 当前用户平台邮箱:优先拼接 uuid,未登录时回退到脱敏地址
const mailAddress = computed(() => {
    const uuid = String(stateProfile.uuid ?? '').trim();
    return uuid ? `${uuid}@youloge.com` : (stateProfile.mail || '未获取邮箱地址');
});
// 列表摘要:发件人、日期与大小
const mailMeta = (item) => [
    item?.from ?? item?.sender ?? '',
    item?.date ?? item?.created_at ?? '',
    useBytes(item?.size ?? 0),
].filter(Boolean).join(' · ');
// 详情摘要:发件人、收件人与日期
const detailMeta = computed(() => [eml.value.from, eml.value.to, eml.value.date].filter(Boolean).join(' · '));
// 重置详情内容
const resetMail = (subject = '') => {
    Object.assign(state.eml, {
        from: '',
        to: '',
        subject,
        date: '',
        plain: '',
        html: '',
        raw: '',
    });
    state.showRaw = false;
};
// 获取邮件原文:优先使用列表自带 raw/url,否则走接口
const fetchMailRaw = async (item) => {
    if (item?.raw) {
        return String(item.raw);
    }
    if (item?.url) {
        const response = await fetch(item.url);
        if (!response.ok) {
            throw new Error(`原文请求失败：${response.status} ${response.statusText}`);
        }
        return await response.text();
    }
    let result;
    try {
        result = await apiFetch(MAIL_DETAIL_PATH, { uuid: item?.uuid });
    } catch {
        result = await apiFetch('mail/raw', { uuid: item?.uuid });
    }
    if (typeof result === 'string') {
        return result;
    }
    const raw = result?.raw ?? result?.content ?? result?.eml ?? result?.data;
    if (typeof raw === 'string') {
        return raw;
    }
    throw new Error('接口未返回邮件原文');
};
// 加载邮件列表
const loadMailList = async () => {
    try {
        const { data = [], ...rest } = await apiFetch('mail/list') ?? {};
        state.cursor = rest;
        data.forEach((item) => {
            if (!state.list.some((it) => it.uuid === item.uuid)) {
                state.list.push(item);
            }
        });
    } catch (err) {
        useMessage().error(err?.msg ?? err?.message ?? '邮件列表加载失败');
    }
};
// 点击邮件:拉取原文并解析到右侧详情
const onDetail = async (item) => {
    state.selected = item;
    state.loading = true;
    state.error = '';
    resetMail(item?.subject ?? '');
    try {
        const raw = await fetchMailRaw(item);
        const info = await useMailParser(raw);
        Object.assign(state.eml, info);
    } catch (err) {
        const message = err?.msg ?? err?.message ?? (typeof err === 'string' ? err : '');
        state.error = message || '邮件解析失败';
        useMessage().error(state.error);
    } finally {
        state.loading = false;
    }
};
onMounted(loadMailList);
</script>
