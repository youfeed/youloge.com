const HEARTBEAT = 20000;
const MAX_RETRY = 30000;
const DEFAULT_WSS = 'wss://wss.youloge.com';

export const state = reactive({
    status: 'idle',      // idle | connecting | open | closed | error
    retry: 0,            // 重连次数
    latency: 0,          // 心跳往返
    lastAt: 0,           // 最后一次收到服务端数据
});

let socket = null;
let heartbeat = null;
let retryTimer = null;
let closed = false;      // 是否手动关闭
const listeners = new Set();

const emit = (frame) => listeners.forEach((fn) => {
    try {
        fn(frame);
    } catch (err) {
        console.error('[ws] handler error', err);
    }
});

/** 订阅下行帧，返回取消订阅函数 */
export const onFrame = (handler) => {
    listeners.add(handler);
    return () => listeners.delete(handler);
};

/** 发送上行帧 */
export const send = (payload) => {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        return false;
    }
    socket.send(typeof payload === 'string' ? payload : JSON.stringify(payload));
    return true;
};

// 解析连接地址:配置优先,默认 wss.youloge.com,支持传入路径
const resolveURL = (path = '') => {
    const { WSSURL } = useConfig('youloge') ?? {};
    const url = new URL(WSSURL || DEFAULT_WSS);
    const clean = String(path ?? '').trim();
    if (clean) {
        url.pathname = clean.startsWith('/') ? clean : `/${clean}`;
    }
    return url;
};

/** 建立连接 */
export const connect = (token, path = '') => {
    if (!token) {
        return;
    }
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        return;
    }
    closed = false;
    clearTimeout(retryTimer);
    state.status = 'connecting';
    const url = resolveURL(path);
    url.searchParams.set('access_token', token);
    try {
        socket = new WebSocket(url.toString());
    } catch (err) {
        state.status = 'error';
        schedule(token, path);
        return;
    }
    socket.onopen = () => {
        state.status = 'open';
        state.retry = 0;
        emit({ type: 'open' });
        clearInterval(heartbeat);
        heartbeat = setInterval(() => send({ type: 'ping', time: Date.now() }), HEARTBEAT);
    };
    socket.onmessage = (event) => {
        state.lastAt = Date.now();
        let frame = null;
        try {
            frame = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        } catch {
            emit({ type: 'raw', payload: event.data });
            return;
        }
        if (!frame) {
            return;
        }
        const type = frame.type || 'message';
        if (type === 'ping') {
            send({ type: 'pong', time: Date.now() });
            return;
        }
        if (type === 'pong') {
            state.latency = Number(frame.time || frame.timestamp || 0)
                ? Date.now() - Number(frame.time || frame.timestamp)
                : 0;
            return;
        }
        emit({ type, payload: frame.result ?? frame.data ?? frame.payload ?? frame, raw: frame });
    };
    socket.onerror = () => {
        state.status = 'error';
    };
    socket.onclose = () => {
        clearInterval(heartbeat);
        state.status = 'closed';
        emit({ type: 'close' });
        if (!closed) {
            schedule(token, path);
        }
    };
};

const schedule = (token, path = '') => {
    state.retry++;
    const wait = Math.min(1000 * 2 ** (state.retry - 1), MAX_RETRY);
    retryTimer = setTimeout(() => connect(token, path), wait);
};

export const close = () => {
    closed = true;
    clearTimeout(retryTimer);
    clearInterval(heartbeat);
    if (socket) {
        socket.onclose = null;
        socket.close();
        socket = null;
    }
    state.status = 'closed';
};

/** 页面回到前台时调用：连接已断开则立即重连 */
export const revive = (token, path = '') => {
    if (token && state.status !== 'open' && state.status !== 'connecting') {
        connect(token, path);
    }
};

/** 绑定路径的 socket 实例 */
export const useSocket = (path = '') => ({
    state,
    connect: (token) => connect(token, path),
    close,
    send,
    revive: (token) => revive(token, path),
    onFrame,
});
export default useSocket;
