# 小岛表情工坊

选一张猫图，写一句中文，让小猫用叽里咕噜的声音说出来。台词会逐字出现在气泡里，做好的表情可以导出成有声视频或循环 GIF 动图。

**[打开在线制作页](https://zhangchuancheng.github.io/island-meme-studio/)** · [下载 Windows 版（x64）](https://github.com/zhangchuancheng/island-meme-studio/releases/latest/download/island-meme-studio-windows-x64.msi) · [下载离线网页版](https://github.com/zhangchuancheng/island-meme-studio/releases/latest/download/island-meme-studio-offline.zip)

![小猫在锅里说“生活把我煮成粥”的制作界面](界面设计/制作页实景.png)

## 制作表情

1. 点缩略图换猫，或者打开「小猫图库」，按 8 种图片样式、12 种表情挑选 48 张实拍底图。也可以直接上传自己的图片。
2. 输入中文台词，换行开始下一段对白。选择「普通」或「元气」，点击画面下方的播放键试听。暂停后可以拖动气泡。
3. 点击「导出 GIF 动图」保存 720 × 720 的无声循环表情，气泡位置和台词出现的节奏与预览一致。需要声音时，点击「导出有声视频」生成视频，或用「保存配音」单独导出 WAV。桌面版 Edge 和 Chrome 可导出 MP4，实际格式取决于浏览器提供的编码器。

图片、台词和配音都在本机处理。在线版首次打开并完成缓存后可以离线重开，也可以通过浏览器的安装菜单添加应用图标。下载的单文件 HTML 自带猫图库和声音，保存到本地即可双击使用。

## 本地构建

在仓库根目录运行 `node build.cjs`，即可从本地素材重建图库脚本、离线缓存清单和 `试听版/小岛配音台.html`。直接打开单文件即可制作。在本机测试可安装网页版时，用静态 HTTP 服务器从仓库根目录提供页面。

## 素材与组件

- 中文配音使用 [animalese-js](https://github.com/moeru-ai/animalese-js) 的中文转假名模式和 Nova 声库。组件及其依赖的许可说明随打包脚本保留。
- 视频封装使用 [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) 和 [webm-muxer](https://github.com/Vanilagy/webm-muxer)。
- GIF 动图使用 [gifenc](https://github.com/mattdesl/gifenc) 在本机编码。
- 每张猫图的来源都可以在制作页和[图库来源表](小猫素材/实拍精选/来源.md)中查看。其中 11 张来自 Cat GIF Studio，原项目标注为演示素材，请勿商业分发。[原项目说明](https://github.com/Zhang-le-zun/cat-gif-studio/blob/e461be7a7eca3d62d46b34e91142af1f56b78575/README.md#许可)
- 白色对话气泡取自「可乐只喝可口」的[原视频](https://www.douyin.com/video/7714977322219399113)。应用图标是一只系湖蓝领巾的原创小水豚，由 ImageGen 生成。
