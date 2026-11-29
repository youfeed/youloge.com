<template>
    <div class="y-tinymce">
        <textarea id="tinymce-editor"></textarea>
    </div>
</template>
<script setup>
import 'youloge.custom'
const props = defineProps(), emit = defineEmits(['autosave']);
const model = defineModel({
    type: String,
    default: ''
}); 

var editorInstance = null;
const editorSettings = {
    base_url: '/tinymce',
    max_height: 800,
    max_width: 500,
    min_height: 400,
    min_width: 400,
    menubar: false,
    promotion: false,
    branding: false,
    theme: 'silver',
    skin_url: '/tinymce/skins/ui/oxide',
    // paste_webkit_styles: 'all',
    plugins: 'code quickbars preview searchreplace autolink fullscreen image link media codesample table charmap advlist lists wordcount autoresize',
    toolbar: 'code undo redo | forecolor backcolor bold italic underline strikethrough | indent2em alignleft aligncenter alignright alignjustify outdent indent | link bullist numlist image table codesample | formatselect fontselect fontsizeselect',
    images_upload_url: 'https://upload.qiniu.com',
    images_upload_handler: (blobInfo, progress) => new Promise((resolve, reject) => {
        const blob = blobInfo.blob();
        // 上传签名:由后端 material/create 提供 token
        apiFetch('material/create', { type: 'image', size: blob.size }).then(({ token }) => {
            const xhr = new XMLHttpRequest();
            xhr.withCredentials = false;
            xhr.open('POST', 'https://upload.qiniup.com');
            xhr.upload.onprogress = (e) => {
                progress(e.loaded / e.total * 100);
            };
            xhr.onerror = () => {
                reject('Image upload failed due to a XHR Transport error. Code: ' + xhr.status);
            };
            xhr.onload = () => {
                if (xhr.status === 403) {
                    reject({ message: 'HTTP Error: ' + xhr.status, remove: true });
                    return;
                }
                if (xhr.status < 200 || xhr.status >= 300) {
                    reject('HTTP Error: ' + xhr.status);
                    return;
                }
                const json = JSON.parse(xhr.responseText);
                if (!json || typeof json.result?.etag !== 'string') {
                    reject('Invalid JSON: ' + xhr.responseText);
                    return;
                }
                resolve(`https://img.youloge.com/${json.result.etag}!0`);
            };
            const formData = new FormData();
            formData.append('file', blob, blobInfo.filename());
            formData.append('token', token);
            xhr.send(formData);
        }).catch(reject);
    }),
};
// 异步加载编辑器
onMounted(async () => {
    try {
        tinymce.init({
            selector: 'textarea#tinymce-editor',
            ...editorSettings,
            // license_key:'nmvcfr69cp0oorg5l2g7mxybxaysnx83fvgugrt5ss5tcarg',
            license_key: 'gpl',
            promotion: false,
            init_instance_callback: (editor) => {
                console.log('init_instance_callback', editor)
                editor.setContent(model.value || '<p>写点啥...</p>', { format: 'raw' });
            },
            setup: (editor) => {
                editorInstance = editor;
                editor.on('change', () => {
                    model.value = editor.getContent();
                });
                editor.addShortcut('Ctrl+S', '', () => {
                    emit('autosave', editor.getContent())
                    console.log(5)
                });
            }
        });
        // const tinymceModule = await import('tinymce')
        console.log('++++tinymceModule', tinymce)
        // console.log('----tinymceModule',tinymceModule)
    } catch (error) {
        console.log('onMounted.catch', error)
    }
});
onBeforeUnmount(() => {
    editorInstance && editorInstance.destroy();
});
</script>

<style>
#tinymce-editor {
    width: 100%;
    min-height: 500px;
}
</style>