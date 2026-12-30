# 北京空域 · V11.7

[直接载入北京](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing)。初始观景点位于国贸西侧。在飞行任务中可切换到长安街、中轴线、首都机场起飞、着陆和自由飞行。另有 22 个观景起点。

## V11.7 北京航拍地标与光影

[午门与内金水河](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=wumen) · [圜丘与回音壁](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=altar) · [德胜门箭楼](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=desheng) · [工体远眺国贸](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=gongti)

- 故宫三大殿的台基、阶梯、重檐、彩画与金水桥进一步细化，老城宫殿屋顶增加起翘和檐下阴影。
- 天坛补充祈年殿三层蓝瓦圆顶、丹陛桥、皇穹宇、回音壁与圜丘坛。调整树木分布，留出庭院和球场。
- 更新德胜门箭楼、中国尊的外轮廓与竖向肋条，加入工人体育场及体育馆。工体采用参考照片中的改造前露天看台。
- 北京 WebGL 2 近景采用 2048 × 2048 方向光深度贴图，随视点和日照更新。玻璃、瓦面和石材分别着色。软件渲染仍使用简化效果。

楼体以已有北京地图数据为基础，局部构件尺寸与色彩根据航拍图估算，未作测绘校准。

### 模型规模与验证范围

北京城市场景包含 4,024,080 个非索引顶点。单份顶点缓冲从约 163 MB 增至 193 MB，另需近景阴影贴图。国贸及相邻街区的 1,030 处屋顶按轮廓生成机房与冷却设备，仅表示体量。工体和德胜门周边补植树带，渲染时按路面、水域与楼体掩膜剔除。

离屏 OpenGL ES 验证覆盖城区模型与着色器。按起始高度和航向检查了 22 条起点前方 3.6 公里的净空。测试不包含各型号手机或桌面浏览器的实机帧率。

## V11.6 街区细节

[银河 SOHO](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=galaxy) 增加四组曲面体量、环形玻璃采光顶、层间挑檐及架空连廊。造型参考 [ZHA 项目说明](https://www.zha.com/projects/architecture/galaxy-soho?disclaimer=true)，具体楼层及尺寸为游戏近似。

在原有轮廓上为 5,357 个老城低层四边形楼体添加灰色坡屋顶，为 3,675 个较高楼体添加女儿墙与压顶。WebGL 立面依据单面墙长和估计层数排列窗格、窗台和分隔带。细节为程序生成，未新增实测高度。兼容模式保留几何变化，材质采用较简化的着色。

## V11.5 四环内建筑

[国贸](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=cbd) · [故宫](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=axis) · [天坛](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=temple) · [奥林匹克公园](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=olympic) · [国家大剧院](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=opera) · [东三环夜景](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=night)

- 核心建筑文件现含 45,989 个轮廓，其中 37,049 个在原窗口内，另有 8,940 个向四环沿线扩展，主要分布在西部和南部。四环边界由主路几何近似，原有四环外景物保留。建筑记录数不等同于现实楼栋数。
- 剔除无效轮廓、明显重复的嵌套体块和部分与地标冲突的楼体。普通建筑依据进深、长宽比、区域和相邻同类楼栋估算层数，沿楼栋长边布置屋顶构件。地标所在街区部分塔楼与裙房分开建模。未进行逐栋实测，不能用于规划或测绘。
- [中国尊](https://www.kpf.com/project/citic-tower-china-zun) 按 78、54、69 米的底部、腰部和顶部宽度控制外形。另参照 [OMA 央视总部](https://www.oma.com/projects/cctv-headquarters)、[电视文化中心](https://www.oma.com/projects/cctv-television-cultural-centre)、[国贸三期](https://www.som.com/news/som-celebrates-grand-opening-of-china-world-trade-tower/) 和 [水立方](https://www.arup.com/en-us/projects/national-aquatics-center-water-cube/) 设计资料。屋面曲线、幕墙、构架、院落及周边附楼为游戏简化模型。
- 更新游戏时请同步部署解码器与北京地图包。其他城市沿用原格式。

## V11.4 街区和航站楼

点击地名可直接载入对应观景起点，也可从「自由飞行 · 观景起点」切换。

- [西四环世纪城](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=century) 增加住宅楼群、金源时代购物中心及周边道路。
- [双井百环家园](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=baihuan) 调整小区与相邻街区的楼高，增加屋顶机房、立面竖带和挑檐。
- [世贸天阶](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=place) 调整南北商业楼体，加入约 250 × 30 米天幕、支架和顶面桁架。彩色屏幕朝下，飞越时可见钢结构。
- 首都机场 [T2](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=t2) 依据地图轮廓建模。[T3](https://gkdesignyang.github.io/SKYRIDGE-V11/?city=beijing&spot=t3) 参照下述卫星底图分别拟合 C、D、E 三段指廊，增加曲面屋盖、登机桥与交通中心。楼高、幕墙、屋面曲率和登机桥位置均为游戏近似，未完整复原机坪、滑行道或建筑内部。

## 地图范围和精度

- 飞行地图约 55.7 × 55.7 公里。以局部等距近似把经纬度换算为游戏米制坐标。向东为 X，向南为 Z。X = 35000 + (经度 − 116.5) × 85000，Z = −16600 + (40.31 − 纬度) × 111100。
- 使用 SRTM 地表高程数据，经低分位滤波、平滑及重采样生成 27.2 米间距的游戏网格。来源约 50 米采样，重采样不会提高原始精度。首都机场西跑道平整为游戏标高 34 米，使用游戏通用跑道模型。
- 城区道路及地表纹理的窗口约 15.36 × 15.36 公里，西北角约为 116.31713°E、39.99929°N。建筑覆盖向窗口外延伸。数据存在缺漏，覆盖密度随街区变化。地图年代和卫星图年代不同。
- 建筑轮廓数据没有逐栋高度。中国尊、央视总部、国贸、故宫、天坛、国家大剧院、鸟巢、水立方等地标单独塑形。普通楼高按轮廓面积、街区类型和用途估计，屋顶、门窗、树木及夜景为程序化表现。城外补建中央电视塔、颐和园佛香阁和十七孔桥等。
- 地面图层处理 30,147 条道路、匝道、步道及自行车道记录，另有 84 条水系线、100 组湖面和 2,757 组绿地记录。数据包含跨边界线段。道路纹理采样间距约 3.75 米。主路宽度按道路等级近似，部分窄巷、地下通道及交通设施未建模。
- 以国贸桥、三元桥、建国门桥、复兴门桥、朝阳门桥、东四十条桥、阜成门桥、安定门桥、永定门桥、广渠门桥、玉蜓桥、马甸桥、安慧桥、广安门桥、大望桥和惠新西桥为中心提取主路和匝道。441 段三维道路沿地图线形布置，依据共用节点插值。国贸桥区分辅路、长安街及三环主路。上下穿形式、坡度、净高、匝道及墩位均有简化，不具备工程或导航精度。

## 署名和许可

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[建筑、地物、水系、道路和高程分块](https://github.com/bj-collab/rick-mtb-hike/tree/254e363be1dec0c08512513f3b0735dbfae3f3d2/site/maps) 由 Rick 的户外地图整理。使用其 OSM 数据和 SRTM 高程分块。另使用[北京道路 GeoJSON](https://github.com/yonghuxieyi/beijing-navigation-mvp/blob/9cac8559d691a5240cdf8e746b07980d0fce6666/data/roads.geojson.gz) 补充道路分类与线形。跑道位置参考 [OurAirports](https://ourairports.com/data/) 的 ZBAA 18R/36L 数据。
- OSM 派生数据库依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 随仓库公开，包括 [beijing-core.bin](beijing-core.bin)、[beijing-grid.png](beijing-grid.png)、[beijing-roads.js](beijing-roads.js) 和 [beijing-districts.js](beijing-districts.js) 中的地理数据。二进制使用 gzip 和 BJC2 文件头，字段见 [解码器](taipei-core.js)。平面点单位 0.5 米，偏移基准为 (19456,17920)，建筑坐标解码时先减去 10000，树木坐标无需减偏置，高度单位 0.1 米。道路数组保存宽度和逐点 X、Z、相对地面高度。
- Sentinel-2 cloudless 2020 by [EOX IT Services GmbH](https://s2maps.eu/) (contains modified Copernicus Sentinel data 2020)。从上述分块的 s12 图层拼接、裁剪、重采样并调色，对昆明湖水色作了局部修正。[底图](beijing-alps.jpg) 和含影像衍生植被的[地表纹理](beijing-relief.jpg) 按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 分享。限非商业用途，商业使用需替换影像及衍生纹理或取得相应授权。[EOX 许可说明](https://eox.at/2021/03/sentinel-2-cloudless-2020/)。
- 桥梁层次参考[人民日报海外版](https://paper.people.com.cn/rmrbhwb/html/2013-11/19/content_1326721.htm)和[国贸桥介绍](https://www.china-qiao.com/ql01/bjql119.htm)。其余原有游戏素材沿用原许可。
