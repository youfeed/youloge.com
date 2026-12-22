<template>
    <!-- 我的钱包:余额、猫币、积分与充值 -->
    <div class="min-h-screen bg-gray-50 py-8">
        <div class="mx-auto max-w-3xl space-y-6 px-4 sm:px-6">
            <section class="rounded-lg border border-gray-200 bg-white">
                <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-6 py-4">
                    <div class="min-w-0">
                        <h1 class="text-base font-bold text-gray-900">我的钱包</h1>
                        <p class="mt-1 text-xs text-gray-500">账户余额与充值入口</p>
                    </div>
                    <button type="button"
                        class="inline-flex shrink-0 items-center gap-2 rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                        title="刷新余额" :disabled="loading" @click="loadOverage">
                        <i :style="useIcon('mdi:history', 16)" :class="loading ? 'animate-spin' : ''"></i>
                        <span>刷新</span>
                    </button>
                </div>
                <!-- 加载错误 -->
                <div v-if="error"
                    class="mx-6 mt-4 flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <span>{{ error }}</span>
                    <button type="button" class="shrink-0 rounded-md border border-red-300 px-3 py-1 hover:bg-red-100"
                        @click="loadOverage">重试</button>
                </div>
                <!-- 首次加载骨架 -->
                <div v-if="loading && !loaded" class="space-y-3 p-6">
                    <div class="h-28 animate-pulse rounded-lg bg-gray-100"></div>
                    <div class="grid gap-4 sm:grid-cols-2">
                        <div class="h-20 animate-pulse rounded-lg bg-gray-100"></div>
                        <div class="h-20 animate-pulse rounded-lg bg-gray-100"></div>
                    </div>
                </div>
                <!-- 资产信息 -->
                <div v-else class="grid gap-4 p-6 sm:grid-cols-2">
                    <div class="rounded-lg bg-blue-50 p-5 sm:col-span-2">
                        <div class="text-xs text-blue-600">账户余额</div>
                        <div class="mt-2 text-3xl font-bold text-blue-700">#{{ formatNumber(overage.balance) }} RGB</div>
                    </div>
                    <div class="rounded-lg border border-gray-100 p-5">
                        <div class="text-xs text-gray-500">猫币</div>
                        <div class="mt-2 text-2xl font-semibold text-gray-900">{{ formatNumber(overage.catcoin) }}</div>
                    </div>
                    <div class="rounded-lg border border-gray-100 p-5">
                        <div class="text-xs text-gray-500">积分</div>
                        <div class="mt-2 text-2xl font-semibold text-gray-900">{{ formatNumber(overage.integral) }}</div>
                    </div>
                </div>
                <!-- 充值入口:折叠面板,默认展开 -->
                <div class="border-t border-gray-100">
                    <button type="button"
                        class="flex w-full items-center justify-between gap-3 bg-blue-50/60 px-6 py-4 text-left hover:bg-blue-50"
                        :aria-expanded="chargeOpen" @click="toggleCharge">
                        <span class="flex min-w-0 items-center gap-2">
                            <i :style="useIcon(chargeOpen ? 'mdi:chevron-down' : 'mdi:chevron-right', 18)"
                                class="shrink-0 text-blue-500"></i>
                            <span class="text-sm font-semibold text-blue-700">账户充值</span>
                            <span class="shrink-0 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-medium leading-none text-white">充值入口</span>
                            <span class="hidden truncate text-xs text-gray-500 sm:inline">海外账户·大额充值: 请联系客服</span>
                        </span>
                        <span class="shrink-0 text-sm font-semibold text-blue-700">￥{{ charge.money }}</span>
                    </button>
                    <div v-if="chargeOpen" class="px-6 pb-5">
                        <div class="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-4 py-3">
                            <div class="min-w-0">
                                <div class="text-xs text-gray-500">充值金额</div>
                                <div class="mt-1 text-2xl font-bold text-red-500">￥{{ charge.money }}</div>
                            </div>
                            <button type="button"
                                class="shrink-0 rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                                @click="onConfirm">立即充值</button>
                        </div>
                        <div class="mt-4">
                            <div class="mb-2 text-sm font-medium text-gray-900">选择金额</div>
                            <div class="grid grid-cols-4 gap-2">
                                <button v-for="item in charge.preset" :key="item" type="button"
                                    class="rounded-md border px-2 py-1.5 text-sm transition-colors"
                                    :class="charge.money === item
                                        ? 'border-blue-600 bg-blue-600 text-white'
                                        : 'border-gray-300 text-gray-700 hover:bg-gray-50'"
                                    @click="chooseAmount(item)">{{ item }}</button>
                                <input v-model="charge.money" type="number" min="1" step="0.01" max="10000" inputmode="decimal"
                                    class="min-w-0 rounded-md border border-blue-300 px-2 py-1.5 text-center text-sm text-gray-700 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                                    placeholder="自定义" />
                            </div>
                        </div>
                        <p class="mt-3 text-xs text-gray-500">充值说明：1:1 比例充值为 # RGB。</p>
                    </div>
                </div>
            </section>
            <!-- 消费账单:折叠面板,首次展开才加载 -->
            <section class="rounded-lg border border-gray-200 bg-white">
                <button type="button"
                    class="flex w-full items-center justify-between gap-3 px-6 py-4 text-left hover:bg-gray-50"
                    :aria-expanded="billingOpen" @click="toggleBilling">
                    <span class="flex min-w-0 items-center gap-2">
                        <i :style="useIcon(billingOpen ? 'mdi:chevron-down' : 'mdi:chevron-right', 18)"
                            class="shrink-0 text-gray-400"></i>
                        <span class="text-sm font-medium text-gray-900">消费账单</span>
                        <span class="hidden text-xs text-gray-400 sm:inline">收支明细与分页加载</span>
                    </span>
                    <span class="shrink-0 text-xs text-gray-400">{{ billingHeaderText }}</span>
                </button>
                <div v-if="billingOpen" class="border-t border-gray-100">
                    <!-- 本地统计 -->
                    <div class="grid grid-cols-3 divide-x divide-gray-100 px-6 py-4 text-center">
                        <div>
                            <div class="text-xs text-gray-500">已加载</div>
                            <div class="mt-1 text-base font-semibold text-gray-900">{{ billingSummary.count }}</div>
                        </div>
                        <div>
                            <div class="text-xs text-gray-500">收入</div>
                            <div class="mt-1 text-base font-semibold text-emerald-600">+{{ billingSummary.income }}</div>
                        </div>
                        <div>
                            <div class="text-xs text-gray-500">支出</div>
                            <div class="mt-1 text-base font-semibold text-red-600">-{{ billingSummary.expense }}</div>
                        </div>
                    </div>
                    <!-- 加载错误 -->
                    <div v-if="billingError"
                        class="mx-6 mb-4 flex items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <span>{{ billingError }}</span>
                        <button type="button" class="shrink-0 rounded-md border border-red-300 px-3 py-1 hover:bg-red-100"
                            @click="loadBilling(true)">重试</button>
                    </div>
                    <!-- 首次加载骨架 -->
                    <div v-if="billingLoading && !billingList.length" class="space-y-3 px-6 pb-6">
                        <div v-for="n in 4" :key="n" class="h-16 animate-pulse rounded-md bg-gray-100"></div>
                    </div>
                    <!-- 空状态 -->
                    <div v-else-if="!billingList.length && !billingError"
                        class="px-6 pb-10 text-center text-sm text-gray-400">
                        暂无账单记录
                    </div>
                    <!-- 账单明细 -->
                    <div v-else class="divide-y divide-gray-100">
                        <div v-for="item in billingList" :key="item.uuid ?? item.id"
                            class="flex items-center justify-between gap-4 px-6 py-4">
                            <div class="flex min-w-0 items-center gap-3">
                                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                                    :class="billingToneClass(item)">
                                    <i :style="useIcon(billingDirection(item) >= 0 ? 'mdi:chevron-double-down' : 'mdi:chevron-double-up', 18)"></i>
                                </div>
                                <div class="min-w-0">
                                    <div class="truncate text-sm font-medium text-gray-900">{{ item.remark || '账户变动' }}</div>
                                    <div class="mt-1 text-xs text-gray-400">{{ formatDate(item.created) }}</div>
                                </div>
                            </div>
                            <div class="shrink-0 text-right">
                                <div class="text-sm font-semibold" :class="billingAmountClass(item)">{{ billingAmountText(item) }}</div>
                                <div class="mt-1 text-xs text-gray-400">余额 {{ formatNumber(item.latest) }}</div>
                            </div>
                        </div>
                    </div>
                    <!-- 分页加载与刷新 -->
                    <div v-if="billingList.length" class="flex items-center justify-between gap-3 border-t border-gray-100 px-6 py-4">
                        <button type="button"
                            class="rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                            :disabled="billingLoading" @click="loadBilling(true)">
                            {{ billingLoading ? '刷新中...' : '刷新账单' }}
                        </button>
                        <button v-if="hasMoreBilling" type="button"
                            class="rounded-md border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                            :disabled="billingLoading" @click="loadBilling()">
                            {{ billingLoading ? '加载中...' : '加载更多' }}
                        </button>
                    </div>
                </div>
            </section>
        </div>
    </div>
</template>
<script setup>
// 我的钱包页:资产展示、刷新与扫码充值
const stateProfile = storeProfile();
const state = reactive({
    loading: false,
    loaded: false,
    error: '',
    // 充值折叠面板:默认展开
    chargeOpen: true,
    charge: {
        money: '100.00',
        preset: ['10.00', '30.00', '50.00', '88.00', '100.00', '300.00', '618.00'],
    },
    overage: {
        amount: 0,
        balance: 0,
        catcoin: 0,
        color: 0,
        integral: 0,
    },
    // 消费账单折叠状态:首次展开才请求接口
    billingOpen: false,
    billingLoaded: false,
    billingLoading: false,
    billingError: '',
    billingList: [],
    billingCursor: {
        next_cursor: '',
    },
});
const { loading, loaded, error, chargeOpen, charge, overage, billingOpen, billingLoading, billingError, billingList } = toRefs(state);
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
// 账单收支方向:1 收入,-1 支出,0 持平
const billingDirection = (item) => {
    const diff = Number(item.latest) - Number(item.oldest);
    return diff > 0 ? 1 : diff < 0 ? -1 : 0;
};
// 账单图标与金额配色
const billingToneClass = (item) => billingDirection(item) > 0
    ? 'bg-emerald-50 text-emerald-600'
    : billingDirection(item) < 0 ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-500';
const billingAmountClass = (item) => billingDirection(item) > 0
    ? 'text-emerald-600'
    : billingDirection(item) < 0 ? 'text-red-600' : 'text-gray-600';
// 带符号的账单变动金额
const billingAmountText = (item) => {
    const sign = billingDirection(item);
    const prefix = sign > 0 ? '+' : sign < 0 ? '-' : '';
    return `${prefix}${formatNumber(Math.abs(Number(item.latest) - Number(item.oldest)))}`;
};
// 已加载账单的本地统计
const billingSummary = computed(() => {
    let income = 0;
    let expense = 0;
    state.billingList.forEach((item) => {
        const diff = Number(item.latest) - Number(item.oldest);
        if (diff > 0) {
            income += diff;
        } else if (diff < 0) {
            expense -= diff;
        }
    });
    return {
        count: state.billingList.length,
        income: formatNumber(income),
        expense: formatNumber(expense),
    };
});
// 是否还有下一页账单
const hasMoreBilling = computed(() => Boolean(state.billingCursor.next_cursor));
// 账单折叠标题提示
const billingHeaderText = computed(() => state.billingOpen ? `${state.billingList.length} 条` : '点击展开');
// 切换账单折叠:首次展开才加载
const toggleBilling = () => {
    state.billingOpen = !state.billingOpen;
    if (state.billingOpen && !state.billingLoaded) {
        loadBilling(true);
    }
};
// 拉取账单,支持刷新与加载更多
const loadBilling = (isFirst = false) => {
    if (state.billingLoading) {
        return;
    }
    if (isFirst) {
        state.billingList = [];
        state.billingCursor.next_cursor = '';
    }
    state.billingLoading = true;
    state.billingError = '';
    const nextCursor = isFirst ? '' : state.billingCursor.next_cursor;
    apiFetch('wallet/billing', { cursor: nextCursor }).then(({ data = [], ...cursor }) => {
        state.billingCursor = cursor;
        data.forEach((item) => {
            if (!state.billingList.some((it) => (it.uuid ?? it.id) === (item.uuid ?? item.id))) {
                state.billingList.push(item);
            }
        });
        state.billingLoaded = true;
    }).catch((err) => {
        state.billingError = err?.message ?? '账单加载失败';
        useMessage().error(state.billingError);
    }).finally(() => {
        state.billingLoading = false;
    });
};
// 拉取钱包资产
const loadOverage = () => {
    if (state.loading) {
        return;
    }
    state.loading = true;
    state.error = '';
    apiFetch('wallet/overage', {}).then((result) => {
        state.overage = { ...state.overage, ...(result || {}) };
        state.loaded = true;
    }).catch((err) => {
        state.error = err?.message ?? '钱包信息加载失败';
        useMessage().error(state.error);
    }).finally(() => {
        state.loading = false;
    });
};
// 切换充值折叠面板
const toggleCharge = () => {
    state.chargeOpen = !state.chargeOpen;
};
// 选择预设金额
const chooseAmount = (item) => {
    state.charge.money = item;
};
// 提交充值:生成支付链接;微信/支付宝内直接跳转,其他环境展示二维码
const onConfirm = () => {
    const uuid = String(stateProfile.uuid ?? '').trim();
    const amount = Number(state.charge.money);
    if (!uuid) {
        useMessage().error('请先登录后再充值');
        return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
        useMessage().error('请输入有效充值金额');
        return;
    }
    const amountText = String(amount);
    const payUrl = `https://open.youloge.com/pay.html?uuid=${uuid}&amount=${amountText}`;
    const agent = userAgent();
    if (agent.isWeChat || agent.isAlipay) {
        window.open(`https://open.youloge.com/uuid=${uuid}&amount=${amountText}`, '_blank', 'noopener,noreferrer');
        useMessage().info('已在新窗口打开支付页面');
        return;
    }
    showQrcode(payUrl, amountText);
};
// 显示支付二维码,用户确认后刷新余额
const showQrcode = (href, amountText) => {
    if (!href) {
        useMessage().error('未获取到支付链接');
        return;
    }
    useQrcode(href, { width: 220, height: 220 }).then((canvas) => {
        // 二维码弹窗内容:金额卡片 + 二维码 + 支付提示 + 直达链接
        const content = document.createElement('div');
        content.className = 'flex flex-col items-center gap-4';
        const amountBox = document.createElement('div');
        amountBox.className = 'w-full rounded-lg bg-blue-50 px-4 py-3 text-center';
        const amountLabel = document.createElement('div');
        amountLabel.className = 'text-xs text-blue-600';
        amountLabel.textContent = '充值金额';
        const amountValue = document.createElement('div');
        amountValue.className = 'mt-1 text-2xl font-bold text-blue-700';
        amountValue.textContent = `￥${amountText}`;
        amountBox.append(amountLabel, amountValue);
        const qrBox = document.createElement('div');
        qrBox.className = 'rounded-xl border border-gray-200 bg-white p-3 shadow-sm';
        canvas.classList.add('block', 'mx-auto', 'rounded');
        qrBox.appendChild(canvas);
        const tip = document.createElement('p');
        tip.className = 'text-center text-xs leading-5 text-gray-500';
        tip.textContent = '请使用微信或支付宝扫码支付，支付完成后点击“我已充值”刷新余额。';
        const link = document.createElement('a');
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'text-center text-xs text-blue-600 hover:underline';
        link.textContent = '打开支付链接';
        content.append(amountBox, qrBox, tip, link);
        useDialog({
            title: '账户充值（扫码）',
            content,
            confirm: '我已充值',
        }).then(() => {
            loadOverage();
        }).catch(() => {});
    }).catch(() => {
        useMessage().error('二维码生成失败');
    });
};
onMounted(() => loadOverage());
</script>
