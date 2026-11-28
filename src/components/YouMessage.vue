<template>
    <Teleport :to="targetRef">
        <div class="fixed top-4 left-1/2 -translate-x-1/2 z-[999999] flex flex-col gap-2 pointer-events-none">
            <TransitionGroup name="message" tag="div" class="flex flex-col gap-2 items-center">
                <div v-for="item in messages" :key="item.uuid"
                    @click="close(item.uuid)"
                    class="pointer-events-auto min-w-[320px] max-w-md px-4 py-3 rounded-xl shadow-lg backdrop-blur-md flex items-center gap-3 cursor-pointer transition-all duration-300 transform"
                    :class="{
                        'bg-green-500/90 text-white': item.type === 'success',
                        'bg-red-500/90 text-white': item.type === 'error',
                        'bg-blue-500/90 text-white': item.type === 'info',
                        'bg-yellow-500/90 text-white': item.type === 'warning',
                        'bg-white/90 text-gray-800 border border-gray-200': item.type === 'default'
                    }">
                    <!-- 图标 -->
                    <span v-if="item.type !== 'default'" class="text-lg flex-shrink-0">
                        <svg v-if="item.type === 'success'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                        <svg v-else-if="item.type === 'error'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                        <svg v-else-if="item.type === 'info'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <svg v-else-if="item.type === 'warning'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                        </svg>
                    </span>

                    <!-- 内容 -->
                    <div class="flex-1 min-w-0">
                        <div v-if="item.title" class="text-sm font-semibold mb-0.5">{{ item.title }}</div>
                        <div class="text-sm leading-relaxed" v-html="item.content || ' '"></div>
                    </div>

                    <!-- 关闭按钮 -->
                    <button @click.stop="close(item.uuid)" class="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </div>
            </TransitionGroup>
        </div>
    </Teleport>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
    targetRef: {
        type: [String, Object],
        default: 'body'
    }
});

const messages = ref([]);
const targetRef = ref(props.targetRef);
// 生成消息 ID:兼容不支持 randomUUID 的环境
const createUuid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
// 关闭消息
const close = (uuid) => {
    const index = messages.value.findIndex((item) => item.uuid === uuid);
    if (index === -1) {
        return;
    }
    clearTimeout(messages.value[index].timer);
    messages.value.splice(index, 1);
};
// 创建消息:target 可动态指定 Teleport 目标,兼容弹窗 top layer
const create = ({ type = 'info', content, title, duration = 3000, target }) => {
    targetRef.value = target || props.targetRef;
    const uuid = createUuid();
    const message = { uuid, type, content, title, duration, timer: null };
    messages.value.push(message);
    if (duration > 0) {
        message.timer = setTimeout(() => close(uuid), duration);
    }
    return uuid;
};
// 清空消息
const clear = () => {
    messages.value.forEach((item) => clearTimeout(item.timer));
    messages.value = [];
};
// 暴露方法供外部调用
defineExpose({
    create,
    close,
    clear,
    destroy: clear,
    success: (content, options = {}) => create({ type: 'success', content, ...options }),
    error: (content, options = {}) => create({ type: 'error', content, ...options }),
    info: (content, options = {}) => create({ type: 'info', content, ...options }),
    warning: (content, options = {}) => create({ type: 'warning', content, ...options })
});
</script>

<style scoped>
/* 进入动画 */
.message-enter-from {
    opacity: 0;
    transform: translateY(-20px) scale(0.9);
}

.message-enter-to {
    opacity: 1;
    transform: translateY(0) scale(1);
}

.message-enter-active {
    transition: all 0.3s ease-out;
}

/* 离开动画 */
.message-leave-from {
    opacity: 1;
    transform: translateX(0) scale(1);
}

.message-leave-to {
    opacity: 0;
    transform: translateX(100px) scale(0.9);
}

.message-leave-active {
    transition: all 0.3s ease-in;
}

/* 移动动画 */
.message-move {
    transition: transform 0.3s ease;
}
</style>
