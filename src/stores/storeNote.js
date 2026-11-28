/**
 * 笔记发布草稿:本地持久化与发布
 */
import router from '@/router';

export default defineStore('note', () => {
    const STORAGE_KEY = 'draft.note';
    const state = reactive({
        uuid: '',
        material: [], // 素材合集,最多 9 个 [{ uuid, type, etag, size, progress }]
        title: '',
        keywords: [],
        description: '',
        declare: [],
        status: '',
        createdAt: '',
        updatedAt: '',
        draft: null,
    });
    // 是否可以发布:标题与正文非空
    const canPublish = computed(() => Boolean(state.title.trim() && state.description.trim()));
    // 读取本地草稿
    const initialize = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return;
            }
            const data = JSON.parse(raw);
            // 兼容旧版本草稿:carousel → material
            if (data.carousel && !data.material) {
                data.material = data.carousel;
            }
            delete data.carousel;
            Object.assign(state, data);
        } catch {
            // 草稿损坏时忽略,使用默认状态
        }
    };
    // 重置草稿
    const reset = () => {
        state.uuid = '';
        state.material = [];
        state.title = '';
        state.keywords = [];
        state.description = '';
        state.declare = [];
        state.status = '';
        state.createdAt = '';
        state.updatedAt = '';
        state.draft = null;
    };
    initialize();
    // 自动持久化
    watch(() => state, (value) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    }, { deep: true });
    // 发布或更新笔记:校验、提交、提示与跳转
    const publish = async () => {
        if (!state.title.trim()) {
            useMessage().error('请输入笔记标题');
            return false;
        }
        if (!state.description.trim()) {
            useMessage().error('请输入笔记内容');
            return false;
        }
        const isEdit = Boolean(state.uuid);
        const api = isEdit ? '/notes/update' : '/notes/create';
        const payload = {
            uuid: state.uuid,
            title: state.title,
            description: state.description,
            keywords: state.keywords.map((item) => typeof item === 'string' ? item : item?.uuid).filter(Boolean),
            declare: state.declare,
            status: state.status,
            material: state.material.filter((item) => item?.etag).map((item) => item.uuid).filter(Boolean),
        };
        const load = useLoading();
        try {
            await apiFetch(api, payload);
            useMessage().success(isEdit ? '笔记已更新' : '笔记已发布');
            reset();
            router.push('/note');
            return true;
        } catch (err) {
            useMessage().error((isEdit ? '笔记保存失败: ' : '笔记发布失败: ') + (err?.message ?? '未知错误'));
            return false;
        } finally {
            load.close();
        }
    };
    return {
        ...toRefs(state),
        reset,
        publish,
        canPublish,
    };
});
