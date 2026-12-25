# 风笺小驿

《灯落谷》原创邮驿民居。木格花窗旁挂两盏橙灯，拱门上有一封盖了朱印的信。院墙宽 7 米，进深 6 米。弧形瓦面、上扬檐口、脊饰和梁柱均为实体几何。

## 模型与烘焙

- `windletter.sculta` 是完整的 Sculta Pipe 模型源文件，Z 轴朝上，正门朝 −Y。
- `windletter.glb` 是 Sculta 0.5.1 严格模式的场景导出，Y 轴朝上，正门朝 +Z。162 个独立实体分别通过闭合网格检查。建筑是装配体，部件接合处允许相交。
- `bake.py` 用 Python 标准库将该版本 GLB 的缩放与位移烘焙到顶点，以毫米为单位保存索引网格，合并为墙体及装饰、瓦面、窗纸、挂灯四批。每屋 4,762 个三角面，实例之间共享静态网格。
- `game/src/cottage.js` 是离线运行所需的烘焙产物。窗纸和屋瓦由游戏传入材质。

## 复现

在仓库根目录用 Node.js 18 或更新版本及 Python 3 执行。以下命令将构建工具装进独立临时目录，游戏运行无需安装。

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" --ignore-scripts --no-audit --no-fund --save-exact --registry=https://registry.npmjs.org/ sculta-3d@0.5.1
"$tools/node_modules/.bin/sculta" eval --strict --scene --out art/sculta/windletter.glb --render "$tools/windletter.png" --view iso --size 800 art/sculta/windletter.sculta
python3 art/sculta/bake.py
```

[Sculta 上游](https://github.com/wrong-nebula/sculta) 和 [npm 包](https://www.npmjs.com/package/sculta-3d/v/0.5.1) 标注的工具许可证为 GPL-3.0-or-later。本项目仅用 CLI 建模导出，不随游戏分发引擎、WASM 或第三方示例模型。
