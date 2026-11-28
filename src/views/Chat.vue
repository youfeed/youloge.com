<template>
    <!-- 聊天面板:左侧会话/好友双 Tab,右侧消息详情 -->
    <div v-if="!isLogin" class="flex h-[calc(100vh-56px)] items-center justify-center bg-white md:h-screen">
        <div class="text-center">
            <div class="text-4xl text-gray-300">💬</div>
            <p class="mt-3 text-sm text-gray-500">登录后查看会话与好友</p>
            <button v-login="() => {}" type="button" class="mt-4 rounded-full bg-blue-600 px-5 py-2 text-sm text-white hover:bg-blue-700">
                登录
            </button>
        </div>
    </div>
    <div v-else class="flex h-[calc(100vh-56px)] min-h-[520px] bg-white md:h-screen">
        <!-- 左侧列表 -->
        <aside class="w-full shrink-0 flex-col border-r border-gray-200 md:flex md:w-80"
            :class="chat.active ? 'hidden' : 'flex'">
            <div class="border-b border-gray-100 px-4 py-3">
                <div class="flex items-center justify-between">
                    <h1 class="text-base font-semibold text-gray-900">聊天</h1>
                    <span v-if="chat.unread" class="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] text-white">
                        {{ chat.unread }}
                    </span>
                </div>
                <!-- 会话 / 好友 -->
                <div class="mt-3 flex gap-2">
                    <button v-for="item in tabs" :key="item.key" type="button"
                        class="flex-1 rounded-full py-1.5 text-sm transition-colors"
                        :class="chat.tab === item.key ? 'bg-blue-600 font-semibold text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'"
                        @click="chat.tab = item.key">
                        {{ item.label }}
                    </button>
                </div>
                <input v-model="chat.keyword" type="search" :placeholder="chat.tab === 'session' ? '搜索会话' : '搜索好友'"
                    class="mt-3 w-full rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none focus:border-blue-500" />
            </div>
            <div class="min-h-0 flex-1 overflow-y-auto">
                <div v-if="chat.loading" class="py-16 text-center text-sm text-gray-400">加载中...</div>
                <template v-else-if="chat.tab === 'session'">
                    <button v-for="item in chat.filtered" :key="item.uuid" type="button"
                        class="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left transition-colors"
                        :class="String(chat.active) === String(item.uuid) ? 'bg-blue-50' : 'hover:bg-gray-50'"
                        @click="onSession(item)">
                        <img v-if="item.avatar" :src="useImage(item.avatar, '80')" :alt="item.display"
                            class="h-10 w-10 shrink-0 rounded-full border border-gray-200 object-cover" />
                        <div v-else
                            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm text-gray-500">
                            {{ String(item.display).charAt(0) }}
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center justify-between gap-2">
                                <span class="truncate text-sm font-medium text-gray-900">{{ item.display }}</span>
                                <span class="shrink-0 text-[11px] text-gray-400">{{ formatTime(item.updated) }}</span>
                            </div>
                            <div class="mt-1 flex items-center justify-between gap-2">
                                <span class="truncate text-xs text-gray-400">{{ item.last?.body || '暂无消息' }}</span>
                                <span v-if="item.unread"
                                    class="shrink-0 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">
                                    {{ item.unread }}
                                </span>
                            </div>
                        </div>
                    </button>
                    <div v-if="!chat.filtered.length" class="py-16 text-center text-sm text-gray-400">暂无会话</div>
                </template>
                <template v-else>
                    <div v-for="group in chat.groups" :key="group.letter">
                        <div class="sticky top-0 bg-gray-50 px-4 py-1 text-xs font-medium text-gray-400">
                            {{ group.letter }}
                        </div>
                        <button v-for="contact in group.items" :key="contact.uuid" type="button"
                            class="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left hover:bg-gray-50"
                            @click="onContact(contact)">
                            <img v-if="contact.avatar" :src="useImage(contact.avatar, '80')" :alt="contact.display"
                                class="h-10 w-10 shrink-0 rounded-full border border-gray-200 object-cover" />
                            <div v-else
                                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm text-gray-500">
                                {{ String(contact.display).charAt(0) }}
                            </div>
                            <div class="min-w-0">
                                <div class="truncate text-sm font-medium text-gray-900">{{ contact.display }}</div>
                                <div class="truncate text-xs text-gray-400">@{{ contact.user ?? contact.uuid }}</div>
                            </div>
                        </button>
                    </div>
                    <div v-if="!chat.groups.length" class="py-16 text-center text-sm text-gray-400">暂无好友</div>
                </template>
            </div>
        </aside>
        <!-- 右侧聊天 -->
        <section class="min-w-0 flex-1 flex-col" :class="chat.active ? 'flex' : 'hidden md:flex'">
            <template v-if="chat.current">
                <header class="flex h-14 shrink-0 items-center gap-3 border-b border-gray-200 px-4">
                    <button type="button" class="text-gray-500 md:hidden" @click="chat.active = ''">←</button>
                    <img v-if="chat.current.avatar" :src="useImage(chat.current.avatar, '80')" :alt="chat.current.display"
                        class="h-9 w-9 rounded-full border border-gray-200 object-cover" />
                    <div class="min-w-0">
                        <div class="truncate text-sm font-semibold text-gray-900">{{ chat.current.display }}</div>
                        <div class="text-[11px] text-gray-400">{{ chat.currentMessages.length }} 条消息</div>
                    </div>
                </header>
                <div ref="listRef" class="min-h-0 flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4">
                    <div v-if="chat.loadingMore" class="text-center text-xs text-gray-400">加载中...</div>
                    <div v-for="message in chat.currentMessages" :key="message.uuid" class="flex gap-2"
                        :class="message.mine ? 'flex-row-reverse' : ''">
                        <div v-if="message.mine"
                            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs text-white">
                            {{ String(stateProfile.name ?? '我').charAt(0) }}
                        </div>
                        <img v-else-if="message.sender?.avatar" :src="useImage(message.sender.avatar, '80')"
                            :alt="message.sender.name" class="h-8 w-8 shrink-0 rounded-full border border-gray-200 object-cover" />
                        <div v-else
                            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-xs text-gray-600">
                            {{ String(message.sender?.name ?? chat.current.display).charAt(0) }}
                        </div>
                        <div class="max-w-[72%]">
                            <div class="text-[11px] text-gray-400" :class="message.mine ? 'text-right' : ''">
                                {{ message.mine ? (stateProfile.name ?? '我') : (message.sender?.name ?? chat.current.display) }}
                                · {{ formatTime(message.created) }}
                            </div>
                            <div class="mt-1 whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-relaxed"
                                :class="message.mine ? 'bg-blue-600 text-white' : 'bg-white text-gray-800 shadow-sm'">
                                {{ bodyOf(message) }}
                            </div>
                            <button v-if="message.status === 'failed'" type="button"
                                class="mt-1 text-[11px] text-rose-500" @click="chat.republish(message)">
                                发送失败，点击重发
                            </button>
                        </div>
                    </div>
                    <div v-if="!chat.currentMessages.length" class="py-20 text-center text-sm text-gray-400">
                        暂无消息
                    </div>
                </div>
                <div class="shrink-0 border-t border-gray-200 bg-white p-3">
                    <div class="flex items-end gap-2">
                        <textarea v-model="state.text" rows="2" placeholder="输入消息..."
                            class="min-h-10 flex-1 resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            @keydown.enter.exact.prevent="onSend"></textarea>
                        <button type="button" :disabled="chat.sending || !state.text.trim()"
                            class="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                            @click="onSend">
                            {{ chat.sending ? '发送中' : '发送' }}
                        </button>
                    </div>
                </div>
            </template>
            <div v-else class="flex h-full items-center justify-center text-sm text-gray-400">
                选择一个会话开始聊天
            </div>
        </section>
    </div>
</template>
<script setup>
// 聊天面板:左侧会话/好友切换,右侧展示消息与输入框
const chat = storeChat();
const stateProfile = storeProfile();
const tabs = [
    { key: 'session', label: '会话' },
    { key: 'contact', label: '好友' },
];
const state = reactive({
    text: '',
});
const { text } = toRefs(state);
const listRef = ref(null);
// 是否登录
const isLogin = computed(() => Boolean(stateProfile.uuid));
// 消息正文
const bodyOf = (item) => item?.body ?? item?.content ?? item?.payload?.text ?? '';
// 时间文案:兼容秒、毫秒与日期字符串
const formatTime = (value) => {
    if (!value) {
        return '';
    }
    const numeric = Number(value);
    if (numeric) {
        const date = new Date(numeric < 1e12 ? numeric * 1000 : numeric);
        return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }
    return String(value).slice(11, 16) || String(value);
};
// 滚动到底部
const scrollBottom = () => {
    nextTick(() => {
        if (listRef.value) {
            listRef.value.scrollTop = listRef.value.scrollHeight;
        }
    });
};
// 选择会话
const onSession = async (item) => {
    await chat.select(item.uuid);
    state.text = chat.drafts[chat.active] ?? '';
    scrollBottom();
};
// 从好友发起会话
const onContact = async (contact) => {
    await chat.openWith(contact);
    state.text = chat.drafts[chat.active] ?? '';
    scrollBottom();
};
// 发送消息
const onSend = async () => {
    if (!text.value.trim() || chat.sending) {
        return;
    }
    const message = await chat.publish(text.value);
    if (message) {
        text.value = '';
        scrollBottom();
    }
};
watch(() => chat.active, (uuid) => {
    state.text = chat.drafts[uuid] ?? '';
    scrollBottom();
});
watch(() => chat.currentMessages.length, () => {
    scrollBottom();
});
onMounted(() => {
    if (isLogin.value) {
        chat.bootstrap();
    }
});
</script>
