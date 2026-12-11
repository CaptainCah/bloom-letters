# 见字开花 · Bloom Letters

写一句话，选一枝蓝晒花，把链接寄给想念的人。[打开花笺](https://captaincah.github.io/bloom-letters/)

收信人点「拆开花笺」就能看见花和留言，也可以把它们存成一张 PNG。手机上可以长按图片保存。

## 花是怎么来的

每枝花都由浏览器现场绘制。花茎的弯曲、花瓣的叠印和蓝纸上的纹理来自同一颗数字种子。分享链接带着这颗种子、寄语和落款，打开同一封信便会看到同一束花。

信的内容放在网址的片段（`#` 后面），浏览器向静态服务器请求页面时会略去这部分。拿到完整链接的人均可读信。网站无需账号、数据库或外部字体。

## 创作参考

- [Algorithmic Art](https://github.com/anthropics/skills/tree/main/skills/algorithmic-art) 给了这件作品一个起点：随机的花也可以再次相见。
- [Canvas Design](https://github.com/anthropics/skills/tree/main/skills/canvas-design) 启发了花影、纸边和题字在同一张画面里的比例。
- [Impeccable](https://github.com/pbakaus/impeccable) 用于调整花笺的字级、阅读顺序和拆信动作。

花形、印相纹理和排版均为这个项目原创。把源码放进静态目录即可运行，也可以在本地直接打开 `index.html`。
