# 台北核心区 · 数据说明

在「飞行任务」选择台北，再选「信义101大楼」「双馆与市府」「车站与新光塔」或「大安森林公园」。建议在支持 DecompressionStream 的现代浏览器启用 WebGL 2。无 WebGL 2 时采用软件绘制近景建筑，略去精细街道、窗口与行道树图层。首次切换台北时额外下载约 3.8 MB。若精细图层下载失败，游戏会提示并显示基础街区。

## 范围与精度

新图层宽 8.192 km、深 4.096 km，约 33.55 km²。以游戏坐标 (25344, 28416) 为西北角，覆盖台北车站、中正纪念堂、忠孝东路、大安、松山南部及信义。区域外仍沿用原有的卫星建成区网格和简化建筑。以公开树点和卫星绿度做局部配准，坐标存在影像与模型偏差。

| 数据 | 用法 |
|---|---|
| 36,567 个建筑轮廓 | 按外墙和中庭多边形生成体块，部分楼栋有多个分段，不能直接当作独立楼栋数。另保留手工地标。 |
| 3,123 个高度标注，15,852 个按层数换算，17,592 个估高 | 统计依据为上游来源标记。部分裙楼按建筑形态调整了估高。高度含估算误差。 |
| 11,641 个相交的街道面、33,303 个树点 | 路面、人行道、分隔带等栅格化至 2 米。树冠为通用贴图。 |
| 约 30 米地形网格 | 城区使用去除楼顶影响的地面估计，重采样到游戏 27.2 米格网。边界和水岸渐变衔接。为配合原有水面，低地部分抬高。 |

地标为简化造型。窗格、色彩、屋顶设施和光照均由程序生成。不同图层的采集年代并不一致，不能用于测绘或核定实际建筑高度。

## 来源与许可

数据选自 [hanku652/taipei-city-3d 的城市数据快照](https://github.com/hanku652/taipei-city-3d/tree/f3a2af77c9ed64566c1f6b1cff2c6d4f740396e6/web/data)，经裁剪、重投影配准、地标去重、三角剖分和量化。原始坐标为 TWD97 / TM2 121，局部原点 (306500, 2774500)。东、北偏移为 u、v 米时，游戏坐标约为 x = 31395 + 0.9985u + 0.00426v，z = 26488 + 0.00426u − 0.9985v。

- 地图及建筑 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、[Overture Maps Foundation](https://docs.overturemaps.org/guides/buildings/)（2026-12-16.0，含[影像识别来源](https://doi.org/10.5281/zenodo.8174931)）。
- 臺北市政府提供[建照](https://data.gov.tw/dataset/151936)、[道路](https://data.gov.tw/dataset/169645)、[人行道](https://data.gov.tw/dataset/134905)、[行道树和公园树木](https://data.gov.tw/dataset/128274)，依[政府資料開放授權條款第 1 版](https://data.gov.tw/license)使用。
- 地形来自 [Terrain Tiles 及其原始贡献者](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。
- 本次派生数据库 [taipei-core.bin](taipei-core.bin) 和 [taipei-grid.png](taipei-grid.png) 按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 公开。保留署名和相同方式共享要求。此说明限于该数据集，不改变原游戏代码和美术资产的许可。

## 读取派生数据

解码实现见 [taipei-core.js](taipei-core.js)。二进制为 gzip 压缩的小端序。文件头为 TPE1、轮廓数和顶点数（各 uint32）。每条记录依次是点数与环数（uint8）、索引数与分米高度（uint16）、标志字节、墙面和屋面 RGB、各环点数、XY 点对（uint16，减 2000 后除以 7 得到相对西北角的米数）以及屋面三角形索引（uint8）。标志字节低四位为类型，第 4–5 位为来源（0 估计、1 标注、2 或 3 层数），最高位表示有附加屋顶体块。体块由六个 uint16 表示。后接 328 × 176 个 uint16 高程和每点五字节的树木数据。PNG 的 R、G、B 分别编码道路类别、树冠覆盖与近似遮阴高度。
