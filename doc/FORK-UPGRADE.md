# Fork 升级说明：v3.5.7 → v3.6.22

- 上游固定提交：`ad2ecc0339adb563b78f03ec4b85c2e3c9c79585`。
- 原 Fork：`8fc3c3e0cba464e10e11fee0764792d5e15b19d3`。
- 上游重写了历史；旧版 `5f691ef` 与新版历史中的 `20817ad` 具有同一 tree `56a797cbaffb58e2ab11e1f80319ba60ba605953`。以新版为基础移植净变更。
- 保留自定义登录模板、上传/替换/删除、登录页仓库链接和原 `mail-worker/wrangler.cloud.toml`。新版的普通附件访问鉴权保持不变；自定义背景使用专用只读接口，仅返回当前配置的图片，不接受任意对象 key。新版语言包由系统管理，新增文案进入简体中文源词条，其余语言按新版流程生成/刷新。

## 部署前检查（本次 PR 不执行部署）

1. 确认 Cloudflare Workers Builds 的生产分支、预览分支、Build command、Deploy command；生产配置不得用于预览或测试。保留原 `mail-worker/wrangler.cloud.toml` 的存储绑定及实际生产域名 `mail.jxzhao.eu.cc`；新版新增的根 `wrangler.toml`/`mail-worker/wrangler.toml` 是上游通用样例，不能直接替代现有生产绑定。修复后的 `npm test` 只运行本地测试；`npm run deploy:test` 才是显式测试环境部署。
2. 备份生产 Worker 版本、D1（含结构与数据）、KV（含设置和会话）、R2（附件和登录背景）；保存环境变量和 Secrets，不提交仓库。
3. 在隔离的临时 Worker、独立 D1/KV/R2 上，从备份副本验证迁移。禁用真实收信路由、外部发件、通知以及自动清理。新版初始化需单独的强随机 `init_secret`，不能沿用 `jwt_secret`；保留旧 JWT Secret 以及存储绑定。不要在共享环境记录或传输初始化密钥。
4. 验证现有账号、历史邮件及附件、登录与注册、背景上传/替换/删除、无 R2 自定义域名时加载背景、邮件收发、模板切换和移动端。上游 2FA 仅在准备好稳定的 `two_factor_key` 并备份后启用。
5. 用户确认后才合并 PR；随后单独确认生产部署与数据库迁移。检查迁移脚本和上线窗口，发生问题时根据备份制定回滚策略（仅回滚 Worker 不能撤销数据库变化）。

## 本地验证命令

- `cd mail-view && npx --yes pnpm@11.25.0 install --frozen-lockfile && npx --yes pnpm@11.25.0 run build`
- `cd mail-worker && npm ci && npm test`

上述构建和测试命令不会部署 Worker。

## Cloudflare Workers Builds 修复

- 根目录：`/mail-worker`。
- 构建命令：`npx --yes pnpm@11.25.0 --prefix ../mail-view install --frozen-lockfile && npx --yes pnpm@11.25.0 --prefix ../mail-view run build`。固定 pnpm 版本，避免环境预设缺失及安装脚本交互。
- 部署命令：`npx wrangler deploy --config wrangler.cloud.toml`。不要改成上游通用样例配置。
- 前后端依赖及锁文件更新；审核生产/开发依赖，并运行本地测试、打包 dry-run。

