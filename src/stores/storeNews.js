/**
 * 文章草稿:本地缓存 + API 同步 + 快照版本管理 + 提交审核
 */
const STORAGE_KEY = 'write.draft';
const CACHE_EXPIRE_DAYS = 3;
const SNAPSHOT_MAX = 20;

export default defineStore('news', () => {
    const profileStore = storeProfile();
    // 草稿核心字段
    const state = reactive({
        uuid: '',
        poster: '',
        title: '',
        content: '',
        description: '',
        category: '',
        keywords: [],
        status: 0,
        created: 0,
        updated: 0,
        // API 返回的草稿保存上传地址
        upload: '',
        expire: 0,
        snapshot: [],
    });
    const loading = ref(false);
    const error = ref(null);
    // 是否登录
    const isLoggedIn = computed(() => Boolean(profileStore.uuid));
    // 是否可以提交审核:标题与正文非空
    const canPublish = computed(() => Boolean(state.title.trim() && state.content.trim()));
    // 请求草稿
    const applyDraft = async () => {
        loading.value = true;
        try {
            const result = await apiFetch('article/draft');
            Object.assign(state, result ?? {});
            return state;
        } catch (err) {
            error.value = err;
            useMessage().error(err?.message ?? '草稿加载失败');
            return null;
        } finally {
            loading.value = false;
        }
    };
    // 仅补充 uuid/upload,不覆盖用户正在编辑的内容
    const ensureDraft = async () => {
        if (state.uuid && state.upload) {
            return state.uuid;
        }
        const result = await apiFetch('article/draft');
        const data = result ?? {};
        state.uuid = data.uuid ?? state.uuid;
        state.upload = data.upload ?? state.upload;
        state.expire = data.expire ?? state.expire;
        if (!state.uuid || !state.upload) {
            throw new Error('文章草稿创建失败');
        }
        return state.uuid;
    };
    // 推送草稿到 upload 地址,并记录快照版本
    const sync = async () => {
        if (!isLoggedIn.value || !state.upload) {
            return false;
        }
        // 剔除上传地址、快照与过期时间等非草稿字段
        const { snapshot, expire, upload, ...params } = state;
        const blob = new Blob([JSON.stringify(params)], { type: 'application/json' });
        const form = new FormData();
        form.append('file', blob, 'draft.json');
        const load = useLoading();
        try {
            const response = await fetch(upload, { method: 'POST', body: form });
            const res = await response.json();
            const etag = res?.result?.etag ?? res?.etag ?? '';
            if (!etag) {
                throw new Error(res?.error?.message ?? '草稿保存失败');
            }
            state.snapshot = state.snapshot.filter((item) => item.etag !== etag);
            state.snapshot.unshift({ time: Date.now(), etag });
            state.snapshot = state.snapshot.slice(0, SNAPSHOT_MAX);
            state.updated = Math.floor(Date.now() / 1000);
            useMessage().success('草稿已保存');
            return true;
        } catch (err) {
            error.value = err;
            useMessage().error(err?.message ?? '草稿保存失败');
            return false;
        } finally {
            load.close();
        }
    };
    // 从快照恢复草稿内容:只覆盖编辑字段,保留当前草稿身份
    const importSnapshot = async (etag) => {
        if (!etag) {
            return false;
        }
        const load = useLoading();
        try {
            const response = await fetch(useImage(etag, 0));
            const data = await response.json();
            const snapshot = data?.result ?? data ?? {};
            const fields = ['title', 'poster', 'content', 'description', 'category', 'keywords'];
            fields.forEach((key) => {
                if (snapshot[key] !== undefined) {
                    state[key] = snapshot[key];
                }
            });
            useMessage().success('草稿已导入');
            return true;
        } catch (err) {
            useMessage().error(err?.message ?? '草稿导入失败');
            return false;
        } finally {
            load.close();
        }
    };
    // 重置草稿
    const reset = () => {
        Object.assign(state, {
            uuid: '',
            poster: '',
            title: '',
            content: '',
            description: '',
            category: '',
            keywords: [],
            status: 0,
            created: 0,
            updated: 0,
            upload: '',
            expire: 0,
            snapshot: [],
        });
    };
    // 提交审核:先同步草稿,再修改文章状态
    const publish = async () => {
        if (!state.title.trim()) {
            useMessage().warning('请输入文章标题');
            return false;
        }
        if (!state.content.trim()) {
            useMessage().warning('请输入文章正文');
            return false;
        }
        if (!isLoggedIn.value) {
            useMessage().warning('请先登录后再发布');
            return false;
        }
        try {
            await ensureDraft();
            if (!await sync()) {
                return false;
            }
            const load = useLoading();
            try {
                await apiFetch('article/status', { uuid: state.uuid, status: 10 });
                useMessage().success('文章已提交审核');
                reset();
                return true;
            } finally {
                load.close();
            }
        } catch (err) {
            useMessage().error('文章提交失败: ' + (err?.message ?? '未知错误'));
            return false;
        }
    };
    // 启动:加载本地缓存,过期或未登录时同步远程草稿
    const init = () => {
        const raw = localStorage.getItem(STORAGE_KEY) || '{}';
        const data = raw ? JSON.parse(raw) : {};
        const expire = Number(data.expire ?? 0);
        const valid = expire > Math.floor(Date.now() / 1000);
        if (valid) {
            Object.assign(state, data);
        } else if (isLoggedIn.value) {
            applyDraft();
        }
        // 未登录时等待登录后再拉取草稿
        if (!profileStore.uuid) {
            const stop = watch(() => profileStore.uuid, (uuid) => {
                if (uuid) {
                    applyDraft();
                    stop();
                }
            });
        }
    };
    init();
    // 草稿变化自动持久化
    watch(() => state, (value) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    }, { deep: true });
    return {
        ...toRefs(state),
        loading,
        error,
        isLoggedIn,
        canPublish,
        applyDraft,
        ensureDraft,
        sync,
        importSnapshot,
        publish,
        reset,
    };
});
