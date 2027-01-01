# SANFAN 本机询盘工作台

本目录属于内部工具区。沿用现有站点与 Formspree 收件方式，无公开路由。只监听本机 127.0.0.1。不要把服务端口转发到外网。多账号权限在这一台电脑的服务内生效，尚无跨电脑共享服务。

## 初次启动

在本目录使用 Node 24.2+ 和 npm。以下命令供新安装使用。已有私有库应始终设置相同的 SANFAN_DESK_HOME，指向专用目录。未指定时默认使用 .local。仅供本机账户读取。

```sh
npm ci --ignore-scripts
export SANFAN_DESK_HOME="$HOME/.sanfan-inquiries"
npm start
```

打开 http://127.0.0.1:43721/team/ 。首次启动时终端显示 admin 登录码一次，保存到密码管理器，绑定手机验证器。其他员工由管理员开通。管理员可以查看员工、日志和加密备份。主管可以分配任务。销售仅看到分给自己的项目。联系方式查看记入日志。Gmail 原邮件入口只给管理员，仍需在 Google 登录对应邮箱。演示地址 /desk/ 使用独立的虚构样例，勿输入真实资料。

## 邮件工作流

- 默认优先展示需要回复和内部办理的项目。结合批量需求、阶梯询价等筛选。项目状态、负责人、跟进日期由销售维护，邮件不替人认定成交或关闭。
- 邮件时间线展示往来摘录。点原邮件回到 Gmail 核对最新记录、实际收件人及附件。表单发件人可能是通知服务，须核对 Reply-To。工作台不会代发，也不存 Gmail 密码或 OAuth 令牌。
- 本机刷新只读取数据库。每次从已授权的 Gmail 只读连接更新时先核实账号，查收件和已发送，保留 Gmail 数字时间戳、消息 ID、原始 display_url。排除自动通知、退信、内部转发和不相关的营销邮件。不同采购事项分开。同一项目跨主题往来须核实身份及产品，避免仅凭邮箱合并。
- 确认收件人是客户后才能把回复标记为我方。针对致谢、付款确认、合同、工程评审、暂停采购等内容单独判断。切勿把报价档次当作成交数量。未匹配到回复只反映本次可见邮件范围。

## 导入接口

在私有目录以外部受信任的只读收集器整理数据。使用 `node import.mjs < 私有批次路径`。以 JSON 输入，示例均为虚构。不要将客户信息放入本仓库或命令行参数。

```json
{"site":"fjsanfan.com","provider":"gmail","projects":[{"key":"gmail:1111111111111111","name":"Demo","email":"buyer@example.invalid","item":"PU","segment":"批量需求","qty":"100件","summary":"品牌定制","messages":[{"id":"1111111111111111","date":1798500000000,"subject":"PU","body":"100 mats","url":"https://mail.google.com/mail/u/?authuser=demo%40example.invalid#all/1111111111111111"}]}]}
```

每项可另传 company、market、locale、form、replies、imported（毫秒）、action、advice。messages 存客户来信，replies 仅需我方回复摘录。全量重导保留历史消息与人工跟进，批次中消息跨项目冲突则整体回滚。

已有项目新增邮件使用单独的 mail 批次。relatedId 取同一项目中已有的邮件 ID。导入器核对买家邮箱和原始链接内的登录账号。staff 为 true 表示我方回复，false 表示客户来信。已导入的邮件不重复入库，迟到的老邮件不会覆盖最新进度。可用 action 和 advice 指定核实后的进度及待办。

```json
{"site":"fjsanfan.com","provider":"gmail","mail":[{"relatedId":"1111111111111111","customer":"buyer@example.invalid","id":"2222222222222222","date":1798510000000,"staff":true,"subject":"Re: PU","body":"Quote sent","url":"https://mail.google.com/mail/u/?authuser=demo%40example.invalid#all/2222222222222222"}]}
```

导入后用 python3 report.py 生成本地分析快照。它不包含客户联系方式和邮件正文，仍属内部资料。工作台会自动刷新本机库。当前未创建定时 Gmail 抓取任务。

## 数据保护和验证

数据库是本机 SQLite 文件，依赖本机账户权限和磁盘保护。备份采用独立密钥加密。请将 recovery.pem 单独离线保管，保留 archive.pub。服务运行期间每日自动备份，管理员也可手动备份，同一五分钟内手动请求复用同一份。恢复脚本需要 Python cryptography。仅恢复到新 SQLite 文件，员工不可登录，需重新配置账号。备份不含登录码、验证器密钥或会话。

```sh
npm test
python3 cloud/recover.py ARCHIVE PRIVATE_KEY NEW_SQLITE_FILE EXPECTED_SHA256_BASE64
node offline.mjs > "$HOME/sanfan-demo.html"
```
