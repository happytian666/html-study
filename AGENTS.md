# 学习中心

新增题库放入 site/study/ 下对应的学科目录，四科为外科学总论、循环系统、呼吸系统、泌尿系统。多文件题库使用 学科/题库名/index.html。保留原有题库路径，未放在学科目录的新增单页用 <meta name="subject" content="循环系统"> 指定实际学科。移动文件会影响收藏和最近学习。返回首页的相对链接按目录深度设置。

site/ 内所有文件和 Git 提交历史均公开。只把允许公开的学习成品放入 site/study/。原始文档、压缩包、个人信息、密钥留在仓库外。勿执行 git add .。
单页采用 UTF-8 HTML 和明确的 title，多文件项目用独立目录与 index.html。所有资源使用相对路径，适配窄屏，避免依赖外部网络。每个练习使用独立的本地存储键。
运行 python build.py 生成 dist/，用 python -m http.server 8080 --directory dist --bind 127.0.0.1 预览，检查手机布局、资源和返回导航。不要直接编辑 dist。
用户授权发布时只暂存指定文件，检查差异，推送 main 后检查 GitHub Actions 与 Pages 线上结果。
