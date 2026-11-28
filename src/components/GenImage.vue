<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
    onResolve: { type: Function, required: true },
    onReject: { type: Function, required: true },
})

// ---- 背景分组 ----
const bgCategories = [
    {
        key: 'blob', label: '弥散色彩',
        items: [
            { key: 'blob-pink',      label: '粉雾', effect: 'blob', scheme: 'blob-pink',     textDark: true },
            { key: 'blob-rose',      label: '玫瑰', effect: 'blob', scheme: 'blob-rose',     textDark: true },
            { key: 'blob-coral',     label: '珊瑚', effect: 'blob', scheme: 'blob-coral',    textDark: true },
            { key: 'blob-warm',      label: '暖光', effect: 'blob', scheme: 'blob-warm',     textDark: true },
            { key: 'blob-lavender',  label: '薄紫', effect: 'blob', scheme: 'blob-lavender', textDark: true },
            { key: 'blob-purple',    label: '紫雾', effect: 'blob', scheme: 'blob-purple',   textDark: true },
            { key: 'blob-sky',       label: '天蓝', effect: 'blob', scheme: 'blob-sky',      textDark: true },
            { key: 'blob-blue',      label: '蓝调', effect: 'blob', scheme: 'blob-blue',     textDark: true },
            { key: 'blob-mint',      label: '薄荷', effect: 'blob', scheme: 'blob-mint',     textDark: true },
            { key: 'blob-tea',       label: '茶色', effect: 'blob', scheme: 'blob-tea',      textDark: true },
        ],
    },
    {
        key: 'gradient', label: '渐变多色',
        items: [
            { key: 'grad-sunset',    label: '日落',   effect: 'gradient', colors: ['#FF7E5F', '#FEB47B'], textDark: false },
            { key: 'grad-ocean',     label: '海洋',   effect: 'gradient', colors: ['#0EA5E9', '#6366F1', '#8B5CF6'], textDark: false },
            { key: 'grad-forest',    label: '森林',   effect: 'gradient', colors: ['#059669', '#34D399', '#A7F3D0'], textDark: true },
            { key: 'grad-cherry',    label: '樱花',   effect: 'gradient', colors: ['#FDE8F0', '#F472B6', '#BE185D'], textDark: true },
            { key: 'grad-aurora',    label: '极光',   effect: 'gradient', colors: ['#06B6D4', '#8B5CF6', '#EC4899'], textDark: false },
            { key: 'grad-mango',     label: '芒果',   effect: 'gradient', colors: ['#FCD34D', '#FB923C', '#EF4444'], textDark: true },
            { key: 'grad-midnight',  label: '午夜',   effect: 'gradient', colors: ['#1E1B4B', '#312E81', '#4338CA'], textDark: false },
            { key: 'grad-mojito',    label: '莫吉托', effect: 'gradient', colors: ['#86EFAC', '#22D3EE'], textDark: true },
        ],
    },
    {
        key: 'flow', label: '流动渐变',
        items: [
            { key: 'flow-peach',     label: '蜜桃',   effect: 'flow', colors: ['#FDE047', '#FB923C', '#F472B6'], textDark: true },
            { key: 'flow-galaxy',    label: '星河',   effect: 'flow', colors: ['#1E1B4B', '#7C3AED', '#EC4899'], textDark: false },
            { key: 'flow-flame',     label: '火焰',   effect: 'flow', colors: ['#FEF08A', '#FB923C', '#DC2626'], textDark: true },
            { key: 'flow-seawave',   label: '海浪',   effect: 'flow', colors: ['#67E8F9', '#06B6D4', '#1E3A8A'], textDark: false },
            { key: 'flow-lavender',  label: '薰衣草', effect: 'flow', colors: ['#E9D5FF', '#A855F7', '#6B21A8'], textDark: true },
            { key: 'flow-rainbow',   label: '彩虹',   effect: 'flow', colors: ['#FCA5A5', '#FCD34D', '#86EFAC', '#67E8F9', '#A78BFA'], textDark: true },
            { key: 'flow-emerald',   label: '翡翠',   effect: 'flow', colors: ['#6EE7B7', '#0D9488', '#064E3B'], textDark: false },
            { key: 'flow-twilight',  label: '薄暮',   effect: 'flow', colors: ['#FDBA74', '#FB7185', '#8B5CF6'], textDark: true },
        ],
    },
    {
        key: 'solid', label: '纯色',
        items: [
            { key: 'solid-white',    label: '纯净白', effect: 'solid', color: '#FFFFFF', textDark: true },
            { key: 'solid-cream',    label: '奶油黄', effect: 'solid', color: '#FFF7ED', textDark: true },
            { key: 'solid-rose',     label: '淡粉',   effect: 'solid', color: '#FFF1F2', textDark: true },
            { key: 'solid-sky',      label: '雾蓝',   effect: 'solid', color: '#EFF6FF', textDark: true },
            { key: 'solid-mint',     label: '浅绿',   effect: 'solid', color: '#ECFDF5', textDark: true },
            { key: 'solid-gray',     label: '浅灰',   effect: 'solid', color: '#F3F4F6', textDark: true },
            { key: 'solid-dark',     label: '暗夜黑', effect: 'solid', color: '#111827', textDark: false },
            { key: 'solid-navy',     label: '深蓝',   effect: 'solid', color: '#1E3A5F', textDark: false },
        ],
    },
]

// 扁平索引，方便取值
const flatCards = bgCategories.flatMap((cat, catIdx) =>
    cat.items.map((item, itemIdx) => ({ ...item, _catIdx: catIdx, _itemIdx: itemIdx }))
)
const text = ref('')
const loading = ref(false)
const spriteUrl = ref('')
const cardIndex = ref(0)

// 分类折叠状态：默认展开第一个
const expandedCat = ref('blob')

// 弥散柔光配色方案（cx/cy 百分比位置，r 相对长边比例，color rgba）
const blobSchemes = {
    'blob-pink': [
        { cx: .25, cy: .35, r: .55, color: 'rgba(244,114,182,0.45)' },
        { cx: .72, cy: .22, r: .5, color: 'rgba(192,132,252,0.4)' },
        { cx: .45, cy: .65, r: .6, color: 'rgba(251,146,60,0.22)' },
        { cx: .85, cy: .72, r: .48, color: 'rgba(167,139,250,0.3)' },
        { cx: .15, cy: .8, r: .5, color: 'rgba(249,168,212,0.28)' },
        { cx: .55, cy: .9, r: .55, color: 'rgba(216,180,254,0.2)' },
    ],
    'blob-rose': [
        { cx: .2, cy: .25, r: .55, color: 'rgba(251,113,133,0.42)' },
        { cx: .65, cy: .15, r: .5, color: 'rgba(244,114,182,0.38)' },
        { cx: .35, cy: .55, r: .58, color: 'rgba(253,164,175,0.32)' },
        { cx: .75, cy: .6, r: .52, color: 'rgba(236,72,153,0.28)' },
        { cx: .1, cy: .75, r: .48, color: 'rgba(251,207,232,0.3)' },
        { cx: .55, cy: .85, r: .56, color: 'rgba(249,168,212,0.22)' },
    ],
    'blob-coral': [
        { cx: .3, cy: .2, r: .52, color: 'rgba(251,146,60,0.42)' },
        { cx: .7, cy: .3, r: .5, color: 'rgba(253,186,116,0.38)' },
        { cx: .4, cy: .6, r: .58, color: 'rgba(239,68,68,0.26)' },
        { cx: .8, cy: .65, r: .52, color: 'rgba(252,165,165,0.3)' },
        { cx: .15, cy: .8, r: .5, color: 'rgba(254,215,170,0.28)' },
        { cx: .5, cy: .9, r: .56, color: 'rgba(252,211,77,0.18)' },
    ],
    'blob-warm': [
        { cx: .3, cy: .28, r: .5, color: 'rgba(251,146,60,0.38)' },
        { cx: .72, cy: .32, r: .52, color: 'rgba(244,63,94,0.3)' },
        { cx: .22, cy: .68, r: .58, color: 'rgba(253,224,71,0.28)' },
        { cx: .78, cy: .72, r: .5, color: 'rgba(253,186,116,0.32)' },
        { cx: .1, cy: .88, r: .48, color: 'rgba(252,211,77,0.24)' },
        { cx: .5, cy: .92, r: .55, color: 'rgba(251,191,36,0.18)' },
    ],
    'blob-lavender': [
        { cx: .25, cy: .3, r: .55, color: 'rgba(196,181,253,0.45)' },
        { cx: .7, cy: .2, r: .52, color: 'rgba(167,139,250,0.38)' },
        { cx: .4, cy: .58, r: .58, color: 'rgba(216,180,254,0.32)' },
        { cx: .8, cy: .62, r: .5, color: 'rgba(221,214,254,0.35)' },
        { cx: .12, cy: .78, r: .48, color: 'rgba(192,132,252,0.28)' },
        { cx: .55, cy: .88, r: .56, color: 'rgba(237,233,254,0.22)' },
    ],
    'blob-purple': [
        { cx: .22, cy: .3, r: .55, color: 'rgba(168,85,247,0.42)' },
        { cx: .68, cy: .22, r: .52, color: 'rgba(147,51,234,0.36)' },
        { cx: .35, cy: .6, r: .58, color: 'rgba(192,132,252,0.3)' },
        { cx: .78, cy: .65, r: .5, color: 'rgba(126,34,206,0.26)' },
        { cx: .1, cy: .78, r: .48, color: 'rgba(216,180,254,0.3)' },
        { cx: .55, cy: .88, r: .56, color: 'rgba(233,213,255,0.2)' },
    ],
    'blob-sky': [
        { cx: .2, cy: .25, r: .52, color: 'rgba(125,211,252,0.42)' },
        { cx: .65, cy: .2, r: .55, color: 'rgba(56,189,248,0.38)' },
        { cx: .4, cy: .55, r: .58, color: 'rgba(186,230,253,0.32)' },
        { cx: .78, cy: .6, r: .5, color: 'rgba(14,165,233,0.28)' },
        { cx: .12, cy: .78, r: .48, color: 'rgba(224,242,254,0.3)' },
        { cx: .5, cy: .88, r: .56, color: 'rgba(147,197,253,0.2)' },
    ],
    'blob-blue': [
        { cx: .2, cy: .3, r: .52, color: 'rgba(96,165,250,0.4)' },
        { cx: .68, cy: .25, r: .55, color: 'rgba(34,211,238,0.35)' },
        { cx: .4, cy: .62, r: .6, color: 'rgba(129,140,248,0.3)' },
        { cx: .82, cy: .68, r: .5, color: 'rgba(56,189,248,0.3)' },
        { cx: .12, cy: .78, r: .48, color: 'rgba(147,197,253,0.35)' },
        { cx: .55, cy: .88, r: .55, color: 'rgba(186,230,253,0.22)' },
    ],
    'blob-mint': [
        { cx: .25, cy: .28, r: .52, color: 'rgba(52,211,153,0.4)' },
        { cx: .7, cy: .22, r: .55, color: 'rgba(45,212,191,0.35)' },
        { cx: .35, cy: .6, r: .58, color: 'rgba(110,231,183,0.3)' },
        { cx: .78, cy: .65, r: .5, color: 'rgba(20,184,166,0.26)' },
        { cx: .12, cy: .78, r: .48, color: 'rgba(167,243,208,0.32)' },
        { cx: .55, cy: .88, r: .56, color: 'rgba(209,250,229,0.2)' },
    ],
    'blob-tea': [
        { cx: .3, cy: .25, r: .52, color: 'rgba(199,154,108,0.4)' },
        { cx: .65, cy: .3, r: .5, color: 'rgba(180,83,54,0.32)' },
        { cx: .4, cy: .58, r: .58, color: 'rgba(234,179,130,0.3)' },
        { cx: .78, cy: .62, r: .52, color: 'rgba(217,184,152,0.35)' },
        { cx: .15, cy: .78, r: .48, color: 'rgba(226,195,163,0.28)' },
        { cx: .5, cy: .88, r: .56, color: 'rgba(245,232,220,0.22)' },
    ],
}

// 字体 - 按风格分组，优先中文常用系统字体
const fontOptions = [
    { key: 'song',       label: '宋体',   family: '"SimSun", "STSong", "Songti SC", serif', bold: false },
    { key: 'song-bold',  label: '粗宋',   family: '"SimSun", "STSong", "Songti SC", serif', bold: true },
    { key: 'hei',        label: '黑体',   family: '"SimHei", "STHeiti", "Heiti SC", "PingFang SC", "Microsoft YaHei", sans-serif', bold: false },
    { key: 'hei-bold',   label: '粗黑',   family: '"SimHei", "STHeiti", "Heiti SC", "PingFang SC", "Microsoft YaHei", sans-serif', bold: true },
    { key: 'kai',        label: '楷体',   family: '"KaiTi", "STKaiti", "Kaiti SC", "BiauKai", serif', bold: false },
    { key: 'kai-bold',   label: '粗楷',   family: '"KaiTi", "STKaiti", "Kaiti SC", "BiauKai", serif', bold: true },
    { key: 'fs',         label: '仿宋',   family: '"FangSong", "STFangsong", "FangSongti SC", serif', bold: false },
    { key: 'yuan',       label: '圆体',   family: '"YouYuan", "Yuanti SC", "PingFang SC", "Microsoft YaHei", sans-serif', bold: false },
    { key: 'sans',       label: '苹方',   family: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif', bold: false },
    { key: 'sans-bold',  label: '粗苹方', family: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif', bold: true },
    { key: 'mono',       label: '等宽',   family: '"JetBrains Mono", "Fira Code", "Source Code Pro", Consolas, monospace', bold: false },
    { key: 'mono-bold',  label: '粗等宽', family: '"JetBrains Mono", "Fira Code", "Source Code Pro", Consolas, monospace', bold: true },
]
const fontIndex = ref(1)

// 对齐方式
const hAligns = [
    { key: 'left',   label: '左对齐', icon: 'M3 5h18M3 11h14M3 17h12' },
    { key: 'center', label: '居中',   icon: 'M3 5h18M5 11h14M7 17h10' },
    { key: 'right',  label: '右对齐', icon: 'M3 5h18M7 11h14M9 17h12' },
]
const vAligns = [
    { key: 'top',    label: '上对齐' },
    { key: 'middle', label: '居中' },
    { key: 'bottom', label: '下对齐' },
]
const hAlignIndex = ref(0)  // 默认左对齐
const vAlignIndex = ref(1)  // 默认垂直居中

// 固定尺寸 3:4
const W = 900
const H = 1200

// 预览 canvas
const previewCanvas = ref(null)

// ---- Canvas 渲染函数 ----
// 纯色/渐变填充（支持 2-5 个色标，默认从上到下）
const drawGradient = (ctx, x, y, w, h, colors, direction = 'vertical') => {
    if (colors.length === 1) {
        ctx.fillStyle = colors[0]
        ctx.fillRect(x, y, w, h)
        return
    }
    let x0, y0, x1, y1
    if (direction === 'horizontal') { x0 = x; y0 = y; x1 = x + w; y1 = y }
    else if (direction === 'diagonal') { x0 = x; y0 = y; x1 = x + w; y1 = y + h }
    else { x0 = x; y0 = y; x1 = x; y1 = y + h } // vertical
  
    const grad = ctx.createLinearGradient(x0, y0, x1, y1)
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c))
    ctx.fillStyle = grad
    ctx.fillRect(x, y, w, h)
}

// 流动渐变：对角线方向 + 多个色标，营造流动感
const drawFlowGradient = (ctx, x, y, w, h, colors) => {
    drawGradient(ctx, x, y, w, h, colors, 'diagonal')
}

// 弥散柔光：多个半透明径向渐变叠加，模拟小红书毛玻璃弥散光感
const drawBlob = (ctx, x, y, w, h, schemeName) => {
    const blobs = blobSchemes[schemeName]
    if (!blobs) return
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(x, y, w, h)
    const maxDim = Math.max(w, h)
    blobs.forEach(b => {
        const gx = x + w * b.cx
        const gy = y + h * b.cy
        const gr = maxDim * b.r
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr)
        grad.addColorStop(0, b.color)
        grad.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = grad
        ctx.fillRect(x, y, w, h)
    })
}

// 统一的背景渲染调度
const renderBg = (ctx, x, y, w, h, card) => {
    if (card.effect === 'blob') {
        drawBlob(ctx, x, y, w, h, card.scheme)
    } else if (card.effect === 'gradient') {
        drawGradient(ctx, x, y, w, h, card.colors, 'vertical')
    } else if (card.effect === 'flow') {
        drawFlowGradient(ctx, x, y, w, h, card.colors)
    } else {
        drawGradient(ctx, x, y, w, h, [card.color || '#FFFFFF'])
    }
}

// 计算最佳字号：根据行数、每行字数、可用空间动态适配
const calcFontSize = (ctx, font, lines, availW, availH) => {
    const lineHeightRatio = 1.6
    let lo = 24, hi = 120, best = lo

    while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2)
        ctx.font = `${font.bold ? 'bold' : 'normal'} ${mid}px ${font.family}`

        const maxLineW = Math.max(...lines.map(l => ctx.measureText(l).width))
        const totalH = lines.length * mid * lineHeightRatio

        if (maxLineW <= availW && totalH <= availH) {
            best = mid
            lo = mid + 1
        } else {
            hi = mid - 1
        }
    }
    return best
}

const drawTextBlock = (ctx, w, h, font, lines, textColor, hAlign = 'left', vAlign = 'middle') => {
    const scale = w / W
    const paddingX = Math.round(80 * scale)
    const marginY = Math.round(h * 0.10)       // 上下各 10%
    const availW = w - paddingX * 2
    const availH = h - marginY * 2             // 中间 80% 为文字区

    // 限制单行上限（防止文字过少时字号过大）
    const maxFontSize = Math.round(120 * scale)
    const fontSize = Math.min(maxFontSize, calcFontSize(ctx, font, lines, availW, availH))
    const lineHeight = fontSize * 1.6

    // 水平对齐 → textAlign
    ctx.textAlign = hAlign
    ctx.textBaseline = 'middle'
    ctx.font = `${font.bold ? 'bold' : 'normal'} ${fontSize}px ${font.family}`
    ctx.fillStyle = textColor

    // 水平 X 坐标
    let baseX
    if (hAlign === 'center') baseX = w / 2
    else if (hAlign === 'right') baseX = w - paddingX
    else baseX = paddingX

    // 垂直 Y：在 marginY ~ (h - marginY) 范围内对齐
    const totalH = lines.length * lineHeight
    let blockTop
    if (vAlign === 'top') blockTop = marginY + lineHeight / 2
    else if (vAlign === 'bottom') blockTop = h - marginY - totalH + lineHeight / 2
    else blockTop = (h - totalH) / 2 + lineHeight / 2

    lines.forEach((line, i) => ctx.fillText(line, baseX, blockTop + i * lineHeight))
}

const parseLines = () => {
    const lines = text.value.trim().split('\n').filter(l => l.length > 0)
    if (lines.length === 0) lines.push('预览文字...')
    return lines
}

// ---- 全尺寸绘制 ----
const drawFullCanvas = () => {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    const card = flatCards[cardIndex.value]
    const font = fontOptions[fontIndex.value]

    renderBg(ctx, 0, 0, W, H, card)
    const tc = card.textDark ? '#1F2937' : '#FFFFFF'
    drawTextBlock(ctx, W, H, font, parseLines(), tc, hAligns[hAlignIndex.value].key, vAligns[vAlignIndex.value].key)
    return canvas
}

// ---- 预览绘制 (2x 高清) ----
const drawPreview = () => {
    const canvas = previewCanvas.value
    if (!canvas) return

    // 显示尺寸 240×320，内部 2x 分辨率
    const dpr = 2
    const pw = 240; const ph = 320
    canvas.width = pw * dpr
    canvas.height = ph * dpr
    canvas.style.width = `${pw}px`
    canvas.style.height = `${ph}px`
    const scale = dpr

    const ctx = canvas.getContext('2d')
    ctx.save()
    ctx.scale(scale, scale)
    ctx.clearRect(0, 0, pw, ph)

    const card = flatCards[cardIndex.value]
    const font = fontOptions[fontIndex.value]

    if (card.effect !== 'solid' && !text.value.trim()) { ctx.restore(); return }
    renderBg(ctx, 0, 0, pw, ph, card)

    drawTextBlock(ctx, pw, ph, font, parseLines(), card.textDark ? '#1F2937' : '#FFFFFF', hAligns[hAlignIndex.value].key, vAligns[vAlignIndex.value].key)
    ctx.restore()
}

// ---- 卡牌缩略图精灵图 ----
const THUMB_W = 56, THUMB_H = 42
const generateSprite = () => {
    const totalW = THUMB_W * flatCards.length
    const canvas = document.createElement('canvas')
    canvas.width = totalW
    canvas.height = THUMB_H
    const ctx = canvas.getContext('2d')
    flatCards.forEach((card, i) => {
        const x = i * THUMB_W
        renderBg(ctx, x, 0, THUMB_W, THUMB_H, card)
    })
    canvas.toBlob((blob) => {
        if (blob) spriteUrl.value = URL.createObjectURL(blob)
    }, 'image/png')
}

// ---- 生命周期 ----
onMounted(() => {
    nextTick(generateSprite)
})
onBeforeUnmount(() => {
    if (spriteUrl.value) URL.revokeObjectURL(spriteUrl.value)
})

// ---- 监听 ----
watch([text, cardIndex, fontIndex, hAlignIndex, vAlignIndex], () => nextTick(drawPreview))

// ---- 动作 ----
const handleGenerate = () => {
    if (!text.value.trim()) { useMessage().warning('请输入文字内容'); return }
    loading.value = true
    try {
        const canvas = drawFullCanvas()
        canvas.toBlob((blob) => {
            loading.value = false
            props.onResolve(blob)
        }, 'image/jpeg', 0.92)
    } catch (err) {
        loading.value = false
        useMessage().error('绘制失败: ' + err.message)
    }
}
const handleClose = () => props.onReject()
const selectCard = (flatIdx) => { cardIndex.value = flatIdx }

// 横向滚动辅助
const fontScroll = ref(null)
const scrollRow = (el, dir) => {
    if (!el) return
    el.scrollBy({ left: dir * 200, behavior: 'smooth' })
}
</script>

<template>
    <div class="fixed inset-0 z-[60] flex items-center justify-center p-4" @click.self="handleClose">
        <div class="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>

        <div
            class="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <!-- 头部 -->
            <div class="flex items-center justify-between px-5 py-3 border-b border-gray-100 shrink-0">
                <h3 class="text-base font-semibold text-gray-900">文字生图</h3>
                <button @click="handleClose"
                    class="w-8 h-8 hover:bg-gray-100 rounded-full flex items-center justify-center transition-colors">
                    <svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <!-- 内容区：统一单页布局 -->
            <div class="flex-1 overflow-y-auto px-5 py-3 space-y-3">

                <!-- 字体选择 -->
                <div>
                    <p class="text-xs font-medium text-gray-500 mb-1.5">字体</p>
                    <div class="flex items-center gap-1">
                        <button @click="scrollRow(fontScroll, -1)"
                            class="shrink-0 w-6 h-6 rounded-full border border-gray-200 hover:bg-gray-100 flex items-center justify-center transition-colors">
                            <svg class="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>
                        </button>
                        <div ref="fontScroll" class="flex gap-2 overflow-x-auto pb-1 no-scrollbar flex-1">
                            <button v-for="(f, fi) in fontOptions" :key="f.key" @click="fontIndex = fi"
                                class="shrink-0 px-3 py-1.5 rounded-lg text-xs transition-all border whitespace-nowrap"
                                :class="[
                                    fontIndex === fi
                                        ? 'bg-pink-50 text-pink-600 border-pink-300 shadow-sm'
                                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                                ]">
                                {{ f.label }}
                            </button>
                        </div>
                        <button @click="scrollRow(fontScroll, 1)"
                            class="shrink-0 w-6 h-6 rounded-full border border-gray-200 hover:bg-gray-100 flex items-center justify-center transition-colors">
                            <svg class="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                        </button>
                    </div>
                </div>

                <!-- 对齐方式 -->
                <div class="flex gap-4 items-start">
                    <div class="flex-1">
                        <p class="text-xs font-medium text-gray-500 mb-1">水平对齐</p>
                        <div class="flex gap-1">
                            <button v-for="(a, ai) in hAligns" :key="a.key" @click="hAlignIndex = ai"
                                class="flex-1 py-1.5 rounded-lg text-xs transition-all border flex items-center justify-center gap-1"
                                :class="hAlignIndex === ai
                                    ? 'bg-pink-50 text-pink-600 border-pink-300 shadow-sm'
                                    : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'">
                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                                    <path stroke-linecap="round" stroke-linejoin="round" :d="a.icon" />
                                </svg>
                                <span class="text-[11px]">{{ a.label }}</span>
                            </button>
                        </div>
                    </div>
                    <div class="flex-1">
                        <p class="text-xs font-medium text-gray-500 mb-1">垂直对齐</p>
                        <div class="flex gap-1">
                            <button v-for="(v, vi) in vAligns" :key="v.key" @click="vAlignIndex = vi"
                                class="flex-1 py-1.5 rounded-lg text-xs transition-all border text-center"
                                :class="vAlignIndex === vi
                                    ? 'bg-pink-50 text-pink-600 border-pink-300 shadow-sm'
                                    : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'">
                                {{ v.label }}
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 主体：输入框(左) + 预览(右) -->
                <div class="flex gap-4 justify-center">
                    <!-- 左侧：文字输入框 -->
                    <div class="flex flex-col items-center shrink-0">
                        <textarea v-model="text"
                            placeholder="写下你想生成图片的文字...&#10;每行不宜太长，建议换行&#10;多行文字会自动排版"
                            class="text-sm text-gray-800 placeholder-gray-300 border border-gray-200 rounded-xl p-4 outline-none resize-none focus:border-pink-400 focus:ring-1 focus:ring-pink-100 transition-all leading-relaxed"
                            :style="{ width: '240px', height: '320px', textAlign: hAligns[hAlignIndex]?.key || 'left' }"
                            maxlength="64" />
                        <div class="mt-1 text-xs text-gray-400">{{ text.length }}/64</div>
                    </div>

                    <!-- 右侧：预览图（和输入框一样大，无布局形变） -->
                    <div class="shrink-0">
                        <div class="rounded-xl overflow-hidden border border-gray-200 shadow-sm checkerboard-bg"
                            style="width:240px;height:320px;">
                            <canvas ref="previewCanvas" class="w-full h-full block" />
                        </div>
                    </div>
                </div>

                <!-- 背景选择 - 折叠面板 -->
                <div>
                    <p class="text-xs font-medium text-gray-500 mb-1.5">背景</p>
                    <div class="space-y-1">
                        <div v-for="cat in bgCategories" :key="cat.key"
                            class="border border-gray-100 rounded-lg overflow-hidden transition-all">
                            <!-- 分类标题 -->
                            <button @click="expandedCat = expandedCat === cat.key ? '' : cat.key"
                                class="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 transition-colors text-left">
                                <span class="text-xs font-medium text-gray-700">{{ cat.label }}</span>
                                <div class="flex items-center gap-2">
                                    <span class="text-[10px] text-gray-400">{{ cat.items.length }}个</span>
                                    <svg class="w-3 h-3 text-gray-400 transition-transform duration-200"
                                        :class="expandedCat === cat.key ? 'rotate-180' : ''"
                                        fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
                                    </svg>
                                </div>
                            </button>
                            <!-- 卡片列表 -->
                            <div v-show="expandedCat === cat.key"
                                class="border-t border-gray-50 px-2 pb-2 pt-1.5">
                                <div class="flex gap-1.5 flex-wrap">
                                    <button v-for="item in cat.items" :key="item.key"
                                        @click="selectCard(flatCards.findIndex(c => c.key === item.key))"
                                        class="flex items-center gap-1 rounded-md px-1.5 py-1 transition-all"
                                        :class="flatCards[cardIndex]?.key === item.key
                                            ? 'bg-pink-50 ring-1 ring-pink-200'
                                            : 'hover:bg-gray-50'">
                                        <div class="w-9 h-6 rounded shrink-0 bg-cover bg-no-repeat"
                                            :style="{
                                                backgroundImage: `url(${spriteUrl})`,
                                                backgroundPosition: `-${flatCards.findIndex(c => c.key === item.key) * THUMB_W}px 0`,
                                                backgroundSize: `${flatCards.length * THUMB_W}px ${THUMB_H}px`
                                            }" />
                                        <span class="text-[11px] text-gray-600 truncate"
                                            :class="flatCards[cardIndex]?.key === item.key ? 'text-pink-600 font-medium' : ''">
                                            {{ item.label }}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            <!-- 底部按钮 -->
            <div class="flex items-center gap-3 px-5 py-3 border-t border-gray-100 shrink-0">
                <button @click="handleClose"
                    class="px-4 py-2.5 text-gray-500 hover:bg-gray-100 rounded-xl text-sm transition-colors">
                    取消
                </button>
                <div class="flex-1"></div>
                <button @click="handleGenerate" :disabled="loading"
                    class="px-6 py-2.5 bg-pink-500 hover:bg-pink-600 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2">
                    <svg v-if="loading" class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {{ loading ? '生成中...' : '立即生成' }}
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
    display: none;
}

.no-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
}

.checkerboard-bg {
    background-color: #e5e7eb;
    background-image:
        linear-gradient(45deg, #d1d5db 25%, transparent 25%),
        linear-gradient(-45deg, #d1d5db 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, #d1d5db 75%),
        linear-gradient(-45deg, transparent 75%, #d1d5db 75%);
    background-size: 16px 16px;
    background-position: 0 0, 0 8px, 8px -8px, -8px 0px;
}
</style>
