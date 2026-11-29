/**
 * 贴文发布草稿:本地持久化与发布
 */
import router from '@/router';

export default defineStore('feed', () => {
    const STORAGE_KEY = 'draft.feed';
    const state = reactive({
        uuid: 0,
        content: '',
        material: [],
        createdAt: '',
        updatedAt: '',
    });
    // 是否可以发布:正文或图片至少有一项
    const canPublish = computed(() => Boolean(state.content.trim() || state.material.length));
    // 读取本地草稿
    const initialize = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return;
            }
            Object.assign(state, JSON.parse(raw));
        } catch {
            // 草稿损坏时忽略,使用默认状态
        }
    };
    // 重置草稿
    const reset = () => {
        state.uuid = 0; // 发布为0
        state.content = '';
        state.material = [];
        state.createdAt = '';
        state.updatedAt = '';
    };
    initialize();
    // 自动持久化
    watch(() => state, (value) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    }, { deep: true });
    // 发布贴文:以当前用户为主体,校验、提交、提示与跳转
    const publish = async () => {
        if (!state.content.trim() && !state.material.length) {
            useMessage().warning('请输入贴文内容或添加图片');
            return false;
        }
        const profile = storeProfile();
        if (!profile?.uuid) {
            useMessage().warning('请先登录后再发布');
            return false;
        }
        const payload = {
            type: 'account',
            uuid: profile.uuid,
            content: state.content,
            material: state.material.filter((item) => item?.etag).map((item) => item.uuid).filter(Boolean),
        };
        const load = useLoading();
        try {
            await apiFetch('discuss/create', payload);
            useMessage().success('贴文已发布');
            reset();
            router.push('/feed');
            return true;
        } catch (err) {
            useMessage().error('贴文发布失败: ' + (err?.message ?? '未知错误'));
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
