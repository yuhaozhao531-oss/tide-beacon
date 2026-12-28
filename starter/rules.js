"use strict";
// 每帧收到水平输入 -1 / 0 / +1 和一次跳跃按下事件。保留此接口与 level.js。
function tick(s, d, j) {
  s.t += step;
  if (d) s.face = d;

  // TODO B. 方向加减速、屏幕边界、单跳和重力。
  // TODO C. 用 pads(t) 处理浮台携带与单向落地，注意平台自身也在移动。
  // launchReady(t, i) 只给出建议时机，窗口外的跳跃也应受正常物理规则约束。
  // TODO D. 仅在目标灯下方站稳时计入一次进度。
  // TODO E. 脚底触及 water(t) 后回到最后的安全点，清空速度并保留灯数。
  // TODO F. 检查信标数量和塔门位置，通关后冻结本局直到重置。
}
