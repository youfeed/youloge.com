/**
 * 滚动悬浮:下滑隐藏,上滑显示
 */
const states = new WeakMap();
// 兼容 v-sticky="80" 与 v-sticky="{ offset: 80 }"
const resolveOffset = (value) => {
    const offset = Number(value?.offset ?? value ?? 0);
    return Number.isFinite(offset) ? offset : 0;
};
// 顶部元素隐藏时上移,底部元素隐藏时下移
const resolveHideClass = (value) => value?.hideClass
    ?? (value?.position === 'bottom' ? 'translate-y-full' : '-translate-y-full');
const resolveShowClass = (value) => value?.showClass ?? 'translate-y-0';
// 统一切换显隐类,避免重复操作 DOM
const setHidden = (el, hidden, state) => {
    el.classList.toggle(state.hideClass, hidden);
    el.classList.toggle(state.showClass, !hidden);
};

const vSticky = {
    name: 'sticky',
    mounted(el, binding) {
        let ticking = false;
        let lastY = window.scrollY;
        const state = {
            offset: resolveOffset(binding.value),
            hideClass: resolveHideClass(binding.value),
            showClass: resolveShowClass(binding.value),
            active: true,
        };
        // 实际滚动处理:顶部区域与下滑隐藏,上滑显示
        const onScroll = () => {
            if (!state.active) {
                return;
            }
            const y = window.scrollY;
            setHidden(el, y <= state.offset || y > lastY, state);
            lastY = y;
            ticking = false;
        };
        // 用 requestAnimationFrame 节流,避免高频 scroll 抖动
        const handler = () => {
            if (ticking || !state.active) {
                return;
            }
            ticking = true;
            state.frame = requestAnimationFrame(onScroll);
        };
        state.handler = handler;
        states.set(el, state);
        window.addEventListener('scroll', handler, { passive: true });
        handler();
    },
    updated(el, binding) {
        const state = states.get(el);
        if (!state) {
            return;
        }
        const hideClass = resolveHideClass(binding.value);
        const showClass = resolveShowClass(binding.value);
        if (hideClass !== state.hideClass || showClass !== state.showClass) {
            el.classList.remove(state.hideClass, state.showClass);
            state.hideClass = hideClass;
            state.showClass = showClass;
        }
        state.offset = resolveOffset(binding.value);
        state.handler();
    },
    unmounted(el) {
        const state = states.get(el);
        if (!state) {
            return;
        }
        state.active = false;
        cancelAnimationFrame(state.frame);
        window.removeEventListener('scroll', state.handler);
        states.delete(el);
    },
};

export default vSticky;