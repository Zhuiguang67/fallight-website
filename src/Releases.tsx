import {
  ArrowLeft,
  Download,
  MessageCircle,
  CookingPot,
  Camera,
} from "lucide-react";

export function Releases() {
  return (
    <div className="releases">
      <a href="#" className="back">
        <ArrowLeft size={17} />
        返回首页
      </a>
      <h1>软件发布中心</h1>
      <article className="release">
        <div className="app-info">
          <img width="84" height="84" alt="" src="/downloads/chilema.png" />
          <div>
            <h2>
              吃了吗 <span>v4.6</span>
            </h2>
            <p>安装后显示为「吃什么」</p>
          </div>
          <div className="download">
            <a href="/downloads/chilema-4.6.apk" download="chilema-4.6.apk">
              <Download size={19} />
              下载安卓 APK
            </a>
            <small>Android 7.0 及以上 · 122 KB</small>
          </div>
        </div>
        <ul className="features">
          <li>
            <MessageCircle />
            饮食问答<p>聊聊食材和日常饮食搭配。</p>
          </li>
          <li>
            <CookingPot />
            食谱灵感<p>根据口味和忌口寻找食谱。</p>
          </li>
          <li>
            <Camera />
            拍照分析<p>用支持图片的模型识别餐盘里的食物。</p>
          </li>
        </ul>
        <h3>使用前请留意</h3>
        <p>
          首次使用请在应用设置中填入自己的模型服务 API
          Key。发送的内容会交给所选服务商处理，可能产生调用费用。请避免上传敏感信息。
        </p>
        <p>AI 给出的营养估算仅供参考，不能替代专业医疗建议。</p>
        <details>
          <summary>安装包校验信息</summary>
          <p>
            包名 <code>com.ninthgroup.nutritionagent</code>
          </p>
          <p>文件大小 124,656 字节</p>
          <p>SHA-256</p>
          <code>
            2e5bc125e45ddb7eb09d2907aa8e40a82ad62a3ffb4f784486746cb1d71d3735
          </code>
        </details>
      </article>
    </div>
  );
}
