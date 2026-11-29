import YouDialog from '@components/YouDialog.vue';
import vDom from '@directives/vDom.js';
/**
 * 函数式调用弹窗:useDialog('内容') 或 useDialog({ title, content, confirm, cancel })
 * 确认时 resolve,取消或被新弹窗替换时 reject
 */
let dialogApp = null;
let dialogEl = null;
let rejectCurrent = null;
// 清理当前弹窗实例
const destroy = () => {
    const app = dialogApp;
    const el = dialogEl;
    dialogApp = null;
    dialogEl = null;
    rejectCurrent = null;
    el?.remove();
    app?.unmount();
};
export function useDialog(option = {}) {
    const config = typeof option === 'string' ? { content: option } : { ...option };
    if (dialogApp) {
        rejectCurrent?.(new Error('弹窗已被新的弹窗替换'));
        destroy();
    }
    return new Promise((resolve, reject) => {
        rejectCurrent = reject;
        const props = {
            ...config,
            visible: true,
            onConfirm: () => {
                destroy();
                resolve();
            },
            onCancel: () => {
                destroy();
                reject(new Error('弹窗已取消'));
            },
        };
        dialogEl = document.createElement('div');
        dialogEl.className = 'y-dialog-container';
        document.body.appendChild(dialogEl);
        const app = createApp(YouDialog, props);
        app.directive('dom', vDom);
        dialogApp = markRaw(app);
        dialogApp.mount(dialogEl);
    });
}
