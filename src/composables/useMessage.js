import yMessage from '@components/YouMessage.vue';
import { createApp } from 'vue';

let messageContainer = null;
// 挂载消息组件:使用真实容器,避免 DocumentFragment 下 Teleport 占位节点异常
const ensureMessageContainer = () => {
    if (messageContainer) {
        return messageContainer;
    }
    const el = document.createElement('div');
    el.className = 'y-message-root';
    document.body.appendChild(el);
    messageContainer = createApp(yMessage).mount(el);
    return messageContainer;
};

export function useMessage(options = { duration: 3000, target: 'body' }) {
    const Vm = ensureMessageContainer();
    // 创建消息:优先把消息投到当前打开的 dialog,避免被弹窗顶层遮住
    const onCreate = (type, content, extra = {}) => {
        const config = { ...options, ...extra, type, content };
        const dialogs = document.querySelectorAll('dialog[open]');
        if (dialogs.length) {
            config.target = dialogs[dialogs.length - 1];
        }
        const uuid = Vm.create(config);
        return {
            uuid,
            close: () => Vm.close(uuid),
            destroy: () => Vm.clear(),
        };
    };
    return {
        create: (config = {}) => onCreate(config.type ?? 'info', config.content, config),
        success: (content, extra = {}) => onCreate('success', content, extra),
        warning: (content, extra = {}) => onCreate('warning', content, extra),
        error: (content, extra = {}) => onCreate('error', content, extra),
        info: (content, extra = {}) => onCreate('info', content, extra),
        clear: () => Vm.clear(),
    };
}
