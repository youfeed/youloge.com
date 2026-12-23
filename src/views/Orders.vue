<template>
    <!-- 我的订单:购买与充值订单列表,支持状态筛选与分页 -->
    <div class="min-h-screen bg-gray-50 py-8">
        <div class="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
            <section class="rounded-lg border border-gray-200 bg-white">
                <div class="border-b border-gray-100 px-6 py-4">
                    <h1 class="text-base font-bold text-gray-900">我的订单</h1>
                    <p class="mt-1 text-xs text-gray-500">查看购买与充值订单，列表按创建时间倒序展示。</p>
                </div>
                <!-- 底部展示默认收货地址,右侧为收货地址管理入口 -->
                <div class="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-6 py-3 text-xs">
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5 text-gray-500">
                            <i :style="useIcon('mdi-light:map-marker', 14)"></i>
                            <span>默认收货地址</span>
                        </div>
                        <div v-if="defaultAddress" class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 pl-5 text-gray-700">
                            <span class="font-medium text-gray-900">{{ addressName(defaultAddress) }}，{{ addressPhone(defaultAddress) }}</span>
                            <span>{{ addressFull(defaultAddress) }}</span>
                        </div>
                        <div v-else class="mt-1.5 pl-5 text-gray-400">
                            {{ defaultAddressLoading ? '加载中...' : '暂无默认收货地址' }}
                        </div>
                    </div>
                    <button type="button"
                        class="inline-flex shrink-0 items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
                        title="收货地址管理" @click="openAddressDrawer">
                        <i :style="useIcon('mdi-light:map-marker', 16)"></i>
                        <span>收货地址管理</span>
                    </button>
                </div>
            </section>
            <!-- 加载错误 -->
            <div v-if="error"
                class="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span>{{ error }}</span>
                <button type="button" class="shrink-0 rounded-md border border-red-300 px-3 py-1 hover:bg-red-100"
                    @click="loadOrders(true)">重试</button>
            </div>
            <!-- 订单列表:每笔订单独立卡片,间隔露出页面背景 -->
            <section class="space-y-3">
                <div class="flex items-center gap-2 overflow-x-auto rounded-lg border border-gray-200 bg-white px-4 py-3">
                    <button v-for="item in statusTabs" :key="item.key" type="button"
                        class="whitespace-nowrap rounded-md px-3 py-1.5 text-sm hover:bg-gray-100"
                        :class="item.key === status ? 'bg-blue-50 font-semibold text-blue-600' : 'text-gray-600'"
                        @click="status = item.key">
                        {{ item.label }}
                    </button>
                </div>
                <!-- 首次加载骨架 -->
                <div v-if="loading && !filteredList.length" class="space-y-3 rounded-lg border border-gray-200 bg-white p-6">
                    <div v-for="n in 4" :key="n" class="h-20 animate-pulse rounded-md bg-gray-100"></div>
                </div>
                <!-- 空状态 -->
                <div v-else-if="!filteredList.length"
                    class="rounded-lg border border-gray-200 bg-white px-6 py-16 text-center text-sm text-gray-400">
                    {{ status === 'all' ? '暂无订单记录' : '当前状态下暂无订单' }}
                </div>
                <!-- 明细:每笔订单独立卡片,订单头 / 套餐列表 / 底部信息 -->
                <div v-else class="space-y-3">
                    <div v-for="item in filteredList" :key="orderKey(item)"
                        class="space-y-3 rounded-lg border border-gray-200 bg-white px-6 py-4">
                        <!-- 订单头:商品图片与标题等高对齐 -->
                        <div class="flex items-center gap-2">
                            <div class="h-6 w-6 shrink-0 overflow-hidden rounded bg-gray-100">
                                <img v-if="orderPoster(item)" :src="useImage(orderPoster(item), 80)" :alt="orderTitle(item)"
                                    class="h-full w-full object-cover" />
                                <div v-else class="flex h-full w-full items-center justify-center text-gray-300">
                                    <i :style="useIcon('mdi-light:cart', 16)"></i>
                                </div>
                            </div>
                            <div class="min-w-0 flex-1 truncate text-base font-medium leading-6 text-gray-900">
                                {{ orderTitle(item) }}
                            </div>
                        </div>
                        <!-- 套餐列表:左侧套餐图,右侧标题与单价数量上下排列 -->
                        <div v-if="orderItems(item).length" class="space-y-2 rounded-md bg-gray-50 px-3 py-2">
                            <div v-for="sub in orderItems(item)" :key="sub.uuid ?? sub.name"
                                class="flex items-center gap-3">
                                <div class="h-10 w-10 shrink-0 overflow-hidden rounded bg-gray-100">
                                    <img v-if="orderItemPoster(sub)" :src="useImage(orderItemPoster(sub), 80)"
                                        :alt="orderItemTitle(sub)" class="h-full w-full object-cover" />
                                    <div v-else class="flex h-full w-full items-center justify-center text-gray-300">
                                        <i :style="useIcon('mdi-light:cart', 16)"></i>
                                    </div>
                                </div>
                                <div class="min-w-0 flex-1">
                                    <div class="truncate text-xs font-medium text-gray-800">{{ orderItemTitle(sub) }}</div>
                                    <div class="mt-0.5 text-xs text-gray-400">
                                        #{{ formatNumber(orderItemPrice(sub)) }} RGB × {{ orderItemQuantity(sub) }}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <!-- 底部:单号与时间,右侧总金额与状态 -->
                        <div class="flex items-end justify-between gap-3 border-t border-gray-100 pt-3">
                            <div class="min-w-0 text-xs text-gray-400">
                                <div class="truncate">订单号 {{ orderNo(item) }}</div>
                                <div class="mt-0.5">{{ formatDate(item.created) }}</div>
                            </div>
                            <div class="shrink-0 text-right">
                                <div class="text-sm font-semibold text-gray-900">#{{ formatNumber(orderAmount(item)) }} RGB</div>
                                <div class="mt-1 inline-flex rounded-full px-2 py-0.5 text-xs" :class="statusClass(item)">
                                    {{ statusText(item) }}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <!-- 分页加载 -->
                <div v-if="hasMore" class="rounded-lg border border-gray-200 bg-white px-6 py-4 text-center">
                    <button type="button"
                        class="rounded-md border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                        :disabled="loading" @click="loadOrders()">
                        {{ loading ? '加载中...' : '加载更多' }}
                    </button>
                </div>
            </section>
        </div>
        <!-- 收货地址管理抽屉:右侧滑出,支持列表与编辑 -->
        <Transition name="drawer-right">
        <div v-if="addressOpen" class="fixed inset-0 z-50 flex justify-end">
            <div class="absolute inset-0 bg-black/40" @click="closeAddressDrawer"></div>
            <div class="drawer-panel relative flex h-full w-full max-w-md flex-col bg-white shadow-xl">
                <div class="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 class="text-base font-bold text-gray-900">收货地址管理</h2>
                    <button type="button" class="rounded-md p-1 text-gray-500 hover:bg-gray-100" title="关闭"
                        @click="closeAddressDrawer">
                        <span class="text-lg leading-none">×</span>
                    </button>
                </div>
                <div class="flex-1 space-y-4 overflow-y-auto p-5">
                    <!-- 加载错误 -->
                    <div v-if="addressError"
                        class="flex items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        <span>{{ addressError }}</span>
                        <button type="button" class="shrink-0 underline" @click="loadAddresses">重试</button>
                    </div>
                    <!-- 加载骨架 -->
                    <div v-if="addressLoading && !addresses.length" class="space-y-3">
                        <div v-for="n in 3" :key="n" class="h-24 animate-pulse rounded-lg bg-gray-100"></div>
                    </div>
                    <!-- 空状态 -->
                    <div v-else-if="!addresses.length"
                        class="rounded-lg border border-dashed border-gray-200 py-12 text-center text-sm text-gray-400">
                        暂无收货地址
                    </div>
                    <!-- 地址列表:白底卡片间隔灰底,与参考样式一致 -->
                    <div v-else class="-mx-5 space-y-2 bg-gray-100 py-2">
                        <div v-for="item in addresses" :key="addressKey(item)"
                            class="bg-white px-5 py-3"
                            :class="addressDisabled(item) ? 'opacity-60' : ''">
                            <!-- 首行:姓名与手机号,右侧停用 -->
                            <div class="flex items-center gap-2">
                                <span class="min-w-0 flex-1 truncate text-sm text-gray-800">
                                    {{ addressName(item) }}，{{ addressPhone(item) }}
                                    <span v-if="addressDisabled(item)" class="ml-1 text-xs text-gray-400">已停用</span>
                                </span>
                                <button type="button" class="shrink-0 p-0.5 text-gray-400 hover:text-gray-600"
                                    title="停用" @click="setAddressStatus(item, 0)">
                                    <i :style="useIcon('mdi:close', 16)"></i>
                                </button>
                            </div>
                            <!-- 次行:完整地址 -->
                            <div class="mt-1.5 text-sm leading-relaxed text-gray-800">
                                {{ addressFull(item) }}
                            </div>
                            <!-- 底行:默认单选 + 复制/修改 -->
                            <div class="mt-3 flex items-center justify-between gap-2">
                                <button type="button" class="flex items-center gap-1.5 text-xs"
                                    :class="addressDefault(item) ? 'text-red-500' : 'text-gray-400'"
                                    :disabled="addressDisabled(item)"
                                    @click="setDefaultAddress(item)">
                                    <span class="flex h-4 w-4 items-center justify-center rounded-full border"
                                        :class="addressDefault(item) ? 'border-red-500 bg-red-500 text-white' : 'border-gray-300'">
                                        <i v-if="addressDefault(item)" :style="useIcon('mdi:check', 11)"></i>
                                    </span>
                                    <span>{{ addressDefault(item) ? '已设默认' : '默认' }}</span>
                                </button>
                                <div class="flex items-center gap-2">
                                    <button type="button"
                                        class="rounded border border-gray-200 px-3 py-1 text-xs text-gray-500 hover:bg-gray-50"
                                        v-copy="() => addressCopyText(item)">复制</button>
                                    <button v-if="addressDisabled(item)" type="button"
                                        class="rounded border border-blue-200 px-3 py-1 text-xs text-blue-600 hover:bg-blue-50"
                                        @click="setAddressStatus(item, 1)">启用</button>
                                    <button v-else type="button"
                                        class="rounded border border-gray-200 px-3 py-1 text-xs text-gray-500 hover:bg-gray-50"
                                        @click="editAddress(item)">修改</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="border-t border-gray-100 px-5 py-3">
                    <button type="button"
                        class="w-full rounded-md bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
                        @click="createAddress">新增收货地址</button>
                </div>
            </div>
        </div>
        </Transition>
        <!-- 新增/编辑地址:右侧层叠弹出式表单,不改变地址列表布局 -->
        <Transition name="drawer-right">
        <div v-if="addressEditing && addressOpen" class="fixed inset-0 z-[55] flex justify-end">
            <div class="absolute inset-0 bg-black/25" @click="closeAddressForm"></div>
            <div class="drawer-panel relative flex h-full w-full max-w-md flex-col bg-white shadow-xl">
                <div class="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 class="text-base font-bold text-gray-900">{{ addressEditing.uuid ? '编辑地址' : '新增地址' }}</h2>
                    <button type="button" class="rounded-md p-1 text-gray-500 hover:bg-gray-100" title="关闭"
                        @click="closeAddressForm">
                        <span class="text-lg leading-none">×</span>
                    </button>
                </div>
                <form class="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-5" @submit.prevent="saveAddress">
                    <div class="grid grid-cols-2 gap-3">
                        <label class="block text-xs text-gray-500">收件人
                            <input v-model="addressEditing.name" type="text" required
                                class="mt-1 w-full rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-900 outline-none focus:border-blue-500" />
                        </label>
                        <label class="block text-xs text-gray-500">联系电话
                            <input v-model="addressEditing.mobile" type="text" required
                                class="mt-1 w-full rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-900 outline-none focus:border-blue-500" />
                        </label>
                    </div>
                    <div class="block text-xs text-gray-500">所在地区
                        <button type="button" class="mt-1 flex w-full items-center justify-between rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-left text-sm"
                            :class="addressEditing.region ? 'text-gray-900' : 'text-gray-400'" @click="openRegionPicker">
                            <span class="truncate">{{ addressEditing.region || '请选择省 / 市 / 区 / 街道' }}</span>
                            <i :style="useIcon('mdi:chevron-down', 16)" class="shrink-0 text-gray-400"></i>
                        </button>
                    </div>
                    <label class="block text-xs text-gray-500">详细地址
                        <input v-model="addressEditing.detail" type="text" required
                            class="mt-1 w-full rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-900 outline-none focus:border-blue-500" />
                    </label>
                    <div class="flex items-center justify-end gap-2 pt-1">
                        <button type="button" class="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
                            @click="closeAddressForm">取消</button>
                        <button type="submit" class="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
                            :disabled="addressSaving">保存</button>
                    </div>
                </form>
            </div>
        </div>
        </Transition>
        <!-- 所在地区四级联动:底部上弹,高度 2/3,宽度跟随右侧地址表单抽屉 -->
        <Transition name="drawer-bottom">
        <div v-if="regionOpen" class="fixed inset-0 z-[60] flex items-end justify-end">
            <div class="absolute inset-y-0 right-0 w-full max-w-md bg-black/40" @click="closeRegionPicker"></div>
            <div class="drawer-panel relative flex h-2/3 w-full max-w-md flex-col rounded-tl-xl bg-white shadow-xl">
                <div class="flex items-center justify-between border-b border-gray-100 px-5 py-3">
                    <div class="text-sm font-bold text-gray-900">选择所在地区</div>
                    <div class="flex items-center gap-2">
                        <button v-if="regionChanged" type="button"
                            class="rounded-md bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                            @click="confirmRegion">确定</button>
                        <button type="button" class="rounded-md border border-gray-200 px-3 py-1 text-xs text-gray-600 hover:bg-gray-50"
                            @click="closeRegionPicker">取消</button>
                    </div>
                </div>
                <!-- 四级路径:展示已选文字,各级文字可单独点击调节 -->
                <div class="flex items-center gap-1 border-b border-gray-100 px-4 py-2 text-xs">
                    <button v-for="(label, index) in regionLevels" :key="label" type="button"
                        class="rounded-full px-2 py-1 transition"
                        :class="[
                            regionLevel === index ? 'bg-blue-50 font-semibold text-blue-600'
                                : (regionPicked[index] ? 'font-medium text-gray-800 hover:bg-gray-100' : 'text-gray-400 hover:bg-gray-100'),
                        ]"
                        :disabled="index > 0 && !regionPicked[index - 1]" :title="`调节${label}`"
                        @click="switchRegionLevel(index)">
                        {{ regionPicked[index]?.name ?? label }}
                    </button>
                </div>
                <!-- 当前层级列表 -->
                <div class="min-h-0 flex-1 overflow-y-auto p-3">
                    <div v-if="regionLoading" class="space-y-2">
                        <div v-for="n in 6" :key="n" class="h-9 animate-pulse rounded-md bg-gray-100"></div>
                    </div>
                    <div v-else-if="regionError" class="py-10 text-center text-xs text-red-600">
                        {{ regionError }}
                        <button type="button" class="ml-2 underline" @click="retryRegions">重试</button>
                    </div>
                    <div v-else-if="!regionList.length" class="py-10 text-center text-xs text-gray-400">
                        暂无地区数据
                    </div>
                    <div v-else class="space-y-1">
                        <button v-for="opt in regionList" :key="opt.uuid" type="button"
                            class="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-gray-50"
                            :class="regionPicked[regionLevel]?.uuid === opt.uuid ? 'font-semibold text-blue-600' : 'text-gray-700'"
                            @click="pickRegion(opt)">
                            <span class="truncate">{{ opt.name }}</span>
                            <i v-if="regionPicked[regionLevel]?.uuid === opt.uuid"
                                :style="useIcon('mdi-light:check', 16)"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
        </Transition>
    </div>
</template>
<script setup>
// 我的订单页:订单列表、状态筛选与分页加载
const stateProfile = storeProfile();
const state = reactive({
    list: [],
    cursor: {
        next_cursor: '',
    },
    loading: false,
    error: '',
    status: 'all',
    // 默认收货地址展示
    defaultAddress: null,
    defaultAddressLoading: false,
    // 收货地址抽屉状态
    addressOpen: false,
    addressLoading: false,
    addressSaving: false,
    addressError: '',
    addresses: [],
    addressEditing: null,
    // 所在地区四级联动上弹抽屉
    regionOpen: false,
    regionLevel: 0,
    regionLoading: false,
    regionError: '',
    regionLists: [[], [], [], []],
    regionPicked: [null, null, null, null],
    regionInitial: [],
    regionSyncing: false,
});
const { list, loading, error, status, defaultAddress, defaultAddressLoading, addressOpen, addressLoading, addressSaving,
    addressError, addresses, addressEditing, regionOpen, regionLevel, regionLoading, regionError, regionLists, regionPicked } = toRefs(state);
// 状态映射:0 待付款 / 1 已完成 / 2 待发货 / 3 待收货 / 4 已取消
const statusMap = {
    '0': { label: '待付款', class: 'bg-amber-50 text-amber-600' },
    '1': { label: '已完成', class: 'bg-emerald-50 text-emerald-600' },
    '2': { label: '待发货', class: 'bg-blue-50 text-blue-600' },
    '3': { label: '待收货', class: 'bg-indigo-50 text-indigo-600' },
    '4': { label: '已取消', class: 'bg-gray-100 text-gray-500' },
};
// 状态筛选标签
const statusTabs = [
    { key: 'all', label: '全部' },
    ...Object.entries(statusMap).map(([key, item]) => ({ key, label: item.label })),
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
const statusAliases = {
    unpaid: '0', pending: '0',
    done: '1', complete: '1', completed: '1', success: '1', paid: '1',
    shipping: '2',
    shipped: '3', delivered: '3',
    closed: '4', cancel: '4', cancelled: '4', failed: '4',
};
const normalizeStatus = (item) => {
    const value = String(item?.status ?? '').toLowerCase();
    if (statusMap[value]) {
        return value;
    }
    return statusAliases[value] ?? '0';
};
// 状态文案
const statusText = (item) => statusMap[normalizeStatus(item)]?.label ?? '待付款';
// 状态配色
const statusClass = (item) => statusMap[normalizeStatus(item)]?.class ?? 'bg-amber-50 text-amber-600';
// 订单主键
const orderKey = (item) => item?.uuid ?? item?.id ?? item?.order_no ?? '';
// 订单号
const orderNo = (item) => item?.order_no ?? item?.uuid ?? item?.id ?? '--';
// 订单标题:owner 为商品详情,兼容旧结构
const orderTitle = (item) => item?.owner?.title ?? item?.title ?? item?.goods?.title ?? item?.name ?? item?.remark ?? '订单';
// 订单封面:取商品 owner.image.etag,兼容字符串与对象
const orderPoster = (item) => {
    const image = item?.owner?.image ?? item?.poster ?? item?.goods?.poster ?? '';
    return typeof image === 'string' ? image : (image?.etag ?? image?.key ?? '');
};
// 购买套餐:items 为套餐明细,可能多个
const orderItems = (item) => Array.isArray(item?.items) ? item.items : [];
// 套餐封面:取 image.etag,兼容字符串与对象
const orderItemPoster = (sub) => {
    const image = sub?.image ?? sub?.poster ?? '';
    return typeof image === 'string' ? image : (image?.etag ?? image?.key ?? '');
};
// 套餐标题
const orderItemTitle = (sub) => sub?.name ?? sub?.title ?? '套餐';
// 套餐单价
const orderItemPrice = (sub) => Number(sub?.price ?? sub?.subtotal ?? 0);
// 购买数量
const orderItemQuantity = (sub) => Number(sub?.quantity ?? 1);
// 订单金额:优先订单总额 total,兼容金额对象与数字
const orderAmount = (item) => {
    const amount = item?.total ?? item?.amount ?? item?.money?.amount ?? item?.price ?? 0;
    return Number(amount?.amount ?? amount ?? 0);
};
// 当前筛选下的订单
const filteredList = computed(() => state.status === 'all'
    ? state.list
    : state.list.filter((item) => normalizeStatus(item) === state.status));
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
    apiFetch('orders/list', { cursor: nextCursor }).then((result) => {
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
// 收货地址接口前缀:与 orders/list 同属后端资源命名,便于按实际接口调整
const ADDRESS_API = 'address';
// 地区四级 uuid 字段:与地址表单/提交字段一一对应
const regionUuidKeys = ['province', 'city', 'district', 'street'];
// 兼容地区字段为对象或纯 uuid
const regionUuid = (value) => (typeof value === 'object' ? (value?.uuid ?? '') : (value ?? ''));
// 地址主键
const addressKey = (item) => item?.uuid ?? item?.id ?? '';
// 收件人/电话/地区/详细地址:兼容常见字段命名
const addressName = (item) => item?.name ?? item?.receiver ?? item?.consignee ?? item?.contact ?? '';
const addressPhone = (item) => item?.mobile ?? item?.phone ?? item?.tel ?? '';
// 地区名称:province/city/district/street 为地区对象,取 name 拼接
const regionName = (value) => (typeof value === 'object' ? (value?.name ?? '') : (value ?? ''));
const addressRegion = (item) => item?.region ?? [item?.province, item?.city, item?.district, item?.street]
    .map(regionName).filter((value) => typeof value === 'string' && !/^\d+$/.test(value)).join(' ');
const addressDetail = (item) => item?.detail ?? item?.address ?? '';
const addressFull = (item) => [addressRegion(item), addressDetail(item)].filter(Boolean).join(' ');
// 复制文案:姓名、电话、行政区、详细地址分四行
const addressCopyText = (item) => [
    addressName(item),
    addressPhone(item),
    addressRegion(item),
    addressDetail(item),
].filter(Boolean).join('\n');
// 地址状态:0 停用 / 1 启用 / 2 默认
const addressStatus = (item) => Number(item?.status ?? -1);
const addressDisabled = (item) => addressStatus(item) === 0;
// 是否默认地址:以 status=2 为准,兼容 default 字段
const addressDefault = (item) => addressStatus(item) === 2 || Boolean(item?.default ?? item?.is_default ?? item?.isDefault);
// 地址错误提示
const addressFail = (err, fallback) => {
    state.addressError = err?.message ?? err?.msg ?? fallback;
    useMessage().error(state.addressError);
};
// 打开抽屉并加载地址列表
const openAddressDrawer = () => {
    state.addressOpen = true;
    loadAddresses();
};
// 关闭抽屉并清空编辑态
const closeAddressDrawer = () => {
    state.addressOpen = false;
    state.addressEditing = null;
};
// 仅关闭左侧地址表单,保留右侧地址列表
const closeAddressForm = () => {
    state.addressEditing = null;
    state.regionOpen = false;
};
// 加载默认收货地址:开放接口,按用户 uuid 查询,无需登录
const loadDefaultAddress = () => {
    const account = stateProfile.uuid;
    if (!account) {
        state.defaultAddress = null;
        return;
    }
    state.defaultAddressLoading = true;
    apiFetch(`${ADDRESS_API}/first`, { account }).then((res) => {
        const payload = res?.data ?? res;
        state.defaultAddress = payload && !Array.isArray(payload) ? payload : null;
    }).catch(() => {
        state.defaultAddress = null;
    }).finally(() => {
        state.defaultAddressLoading = false;
    });
};
// 拉取收货地址列表
const loadAddresses = () => {
    if (state.addressLoading) {
        return;
    }
    state.addressLoading = true;
    state.addressError = '';
    apiFetch(`${ADDRESS_API}/list`, {}).then((result) => {
        const payload = result ?? {};
        state.addresses = Array.isArray(payload) ? payload : (payload.data ?? payload.list ?? payload.addresses ?? []);
    }).catch((err) => addressFail(err, '收货地址加载失败')).finally(() => {
        state.addressLoading = false;
    });
};
// 新增地址
const createAddress = () => {
    state.addressEditing = {
        uuid: '', name: '', mobile: '', region: '', detail: '',
        province: '', city: '', district: '', street: '',
    };
};
// 编辑地址
const editAddress = (item) => {
    state.addressEditing = {
        uuid: addressKey(item),
        name: addressName(item),
        mobile: addressPhone(item),
        region: addressRegion(item),
        detail: addressDetail(item),
        province: regionUuid(item?.province),
        city: regionUuid(item?.city),
        district: regionUuid(item?.district),
        street: regionUuid(item?.street),
    };
};
// 保存新增/编辑地址:新增走 address/create,编辑走 address/update(多一个 uuid 字段)
const saveAddress = () => {
    const form = state.addressEditing;
    if (!form || state.addressSaving) {
        return;
    }
    state.addressSaving = true;
    const payload = {
        name: form.name,
        mobile: form.mobile,
        detail: form.detail,
    };
    // 省/市/区/街道 uuid 有值才提交
    regionUuidKeys.forEach((key) => {
        if (form[key]) {
            payload[key] = form[key];
        }
    });
    const path = form.uuid ? 'address/update' : 'address/create';
    if (form.uuid) {
        payload.uuid = form.uuid;
    }
    apiFetch(path, payload).then((res) => {
        useMessage().success(res?.message ?? '收货地址保存成功');
        state.addressEditing = null;
        loadAddresses();
        loadDefaultAddress();
    }).catch((err) => addressFail(err, '收货地址保存失败')).finally(() => {
        state.addressSaving = false;
    });
};
// 更新地址状态:0 停用 / 1 启用 / 2 默认,统一走 address/status
const setAddressStatus = (item, status) => {
    apiFetch(`${ADDRESS_API}/status`, { uuid: addressKey(item), status }).then((res) => {
        useMessage().success(res?.message ?? '地址状态更新成功');
        loadAddresses();
        loadDefaultAddress();
    }).catch((err) => addressFail(err, '地址状态更新失败'));
};
// 设为默认地址:status 传 2,默认只会有一个
const setDefaultAddress = (item) => {
    if (addressDefault(item) || addressDisabled(item)) {
        return;
    }
    setAddressStatus(item, 2);
};
// 地区层级:1 省 / 2 市 / 3 区 / 4 街道,对应 status
const regionLevels = ['省份', '城市', '区县', '街道'];
// 当前层级地区列表与已选路径展示
const regionList = computed(() => state.regionLists[state.regionLevel] ?? []);
const regionText = computed(() => state.regionPicked.filter(Boolean).map((item) => item.name).join(''));
// 地区选择是否有变动:与打开时的四级 uuid 比较
const regionChanged = computed(() => !state.regionSyncing && regionUuidKeys.some((key, index) =>
    String(state.regionPicked[index]?.uuid ?? '') !== String(state.regionInitial[index] ?? '')));
// 打开地区上弹抽屉:按表单已填的四级 uuid 逐级预选
const openRegionPicker = async () => {
    const form = state.addressEditing ?? {};
    state.regionInitial = regionUuidKeys.map((key) => form[key] ?? '');
    state.regionOpen = true;
    state.regionSyncing = true;
    state.regionPicked = [null, null, null, null];
    state.regionLists = [[], [], [], []];
    let parentUuid = 0;
    try {
        for (let level = 0; level < regionLevels.length; level++) {
            await loadRegions(level, parentUuid);
            if (state.regionError) {
                return;
            }
            const expected = form[regionUuidKeys[level]];
            const matched = expected !== '' && expected != null
                ? state.regionLists[level].find((item) => String(item.uuid) === String(expected))
                : null;
            if (!matched) {
                return;
            }
            state.regionPicked[level] = matched;
            parentUuid = matched.uuid;
        }
    } finally {
        state.regionSyncing = false;
    }
};
// 关闭地区抽屉
const closeRegionPicker = () => {
    state.regionOpen = false;
};
// 加载指定层级地区:参数 uuid 为父级,省级传 0
const loadRegions = (level, parentUuid) => {
    state.regionLevel = level;
    state.regionLoading = true;
    state.regionError = '';
    return apiFetch('address/regions', { uuid: parentUuid }).then((result) => {
        const payload = result ?? {};
        const list = Array.isArray(payload) ? payload : (payload.data ?? payload.list ?? []);
        const status = level + 1;
        state.regionLists[level] = list.filter((item) => !item?.status || Number(item.status) === status);
    }).catch((err) => {
        state.regionError = err?.message ?? err?.msg ?? '地区列表加载失败';
    }).finally(() => {
        state.regionLoading = false;
    });
};
// 重试当前层级
const retryRegions = () => {
    const level = state.regionLevel;
    const parentUuid = level === 0 ? 0 : (state.regionPicked[level - 1]?.uuid ?? 0);
    loadRegions(level, parentUuid);
};
// 点击某级已选文字:清空本级及下级,重新加载本级列表供调节
const switchRegionLevel = (level) => {
    if (level > 0 && !state.regionPicked[level - 1]) {
        return;
    }
    for (let i = level; i < regionLevels.length; i++) {
        state.regionPicked[i] = null;
        state.regionLists[i] = [];
    }
    const parentUuid = level === 0 ? 0 : (state.regionPicked[level - 1]?.uuid ?? 0);
    loadRegions(level, parentUuid);
};
// 选择地区:未到街道级则继续加载下一级,选完由右上角确定提交
const pickRegion = (opt) => {
    const level = state.regionLevel;
    state.regionPicked[level] = opt;
    for (let i = level + 1; i < regionLevels.length; i++) {
        state.regionPicked[i] = null;
        state.regionLists[i] = [];
    }
    if (level < regionLevels.length - 1) {
        loadRegions(level + 1, opt.uuid);
    }
};
// 回填所选地区到表单:拼接名称 + 省/市/区/街道各级 uuid
const confirmRegion = () => {
    if (state.addressEditing) {
        state.addressEditing.region = regionText.value;
        regionUuidKeys.forEach((key, index) => {
            state.addressEditing[key] = state.regionPicked[index]?.uuid ?? '';
        });
    }
    closeRegionPicker();
};
onMounted(() => {
    loadOrders(true);
    loadDefaultAddress();
});
</script>
<style scoped>
/* 抽屉过渡:遮罩淡入淡出,面板沿右侧/底部顺滑滑入滑出 */
.drawer-right-enter-active,
.drawer-right-leave-active,
.drawer-bottom-enter-active,
.drawer-bottom-leave-active {
    transition: opacity 220ms ease;
}
.drawer-right-enter-active .drawer-panel,
.drawer-right-leave-active .drawer-panel {
    transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}
.drawer-bottom-enter-active .drawer-panel,
.drawer-bottom-leave-active .drawer-panel {
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}
.drawer-right-enter-from,
.drawer-right-leave-to,
.drawer-bottom-enter-from,
.drawer-bottom-leave-to {
    opacity: 0;
}
.drawer-right-enter-from .drawer-panel,
.drawer-right-leave-to .drawer-panel {
    transform: translateX(100%);
}
.drawer-bottom-enter-from .drawer-panel,
.drawer-bottom-leave-to .drawer-panel {
    transform: translateY(100%);
}
</style>

