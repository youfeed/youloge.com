import { createRouter, createWebHistory } from 'vue-router'
import { defineAsyncComponent, defineComponent, computed, h } from 'vue'

// 视图懒加载:pages 公共页面 + views 登录后页面统一收集
const pages = import.meta.glob('/src/pages/*.vue')
const views = import.meta.glob('/src/views/*.vue')
const page = (name) => pages[`/src/pages/${name}.vue`]
const view = (name) => views[`/src/views/${name}.vue`]

// 首页:未登录展示公共 Index,已登录展示 Home
const IndexHome = defineComponent({
    setup() {
        const profile = storeProfile()
        const isLogin = computed(() => Boolean(profile.uuid))
        const Index = defineAsyncComponent(page('Index'))
        const Home = defineAsyncComponent(view('Home'))
        return () => h(isLogin.value ? Home : Index)
    },
})

const routes = [
    { path: '/', component: IndexHome },
    { path: '/about', component: page('About'), meta: { title: '关于我们 - Youloge.com' } },
    // 公共列表页:由 pages 承载,搜索作为 query 参数(?q=)由页面内部处理
    { path: '/feed', component: page('Feed') },
    { path: '/note', component: page('Note'), meta: { title: '笔记 - Youloge.com' } },
    { path: '/video', component: page('Video') },
    { path: '/article', component: page('Article') },
    { path: '/drive', component: page('Drive') },
    { path: '/goods', component: page('Goods') },
    // 布局侧栏入口:登录后页面(复用现有视图)
    { path: '/history', component: view('History'), meta: { title: '我的收藏 - Youloge.com' } },
    { path: '/chat', component: view('Chat'), meta: { title: '聊天 - Youloge.com' } },
    { path: '/mine', component: view('Mine'), meta: { title: '个人中心 - Youloge.com' } },
    { path: '/setting', component: view('Setting'), meta: { title: '账户设置 - Youloge.com' } },
    { path: '/apikey', component: view('Apikey'), meta: { title: '开发密钥 - Youloge.com' } },
    { path: '/wallet', component: view('Wallet'), meta: { title: '我的钱包 - Youloge.com' } },
    { path: '/mail', component: view('Mail') },
    { path: '/orders', component: view('Orders'), meta: { title: '我的订单 - Youloge.com' } },
    { path: '/billing', redirect: '/orders' },
    // 公共个人中心:父路由展示资料,子路由展示该用户的内容列表
    {
        path: '/:user', component: view('UserIndex'), children: [
            { path: '', component: view('UserProfile') },
            { path: 'profile', redirect: (to) => `/${to.params.user}` },
            { path: 'article', component: view('UserContent'), meta: { contentType: 'article' } },
            { path: 'feed', component: view('UserContent'), meta: { contentType: 'feed' } },
            { path: 'note', component: view('UserContent'), meta: { contentType: 'note' } },
            { path: 'video', component: view('UserContent'), meta: { contentType: 'video' } },
            { path: 'drive', component: view('UserContent'), meta: { contentType: 'drive' } },
            { path: 'message', component: view('UserMessage') },
        ]
    },
    // 详情页:贴文 / 笔记 / 文章 / 视频
    { path: '/:user/feed/:uuid', component: view('FeedPreview'), meta: { title: '贴文详情 - Youloge.com' } },
    // 图片预览:与详情页共用组件,在详情页上叠加第 N 张图片预览
    { path: '/:user/feed/:uuid/image/:id', component: view('FeedPreview'), meta: { title: '图片预览 - Youloge.com' } },
    { path: '/:user/note/:uuid', component: view('NotePreview'), meta: { title: '笔记详情 - Youloge.com' } },
    { path: '/:user/article/:uuid', component: view('ArticlePreview') },
    { path: '/:user/video/:uuid', component: view('VideoPreview'), meta: { title: '视频详情 - Youloge.com' } },
    { path: '/:user/drive/:uuid', component: view('DrivePreview') },
    { path: '/:user/goods/:uuid', component: view('GoodsPreview') },
    { path: '/:pathMatch(.*)', component: view('NotFound') },
]

const router = createRouter({
    history: createWebHistory(),
    strict: true,
    routes,
    scrollBehavior: () => ({ left: 0, top: 0 }),
})

// 进度条 + 页面标题
router.beforeEach((to) => {
    useProgress.start();
    document.title = to.meta.title ?? 'Youloge.com';
});
router.afterEach(() => useProgress.done());
router.onError((err) => {
    console.error('路由加载异常：', err);
    useProgress.error();
});

export default router
