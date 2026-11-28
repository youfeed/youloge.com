<template>
    <!-- 用户资料:展示公开字段与自定义介绍 -->
    <section class="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div class="border-b border-gray-100 px-5 py-4">
            <h2 class="text-base font-semibold text-gray-900">个人资料</h2>
        </div>
        <div class="px-5 py-5 sm:px-8">
            <dl class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <dt class="text-xs text-gray-400">昵称</dt>
                    <dd class="mt-1 text-sm text-gray-800">{{ profile.name ?? '-' }}</dd>
                </div>
                <div>
                    <dt class="text-xs text-gray-400">用户名</dt>
                    <dd class="mt-1 text-sm text-gray-800">@{{ profile.user ?? '-' }}</dd>
                </div>
                <div>
                    <dt class="text-xs text-gray-400">用户 ID</dt>
                    <dd class="mt-1 text-sm text-gray-800">{{ profile.uuid ?? '-' }}</dd>
                </div>
                <div>
                    <dt class="text-xs text-gray-400">邮箱</dt>
                    <dd class="mt-1 text-sm text-gray-800">{{ profile.mail ?? '-' }}</dd>
                </div>
                <div class="sm:col-span-2">
                    <dt class="text-xs text-gray-400">注册时间</dt>
                    <dd class="mt-1 text-sm text-gray-800">{{ profile.created ?? '-' }}</dd>
                </div>
            </dl>
            <div class="mt-6 border-t border-gray-100 pt-5">
                <div class="text-sm font-medium text-gray-800">个人介绍</div>
                <div v-if="loading" class="mt-3 text-xs text-gray-400">加载中...</div>
                <!-- eslint-disable-next-line vue/no-v-html -->
                <div v-else-if="readme" class="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-gray-700"
                    v-html="readme"></div>
                <div v-else class="mt-3 text-sm text-gray-400">该用户还没有填写介绍</div>
            </div>
        </div>
    </section>
</template>
<script setup>
// 用户资料子页面:展示父组件传入的公开资料,并加载 CDN 自定义介绍
const props = defineProps({
    profile: { type: Object, default: () => ({}) },
});
const state = reactive({
    readme: '',
    loading: true,
});
const { readme, loading } = toRefs(state);
// 加载个人介绍文件
const loadReadme = () => {
    const uuid = props.profile?.uuid;
    state.readme = '';
    if (!uuid) {
        state.loading = false;
        return;
    }
    state.loading = true;
    fetch(`https://cdn.youloge.com/readme/${uuid}?t=${Date.now()}`).then((response) => {
        if (response.ok) {
            return response.text();
        }
        throw new Error('readme not found');
    }).then((text) => {
        state.readme = text;
    }).catch(() => {
        state.readme = '';
    }).finally(() => {
        state.loading = false;
    });
};
watch(() => props.profile?.uuid, () => {
    loadReadme();
}, { immediate: true });
</script>
