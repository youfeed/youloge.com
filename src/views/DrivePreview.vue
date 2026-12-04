<template>
    <div class="min-h-screen bg-gray-50 text-gray-900">
        <!-- 页头:返回资源列表 -->
        <header
            class="sticky top-0 z-20 flex h-12 items-center gap-2 border-b border-gray-200 bg-white/95 px-3 backdrop-blur sm:gap-3 sm:px-4">
            <router-link to="/drive"
                class="inline-flex shrink-0 items-center gap-1 text-xs text-gray-600 no-underline hover:text-blue-600 sm:text-sm">
                <i :style="useIcon('mdi:arrow-left', 18)"></i>
                <span class="sm:hidden">返回</span>
                <span class="hidden sm:inline">返回资源列表</span>
            </router-link>
            <span class="min-w-0 flex-1 truncate text-center text-sm font-medium text-gray-800">资源详情</span>
            <span class="hidden w-20 shrink-0 text-right text-xs text-gray-400 sm:block">YouDrive</span>
        </header>
        <div class="px-3 py-4 sm:px-4 sm:py-6">
            <!-- 加载中 -->
            <div v-if="err === 0" class="flex min-h-[55vh] items-center justify-center sm:min-h-[60vh]">
                <div class="i-line-md:loading-twotone-loop h-14 w-14 text-gray-400 sm:h-16 sm:w-16"></div>
            </div>
            <!-- 加载失败 -->
            <div v-else-if="err !== 200" class="flex min-h-[55vh] items-center justify-center sm:min-h-[60vh]">
                <div class="rounded-xl border border-gray-200 bg-white px-6 py-10 text-center shadow-sm sm:px-8">
                    <div class="text-base font-medium text-gray-700">{{ msg || '资源加载失败' }}</div>
                    <router-link to="/drive" class="mt-4 inline-block text-sm text-blue-600 hover:underline">
                        返回资源列表
                    </router-link>
                </div>
            </div>
            <!-- 资源详情:商城商品详情页布局 -->
            <div v-else class="mx-auto max-w-6xl">
                <div class="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
                    <!-- 主面板:宣传图 + 商品信息 -->
                    <section
                        class="order-1 min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm lg:col-span-2">
                        <div class="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
                            <!-- 宣传图 -->
                            <div class="min-w-0 border-b border-gray-100 lg:border-b-0 lg:border-r">
                                <div class="flex aspect-square items-center justify-center bg-gray-100 sm:aspect-[4/3]">
                                    <img v-if="activeImage" :src="useImage(activeImage, 1)" alt="资源封面"
                                        class="h-full w-full object-cover" />
                                    <div v-else class="flex flex-col items-center gap-2 text-gray-400">
                                        <i :style="useIcon('mdi:image-off-outline', 48)"></i>
                                        <span class="text-sm">暂无封面图</span>
                                    </div>
                                </div>
                                <div v-if="galleryKeys.length"
                                    class="flex gap-2 overflow-x-auto border-t border-gray-100 p-2.5 sm:p-3">
                                    <button v-for="(key, index) in galleryKeys" :key="`${key}-${index}`" type="button"
                                        class="h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 bg-white sm:h-16 sm:w-16"
                                        :class="activeImage === key ? 'border-blue-500' : 'border-transparent hover:border-gray-300'"
                                        @click="activeImage = key">
                                        <img :src="useImage(key, 80)" alt="宣传图" class="h-full w-full object-cover" />
                                    </button>
                                </div>
                            </div>
                            <!-- 商品信息 -->
                            <div class="flex min-w-0 flex-col p-4 sm:p-5">
                                <div class="flex-1">
                                    <h1
                                        class="whitespace-normal break-words text-lg font-semibold leading-7 text-gray-900 sm:text-xl">
                                        {{ data.title }}
                                    </h1>
                                    <div class="mt-3 flex flex-wrap items-center gap-2 border-b border-gray-100 pb-4">
                                        <img v-if="data.account?.avatar" :src="useImage(data.account.avatar, 80)"
                                            alt="头像" class="h-7 w-7 shrink-0 rounded-full" />
                                        <router-link v-if="data.account?.user" :to="`/${data.account.user}`"
                                            class="min-w-0 truncate text-sm text-gray-700 no-underline hover:text-blue-600">
                                            {{ data.account?.name }}@{{ data.account?.user }}
                                        </router-link>
                                        <span v-else class="truncate text-sm text-gray-700">{{ data.account?.name ||
                                            '匿名用户' }}</span>
                                        <span class="ml-auto shrink-0 text-xs text-gray-400">{{ data.created }}</span>
                                    </div>
                                    <div v-if="data.description"
                                        class="mt-4 whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-3 text-sm leading-6 text-gray-600">
                                        {{ data.description }}
                                    </div>
                                    <div
                                        class="mt-4 flex flex-col gap-3 rounded-lg border border-gray-100 bg-gray-50/60 p-3 sm:flex-row sm:items-center">
                                        <img v-if="qrcode" :src="qrcode" alt="分享二维码"
                                            class="h-16 w-16 shrink-0 rounded-md border border-gray-200 bg-white p-1 sm:h-20 sm:w-20" />
                                        <div v-else
                                            class="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-xs text-gray-400 sm:h-20 sm:w-20">
                                            二维码生成中
                                        </div>
                                        <div class="min-w-0">
                                            <div class="text-xs text-gray-500">扫码分享</div>
                                            <div v-copy="onShare"
                                                class="mt-2 inline-flex cursor-pointer items-center gap-1 text-sm text-blue-600 hover:opacity-80">
                                                <i :style="useIcon('mdi:content-copy', 16)"></i>
                                                复制分享文件
                                            </div>
                                        </div>
                                    </div>
                                    <div
                                        class="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
                                        <span class="max-w-full truncate sm:max-w-[55%]" :title="data.etag">{{ data.etag
                                            }}</span>
                                        <span>{{ data.updated }}</span>
                                    </div>
                                </div>
                                <!-- 底部:左侧价格,右侧购买入口或剩余下载时间 -->
                                <div
                                    class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                                    <div class="min-w-0">
                                        <div class="text-xs text-gray-500">售价</div>
                                        <div class="mt-1 text-2xl font-bold text-red-500 sm:text-3xl">#{{ data.amount }}
                                            RGB</div>
                                    </div>
                                    <div v-if="hasExpire"
                                        class="shrink-0 rounded-lg bg-emerald-50 px-5 py-3 text-emerald-700">
                                        <div class="text-xs">剩余下载时间</div>
                                        <div class="mt-1 text-sm font-semibold tabular-nums">{{ expireText }}</div>
                                        <button v-login:click="onDownload" v-ripple type="button"
                                            class="mt-2 text-xs text-emerald-700 hover:underline">立即下载</button>
                                    </div>
                                    <button v-else v-login:click="onBuyDrive" v-ripple type="button"
                                        class="shrink-0 rounded-lg bg-blue-600 px-5 py-3 text-left text-white shadow-sm hover:bg-blue-700">
                                        <div class="text-sm font-semibold">立即购买</div>
                                        <div class="mt-1 text-xs text-blue-100">购买后24小时内 无限制下载</div>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>
                    <!-- 资源文件:默认折叠 -->
                    <section
                        class="order-2 min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm lg:col-start-2 lg:row-start-2">
                        <button type="button"
                            class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-gray-50 sm:px-5 sm:py-4"
                            :aria-expanded="materialOpen" @click="toggleMaterial">
                            <span class="flex min-w-0 items-center gap-2">
                                <i :style="useIcon(materialOpen ? 'mdi:chevron-down' : 'mdi:chevron-right', 18)"
                                    class="shrink-0 text-gray-400"></i>
                                <i :style="useIcon('mdi:file-outline', 18)" class="shrink-0 text-gray-400"></i>
                                <span class="text-sm font-semibold text-gray-900">资源文件</span>
                            </span>
                            <span class="text-xs text-gray-400">共 {{ materialList.length }} 个</span>
                        </button>
                        <!-- 默认收起,展开时由内容自动撑开高度 -->
                        <div class="grid transition-[grid-template-rows] duration-200 ease-out"
                            :class="materialOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'">
                            <div class="overflow-hidden">
                                <div class="border-t border-gray-100">
                                    <div v-if="materialList.length" class="divide-y divide-gray-100">
                                        <div v-for="(item, index) in materialList"
                                            :key="`${materialKey(item)}-${index}`"
                                            class="flex items-center gap-2.5 px-4 py-3 sm:gap-3 sm:px-5">
                                            <img :src="useImage(`/${materialMime(item)}`, 80)" alt="文件类型"
                                                class="h-8 w-8 shrink-0 rounded sm:h-9 sm:w-9" />
                                            <div class="min-w-0 flex-1">
                                                <div class="truncate text-sm text-gray-800">{{ materialLabel(item) }}
                                                </div>
                                                <div class="mt-1 text-xs text-gray-400">{{ materialMeta(item) }}</div>
                                            </div>
                                            <button v-login:click="onDownload(item)" v-ripple type="button"
                                                class="flex shrink-0 items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs text-blue-600 hover:bg-blue-50">
                                                <i :style="useIcon('mdi:download', 14)"></i>
                                                下载
                                            </button>
                                        </div>
                                    </div>
                                    <div v-else class="px-4 py-8 text-center text-sm text-gray-400 sm:px-5">暂无资源文件</div>
                                </div>
                            </div>
                        </div>
                    </section>
                    <!-- 评论 -->
                    <section
                        class="order-3 min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5 lg:col-start-1 lg:row-start-2">
                        <you-discuss :key="`${discussRoot}-${discussType}-${discussUuid}`" :root="discussRoot"
                            :type="discussType" :uuid="discussUuid"></you-discuss>
                    </section>
                </div>
            </div>
        </div>
    </div>
</template>
<script setup>
// 云盘资源预览页:按商品详情页展示封面、宣传图、资源文件与购买信息
const youPlus = YouPlus({
    // debug:'http://localhost:4173/'
});
const stateProfile = storeProfile();
const route = useRoute();
const state = reactive({
    uuid: '',
    err: 0,
    msg: '',
    data: {},
    qrcode: '',
    activeImage: '',
    // 资源文件面板:默认折叠
    materialOpen: false,
    // 下载有效期与倒计时基准
    expireAt: 0,
    now: Math.floor(Date.now() / 1000),
}), { err, msg, data, qrcode, uuid, activeImage, materialOpen, expireAt, now } = toRefs(state);
// 倒计时定时器
let expireTimer = null;
// 提取图片标识:优先 etag,兼容字符串与 uuid
const pickImageKey = (value) => {
    if (typeof value === 'string') {
        return value;
    }
    return value?.etag ?? value?.uuid ?? value?.key ?? '';
};
// 宣传图组:image 为默认首图,gallerys 为宣传图组
const galleryKeys = computed(() => {
    const image = pickImageKey(data.value.image);
    const list = Array.isArray(data.value.gallerys)
        ? data.value.gallerys.map((item) => pickImageKey(item)).filter(Boolean)
        : [];
    return image ? [image, ...list.filter((key) => key !== image)] : list;
});
// 资源文件列表
const materialList = computed(() => Array.isArray(data.value.material) ? data.value.material : []);
// 切换资源文件折叠面板
const toggleMaterial = () => {
    state.materialOpen = !state.materialOpen;
};
// 资源文件展示文案
const materialLabel = (item) => typeof item === 'string'
    ? item
    : (item?.name ?? item?.title ?? item?.uuid ?? '资源文件');
// 资源文件 mime
const materialMime = (item) => typeof item === 'string' ? '' : (item?.mime ?? 'drive');
// 资源文件标识
const materialKey = (item) => typeof item === 'string'
    ? item
    : (item?.uuid ?? item?.etag ?? materialLabel(item));
// 资源文件摘要:大小与类型
const materialMeta = (item) => {
    const size = typeof item === 'string' ? 0 : (item?.size ?? 0);
    const mime = materialMime(item);
    const type = !mime || mime === 'drive' ? '文件' : (mime.split('/')[1] ?? mime).toUpperCase();
    return `${useBytes(size)} · ${type}`;
};
// 评论区 root:当前页面 uuid
const discussRoot = computed(() => String(state.uuid ?? ''));
// 评论区 type:owner_type 取最后一个单词,如 app\model\Drive 转为 drive
const discussType = computed(() => {
    const ownerType = String(data.value.owner_type ?? 'drive');
    return ownerType.split('\\').pop()?.toLowerCase() || 'drive';
});
// 评论区 uuid:资源 owner_id,兼容详情页返回的 uuid
const discussUuid = computed(() => String(data.value.uuid ?? state.uuid ?? ''));
// 是否存在有效下载期
const hasExpire = computed(() => state.expireAt > now.value);
// 剩余下载时间倒计时
const expireText = computed(() => {
    const remain = Math.max(0, state.expireAt - now.value);
    const days = Math.floor(remain / 86400);
    const hours = Math.floor((remain % 86400) / 3600);
    const minutes = Math.floor((remain % 3600) / 60);
    const seconds = remain % 60;
    const pad = (value) => String(value).padStart(2, '0');
    const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    return days > 0 ? `${days}天 ${clock}` : clock;
});
// 解析有效期:兼容秒/毫秒时间戳与 remain 秒数
const resolveExpireAt = (result) => {
    const remain = Number(result?.remain ?? result?.data?.remain ?? 0);
    if (Number.isFinite(remain) && remain > 0) {
        return Math.floor(Date.now() / 1000) + remain;
    }
    const raw = result?.expire ?? result?.data?.expire ?? result?.expired_at ?? result?.data?.expired_at ?? result;
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) {
        return 0;
    }
    return value > 1e12 ? Math.floor(value / 1000) : Math.floor(value);
};
// 登录后查询当前商品下载有效期
const loadExpire = async () => {
    state.expireAt = 0;
    const account = useAuth();
    if (!account?.access_token) {
        return;
    }
    try {
        const result = await apiFetch('drive/expire', { uuid: state.uuid });
        state.expireAt = resolveExpireAt(result);
    } catch {
        state.expireAt = 0;
    }
};
// 加载资源信息
const loadMetadata = () => {
    apiFetch('drive/info', { uuid: state.uuid }).then(async (result) => {
        state.err = 200;
        state.data = result || {};
        state.activeImage = galleryKeys.value[0] || '';
        // 资源信息加载成功后查询登录用户的下载有效期
        await loadExpire();
    }).catch((error) => {
        state.err = 404;
        state.msg = error?.message ?? '资源加载失败';
    });
};
// 购买权限
const onBuyDrive = () => {
    const local = crypto.randomUUID();
    youPlus.usePayment({
        local,
        method: 'drive',
        attach: `drive.${state.uuid}.${stateProfile.uuid}`,
        notify: 'https://admin.youloge.com/payment/drive',
        payer: stateProfile.uuid,
        payee: [
            {
                uuid: +state.uuid,
                value: 1,
            }
        ],
    }).then(async () => {
        useMessage().success('购买成功');
        // 购买成功后刷新有效期,再触发下载
        await loadExpire();
        onDownload();
    }).catch((error) => {
        useMessage().error(error?.message ?? '购买失败');
    });
};
// 是否属于未购买/权限不足:避免普通下载失败直接弹出支付
const shouldGuidePurchase = (error) => {
    const code = Number(error?.code ?? error?.err);
    const text = String(error?.message ?? error?.msg ?? error ?? '');
    return code === 402 || code === 403 || /购买|权限|付费|未授权|forbidden|payment/i.test(text);
};
// 请求下载地址:传入文件时下载单个资源,否则下载整个商品
const onDownload = (item = null) => {
    const loading = useLoading();
    const params = { uuid: state.uuid };
    const material = typeof item === 'string' ? item : (item?.uuid ?? '');
    if (material) {
        params.material = material;
    }
    apiFetch('drive/download', params).then((result) => {
        const a = document.createElement('a');
        document.body.appendChild(a);
        a.href = result?.link ?? '';
        a.click();
        a.remove();
    }).catch((error) => {
        useMessage().info(error?.message ?? error?.msg ?? '下载失败');
        // 仅整个商品下载且明确权限不足时引导购买;单文件下载失败只提示
        if (!material && shouldGuidePurchase(error)) {
            onBuyDrive();
        }
    }).finally(() => {
        loading.hide();
    });
};
// 生成分享二维码
const createQrcode = () => {
    useQrcode(`https://youloge.com/drive/${state.uuid}?from=`).then((canvas) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                return;
            }
            const file = new Blob([blob], { type: 'image/png;charset=utf-8' });
            state.qrcode = URL.createObjectURL(file);
        }, 'image/png', 0.95);
    });
};
// 复制分享文本
const onShare = () => {
    const { uuid, title, kind, size, mime, updated } = state.data;
    return [
        `文件：${title}${kind ?? ''}`,
        `大小：${useBytes(size)}`,
        `类型：${mime}`,
        `时间：${updated}`,
        `地址：youloge.com/drive/${uuid}`,
    ].join('\r\n');
};
onMounted(() => {
    state.uuid = String(route.params.uuid ?? '');
    loadMetadata();
    createQrcode();
    // 每秒刷新倒计时基准
    expireTimer = window.setInterval(() => {
        state.now = Math.floor(Date.now() / 1000);
    }, 1000);
});
onUnmounted(() => {
    if (expireTimer) {
        window.clearInterval(expireTimer);
        expireTimer = null;
    }
});
</script>
