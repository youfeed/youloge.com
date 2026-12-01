
/**
 * 草稿持久化 Store
 * 
 */
export default defineStore('drive', () => {
    const router = useRouter()
    const DRAFTKEY = 'drive.draft'
    // 默认草稿状态
    const defaultDraft = {
        title: '', // 标题
        image: '', // 自动取gallerys第一个
        description: '', // 描述
        amount: '1.00', // 价格售价
        keywords: [], // 标签
        gallerys: [], // 画廊图
        material: [], // 上传成功后的素材
    };
    const state = reactive({ ...defaultDraft });

    // 重置草稿（数组必须创建新引用，不能复用 defaultDraft 的数组，否则内容无法清空）
    const $reset = () => {
        state.title = '';
        state.image = '';
        state.description = '';
        state.amount = '';
        state.keywords = [];
        state.gallerys = [];
        state.material = [];
    };
    // 取配图第一张作为主图
    const poster = computed(() => state.gallerys[0]?.uuid || '')
    // 是否存在有效标签：排除历史草稿中的空标签
    const hasKeyword = computed(() => state.keywords.some((item) => {
        const value = typeof item === 'string' ? item : (item?.name ?? item?.uuid ?? '');
        return String(value).trim().length > 0;
    }));
    // 是否能发布：标题至少 6 个字符，配图、文件、标签各至少 1 个，描述选填
    const canPublish = computed(() => {
        const title = String(state.title ?? '').trim();
        return title.length >= 6
            && !!state.amount
            && hasKeyword.value
            && state.gallerys.length > 0
            && state.material.length > 0;
    });

    // 从存储加载草稿
    const loadDraft = () => {
        try {
            const draft = useStorage(DRAFTKEY) || {};
            Object.assign(state, draft);
            return true;
        } catch (error) {
            console.error('加载草稿失败:', error);
            return false;
        }
    };

    // 发布草稿：返回 Promise（成功 resolve 接口结果并重置草稿；失败 reject 由调用方处理错误）
    const publish = () => {
        const {promise, resolve, reject} = Promise.withResolvers()
        // 提交时取第一张配图 uuid 作为 image
        state.image = poster.value;
        const { title, image, description, keywords, gallerys, material, amount } = state;
        const loading = useLoading();
        apiFetch('drive/create', {
            title: title,
            image: image,
            description: description,
            amount: amount,
            poster: poster.value,
            keywords: keywords.map((item) => item.uuid),
            gallerys: gallerys.map((item) => item.uuid),
            material: material.map((item) => item.uuid),
        }).then(res => {
            $reset();
            resolve(res)
        }).catch(err=>{
            reject(err)
        }).finally(() => {
            loading.close()
        })
        return promise
    }

    // 初始化时加载草稿
    loadDraft();
    // 自动保存草稿
    watch(state, (val) => {
        console.log('watch state:', val)
        useStorage(DRAFTKEY, val);
    }, { deep: true })
    return {
        ...toRefs(state),
        poster,
        canPublish,
        publish,
        $reset,
    };
});