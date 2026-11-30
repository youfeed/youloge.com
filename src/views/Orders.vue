<template>
    <!-- 我的订单:购买与充值订单列表,支持状态筛选与分页 -->
    <div class="min-h-screen bg-gray-50 py-8">
        <div class="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
            <section class="rounded-lg border border-gray-200 bg-white">
                <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-6 py-4">
                    <div class="min-w-0">
                        <h1 class="text-base font-bold text-gray-900">我的订单</h1>
                        <p class="mt-1 text-xs text-gray-500">查看购买与充值订单，列表按创建时间倒序展示。</p>
                    </div>
                    <button type="button"
                        class="inline-flex shrink-0 items-center gap-2 rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                        title="刷新订单" :disabled="loading" @click="loadOrders(true)">
                        <i :style="useIcon('mdi:history', 16)" :class="loading ? 'animate-spin' : ''"></i>
                        <span>刷新</span>
                    </button>
                </div>
                <div class="grid grid-cols-3 divide-x divide-gray-100 px-6 py-5">
                    <div class="text-center">
                        <div class="text-xs text-gray-500">已加载</div>
                        <div class="mt-1 text-lg font-semibold text-gray-900">{{ summary.count }}</div>
                    </div>
                    <div class="text-center">
                        <div class="text-xs text-gray-500">待处理</div>
                        <div class="mt-1 text-lg font-semibold text-amber-600">{{ summary.pending }}</div>
                    </div>
                    <div class="text-center">
                        <div class="text-xs text-gray-500">已完成</div>
                        <div class="mt-1 text-lg font-semibold text-emerald-600">{{ summary.done }}</div>
                    </div>
                </div>
            </section>
            <!-- 加载错误 -->
            <div v-if="error"
                class="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span>{{ error }}</span>
                <button type="button" class="shrink-0 rounded-md border border-red-300 px-3 py-1 hover:bg-red-100"
                    @click="loadOrders(true)">重试</button>
            </div>
            <!-- 订单列表 -->
            <section class="rounded-lg border border-gray-200 bg-white">
                <div class="flex items-center gap-2 border-b border-gray-100 px-4 py-3">
                    <button v-for="item in statusTabs" :key="item.key" type="button"
                        class="whitespace-nowrap rounded-md px-3 py-1.5 text-sm hover:bg-gray-100"
                        :class="item.key === status ? 'bg-blue-50 font-semibold text-blue-600' : 'text-gray-600'"
                        @click="status = item.key">
                        {{ item.label }}
                    </button>
                </div>
                <!-- 首次加载骨架 -->
                <div v-if="loading && !filteredList.length" class="space-y-3 p-6">
                    <div v-for="n in 4" :key="n" class="h-20 animate-pulse rounded-md bg-gray-100"></div>
                </div>
                <!-- 空状态 -->
                <div v-else-if="!filteredList.length" class="px-6 py-16 text-center text-sm text-gray-400">
                    {{ status === 'all' ? '暂无订单记录' : '当前状态下暂无订单' }}
                </div>
                <!-- 明细 -->
                <div v-else class="divide-y divide-gray-100">
                    <div v-for="item in filteredList" :key="orderKey(item)"
                        class="flex items-center gap-3 px-6 py-4">
                        <div class="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-gray-100">
                            <img v-if="orderPoster(item)" :src="useImage(orderPoster(item), 80)" :alt="orderTitle(item)"
                                class="h-full w-full object-cover" />
                            <div v-else class="flex h-full w-full items-center justify-center text-gray-300">
                                <i :style="useIcon('mdi-light:cart', 20)"></i>
                            </div>
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="truncate text-sm font-medium text-gray-900">{{ orderTitle(item) }}</div>
                            <div class="mt-1 truncate text-xs text-gray-400">订单号 {{ orderNo(item) }}</div>
                            <div class="mt-1 text-xs text-gray-400">{{ formatDate(item.created) }}</div>
                        </div>
                        <div class="shrink-0 text-right">
                            <div class="text-sm font-semibold text-gray-900">#{{ formatNumber(orderAmount(item)) }} RGB</div>
                            <div class="mt-1 inline-flex rounded-full px-2 py-0.5 text-xs" :class="statusClass(item)">
                                {{ statusText(item) }}
                            </div>
                        </div>
                    </div>
                </div>
                <!-- 分页加载 -->
                <div v-if="hasMore" class="border-t border-gray-100 px-6 py-4 text-center">
                    <button type="button"
                        class="rounded-md border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                        :disabled="loading" @click="loadOrders()">
                        {{ loading ? '加载中...' : '加载更多' }}
                    </button>
                </div>
            </section>
        </div>
    </div>
</template>
<script setup>
// 我的订单页:订单列表、状态筛选与分页加载
const state = reactive({
    list: [],
    cursor: {
        next_cursor: '',
    },
    loading: false,
    error: '',
    status: 'all',
});
const { list, loading, error, status } = toRefs(state);
// 状态筛选标签
const statusTabs = [
    { key: 'all', label: '全部' },
    { key: 'pending', label: '待处理' },
    { key: 'done', label: '已完成' },
    { key: 'closed', label: '已关闭' },
];
// 数字格式化:保留两位小数并加千分位
const formatNumber = (value) => Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});
// 时间格式化:兼容后端 YYYY-MM-DD 格式
const formatDate = (value) => {
    if (!value) {
        return '--';
    }
    const date = new Date(String(value).replace(/-/g, '/'));
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('zh-CN', { hour12: false });
};
// 状态归一:兼容数字与字符串状态
const normalizeStatus = (item) => {
    const value = String(item?.status ?? '').toLowerCase();
    if (['1', 'done', 'complete', 'completed', 'success', 'paid'].includes(value)) {
        return 'done';
    }
    if (['2', '-1', 'closed', 'cancel', 'cancelled', 'failed'].includes(value)) {
        return 'closed';
    }
    return 'pending';
};
// 状态文案
const statusText = (item) => {
    const key = normalizeStatus(item);
    if (key === 'done') {
        return '已完成';
    }
    return key === 'closed' ? '已关闭' : '待处理';
};
// 状态配色
const statusClass = (item) => {
    const key = normalizeStatus(item);
    if (key === 'done') {
        return 'bg-emerald-50 text-emerald-600';
    }
    return key === 'closed' ? 'bg-gray-100 text-gray-500' : 'bg-amber-50 text-amber-600';
};
// 订单主键
const orderKey = (item) => item?.uuid ?? item?.id ?? item?.order_no ?? '';
// 订单号
const orderNo = (item) => item?.order_no ?? item?.uuid ?? item?.id ?? '--';
// 订单标题:兼容商品订单与充值订单
const orderTitle = (item) => item?.title ?? item?.goods?.title ?? item?.name ?? item?.remark ?? '订单';
// 订单封面
const orderPoster = (item) => item?.poster ?? item?.goods?.poster ?? '';
// 订单金额:兼容金额对象与数字
const orderAmount = (item) => {
    const amount = item?.amount ?? item?.money?.amount ?? item?.price ?? 0;
    return Number(amount?.amount ?? amount ?? 0);
};
// 当前筛选下的订单
const filteredList = computed(() => state.status === 'all'
    ? state.list
    : state.list.filter((item) => normalizeStatus(item) === state.status));
// 本地统计
const summary = computed(() => ({
    count: state.list.length,
    pending: state.list.filter((item) => normalizeStatus(item) === 'pending').length,
    done: state.list.filter((item) => normalizeStatus(item) === 'done').length,
}));
// 是否还有下一页
const hasMore = computed(() => Boolean(state.cursor.next_cursor));
// 拉取订单,支持刷新与加载更多
const loadOrders = (isFirst = false) => {
    if (state.loading) {
        return;
    }
    if (isFirst) {
        state.list = [];
        state.cursor.next_cursor = '';
    }
    state.loading = true;
    state.error = '';
    const nextCursor = isFirst ? '' : state.cursor.next_cursor;
    apiFetch('order/list', { cursor: nextCursor }).then((result) => {
        const payload = result ?? {};
        const data = Array.isArray(payload) ? payload : (payload.data ?? payload.list ?? payload.orders ?? []);
        state.cursor = payload.cursor ?? { next_cursor: payload.next_cursor ?? '' };
        data.forEach((item) => {
            const key = orderKey(item);
            if (!state.list.some((it) => orderKey(it) === key)) {
                state.list.push(item);
            }
        });
    }).catch((err) => {
        state.error = err?.message ?? '订单加载失败';
        useMessage().error(state.error);
    }).finally(() => {
        state.loading = false;
    });
};
onMounted(() => loadOrders(true));
</script>
