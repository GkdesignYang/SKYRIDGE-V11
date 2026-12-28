# 北京空域 · V11.4

[直接载入北京](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing)。初始观景点位于国贸西侧。在飞行任务中可切换到长安街、中轴线、首都机场起飞、着陆和自由飞行。另有 17 个观景起点。

## V11.4 街区和航站楼

点击地名可直接载入对应观景起点，也可从「自由飞行 · 观景起点」切换。

- [西四环世纪城](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=century) 增加住宅楼群、金源时代购物中心及周边道路。
- [双井百环家园](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=baihuan) 调整小区与相邻街区的楼高，增加屋顶机房、立面竖带和挑檐。
- [世贸天阶](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=place) 调整南北商业楼体，加入约 250 × 30 米天幕、支架和顶面桁架。彩色屏幕朝下，飞越时可见钢结构。
- 首都机场 [T2](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=t2) 依据地图轮廓建模。[T3](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=t3) 参照下述卫星底图分别拟合 C、D、E 三段指廊，增加曲面屋盖、登机桥与交通中心。楼高、幕墙、屋面曲率和登机桥位置均为游戏近似，未完整复原机坪、滑行道或建筑内部。

## 地图范围和精度

- 飞行地图约 55.7 × 55.7 公里。以局部等距近似把经纬度换算为游戏米制坐标。向东为 X，向南为 Z。X = 35000 + (经度 − 116.5) × 85000，Z = −16600 + (40.31 − 纬度) × 111100。
- 使用 SRTM 地表高程数据，经低分位滤波、平滑及重采样生成 27.2 米间距的游戏网格。来源约 50 米采样，重采样不会提高原始精度。首都机场西跑道平整为游戏标高 34 米，使用游戏通用跑道模型。
- 城区精细图层的窗口约 15.36 × 15.36 公里，西北角约为 116.31713°E、39.99929°N。按公开数据生成 37,250 条建筑轮廓，另建重点地标。数据存在缺漏，覆盖密度随街区变化。地图年代和卫星图年代不同。
- 建筑轮廓数据没有逐栋高度。中国尊、央视总部、国贸、故宫、天坛、国家大剧院、鸟巢、水立方等地标单独塑形。普通楼高按轮廓面积、街区类型和用途估计，屋顶、门窗、树木及夜景为程序化表现。城外补建中央电视塔、颐和园佛香阁和十七孔桥等。
- 地面图层处理 30,147 条道路、匝道、步道及自行车道记录，另有 84 条水系线、100 组湖面和 2,757 组绿地记录。数据包含跨边界线段。道路纹理采样间距约 3.75 米。主路宽度按道路等级近似，部分窄巷、地下通道及交通设施未建模。
- 以国贸桥、三元桥、建国门桥、复兴门桥、朝阳门桥、东四十条桥、阜成门桥、安定门桥、永定门桥、广渠门桥、玉蜓桥、马甸桥、安慧桥、广安门桥、大望桥和惠新西桥为中心提取主路和匝道。441 段三维道路沿地图线形布置，依据共用节点插值。国贸桥区分辅路、长安街及三环主路。上下穿形式、坡度、净高、匝道及墩位均有简化，不具备工程或导航精度。

## 署名和许可

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[建筑、地物、水系、道路和高程分块](https://github.com/bj-collab/rick-mtb-hike/tree/254e363be1dec0c08512513f3b0735dbfae3f3d2/site/maps) 由 Rick 的户外地图整理。使用其 OSM 数据和 SRTM 高程分块。另使用[北京道路 GeoJSON](https://github.com/yonghuxieyi/beijing-navigation-mvp/blob/9cac8559d691a5240cdf8e746b07980d0fce6666/data/roads.geojson.gz) 补充道路分类与线形。跑道位置参考 [OurAirports](https://ourairports.com/data/) 的 ZBAA 18R/36L 数据。
- OSM 派生数据库依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 随仓库公开，包括 [beijing-core.bin](beijing-core.bin)、[beijing-grid.png](beijing-grid.png)、[beijing-roads.js](beijing-roads.js) 和 [beijing-districts.js](beijing-districts.js) 中的地理数据。二进制使用 gzip 和 BJC1 文件头，字段见 [解码器](taipei-core.js)。平面点单位 0.25 米，偏移基准为 (19456,17920)，高度单位 0.1 米。道路数组保存宽度和逐点 X、Z、相对地面高度。
- Sentinel-2 cloudless 2020 by [EOX IT Services GmbH](https://s2maps.eu/) (contains modified Copernicus Sentinel data 2020)。从上述分块的 s12 图层拼接、裁剪、重采样并调色，对昆明湖水色作了局部修正。[底图](beijing-alps.jpg) 和含影像衍生植被的[地表纹理](beijing-relief.jpg) 按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 分享。限非商业用途，商业使用需替换影像及衍生纹理或取得相应授权。[EOX 许可说明](https://eox.at/2021/03/sentinel-2-cloudless-2020/)。
- 桥梁层次参考[人民日报海外版](https://paper.people.com.cn/rmrbhwb/html/2013-11/19/content_1326721.htm)和[国贸桥介绍](https://www.china-qiao.com/ql01/bjql119.htm)。其余原有游戏素材沿用原许可。
