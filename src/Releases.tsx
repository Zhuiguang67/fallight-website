import {
  ArrowLeft,
  Download,
  MessageCircle,
  CookingPot,
  Camera,
  Globe,
} from "lucide-react";

export function Releases() {
  return (
    <div className="releases">
      <a href="#releases" className="back">
        <ArrowLeft size={17} />
        返回软件发布中心
      </a>
      <h1>吃了吗</h1>
      <article className="release">
        <div className="app-info">
          <img width="84" height="84" alt="" src="/downloads/chilema.png" />
          <div>
            <h2>
              AI 饮食助手 <span>v5.0</span>
            </h2>
            <p>安卓版与网页版</p>
          </div>
          <div className="download">
            <a href="/chilema/">
              <Globe size={19} />
              打开网页版
            </a>
            <a
              className="apk"
              href="/downloads/chilema-5.0.apk"
              download="chilema-5.0.apk"
            >
              <Download size={19} />
              下载安卓 APK
            </a>
            <small>Android 7.0 及以上 · 206 KB</small>
          </div>
        </div>
        <ul className="features">
          <li>
            <MessageCircle />
            饮食问答<p>自动模式优先使用免费云端，无需填写 API Key。</p>
          </li>
          <li>
            <CookingPot />
            本地菜谱<p>云端不可用时自动切换，也可以手动选择仅本地模式。</p>
          </li>
          <li>
            <Camera />
            拍照分析<p>联网后可识别餐盘里的食物。本地菜谱模式不支持识图。</p>
          </li>
        </ul>
        <h3>使用前请留意</h3>
        <p className="upgrade">
          本站安卓 v4.7、v4.8
          可直接升级。已配置个人密钥的用户会保留自选模式，可点应用底部的服务名称切回自动模式。v4.6
          及更早版本签名不同，请先备份资料和对话再卸载旧版。
        </p>
        <p>
          网页版历史记录保存在当前浏览器。自动模式使用共享免费额度，最近最多 5
          条消息、饮食偏好和本次照片会交给 Cloudflare
          处理。自选模型还会收到已填的健康资料，可能按服务商费率收费。
        </p>
        <p>AI 给出的营养估算仅供参考，不能替代专业医疗建议。</p>
        <details>
          <summary>安装包校验信息</summary>
          <p>
            包名 <code>com.ninthgroup.nutritionagent</code>
          </p>
          <p>文件大小 210,807 字节</p>
          <p>SHA-256</p>
          <code>
            d33a0f1282d541b6e4e7e4ecce38c865cd2394f218b1255406f7438868bf5598
          </code>
        </details>
      </article>
    </div>
  );
}
