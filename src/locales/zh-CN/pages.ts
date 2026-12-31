import type { Messages } from "@/lib/i18n";

/** Pages under src/app (home, not-found, /activate, /me, /for-agents, /publish-from-page, /s/[slug],
 *  /s/[slug]/edit, /v/[token]). Keys are the English source strings exactly as written in code. */
export const pages: Messages = {
  "You, your agent & your team.": "你、Agent 和伙伴们",
  "One link to work together.": "一个链接，一起创作。",
  "Publish a page, report or document.": "把网页、报告或文档分享出去。",
  "Review it in context and keep the same link as it changes.": "在原文上讨论，每次更新沿用同一个链接。",
  "How it works": "使用示例",
  "Share a draft": "分享初稿",
  "Review a detail": "原文批注",
  "Publish a revision": "发布修订",
  "Trail club": "山野徒步社",
  "Weekend hikes": "周末去徒步",
  "signups": "人报名",
  "Upload a report or ask your agent to publish it. Choose who can open the link.": "上传报告，或请你的 Agent 发布。选择谁可以打开链接。",
  "A signed-in reviewer selects the count and leaves a comment.": "登录后，有评论权限的同事选中人数，留下批注。",
  "Update the report yourself or ask your agent. The same link now opens the revised version.": "自己修改或请 Agent 更新报告。原链接会打开修订版。",
  "One signup is missing. Should this be 43?": "还漏了一位报名者，应该是 43 吧？",
  "The original stays in version history.": "初稿仍保留在版本历史里。",
  "Common questions": "常见问题",
  "How do I publish a website?": "如何发布网站？",
  "Build your site locally, then upload the output folder or archive. Put index.html at its root to open the homepage first.": "先在本地构建网站，上传生成的目录或压缩包。将 index.html 放在根目录即可直接打开首页。",
  "Who can read my work?": "谁能看到我的作品？",
  "Check sharing settings before sending the link. A private work needs an explicit grant. Reading a work does not grant editing access.": "发送链接前先检查分享设置。私有作品需要单独授权，能阅读作品并不代表可以编辑。",
  "Can I keep a review on one version?": "怎样只评审某一个版本？",
  "Create a fixed version link for that review. Its discussion stays separate when you update the main link.": "为这次评审创建固定版本链接。主链接更新后，该链接仍保留独立的讨论。",
  "Upload a file": "上传文件",
  // Agent-first homepage and shared entry prompt.
  "Manage your agent’s work,": "管理 Agent 的作品，",
  "build a bridge to collaboration.": "让它成为协作的桥梁。",
  "Share pages, reports and documents with one link.": "网页、报告和文档，一个链接就能分享。",
  "Discuss together, then let an agent keep improving it.": "和小伙伴一起讨论，让 Agent 接着完善。",
  "Copy prompt for agent": "复制提示词给 Agent",
  "Or": "或",
  "upload an artifact": "上传作品",
  "Copy, then paste into the agent you already use.": "复制后，粘贴给你正在使用的 Agent",
  "Could not copy automatically. Select the prompt below and copy it manually.": "未能自动复制，请选中下方提示词并手动复制。",
  "Ask your agent to host something, or upload an artifact above.": "让 Agent 帮你托管产物，或从上方上传作品。",

  // /oauth/authorize — the consent page (titles and messages come from lib/oauth)
  "Connect an application": "连接应用",
  "your account": "你的账号",
  "Read: find, open and export your artifacts": "读取：查找、打开和导出你的作品",
  "Identity: identify your account to the connected application": "身份：向已连接的应用提供你的账号标识",
  "Email: share your verified email address with the connected application": "邮箱：向已连接的应用提供你已验证的邮箱地址",
  "Change: publish new artifacts; update, share, roll back and delete existing ones": "修改：发布新作品，更新、分享、回滚和删除已有作品",
  "Allow {app} to use your artifacts?": "允许 {app} 使用你的作品？",
  "{app} ({host}) wants to work with the artifacts of {name} on this server. It gets exactly what is listed below, until you disconnect it from My sites.": "{app}（{host}）请求以 {name} 的身份使用本服务上的作品。它获得的权限仅限下方所列，直到你在「我的站点」里断开。",
  "registered application": "已注册的应用",
  "After you decide you will be sent back to {host}.": "做出选择后，你会被送回 {host}。",
  "That address is on your own computer: continue only if you started this connection yourself.": "这个地址在你自己的电脑上：只有当这次连接是你自己发起的才继续。",
  "That address opens an application on your computer: continue only if you started this connection yourself.": "这个地址会打开你电脑上的一个应用：只有当这次连接是你自己发起的才继续。",
  "Too many requests": "请求太频繁",
  "Too many authorization requests in a short time. Wait a minute, then start again from the application.": "短时间内授权请求太多。等一分钟后，再从应用里重新开始。",
  "This server cannot tell which address it is reached at; set ARTIFACT_PUBLIC_URL.": "本服务无法确定自己的访问地址，请设置 ARTIFACT_PUBLIC_URL。",
  "Only allow connections you started yourself; never approve a request someone else sent you.": "只允许你自己发起的连接；不要批准别人发给你的请求。",
  "Deny": "拒绝",
  "Sign-in is not configured": "未配置登录",
  "Unknown application": "未知的应用",
  "Invalid redirect address": "回跳地址无效",
  "Invalid authorization request": "授权请求无效",
  "Sign in in the browser": "请在浏览器中登录",
  "This server does not know the application that sent you here (its client_id is not registered).": "本服务不认识把你带到这里的应用（它的 client_id 未注册）。",
  "This server has no identity provider, so it cannot authorize applications. Ask the operator to configure OIDC sign-in first.": "本服务没有配置身份提供方，无法授权应用。请先让运维配置 OIDC 登录。",
  // Shared header
  "artifact-site home": "artifact-site 首页",
  "Back to home": "回到首页",
  "Loading…": "加载中…",
  "Sign in": "登录",
  "Sign-in not enabled": "未启用登录",
  "Sign-in required": "需要登录",
  "This deployment has no identity provider yet": "这个部署还没有接入身份",
  "Single file": "单文件",
  "Document": "文档",
  "Folder": "文件夹",

  // Home
  "link": "链接",

  // Not found
  "Site not found — artifact-site": "站点不存在 — artifact-site",
  "Site not found": "站点不存在",
  "The site this link points to does not exist or has been deleted. Check that the link is correct.": "该链接指向的站点不存在或已被删除，请检查链接是否正确。",
  "Back to site": "返回站点",
  "Retry access": "重新尝试",
  "You do not have permission to edit this site. Contact the site owner or the person who sent you the link to request edit access.": "你没有编辑此站点的权限。请联系站点所有者或向你发送链接的人申请编辑权限。",
  "Access denied": "暂无访问权限",
  "Access denied — artifact-site": "暂无访问权限 — artifact-site",
  "You are not signed in. Sign in, then try opening this link again.": "你尚未登录。请先登录，再尝试打开此链接。",
  "Your current account does not have access to this site. Contact the site owner or the person who sent you the link, then retry once access is granted.": "当前账号没有访问此站点的权限。请联系站点所有者或向你发送链接的人，获得授权后重试。",
  "You do not have access to this site. Contact the site owner or the person who sent you the link, then retry once access is granted.": "你没有访问此站点的权限。请联系站点所有者或向你发送链接的人，获得授权后重试。",
  "Current account: {account}": "当前账号：{account}",
  "Sign in and retry": "登录后重试",
  "Version not found": "版本不存在",
  "Version not found — artifact-site": "版本不存在 — artifact-site",
  "The version this link points to does not exist or has been deleted. Try opening the current version of the site.": "该链接指向的版本不存在或已被删除，请尝试打开站点的当前版本。",
  "Open current version": "打开当前版本",
  "Site taken down": "站点已下架",

  // /activate
  "Device authorization": "设备授权",
  "Authorization failed": "授权失败",
  "Network error. Please try again later.": "网络错误，稍后再试。",
  "Without an identity there are no publish tokens.": "没有身份就没有发布令牌。",
  "Sign in to complete device authorization": "登录后完成设备授权",
  "A terminal / agent session is asking to publish as you. Sign in to confirm.": "一个终端 / agent 会话正在请求以你的身份发布。登录后确认。",
  "Allow this session to publish as you?": "允许这个会话以你的身份发布？",
  "A terminal / agent session is requesting a publish token. If you allow it, the sites it publishes belong to {name}; the token is long-lived and can be revoked at any time from your account page.":
    "一个终端 / agent 会话请求获得发布令牌。允许后，它发布的站点直接归到{name}名下，令牌长期有效、可随时在个人中心吊销。",
  "Only click Allow when the code comes from a session you started yourself": "只有当授权码来自你自己发起的会话时才点允许",
  "{rule} — never authorize a code someone else sent you.": "{rule}——别替任何别人发来的码授权。",
  "Authorization code": "授权码",
  "Allow": "允许",
  "Authorized": "已授权",
  "Back to your terminal": "回到你的终端",
  "Authorization is complete; that side will pick up the token and continue within seconds. You can close this page. The token can be revoked at any time from your {accountPage}.":
    "授权已完成，那边几秒内会自动拿到令牌并继续。此页可以关掉了；令牌可在{accountPage}随时吊销。",
  "account page": "个人中心",

  // /me
  "Account views": "个人中心视图",
  "I can edit": "我可以编辑的",
  "Publish tokens": "发布令牌",

  "Failed to load": "加载失败",
  "Previous": "上一页",
  "Next": "下一页",

  // /publish-from-page
  "Publish the page you are looking at — artifact-site": "发布正在看的网页 — artifact-site",
  "Drag a button to your bookmarks bar; after that any page (including local file:// files) can be published as a shareable link in one click.":
    "把一个按钮拖到书签栏，之后任何页面（含本地 file:// 文件）都能一键发布成可分享的链接。",

  // /for-agents
  "Publish skill — for AI / agents": "发布技能 — 给 AI / Agent",
  "Send one address to your AI and it can publish front-end output as a link you can share and edit in place.":
    "把一个地址发给你的 AI，它就能把前端产物发布成可分享、可在线编辑的链接。",

  // /s/[slug]/edit
  "Edit {title} — artifact-site": "编辑 {title} — artifact-site",

  // /v/[token]
  "This link is no longer valid — artifact-site": "链接已失效 — artifact-site",
  "Protected content, visible after signing in · artifact-site": "受保护的内容，登录可见 · artifact-site",
  "Protected content, visible to invited members only · artifact-site": "受保护的内容，仅指定成员可见 · artifact-site",
  "Protected content, passcode required · artifact-site": "受保护的内容，需访问码 · artifact-site",
  "This link is no longer valid": "链接已失效",
  "This share link does not exist, has been revoked, or has expired. Ask the person who shared it for a new link.":
    "这个分享链接不存在、已被撤销，或者已经过期。请向分享给你的人索取新的链接。",
  "Sign in to view": "需要登录后查看",
  "The person who shared this link made it visible after signing in. Sign in with your account to open it.":
    "分享者把这个链接设置为「登录可见」。用你的账号登录后即可打开。",
  "This deployment has no sign-in configured yet. Ask the person who shared it for a different link.":
    "这个部署还没有接入登录，请联系分享者换一个链接。",
  "Your account is not on this link's access list": "你的账号不在此链接的可见范围内",
  "The person who shared this link limited it to invited members. If you need access, ask them to add you.":
    "分享者把这个链接限定给了指定成员。如果你需要访问，请联系分享给你链接的人把你加进去。",
  "Incorrect passcode. Please try again.": "访问码不正确，请再试一次。",
  "Too many attempts. Please try again later.": "尝试次数过多，请稍后再试。",
  "Please enter the passcode.": "请输入访问码。",
  "Enter the passcode": "请输入访问码",
  "The person who shared this link protected it with a passcode. Enter it to view; you will not be asked again for 12 hours.":
    "分享者为这个链接设置了访问码。输入后即可查看，之后 12 小时内不用再输。",
  "Passcode": "访问码",
  "View": "查看",
  "Shared output": "分享的产物",
  "Read-only share": "只读分享",
  "Open in a new tab": "在新标签打开",
};
