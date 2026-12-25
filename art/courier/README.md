# 橘猫信使 · 角色源文件

在仓库根目录执行 `blender -b -t 2 --python-exit-code 1 -P art/courier/sculpt.py`，用 Blender 4.3.2 和随附的 NumPy 生成 `game/src/courier-mesh.js`。游戏只读取已烘焙的三角网格。玩家不需要 Blender、Python 或联网。

- `sculpt.py` 在 Y 向上、Z 向前的坐标中定义连续隐式曲面。耳廓、耳窝、眼窝、双侧口鼻和脸颊属于同一头部表面。腹部、臀、双腿和脚趾共享一个躯干表面。手臂与拇指共用一个表面，左右镜像。
- 提取网格时，在与曲面相交的体素内求边交点的中心，再沿变号边连成四边形。在 Blender 中平滑、对称减面、三角化，顶点以万分之一游戏单位量化，随后是三角形索引。二进制为小端 16 位整数，Base64 封装。
- `game/src/character.js` 为正反面绘制毛色和额纹，在投影接缝处沿用原有法线。腿脚用骨骼蒙皮，围巾、邮包和灯体用截面放样，尾巴沿动态中心线逐环更新。手腕反向旋转补偿让灯笼自然下垂。
- `CHROME=/path/to/chromium python checks/portrait.py game/index.html /tmp/look` 用 Playwright 离线渲染固定对照机位。动作和机位是检查用摆拍。实际操作与通关另见 `checks/sprint.py`、`checks/walk.py`。
