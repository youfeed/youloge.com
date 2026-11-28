/**
 * 聊天状态管理:统一使用 apiFetch 拉取会话、通讯录与消息
 */
const DRAFT_KEY = 'chat.drafts';
const LAST_KEY = 'chat.last';
const readJSON = (key, fallback) => {
    try {
        return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
    } catch {
        return fallback;
    }
};
// 兼容后端 data / list / rows 等多种列表字段
const pickList = (result, keys = []) => {
    const candidates = [result, result?.data, result?.result];
    keys.forEach((key) => {
        candidates.push(result?.[key], result?.data?.[key], result?.result?.[key]);
    });
    for (const candidate of candidates) {
        if (Array.isArray(candidate)) {
            return candidate;
        }
        if (Array.isArray(candidate?.data)) {
            return candidate.data;
        }
        if (Array.isArray(candidate?.list)) {
            return candidate.list;
        }
        if (Array.isArray(candidate?.rows)) {
            return candidate.rows;
        }
    }
    return [];
};
// 游标字段
const pickCursor = (result) => result?.next_cursor ?? result?.cursor
    ?? result?.data?.next_cursor ?? result?.data?.cursor
    ?? result?.result?.next_cursor ?? result?.result?.cursor ?? '';
// 时间戳:兼容数字与日期字符串
const timeOf = (value) => Number(value) || Date.parse(String(value ?? '')) || 0;
// 消息正文:兼容 body / content / payload.text
const textOf = (item) => {
    if (typeof item === 'string') {
        return item;
    }
    return item?.body ?? item?.content ?? item?.payload?.text ?? item?.payload?.content ?? '';
};
// 发送者 ID:兼容对象与数字
const senderUuid = (item) => {
    const sender = item?.sender;
    if (typeof sender === 'object' && sender) {
        return sender.uuid ?? sender.user ?? '';
    }
    return sender ?? '';
};
// 发送者展示信息
const senderOf = (item) => {
    const sender = item?.sender;
    if (typeof sender === 'object' && sender) {
        return { uuid: sender.uuid ?? sender.user ?? '', name: sender.name ?? '', avatar: sender.avatar ?? '' };
    }
    return { uuid: sender ?? '', name: '', avatar: '' };
};

export default defineStore('chat', () => {
    const tab = ref('session');
    const sessions = ref([]);
    const contacts = ref([]);
    const messages = ref({});
    const drafts = ref(readJSON(DRAFT_KEY, {}));
    const cursors = ref({});
    const active = ref('');
    const booted = ref(false);
    const loading = ref(false);
    const refreshing = ref(false);
    const sending = ref(false);
    const loadingMore = ref(false);
    const keyword = ref('');

    const profile = storeProfile();
    const socket = useSocket('/chat');
    let unsubscribe = null;
    let aliveBound = false;

    /* -------------------------------------------------------------- */
    /* 派生数据                                                        */
    /* -------------------------------------------------------------- */
    // 会话展示名 / 头像:单聊取对侧联系人
    const decorateSession = (item) => {
        if (!item) {
            return item;
        }
        const peer = item.peer ?? item.slave?.uuid ?? item.master?.uuid ?? '';
        const contact = contacts.value.find((entry) => String(entry.uuid) === String(peer));
        const display = item.name ?? item.slave?.name ?? contact?.name ?? peer ?? '会话';
        const avatar = item.avatar ?? item.slave?.avatar ?? contact?.avatar ?? '';
        const last = item.last ?? item.last_message ?? {};
        return {
            ...item,
            peer,
            display,
            avatar,
            unread: Number(item.unread ?? 0),
            mute: Boolean(item.mute),
            stick: Number(item.stick ?? 0),
            updated: timeOf(item.updated ?? last.created ?? item.created),
            last: {
                body: textOf(last),
                created: timeOf(last.created),
                sender: senderUuid(last),
            },
        };
    };
    // 联系人:按首字母分组使用
    const decorateContact = (item) => ({
        ...item,
        display: item.name ?? item.nickname ?? item.user ?? '联系人',
        letter: item.letter ?? String(item.name ?? item.user ?? '#').charAt(0).toUpperCase(),
    });

    const list = computed(() => sessions.value
        .map(decorateSession)
        .sort((a, b) => Number(b.stick) - Number(a.stick) || b.updated - a.updated));
    const filtered = computed(() => {
        const key = keyword.value.trim().toLowerCase();
        if (!key) {
            return list.value;
        }
        return list.value.filter((item) => item.display.toLowerCase().includes(key)
            || String(item.last?.body ?? '').toLowerCase().includes(key));
    });
    const filteredContacts = computed(() => {
        const key = keyword.value.trim().toLowerCase();
        if (!key) {
            return contacts.value;
        }
        return contacts.value.filter((item) => item.display.toLowerCase().includes(key)
            || String(item.user ?? '').toLowerCase().includes(key));
    });
    const groups = computed(() => {
        const map = {};
        filteredContacts.value.forEach((item) => {
            const letter = /[a-z]/i.test(item.letter) ? item.letter.toUpperCase() : '#';
            if (!map[letter]) {
                map[letter] = [];
            }
            map[letter].push(item);
        });
        return Object.keys(map).sort().map((letter) => ({
            letter,
            items: map[letter].sort((a, b) => a.display.localeCompare(b.display)),
        }));
    });
    const current = computed(() => list.value.find((item) => String(item.uuid) === String(active.value)) ?? null);
    const currentMessages = computed(() => active.value ? (messages.value[active.value] ?? []) : []);
    const unread = computed(() => sessions.value.reduce((sum, item) => sum + Number(item.unread ?? 0), 0));
    // socket 状态:供页面展示连接情况
    const socketStatus = computed(() => socket.state.status);
    const sessionOf = (uuid) => sessions.value.find((item) => String(item.uuid) === String(uuid)) ?? null;
    const contactOf = (uuid) => contacts.value.find((item) => String(item.uuid) === String(uuid)) ?? null;

    /* -------------------------------------------------------------- */
    /* 内部方法                                                        */
    /* -------------------------------------------------------------- */
    const push = (session, ...items) => {
        if (!session) {
            return;
        }
        const key = String(session);
        const exist = messages.value[key] ?? [];
        const map = new Map(exist.map((item) => [String(item.uuid), item]));
        items.forEach((item) => {
            if (!item?.uuid) {
                return;
            }
            const old = map.get(String(item.uuid));
            if (!old || old.status === 'sending' || old.status === 'failed') {
                map.set(String(item.uuid), item);
            }
        });
        messages.value[key] = [...map.values()].sort((a, b) => timeOf(a.created) - timeOf(b.created));
    };
    const touch = (session, message) => {
        const item = sessionOf(session);
        if (!item) {
            return;
        }
        item.last = {
            body: textOf(message),
            created: timeOf(message.created),
            sender: senderUuid(message),
        };
        item.updated = timeOf(message.created);
    };
    const persistDraft = () => {
        const data = {};
        Object.keys(drafts.value).forEach((uuid) => {
            if (drafts.value[uuid]) {
                data[uuid] = drafts.value[uuid];
            }
        });
        localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    };
    const setDraft = (session, value) => {
        drafts.value[session] = value;
        persistDraft();
    };

    /* -------------------------------------------------------------- */
    /* socket 下行                                                     */
    /* -------------------------------------------------------------- */
    // 下行帧处理:新消息 / 会话刷新 / 已读回执
    const handleFrame = async (frame) => {
        const type = String(frame?.type ?? '').toLowerCase();
        const payload = frame?.payload ?? {};
        if (type === 'open' || ['session', 'cookies', 'contact'].includes(type)) {
            await refresh();
            return;
        }
        if (['read', 'messageread'].includes(type)) {
            markRead(payload.session ?? payload.uuid);
            return;
        }
        if (!['message', 'chat', 'push', 'messagereceive', 'receipt', 'messagesend', 'messagedelivered'].includes(type)) {
            return;
        }
        const raw = payload.message ?? payload.chat ?? payload;
        const session = String(payload.session ?? raw.session ?? active.value ?? '');
        if (!session) {
            return;
        }
        if (!sessionOf(session)) {
            await refresh();
            if (!sessionOf(session)) {
                const sender = senderOf(raw);
                sessions.value.unshift({
                    uuid: session,
                    peer: sender.uuid,
                    name: sender.name || '会话',
                    avatar: sender.avatar,
                    updated: timeOf(raw.created),
                    unread: 0,
                    last: {},
                });
            }
        }
        const mine = Boolean(raw.mine) || String(senderUuid(raw)) === String(profile.uuid ?? '');
        const message = {
            ...raw,
            uuid: raw.uuid ?? `socket-${crypto.randomUUID()}`,
            session,
            body: textOf(raw),
            sender: senderOf(raw),
            created: timeOf(raw.created),
            mine,
            status: ['receipt', 'messagesend', 'messagedelivered'].includes(type) ? 'sent' : raw.status,
        };
        push(session, message);
        touch(session, message);
        if (!mine && session !== String(active.value)) {
            const item = sessionOf(session);
            if (item) {
                item.unread = Number(item.unread ?? 0) + 1;
            }
        }
    };
    // 启动 socket 监听
    const startSocket = () => {
        if (unsubscribe) {
            return;
        }
        unsubscribe = socket.onFrame(handleFrame);
        socket.connect(profile.access_token);
    };
    // 回到前台时唤醒连接
    const bindAlive = () => {
        if (aliveBound) {
            return;
        }
        aliveBound = true;
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                socket.revive(profile.access_token);
            }
        });
    };
    // 输入状态上行
    const typingSend = (session) => socket.send({ type: 'typing', session: String(session) });

    /* -------------------------------------------------------------- */
    /* 接口动作                                                        */
    /* -------------------------------------------------------------- */
    // 初始化:会话与通讯录并行拉取
    const bootstrap = async () => {
        if (booted.value) {
            return;
        }
        booted.value = true;
        loading.value = true;
        try {
            const [sessionResult, contactResult] = await Promise.all([
                apiFetch('chat/cookies', { limit: 50, cursor: '' }).catch(() => ({})),
                apiFetch('chat/contact', { limit: 100 }).catch(() => ({})),
            ]);
            sessions.value = pickList(sessionResult, ['sessions', 'cookies', 'list']).map(decorateSession);
            contacts.value = pickList(contactResult, ['contacts', 'friends', 'list']).map(decorateContact);
            startSocket();
            bindAlive();
            const last = localStorage.getItem(LAST_KEY);
            if (last && sessionOf(last)) {
                await select(last);
            }
        } finally {
            loading.value = false;
        }
    };
    // 刷新列表
    const refresh = async () => {
        refreshing.value = true;
        try {
            const [sessionResult, contactResult] = await Promise.all([
                apiFetch('chat/cookies', { limit: 50, cursor: '' }),
                apiFetch('chat/contact', { limit: 100 }),
            ]);
            sessions.value = pickList(sessionResult, ['sessions', 'cookies', 'list']).map(decorateSession);
            contacts.value = pickList(contactResult, ['contacts', 'friends', 'list']).map(decorateContact);
        } catch (err) {
            useMessage().error(err?.message ?? '会话加载失败');
        } finally {
            refreshing.value = false;
        }
    };
    // 选中会话并按需加载历史
    const select = async (uuid) => {
        if (!uuid) {
            return;
        }
        active.value = String(uuid);
        localStorage.setItem(LAST_KEY, String(uuid));
        const item = sessionOf(uuid);
        if (item) {
            item.unread = 0;
        }
        const key = String(uuid);
        if (!messages.value[key]?.length) {
            await load(key);
        }
    };
    // 拉取历史消息
    const load = async (uuid, { cursor = '', limit = 20, more = false } = {}) => {
        if (!uuid) {
            return;
        }
        const key = String(uuid);
        if (more && (loadingMore.value || (!cursors.value[key] && messages.value[key]?.length))) {
            return;
        }
        if (more) {
            loadingMore.value = true;
        }
        try {
            const result = await apiFetch('chat/message', { session: key, cursor, limit });
            const next = pickCursor(result);
            const rows = pickList(result, ['messages', 'list']).map((item) => ({
                ...item,
                session: key,
                body: textOf(item),
                sender: senderOf(item),
                mine: String(senderUuid(item)) === String(profile.uuid ?? ''),
                created: timeOf(item.created),
            }));
            cursors.value[key] = next;
            messages.value[key] = more ? [...rows, ...(messages.value[key] ?? [])] : rows;
        } catch (err) {
            useMessage().error(err?.message ?? '消息加载失败');
        } finally {
            loadingMore.value = false;
        }
    };
    const more = async (uuid) => {
        await load(uuid, { cursor: cursors.value[uuid] || '', more: true });
    };
    const markRead = (uuid) => {
        const item = sessionOf(uuid);
        if (item) {
            item.unread = 0;
        }
    };
    // 与联系人打开会话
    const openWith = async (contact) => {
        if (!contact?.uuid) {
            return '';
        }
        const exist = sessions.value.find((item) => String(item.peer) === String(contact.uuid));
        if (exist) {
            await select(exist.uuid);
            return exist.uuid;
        }
        try {
            const result = await apiFetch('chat/session', { uuid: contact.uuid, type: 'single' });
            const raw = result?.session ?? result?.data?.session ?? result ?? {};
            const session = decorateSession({
                ...raw,
                uuid: raw.uuid ?? contact.uuid,
                peer: raw.peer ?? contact.uuid,
                name: raw.name ?? contact.display,
                avatar: raw.avatar ?? contact.avatar,
            });
            sessions.value = [session, ...sessions.value.filter((item) => String(item.uuid) !== String(session.uuid))];
            await select(session.uuid);
            return session.uuid;
        } catch (err) {
            useMessage().error(err?.message ?? '创建会话失败');
            return '';
        }
    };
    // 发送消息:乐观插入 -> 接口确认
    const publish = async (body) => {
        const session = active.value;
        const content = String(body ?? '').trim();
        if (!session || !content) {
            return null;
        }
        sending.value = true;
        const localUuid = `local-${crypto.randomUUID()}`;
        const optimistic = {
            uuid: localUuid,
            session: String(session),
            body: content,
            sender: { uuid: profile.uuid ?? '', name: profile.name ?? '', avatar: profile.avatar ?? '' },
            mine: true,
            status: 'sending',
            created: Date.now(),
        };
        push(session, optimistic);
        touch(session, optimistic);
        try {
            const result = await apiFetch('chat/send', {
                uuid: session,
                type: 'text',
                payload: { text: content },
            });
            const saved = {
                ...optimistic,
                uuid: result?.uuid ?? localUuid,
                body: textOf(result) || content,
                created: timeOf(result?.created) || optimistic.created,
                status: 'sent',
            };
            messages.value[String(session)] = (messages.value[String(session)] ?? [])
                .filter((item) => String(item.uuid) !== localUuid);
            push(session, saved);
            touch(session, saved);
            setDraft(session, '');
            return saved;
        } catch (err) {
            push(session, { ...optimistic, status: 'failed' });
            useMessage().error(err?.message ?? '发送失败');
            return null;
        } finally {
            sending.value = false;
        }
    };
    // 重发失败消息
    const republish = async (message) => {
        if (!message?.session) {
            return;
        }
        messages.value[String(message.session)] = (messages.value[String(message.session)] ?? [])
            .filter((item) => String(item.uuid) !== String(message.uuid));
        await publish(message.body);
    };
    const reset = () => {
        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        socket.close();
        sessions.value = [];
        contacts.value = [];
        messages.value = {};
        cursors.value = {};
        drafts.value = {};
        active.value = '';
        booted.value = false;
        localStorage.removeItem(LAST_KEY);
    };

    return {
        tab, sessions, contacts, messages, drafts, cursors, active, booted, loading, refreshing, sending, loadingMore, keyword,
        list, filtered, filteredContacts, groups, current, currentMessages, unread, socketStatus,
        sessionOf, contactOf, setDraft, load, more, select, refresh, bootstrap, markRead, openWith, publish, republish, typingSend, reset,
    };
});
