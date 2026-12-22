import type { ProjectVisualKind } from "../content";

export function ProjectVisual({ kind }: { kind: ProjectVisualKind }) {
  if (kind === "flow") {
    return (
      <div className="project-visual project-visual-flow" aria-hidden="true">
        <div className="visual-window-bar"><span /><span /><span /><i>WORKFLOW / 01</i></div>
        <div className="mini-workflow">
          <div className="mini-workflow-line" />
          <div className="mini-step"><b>01</b><span>缺陷信息</span><small>输入</small></div>
          <div className="mini-step mini-step-focus"><b>02</b><span>辅助判别</span><small>人机协同</small></div>
          <div className="mini-step"><b>03</b><span>人工复核</span><small>确认</small></div>
          <div className="mini-step"><b>04</b><span>结果归档</span><small>闭环</small></div>
        </div>
        <div className="visual-caption"><span>CASE FLOW</span><span>识别 → 复核 → 归档</span></div>
      </div>
    );
  }

  return (
    <div className="project-visual project-visual-structure" aria-hidden="true">
      <div className="visual-window-bar"><span /><span /><span /><i>INFORMATION / 02</i></div>
      <div className="mini-map">
        <div className="mini-map-rail"><span>导航索引</span><b>设备巡视</b><span>缺陷记录</span><span>任务安排</span></div>
        <div className="mini-map-content">
          <div className="mini-map-title"><span>设备巡视</span><b>今日任务</b></div>
          <div className="mini-map-row"><i /><span>设备状态</span><b>正常</b></div>
          <div className="mini-map-row"><i /><span>待处理缺陷</span><b>待复核</b></div>
          <div className="mini-map-row"><i /><span>巡视记录</span><b>已更新</b></div>
        </div>
      </div>
      <div className="visual-caption"><span>FIELD NOTES</span><span>让信息跟着任务走</span></div>
    </div>
  );
}
