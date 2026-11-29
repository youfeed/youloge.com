<template>
    <!-- 开发密钥:左侧密钥列表,右侧 FAQ 或权限配置 -->
    <div class="min-h-screen bg-gray-50 py-6">
        <div class="mx-auto flex max-w-6xl flex-col gap-5 px-4 sm:px-6 lg:flex-row lg:items-start">
            <!-- 左侧密钥列表 -->
            <aside class="w-full shrink-0 lg:sticky lg:top-6 lg:w-64 lg:self-start">
                <section class="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
                    <div class="flex items-center justify-between px-1 pb-3">
                        <div class="flex items-center gap-2">
                            <h2 class="text-sm font-semibold text-gray-900">我的 APIKEY</h2>
                            <span class="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-violet-600"
                                title="2个免费 + 3个收费扩展">2+3</span>
                        </div>
                        <span class="text-xs text-gray-400">{{ list.length }}/5</span>
                    </div>
                    <div v-if="loading && !loaded" class="space-y-2">
                        <div v-for="n in 3" :key="n" class="h-16 animate-pulse rounded-xl bg-gray-100"></div>
                    </div>
                    <template v-else>
                        <div class="space-y-2">
                            <button v-for="item in list" :key="item.uuid" type="button"
                                class="w-full rounded-xl border p-3 text-left transition-colors"
                                :class="String(selectedUuid) === String(item.uuid)
                                    ? 'border-blue-500 bg-blue-50'
                                    : 'border-gray-200 hover:border-blue-200 hover:bg-gray-50'"
                                @click="selectKey(item)">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="truncate text-xs font-medium text-gray-900">{{ apikeyOf(item) }}</span>
                                    <span class="shrink-0 rounded px-1.5 py-0.5 text-[10px]"
                                        :class="statusClass(item.status)">{{ statusText(item.status) }}</span>
                                </div>
                                <div class="mt-1.5 truncate text-xs text-gray-400">{{ item.remark || '同问' }}</div>
                            </button>
                            <button type="button"
                                class="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 py-3 text-xs font-medium text-blue-600 hover:border-blue-300 hover:text-blue-700"
                                @click="openApply">
                                <i :style="useIcon('mdi-light:plus', 16)"></i>申请新密钥
                            </button>
                        </div>
                        <div v-if="hasMore" class="pt-3 text-center">
                            <button type="button" :disabled="loading"
                                class="text-xs text-blue-600 hover:text-blue-700 disabled:opacity-50"
                                @click="loadApikey()">{{ loading ? '加载中...' : '加载更多' }}</button>
                        </div>
                    </template>
                    <div v-if="error" class="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-600">
                        <span>{{ error }}</span>
                        <button type="button" class="ml-2 underline" @click="loadApikey(true)">重试</button>
                    </div>
                </section>
            </aside>

            <!-- 右侧内容 -->
            <main class="min-w-0 flex-1 space-y-5">
                <!-- 未选择:FAQ -->
                <template v-if="!selected">
                    <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div class="flex items-start gap-3">
                            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                                <i :style="useIcon('mdi-light:lock', 22)"></i>
                            </span>
                            <div>
                                <h1 class="text-base font-bold text-gray-900">APIKEY 权限与规则</h1>
                                <p class="mt-1 text-xs text-gray-500">每把密钥可独立配置访问权限，精确控制接口调用范围</p>
                            </div>
                        </div>
                    </section>
                    <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div class="flex items-center gap-2">
                            <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                <i :style="useIcon('mdi-light:information', 18)"></i>
                            </span>
                            <div>
                                <h2 class="text-sm font-semibold text-gray-900">防火墙配置</h2>
                                <p class="text-xs text-gray-400">限制敏感接口的调用来源 IP，白名单之外一律拒绝访问</p>
                            </div>
                        </div>
                        <div class="mt-4 space-y-3">
                            <div class="rounded-xl bg-gray-50 p-4">
                                <div class="flex items-center gap-2 text-xs font-medium text-emerald-600">
                                    <i :style="useIcon('mdi-light:check', 14)"></i>0.0.0.0 不限制
                                </div>
                                <p class="mt-1 text-xs text-gray-400">默认放行所有来源，适用于公开或低敏感接口</p>
                            </div>
                            <div class="rounded-xl bg-gray-50 p-4">
                                <div class="flex items-center gap-2 text-xs font-medium text-blue-600">
                                    <i :style="useIcon('mdi-light:information', 14)"></i>指定来源 IP / IP 段
                                </div>
                                <p class="mt-1 text-xs text-gray-400">如 192.168.1.0/24，仅允许名单内的来源调用敏感接口</p>
                            </div>
                        </div>
                    </section>
                    <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div class="flex items-center gap-2">
                            <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                <i :style="useIcon('mdi-light:lock', 18)"></i>
                            </span>
                            <div>
                                <h2 class="text-sm font-semibold text-gray-900">接口权限配置</h2>
                                <p class="text-xs text-gray-400">按照 uuid 编码精确分配调用权限，perm 数字对应权限字典</p>
                            </div>
                        </div>
                        <div class="mt-4 space-y-3">
                            <div class="rounded-xl bg-gray-50 p-4">
                                <span class="rounded bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-600">禁止</span>
                                <code class="ml-2 text-xs font-medium text-gray-700">12:[0]</code>
                                <p class="mt-1 text-xs text-gray-400">uuid=12 的模块整体禁用，调用直接返回无权限</p>
                            </div>
                            <div class="rounded-xl bg-gray-50 p-4">
                                <span class="rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-600">允许</span>
                                <code class="ml-2 text-xs font-medium text-gray-700">12:{1}</code>
                                <p class="mt-1 text-xs text-gray-400">uuid=12 模块下的全部接口均可调用</p>
                            </div>
                            <div class="rounded-xl bg-gray-50 p-4">
                                <span class="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-600">部分</span>
                                <code class="ml-2 text-xs font-medium text-gray-700">12:{10,11,12}</code>
                                <p class="mt-1 text-xs text-gray-400">仅放行 uuid=12 模块下的 10、11、12 三个子接口，其余禁用</p>
                            </div>
                        </div>
                    </section>
                    <p class="py-2 text-center text-xs text-blue-600">选择左侧密钥，即可查看并配置其权限字典</p>
                </template>

                <!-- 已选择:配置 -->
                <template v-else>
                    <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div class="flex flex-wrap items-start justify-between gap-3">
                            <div class="flex min-w-0 items-start gap-3">
                                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                                    <i :style="useIcon('mdi-light:lock', 22)"></i>
                                </span>
                                <div class="min-w-0">
                                    <div class="flex flex-wrap items-center gap-2">
                                        <span class="truncate text-sm font-semibold text-gray-900">{{ apikeyOf(selected) }}</span>
                                        <button type="button" v-copy="apikeyOf(selected)"
                                            class="text-gray-400 hover:text-blue-600" title="复制 APIKEY">
                                            <i :style="useIcon('mdi-light:clipboard-text', 15)"></i>
                                        </button>
                                    </div>
                                    <p class="mt-1 text-xs text-gray-400">
                                        <span class="font-semibold text-blue-600">实时调用 {{ counter }} 次</span>
                                        <span class="mx-1">·</span>创建于 {{ formatDate(selected.created) }}
                                        <span v-if="detailLoading" class="ml-1 text-blue-600">配置加载中...</span>
                                    </p>
                                </div>
                            </div>
                            <div class="flex shrink-0 items-center rounded-full bg-gray-100 p-1">
                                <button v-for="status in statusOptions" :key="status.value" type="button"
                                    class="rounded-full px-3 py-1 text-xs transition-colors"
                                    :disabled="statusSaving"
                                    :class="Number(selected.status) === status.value
                                        ? 'bg-blue-600 text-white'
                                        : statusSaving ? 'cursor-not-allowed text-gray-300' : 'text-gray-500 hover:bg-white'"
                                    @click="setStatus(status.value)">{{ status.label }}</button>
                            </div>
                        </div>
                        <div class="mt-4 border-t border-gray-100 pt-4">
                            <div class="flex items-center gap-3">
                                <input v-if="remarkEditing" id="apikey-remark" v-model="remarkEdit" type="text" maxlength="32"
                                    placeholder="简要说明密钥用途，便于后续审计"
                                    class="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" />
                                <button v-else type="button"
                                    class="min-w-0 flex-1 truncate text-left text-sm text-gray-600 hover:text-blue-600"
                                    @click="startRemark">{{ selected.remark || '点击填写' }}</button>
                                <div class="flex shrink-0 items-center gap-2">
                                    <template v-if="remarkEditing">
                                        <button type="button"
                                            class="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600 hover:bg-gray-200"
                                            @click="cancelRemark">取消</button>
                                        <button type="button" :disabled="!remarkChanged || remarkSaving"
                                            class="shrink-0 rounded-full px-3 py-1 text-xs transition-colors"
                                            :class="remarkChanged
                                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                                : 'cursor-not-allowed bg-gray-100 text-gray-400'"
                                            @click="saveRemark">{{ remarkSaving ? '提交中...' : '保存备注' }}</button>
                                    </template>
                                    <button v-else type="button"
                                        class="text-xs text-blue-600 hover:underline"
                                        @click="startRemark">修改</button>
                                </div>
                            </div>
                        </div>
                    </section>

                    <!-- 防火墙配置 -->
                    <section class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                        <div class="flex cursor-pointer items-center justify-between gap-3 px-5 py-4"
                            @click="firewallOpen = !firewallOpen">
                            <div class="flex min-w-0 items-center gap-3 text-left">
                                <i :style="useIcon(firewallOpen ? 'mdi:chevron-down' : 'mdi:chevron-right', 18)"
                                    class="text-gray-400"></i>
                                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                    <i :style="useIcon('mdi-light:information', 18)"></i>
                                </span>
                                <span class="min-w-0">
                                    <span class="block text-sm font-semibold text-gray-900">防火墙配置</span>
                                    <span class="block truncate text-xs text-gray-400">限制敏感接口的调用来源 IP，白名单之外一律拒绝访问</span>
                                </span>
                            </div>
                            <button type="button" :disabled="!firewallChanged || firewallSaving"
                                class="shrink-0 rounded-full px-4 py-1.5 text-xs transition-colors"
                                :class="firewallChanged
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'cursor-not-allowed bg-gray-100 text-gray-400'"
                                @click.stop="applyFirewall">{{ firewallSaving ? '提交中...' : '应用修改' }}</button>
                        </div>
                        <div v-if="firewallOpen" class="border-t border-gray-100 p-5">
                            <div class="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 p-3">
                                <span v-for="(ip, index) in firewallEdit" :key="`${ip}-${index}`"
                                    class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                                    {{ ip }}
                                    <button type="button" class="text-gray-400 hover:text-rose-500"
                                        @click="removeFirewall(index)">×</button>
                                </span>
                                <input v-model="firewallInput" type="text"
                                    :disabled="firewallAllOpen"
                                    :placeholder="firewallAllOpen ? '已完全开放，无需添加来源 IP' : '输入 IP，回车添加'"
                                    class="min-w-56 flex-1 border-0 bg-transparent py-1 text-sm outline-none disabled:text-gray-300"
                                    @keydown.enter.prevent="addFirewall" />
                                <button type="button" :disabled="firewallAllOpen || !firewallInput.trim()"
                                    class="rounded-lg border border-gray-200 px-4 py-1.5 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                                    @click="addFirewall">添加</button>
                            </div>
                            <p class="mt-2 text-xs text-gray-400">
                                全部放开请输入
                                <button type="button" class="text-blue-600 hover:underline" @click="openFirewall">0.0.0.0</button>
                            </p>
                        </div>
                    </section>

                    <!-- 接口权限配置 -->
                    <section class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                        <div class="flex items-center justify-between gap-3 px-5 py-4">
                            <button type="button" class="flex min-w-0 items-center gap-3 text-left"
                                @click="togglePolicy">
                                <i :style="useIcon(policyOpen ? 'mdi:chevron-down' : 'mdi:chevron-right', 18)"
                                    class="text-gray-400"></i>
                                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                    <i :style="useIcon('mdi-light:lock', 18)"></i>
                                </span>
                                <span class="min-w-0">
                                    <span class="block text-sm font-semibold text-gray-900">接口权限配置</span>
                                    <span class="block truncate text-xs text-gray-400">点击接口目录，查看其子接口与所需权限等级</span>
                                </span>
                            </button>
                            <button type="button" :disabled="!policyChanged || policySaving"
                                class="shrink-0 rounded-full px-4 py-1.5 text-xs transition-colors"
                                :class="policyChanged
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'cursor-not-allowed bg-gray-100 text-gray-400'"
                                @click="applyPolicy">{{ policySaving ? '提交中...' : '应用修改' }}</button>
                        </div>
                        <div v-if="policyOpen" class="border-t border-gray-100 p-5">
                            <div v-if="modulesLoading" class="py-8 text-center text-xs text-gray-400">接口目录加载中...</div>
                            <div v-else-if="!modules.length" class="py-8 text-center text-xs text-gray-400">
                                接口目录加载失败
                                <button type="button" class="ml-2 text-blue-600" @click="loadModules">重试</button>
                            </div>
                            <div v-else class="space-y-3">
                                <div v-for="module in modules" :key="module.uuid"
                                    class="overflow-hidden rounded-xl border border-gray-200">
                                    <div class="flex w-full items-center gap-3 px-4 py-3 hover:bg-gray-50">
                                        <button type="button" class="flex min-w-0 flex-1 items-center gap-3 text-left"
                                            @click="toggleModule(module)">
                                            <i :style="useIcon(expandedModule === String(module.uuid) ? 'mdi:chevron-down' : 'mdi:chevron-right', 16)"
                                                class="shrink-0 text-gray-400"></i>
                                            <span class="min-w-0 flex-1">
                                                <span class="block truncate text-sm font-medium text-gray-900">
                                                    {{ module.name }} <span class="text-xs text-gray-400">#{{ module.uuid }}</span>
                                                </span>
                                                <span class="block truncate text-xs text-gray-400">{{ module.desc }} · {{ module.path }}</span>
                                            </span>
                                        </button>
                                        <div class="flex shrink-0 overflow-hidden rounded-full border border-gray-200 text-[10px]"
                                            @click.stop>
                                            <button type="button" class="px-2 py-1 transition-colors"
                                                :class="allowButtonClass(module)"
                                                @click.stop="setModulePolicy(module, 1)">允许</button>
                                            <button type="button"
                                                class="border-x border-gray-200 px-2 py-1 transition-colors"
                                                :class="denyButtonClass(module)"
                                                @click.stop="setModulePolicy(module, 0)">禁用</button>
                                            <span class="px-2 py-1" :class="partialClass(module)">部分</span>
                                        </div>
                                    </div>
                                    <div v-if="expandedModule === String(module.uuid)" class="border-t border-gray-100 bg-gray-50 p-4">
                                        <div class="mb-3 flex flex-wrap items-center gap-2">
                                            <button type="button"
                                                class="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-600 hover:bg-emerald-100"
                                                @click="setModulePolicy(module, 1)">全部允许</button>
                                            <button type="button"
                                                class="rounded-full bg-rose-50 px-3 py-1 text-xs text-rose-600 hover:bg-rose-100"
                                                @click="setModulePolicy(module, 0)">禁止模块</button>
                                            <span class="text-xs text-gray-400">当前规则：{{ ruleText(module) }}</span>
                                        </div>
                                        <div v-if="childrenLoading[module.uuid]" class="py-4 text-center text-xs text-gray-400">加载子接口...</div>
                                        <div v-else class="space-y-2">
                                            <div v-for="child in children[module.uuid] ?? []" :key="`${child.uuid}-${child.path}`"
                                                class="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2">
                                                <div class="min-w-0">
                                                    <div class="truncate text-xs font-medium text-gray-800">
                                                        {{ child.name }} <span class="text-gray-400">#{{ child.uuid }}</span>
                                                    </div>
                                                    <div class="truncate text-xs text-gray-400">{{ child.path }} · perm {{ child.perm }}</div>
                                                </div>
                                                <button type="button" class="shrink-0 rounded px-2 py-1 text-xs"
                                                    :class="childAllowed(module, child)
                                                        ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'"
                                                    @click="toggleChild(module, child)">
                                                    {{ childAllowed(module, child) ? '允许' : '禁止' }}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </template>
            </main>
        </div>

        <!-- 申请弹窗 -->
        <YouDialog v-model:visible="applyVisible" title="申请密钥" :cancel="false" :confirm="false">
            <div class="space-y-4 p-2 text-sm text-gray-600">
                <div class="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <div class="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-800">
                        <i :style="useIcon('mdi-light:information', 16)"></i>安全合规提醒
                    </div>
                    <ul class="list-disc space-y-1 pl-5 text-xs leading-6 text-amber-700">
                        <li>密钥仅限本人使用，请勿转借、共享或公开。</li>
                        <li>请妥善保管密钥，不要提交到代码仓库或第三方平台。</li>
                        <li>如发现密钥泄露，请立即停用并重新申请。</li>
                    </ul>
                </div>
                <div>
                    <div class="mb-2 text-sm font-medium text-gray-900">
                        用途备注 <span class="text-xs font-normal text-gray-400">（选填）</span>
                    </div>
                    <input v-model="remark" type="text" maxlength="32"
                        placeholder="简要说明密钥用途，便于后续审计"
                        class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
                    <div class="mt-1 text-right text-xs text-gray-400">{{ remark.length }}/32</div>
                </div>
                <p>密钥会通过邮件发送，请注意查收。</p>
                <div class="flex justify-end">
                    <button type="button" :disabled="applying"
                        class="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                        @click="onApply">{{ applying ? '提交中...' : '发起申请' }}</button>
                </div>
            </div>
        </YouDialog>
    </div>
</template>
<script setup>
// 开发密钥页:左侧列表,右侧 FAQ / 防火墙 / 接口权限配置
const state = reactive({
    limit: 10,
    list: [],
    cursor: { next_cursor: '' },
    loading: false,
    loaded: false,
    error: '',
    applyVisible: false,
    applying: false,
    remark: '',
    selectedUuid: '',
    remarkEdit: '',
    remarkEditing: false,
    remarkSaving: false,
    counter: 0,
    detailLoading: false,
    statusSaving: false,
    firewallInput: '',
    firewallEdit: [],
    firewallOpen: true,
    firewallSaving: false,
    policyOpen: false,
    policyDraft: {},
    policySaving: false,
    modules: [],
    modulesLoading: false,
    children: {},
    childrenLoading: {},
    expandedModule: '',
});
const {
    list, loading, loaded, error, applyVisible, applying, remark, selectedUuid,
    remarkEdit, remarkEditing, remarkSaving, counter, detailLoading, statusSaving, firewallInput,
    firewallEdit, firewallOpen, firewallSaving, policyOpen, policyDraft, policySaving,
    modules, modulesLoading,
    children, childrenLoading, expandedModule,
} = toRefs(state);
const statusOptions = [
    { value: 1, label: '启用' },
    { value: 0, label: '停用' },
    { value: 2, label: '归档' },
];
// 是否还有下一页
const hasMore = computed(() => Boolean(state.cursor.next_cursor));
// 当前选中密钥
const selected = computed(() => state.list.find((item) => String(item.uuid) === String(state.selectedUuid)) ?? null);
// 防火墙是否已完全开放
const firewallAllOpen = computed(() => state.firewallEdit.includes('0.0.0.0'));
// 策略快照:按 key 排序后比较,避免对象顺序影响
const policySnapshot = (policy) => Object.keys(policy ?? {}).sort().map((key) => [key, policy[key]]);
// 防火墙配置是否有未提交变动
const firewallChanged = computed(() => {
    const current = Array.isArray(selected.value?.firewall) ? selected.value.firewall : [];
    return JSON.stringify(current) !== JSON.stringify(state.firewallEdit);
});
// 访问策略是否有未提交变动
const policyChanged = computed(() => JSON.stringify(policySnapshot(selected.value?.policy))
    !== JSON.stringify(policySnapshot(state.policyDraft)));
// 用途备注是否有未提交变动
const remarkChanged = computed(() => String(selected.value?.remark ?? '').trim() !== state.remarkEdit.trim());
// 时间格式化:兼容后端 YYYY-MM-DD 格式
const formatDate = (value) => {
    if (!value) {
        return '--';
    }
    const date = new Date(String(value).replace(/-/g, '/'));
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('zh-CN', { hour12: false });
};
// 可复制主键:uuid-appid
const apikeyOf = (item) => `${item?.uuid ?? ''}-${item?.appid ?? ''}`;
// 密钥状态:0 停用,1 启用,2 归档
const statusText = (status) => ({
    0: '停用',
    1: '启用',
    2: '归档',
})[Number(status)] ?? '未知';
const statusClass = (status) => ({
    0: 'bg-rose-50 text-rose-600',
    1: 'bg-emerald-50 text-emerald-600',
    2: 'bg-amber-50 text-amber-600',
})[Number(status)] ?? 'bg-gray-100 text-gray-500';
// 绑定 IP:兼容数组与空值
const firewallText = (item) => {
    const values = Array.isArray(item?.firewall) ? item.firewall : [];
    return values.length ? values.join('、') : '未限制';
};
// 拉取密钥列表
const loadApikey = (isFirst = false) => {
    if (state.loading) {
        return;
    }
    if (isFirst) {
        state.list = [];
        state.cursor.next_cursor = '';
    }
    state.loading = true;
    state.error = '';
    apiFetch('apikey/list', { cursor: state.cursor.next_cursor, limit: state.limit }).then(({ data = [], ...cursor }) => {
        state.cursor = cursor;
        data.forEach((item) => {
            if (!state.list.some((it) => it.uuid === item.uuid)) {
                state.list.push(item);
            }
        });
        state.loaded = true;
    }).catch((err) => {
        state.error = err?.message ?? '密钥列表加载失败';
        useMessage().error(state.error);
    }).finally(() => {
        state.loading = false;
    });
};
// 详情请求序号:避免快速切换时旧响应覆盖新选择
let detailRequestSeq = 0;
// 目录接口详情:兼容根对象与 data/detail/result 包装
const detailOf = (result) => {
    const data = result?.data ?? result?.detail ?? result?.result ?? result;
    if (Array.isArray(data)) {
        return data[0] ?? null;
    }
    return data && typeof data === 'object' ? data : null;
};
// 同步选中项的配置草稿
const syncSelectedConfig = (item) => {
    state.remarkEdit = item?.remark ?? '';
    state.remarkEditing = false;
    state.firewallEdit = Array.isArray(item?.firewall) ? [...item.firewall] : [];
    state.policyDraft = { ...(item?.policy ?? {}) };
    state.counter = Number(item?.counter ?? 0) || 0;
    state.firewallInput = '';
};
// 选中/取消密钥:再次点击当前项即取消
const selectKey = async (item) => {
    const key = String(item.uuid);
    detailRequestSeq += 1;
    if (String(state.selectedUuid) === key) {
        state.selectedUuid = '';
        state.remarkEdit = '';
        state.remarkEditing = false;
        state.counter = 0;
        state.detailLoading = false;
        state.firewallEdit = [];
        state.firewallInput = '';
        state.firewallOpen = true;
        state.policyDraft = {};
        state.policyOpen = false;
        state.expandedModule = '';
        return;
    }
    state.selectedUuid = item.uuid;
    syncSelectedConfig(item);
    state.firewallOpen = true;
    state.policyOpen = false;
    state.expandedModule = '';
    const requestSeq = detailRequestSeq;
    state.detailLoading = true;
    try {
        const result = await apiFetch('apikey/info', { uuid: item.uuid });
        if (requestSeq !== detailRequestSeq) {
            return;
        }
        const target = state.list.find((it) => String(it.uuid) === key);
        const detail = detailOf(result);
        if (!target || !detail) {
            return;
        }
        Object.assign(target, detail);
        syncSelectedConfig(target);
    } catch (err) {
        if (requestSeq === detailRequestSeq) {
            useMessage().error(err?.message ?? '密钥详情加载失败');
        }
    } finally {
        if (requestSeq === detailRequestSeq) {
            state.detailLoading = false;
        }
    }
};
// HTML 内容转义:避免 uuid 中的特殊字符破坏弹窗结构
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
})[char]);
// 状态切换:先确认,再提交后端,成功后更新本地状态
const setStatus = (status) => {
    const target = selected.value;
    const value = Number(status);
    if (!target || state.statusSaving || Number(target.status) === value) {
        return;
    }
    const isArchive = value === 2;
    const uuidHtml = `<span class="font-semibold text-blue-600">${escapeHtml(target.uuid)}</span>`;
    const content = isArchive
        ? `归档后不可恢复，且短期内会一直占用 APIKEY 额度。确认归档 ${uuidHtml} 吗？`
        : `确认将 ${uuidHtml} 的状态修改为「${statusText(value)}」吗？`;
    useDialog({
        title: isArchive ? '归档确认' : '状态修改确认',
        content,
    }).then(async () => {
        if (state.statusSaving || Number(target.status) === value) {
            return;
        }
        state.statusSaving = true;
        const load = useLoading();
        try {
            await apiFetch('apikey/status', { uuid: target.uuid, status: value });
            target.status = value;
            useMessage().success(`已设为${statusText(value)}`);
        } catch (err) {
            useMessage().error(err?.message ?? '状态修改失败');
        } finally {
            state.statusSaving = false;
            load.close();
        }
    }).catch(() => {});
};
// 进入备注编辑:点击后才展示输入框
const startRemark = () => {
    if (!selected.value) {
        return;
    }
    state.remarkEdit = String(selected.value.remark ?? '');
    state.remarkEditing = true;
};
// 取消备注编辑:还原为当前备注
const cancelRemark = () => {
    state.remarkEditing = false;
    state.remarkEdit = String(selected.value?.remark ?? '');
};
// 保存用途备注:提交成功后更新本地备注
const saveRemark = async () => {
    const target = selected.value;
    const value = state.remarkEdit.trim();
    if (!target || state.remarkSaving || !remarkChanged.value) {
        return;
    }
    state.remarkSaving = true;
    const load = useLoading();
    try {
        await apiFetch('apikey/remark', { uuid: target.uuid, remark: value });
        target.remark = value;
        state.remarkEdit = value;
        state.remarkEditing = false;
        useMessage().success('用途备注已更新');
    } catch (err) {
        useMessage().error(err?.message ?? '用途备注更新失败');
    } finally {
        state.remarkSaving = false;
        load.close();
    }
};
// 校验 IPv4 与 CIDR,如 192.168.1.1 / 192.168.1.0/24
const isValidIp = (value) => {
    const parts = String(value).trim().split('/');
    if (parts.length > 2) {
        return false;
    }
    const octets = parts[0].split('.');
    if (octets.length !== 4) {
        return false;
    }
    const validOctet = octets.every((part) => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255);
    if (!validOctet) {
        return false;
    }
    if (parts.length === 1) {
        return true;
    }
    return /^(0|[1-9]\d{0,2})$/.test(parts[1]) && Number(parts[1]) <= 32;
};
// 防火墙编辑
const addFirewall = () => {
    if (firewallAllOpen.value) {
        return;
    }
    const value = state.firewallInput.trim();
    if (!value) {
        return;
    }
    if (!isValidIp(value)) {
        useMessage().error('请输入合法的 IP 或 IP 段');
        return;
    }
    if (state.firewallEdit.includes(value)) {
        useMessage().info('该 IP 已存在');
        return;
    }
    state.firewallEdit.push(value);
    state.firewallInput = '';
};
const removeFirewall = (index) => {
    state.firewallEdit.splice(index, 1);
};
const openFirewall = () => {
    state.firewallEdit = ['0.0.0.0'];
    state.firewallInput = '';
};
// 提交前校验已有来源 IP
const validateFirewall = () => {
    const invalid = state.firewallEdit.find((ip) => !isValidIp(ip));
    if (invalid) {
        useMessage().error(`来源 IP 不合法：${invalid}`);
        return false;
    }
    return true;
};
// 应用防火墙:提交成功后更新本地配置
const applyFirewall = async () => {
    const target = selected.value;
    if (!target || state.firewallSaving || !firewallChanged.value || !validateFirewall()) {
        return;
    }
    state.firewallSaving = true;
    const load = useLoading();
    try {
        await apiFetch('apikey/firewall', { uuid: target.uuid, firewall: [...state.firewallEdit] });
        target.firewall = [...state.firewallEdit];
        useMessage().success('防火墙配置已更新');
    } catch (err) {
        useMessage().error(err?.message ?? '防火墙配置更新失败');
    } finally {
        state.firewallSaving = false;
        load.close();
    }
};
// 加载主目录:api.youloge.com
const loadModules = async () => {
    if (state.modulesLoading || state.modules.length) {
        return;
    }
    state.modulesLoading = true;
    try {
        const result = await apiFetch('');
        const rows = Array.isArray(result) ? result : (result?.data ?? result?.list ?? []);
        state.modules = rows;
    } catch (err) {
        useMessage().error(err?.message ?? '接口目录加载失败');
    } finally {
        state.modulesLoading = false;
    }
};
// 展开/收起策略区
const togglePolicy = () => {
    state.policyOpen = !state.policyOpen;
    if (state.policyOpen) {
        loadModules();
    }
};
// 展开模块并按需加载子目录
const toggleModule = async (module) => {
    const key = String(module.uuid);
    if (state.expandedModule === key) {
        state.expandedModule = '';
        return;
    }
    state.expandedModule = key;
    if (state.children[key]) {
        return;
    }
    state.childrenLoading[key] = true;
    try {
        const result = await apiFetch(module.path);
        const rows = Array.isArray(result) ? result : (result?.data ?? result?.list ?? []);
        state.children[key] = rows;
    } catch (err) {
        state.children[key] = [];
        useMessage().error(err?.message ?? '子接口加载失败');
    } finally {
        state.childrenLoading[key] = false;
    }
};
// 当前模块的规则数组
const rulesOf = (module) => {
    const rules = state.policyDraft[module.uuid] ?? selected.value?.policy?.[module.uuid] ?? [];
    return Array.isArray(rules) ? rules : [];
};
// 模块策略状态:allow/deny/partial/未配置
const modulePolicyState = (module) => {
    const rules = rulesOf(module).map(Number);
    if (rules.includes(0)) {
        return 'deny';
    }
    if (rules.includes(1)) {
        return 'allow';
    }
    return rules.length ? 'partial' : '';
};
// 三联按钮状态样式
const allowButtonClass = (module) => modulePolicyState(module) === 'allow'
    ? 'bg-emerald-500 text-white'
    : 'bg-white text-emerald-600 hover:bg-emerald-50';
const denyButtonClass = (module) => modulePolicyState(module) === 'deny'
    ? 'bg-rose-500 text-white'
    : 'bg-white text-rose-600 hover:bg-rose-50';
const partialClass = (module) => modulePolicyState(module) === 'partial'
    ? 'bg-amber-500 text-white'
    : 'bg-white text-gray-400';
const ruleText = (module) => {
    const rules = rulesOf(module);
    return rules.length ? `[${rules.join(',')}]` : '未配置';
};
// 子接口是否允许:0 禁止,1 全部允许,其余按 perm 精确匹配
const childAllowed = (module, child) => {
    const rules = rulesOf(module).map(Number);
    if (rules.includes(0)) {
        return false;
    }
    if (rules.includes(1)) {
        return true;
    }
    return rules.includes(Number(child.perm));
};
// 切换子接口权限
const toggleChild = (module, child) => {
    const key = module.uuid;
    const perm = Number(child.perm);
    const rules = rulesOf(module).map(Number).filter((item) => item !== 0 && item !== 1);
    const index = rules.indexOf(perm);
    if (index >= 0) {
        rules.splice(index, 1);
    } else {
        rules.push(perm);
    }
    state.policyDraft[key] = rules;
};
// 模块整体允许/禁止
const setModulePolicy = (module, value) => {
    state.policyDraft[module.uuid] = [value];
};
// 应用访问策略:提交成功后更新本地配置
const applyPolicy = async () => {
    const target = selected.value;
    if (!target || state.policySaving || !policyChanged.value) {
        return;
    }
    state.policySaving = true;
    const load = useLoading();
    try {
        await apiFetch('apikey/policy', { uuid: target.uuid, policy: { ...state.policyDraft } });
        target.policy = { ...state.policyDraft };
        useMessage().success('访问策略已更新');
    } catch (err) {
        useMessage().error(err?.message ?? '访问策略更新失败');
    } finally {
        state.policySaving = false;
        load.close();
    }
};
// 打开申请弹窗
const openApply = () => {
    state.applyVisible = true;
};
// 提交申请:确认后调用 /apikey/apply,remark 为空时不传
const onApply = () => {
    useDialog({
        title: '提交确认',
        content: '密钥会发送至邮箱，仅发送一次。请确认已阅读并遵守安全合规提醒。',
    }).then(async () => {
        if (state.applying) {
            return;
        }
        state.applying = true;
        const load = useLoading();
        const payload = {};
        const value = state.remark.trim();
        if (value) {
            payload.remark = value;
        }
        try {
            await apiFetch('apikey/apply', payload);
            useMessage().success('申请已提交，密钥将通过邮件发送');
            state.applyVisible = false;
            state.remark = '';
        } catch (err) {
            useMessage().error(err?.message ?? '密钥申请失败');
        } finally {
            state.applying = false;
            load.close();
        }
    }).catch(() => {});
};
onMounted(() => {
    loadApikey();
});
</script>
