/**
 * 视频发布草稿:本地持久化与发布
 */
export default defineStore('video', () => {
    const router = useRouter();
    const DRAFTKEY = 'video.draft';
    // 默认草稿状态:视频素材、封面图与文字信息
    const defaultDraft = {
        uuid: '',
        title: '',
        description: '',
        keywords: [],
        poster: '',
        material: null,
        createdAt: '',
        updatedAt: '',
    };
    const state = reactive({ ...defaultDraft });
    // 重置草稿:引用类型字段必须重新创建,避免清空后仍保留旧内容
    const $reset = () => {
        state.uuid = '';
        state.title = '';
        state.description = '';
        state.keywords = [];
        state.poster = '';
        state.material = null;
        state.createdAt = '';
        state.updatedAt = '';
    };
    // 是否存在有效标签:兼容字符串与标签对象
    const hasKeyword = computed(() => state.keywords.some((item) => {
        const value = typeof item === 'string' ? item : (item?.name ?? item?.uuid ?? '');
        return String(value).trim().length > 0;
    }));
    // 是否能发布:视频素材、标题与封面图必填
    const canPublish = computed(() => Boolean(state.uuid && state.material?.etag && state.title.trim() && state.poster));
    // 从本地存储加载草稿
    const loadDraft = () => {
        try {
            const draft = useStorage(DRAFTKEY) || {};
            Object.assign(state, draft);
            return true;
        } catch (error) {
            console.error('加载视频草稿失败:', error);
            return false;
        }
    };
    // 发布视频:提交素材与文字信息,成功后重置草稿并回到列表
    const publish = () => {
        const { promise, resolve, reject } = Promise.withResolvers();
        if (!state.uuid) {
            reject(new Error('请先上传视频文件'));
            return promise;
        }
        if (!state.title.trim()) {
            reject(new Error('请输入视频标题'));
            return promise;
        }
        const loading = useLoading();
        apiFetch('video/create', {
            uuid: state.uuid,
            title: state.title.trim(),
            description: state.description,
            keywords: state.keywords.map((item) => typeof item === 'string' ? item : item?.uuid).filter(Boolean),
            poster: state.poster,
        }).then((res) => {
            $reset();
            resolve(res);
            router.push('/video');
        }).catch((err) => {
            reject(err);
        }).finally(() => {
            loading.close();
        });
        return promise;
    };
    // 初始化时加载草稿,并自动持久化变更
    loadDraft();
    watch(state, (val) => {
        useStorage(DRAFTKEY, val);
    }, { deep: true });
    return {
        ...toRefs(state),
        canPublish,
        hasKeyword,
        publish,
        $reset,
    };
});
