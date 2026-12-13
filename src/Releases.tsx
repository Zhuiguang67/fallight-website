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
              吃了吗 <span>v4.8</span>
            </h2>
            <p>AI 私人营养师 · 安卓版</p>
          </div>
          <div className="download">
            <a href="/downloads/chilema-4.8.apk" download="chilema-4.8.apk">
              <Download size={19} />
              下载安卓 APK
            </a>
            <small>Android 7.0 及以上 · 202 KB</small>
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
        <p className="upgrade">
          v4.8 统一了应用名称。本站 v4.7 用户可直接升级。v4.6 及更早版本签名不同，请先备份资料和对话，确认备份可用后再卸载旧版。卸载会清除本地数据。
        </p>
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
          <p>文件大小 206,576 字节</p>
          <p>SHA-256</p>
          <code>
            03c12151249b9caadc8546f507df6a8322311ca6d6417b63047add7376e92d7d
          </code>
        </details>
      </article>
    </div>
  );
}
