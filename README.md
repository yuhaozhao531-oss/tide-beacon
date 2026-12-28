# 潮汐灯塔 / Tide Beacon

一道浏览器原生 Canvas 2D 平台跳跃开发题，单关，中等难度。守灯人需要乘两座浮台越过海峡，按顺序点亮信标，再登上灯塔。

![浮台试玩](evidence/crossing.png)

## 直接启动

下载并完整解压。用桌面 Edge 或 Chrome 打开 [参考成品](reference/index.html)。保留同目录的四个 JS 文件。无需构建、服务器、登录或网络。左下角黄衣角色即玩家。用 A/D 或 ←/→ 移动，空格、W 或 ↑ 跳。按 P 暂停，M 切换音效（默认关），R 重来。也可以按住屏幕方向按钮，用另一指点跳跃。看金色箭头找下一座灯，在平台边缘前起跳，到目标中心前松开方向。成功时出现“灯塔已点亮”。

## 题包与验收

|平台验收项|入口与通过条件|
|---|---|
|1 完整开发题|只给答题者 [题面](TASK.md) 和 [starter](starter/index.html) 所在目录。起始场景可独立运行，待写规则集中于 rules.js。参考解在 reference。|
|2 可玩成品|[实测环境及日志](evidence/run.txt)。离线打开后按题面 A–G 操作，三盏都亮且抵达塔前才能[通关](evidence/win.png)。|
|3 验收材料|[Node 回放](tests/replay.mjs)、[浏览器测试](tests/browser.py)、[Agent 试玩和评分](PLAYTEST.md) 均可独立查阅。|
|4 逐条判定|题面与评分表共用 A–G 编号。浏览器脚本覆盖启动、输入、浮台、点灯、落水、通关和重置，逻辑脚本补测 C–F 的越序、锁门、检查点等边界。|
|5 来源与许可|[创作记录、素材清单和授权](ORIGIN.md)。|

## 复测

在解压根目录运行。游戏本身只需浏览器。主测试使用 Node.js 25.9.0 标准库，无需 npm 安装。

```sh
node tests/replay.mjs
node tests/replay.mjs --trace
```

第二条可选，打印首局部分帧。首局移动 303 帧。延迟 0 至 355 帧、每隔 5 帧出发一次，每次记录方向与跳跃，再从头重放。72 局都要零落水点亮三灯并通关，终态一致。每种浮台静置跟随 360 帧。断言失败时退出码非零，按输出定位失败起点或断言行。

附加集成测试使用 Windows 11、Python 3.14.4、Playwright 1.60.0 和已安装的 Edge 159 或 Chrome 158。首次安装测试工具可能需要联网。按已安装浏览器任选一条测试。

```sh
python -m pip install playwright==1.60.0
python tests/browser.py msedge
python tests/browser.py chrome
```

带 --save 会刷新 evidence 下三张截图。成功时每组输出 PASS，退出码 0。浏览器先按真实时间测试跳跃和落地，再由测试端推进动画帧，读取坐标决定按键和触点，不写入游戏状态。触控为浏览器模拟，未做手机实机或独立人员盲测。原始命令、版本与输出见 [run.txt](evidence/run.txt)。
