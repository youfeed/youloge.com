<template>
    <!-- 通用弹窗:支持默认插槽、HTML 字符串与 DOM 内容 -->
    <Teleport to="body">
        <dialog ref="dialog"
            class="fixed left-1/2 right-auto top-[12vh] m-0 w-[min(92vw,32rem)] -translate-x-1/2 rounded-xl border-0 bg-white p-0 shadow-2xl backdrop:bg-black/40"
            @close="onCancel">
            <div class="min-w-72">
                <header class="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h3 class="text-base font-semibold text-gray-900">{{ props.title }}</h3>
                    <button type="button" class="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        aria-label="关闭" @click="onCancel">
                        <span class="text-lg leading-none">×</span>
                    </button>
                </header>
                <div class="max-h-[70vh] overflow-y-auto px-5 py-5 text-sm leading-7 text-gray-600">
                    <slot v-if="$slots.default"></slot>
                    <div v-else-if="isDomContent" v-dom="props.content"></div>
                    <div v-else v-html="props.content"></div>
                </div>
                <footer v-if="props.cancel || props.confirm"
                    class="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button v-if="props.cancel" type="button"
                        class="rounded-md border border-gray-200 bg-white px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
                        @click="onCancel">{{ props.cancel }}</button>
                    <button v-if="props.confirm" type="button"
                        class="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                        @click="onConfirm">{{ props.confirm }}</button>
                </footer>
            </div>
        </dialog>
    </Teleport>
</template>
<script setup>
// 通用弹窗:统一标题、内容区与按钮样式,并兼容函数式调用
const dialogRef = useTemplateRef('dialog');
const visibleModel = defineModel('visible', { type: Boolean, default: false });
const props = defineProps({
    title: {
        type: String,
        default: '弹窗提示',
    },
    content: {
        type: [String, Object, HTMLElement],
        default: '',
    },
    cancel: {
        type: [String, Boolean],
        default: '取消',
    },
    confirm: {
        type: [String, Boolean],
        default: '确认',
    },
});
const emit = defineEmits(['confirm', 'cancel']);
let closing = false;
// DOM 内容单独走指令渲染
const isDomContent = computed(() => Boolean(props.content) && props.content instanceof HTMLElement);
// 关闭弹窗并发出对应事件,避免原生 close 重复触发
const closeWith = (type) => {
    if (closing) {
        return;
    }
    closing = true;
    visibleModel.value = false;
    if (dialogRef.value?.open) {
        dialogRef.value.close();
    }
    emit(type, []);
    setTimeout(() => {
        closing = false;
    }, 0);
};
const onConfirm = () => closeWith('confirm');
const onCancel = () => closeWith('cancel');
// 显示状态变化时同步原生 dialog
watch(visibleModel, (value) => {
    if (value) {
        closing = false;
        nextTick(() => {
            if (dialogRef.value && !dialogRef.value.open) {
                dialogRef.value.showModal();
            }
        });
        return;
    }
    if (dialogRef.value?.open && !closing) {
        dialogRef.value.close();
    }
}, { immediate: true });
onMounted(() => {
    if (visibleModel.value) {
        dialogRef.value?.showModal();
    }
});
onUnmounted(() => {
    closing = true;
    if (dialogRef.value?.open) {
        dialogRef.value.close();
    }
});
</script>
