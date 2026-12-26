# SKYRIDGE 云脊 V11 写实重制与战斗特效版

包含七款高精度机型、3D 座舱内构、WebGL 2 HDR PBR 渲染、体积云、实时爆炸光影与全部战斗任务。纯静态 HTML、JavaScript、WebAssembly 与离线资源打包，无需构建、安装依赖或配置 API，解压上传至 GitHub Pages 后即可在 **Windows、macOS、Linux、iOS、Android** 各平台浏览器直接游玩。

## V11 写实重制与战斗特效升级

- **三空域实时切换（新西兰 · 米尔福德峡湾 / 日本 · 东京湾 / 中国 · 上海）**：基于真实 AWS Terrain Tiles 高程与 Esri World Imagery 卫星影像，按 1:1 比例还原三处 `55.7 × 55.7 km` 空域（米尔福德峡湾机场、羽田机场 34R/16L、浦东机场 16L/34R），支持在选机界面、任务面板、战斗面板与设置面板热切换；各地区内置 5 个飞行任务、6 处观景起点与独立海陆空联合作战空域。
- **武器直射与发射可靠性加固（`battle.js`、`main.js`、`combat-view.js`）**：加快锁定并放宽手动瞄准锥角，新增无锁定直射（Free-Fire / Dumbfire）兜底，确保 `Space` / `J` / `Enter` / 点击或按住「开火」按钮在任何姿态与模式下均能立即发射全部 7 款机型武器。
- **WebGL 2 HDR PBR 渲染管线（`gpu.js`）**：2048×2048 硬件 PCF 软自阴影、Cook-Torrance GGX 机身金属/清漆/喷口钛合金热变蓝、透明菲涅尔座舱盖、20 步光线步进 3D 体积云与地面动态云影、Rayleigh/Mie 大气散射与峡湾谷雾、三平面微法线地形与写实反射水体、`MSAA RGBA16F` + Dual-Filter Bloom + 丁达尔光束 + CAS 锐化 + ACES Filmic 色调映射，以及 16× 各向异性过滤。
- **七款高精度战机与 3D 座舱内构（`model.js`、`fleet.js`、`flanker.js`、`units.js`）**：网格升级至 `72,860 / 73,076` 三角面，补全 F-16V Sniper XR、AH-64E 长弓雷达与 TADS/PNVS、F-35A 蓝宝石 EOTS、AC-130J MX-20 与六叶弯刀桨、Su-27P/J-11B OLS-27 IRST、3D 飞行员/HUD、敌方单位、翼下武器挂架与米尔福德机场。
- **武器发射与多阶段爆炸（`fx.js`、`battle.js`、`world.js`、`audio.js`）**：新增 4 盏实时 3D 动态点光源照亮机身/山体/水面、6 节脉动马赫环加力尾焰、翼尖凝结涡流、跨音速音爆云锥、真实 3D 物理镁光干扰弹（含 AC-130J「天使之翼」双扇面）、炮口焰/导轨点火/金色抛壳、Wilson 凝结激波穹顶、地面焦黑弹坑与空中燃火残骸解体。
- **植被/岩石图集与新封面（`plants.webp`、`cover.webp`）**：结合 CC0 摄影测量纹理重构 3D 光照植被与花岗岩巨石，并使用新版 WebGL 2 实机画面更新封面。

## 全平台本地启动

- **Windows**：完整解压后，双击 `Start-SKYRIDGE.bat`。
- **macOS**：完整解压后，双击 `Start-SKYRIDGE.command`（若系统提示未授权，终端执行 `chmod +x Start-SKYRIDGE.command`）。
- **Linux**：在解压目录运行 `./start-skyridge.sh` 或 `python3 start-local.py`。
- 试玩期间请保持终端窗口开启，启动器已内置 `.js` / `.wasm` / `.webp` 标准 MIME 类型。

## 上传到 GitHub Pages（全平台在线即玩）

1. 解压 ZIP，把解压目录内的**全部文件**上传到 GitHub 仓库的 `main` 分支根目录。确认 `index.html`、`engine.wasm` 与 `.nojekyll` 位于同一级。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 选择 **Deploy from a branch**，指定 **main / (root)** 并保存。
3. 部署完成后访问 **Visit site** 生成的 HTTPS 网址，Windows / macOS / Linux / 手机 / 平板浏览器打开即玩。

[GitHub Pages 官方配置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-a-github-pages-site)

---

## V10.1 武器交互修复（历史记录）

- 修正游戏目标方向与飞行坐标的符号不一致。
- 延长单次开火请求等待时间，显示锁定或不可开火原因。
- 战斗结束后重新开始保留战斗任务。
- Node.js 隔离逻辑测试覆盖七机型 29 个武器槽及歼-11B 四个武器槽的手动模式；未验证浏览器实际渲染。

## V10.0 山林与水岸

点击机库的任务名称，在「自由飞行 · 观景起点」里选择「林梢掠影」或「峭壁回湾」。前者从河道侧边的树冠上方起飞，后者沿山壁看峡湾和小岛。建议先用 AH-64 放慢速度，按 C 切到抬头显示，按 V 定格看细节。切换飘雪可观察积雪覆盖枝叶，换成黄昏可观察崖壁受光。

- 新增两处观景起点，保留河谷低飞、镜湖巡游、海岸落日和雪岭航拍。所有起点均支持七款飞机。
- 用按海拔、坡度和林间空隙分布的针阔混交林替换均匀散布的树木。新增林下遮光、枝叶摆动、雨后暗色和树冠积雪。野花、草丛、灌木和碎石采用分层分布。
- 岩面按日光方向表现裂隙、侧光和明暗变化，山脊的积雪随坡度变化。水面按离岸距离区分浅滩和深水，增加不规则湿岸与碎浪。
- 本版沿用原高程地形。植被采用程序生成的透明贴片，倒影和水流为实时近似。地形与树木均未逐点实测，树木不参与碰撞。
- 覆盖旧版本时请一起更新所有文件，尤其是 engine.wasm、world.js、gpu.js、flight.js、stone.jpg 和 plants.webp。浏览器若仍显示旧版，请强制刷新。

## V9.0 七机型与炮位检查

在机库选择飞机，点「查看炮位」切到近景。拖动可转动视角，继续选机可以对比炮位。点「返回全机」恢复。横向窄屏可以滑动机型栏，电脑可以使用左右方向键。

进入战斗任务后按 R 换到机炮，按住空格或 J 射击。按 V 定格，再拖动画面检查炮口和曳光。未锁定时依照屏幕提示选择兼容目标。座舱里看不到位于座椅后方或机腹下的炮口时，可按 C 换到外部视角。

### 机炮位置与公开参考

左右按飞行员面向机头时的方向区分。资料用于确认机炮所在一侧和机体部位。游戏坐标按自制模型外形校准，不能直接换算为实机安装尺寸。

| 玩家机型 | 模型上的炮位 | 参考资料 |
|---|---|---|
| F-16V | 左翼根前方边条 | [NASA 的 F-16 图解](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4224.pdf#page=134) |
| AH-64 | 前机腹两主轮之间的活动炮塔 | [美国陆军 ODIN](https://odin.t2com.army.mil/WEG/Asset/e80a2fee7fe3facbee0852b6453750a6) |
| F-35A | 左进气道上方 | [Aircraft Recognition Guide](https://www.aircraftrecognitionguide.com/lockheed-martin-f-35) |
| AC-130J | 左舷前段 30 mm，后段 105 mm | [机体图](https://www.oversight.gov/sites/default/files/documents/reports/2021-02/DODIG-2021-051.pdf#page=19) · [机身左侧照片](https://www.twz.com/ac-130j-ghostriders-could-lose-their-big-105mm-guns) |
| IDF 经国号 | 机身右侧，模型在进气口上缘 | [F-CK-1 机型资料](https://thaimilitaryandasianregion.wordpress.com/2015/10/20/aidc-f-ck-1-ching-kuo-taiwan-fighter-plane/) |
| 苏-27 | 右翼根前缘边条 | [侧卫系列外形识别](https://mil.sina.cn/sd/2018-03-19/detail-ifyskeua9989740.d.html) · [Su-27 机型说明](https://online.simmarket.com/afsdesign/Su-27_English.pdf#page=2) |
| 歼-11B | 右翼根前缘边条 | [侧卫系列外形识别](https://mil.sina.cn/sd/2018-03-19/detail-ifyskeua9989740.d.html) · [机炮装机位置汇总](https://en.wikipedia.org/wiki/Gryazev-Shipunov_GSh-30-1) |

- 苏-27 配蓝灰迷彩、白色机鼻和以圆表为主的仪表板。歼-11 采用歼-11B 外形，配灰色涂装、深色机鼻、三屏仪表板。两款均可用于飞行、战斗及摄影，采用不同的游戏操控和动力参数。
- 所有机型增加漆面抛光差异、紧固件边缘磨损、检修痕迹和随视角变化的高光。喷口周边金属有热变色。座舱仪表、挂载、弹道、射界、性能和蒙皮为游戏化设计。
- 地图和三档战斗难度不变。保留 V8 爆炸、植被余火、尾焰和无限弹药。
- 更新旧站时请替换所有文件，尤其是 engine.wasm、stations.js、flanker.js、两架新机的机库缩略图和六张座舱贴图。浏览器若仍显示 V8，可强制刷新。

## V8.0 发射与爆炸

- 从「战斗任务」进入。T 换目标，R 换武器，空格或 J 开火。触屏可长按开火键。按 C 切到外部视角，按 V 定格看细节。
- 机炮炮口随飞机姿态转动，喷焰先闪过，白烟随后沿机身向后飘散。松开开火键后仍能短暂看到烟气。
- 导弹离架后可见弹身、尾翼、喷焰与连续烟迹。烟迹受风影响，导弹命中后逐渐消散。无动力炸弹没有火箭尾焰。
- 爆炸使用预渲染的 48 帧体积火球、32 张烟尘贴图和实时粒子。火球由亮转暗，地面有溅起的土石、余烬和残烟。效果按视距调整大小，兼顾远距离观察。
- 摧毁陆地目标时，在周边场景树木和灌木中选取最多两处余火点，储油中心最多三处。附近没有合适植被则不点燃。余火几秒后自行熄灭，不蔓延，不追加伤害。雨雪越强，火势越弱。
- 此次调整只改变视觉表现和显示轨迹。保留无限弹药、武器冷却、伤害数值、三档难度与原有操作。
- 上传和更新时请同时替换脚本和 pyro.webp。如遇旧版缓存，请强制刷新。小屏会减少粒子数量。

## V7.0 战斗视觉效果

进入「战斗任务」，按住空格或 J 射击。手机可长按底部开火键。T 选择目标，R 切换武器。使用 C 切换到外部追尾视角，开启 H 辅助巡航可自动跟随目标。飞行中按 V 定格，拖动画面观察纹理和烟迹。

- 机炮和炮艇侧射炮带有炮口闪光、短烟、曳光和命中火星。曳光的长度和亮度按镜头可读性调整。
- 导弹和火箭弹具有喷焰、余辉与随风扩散的烟迹。弹体消失后，烟迹仍会保留一段时间。无动力炸弹不会产生发动机尾焰。
- 空中目标会爆燃并抛出带烟碎片，地面目标有扩散的尘浪和残烟。防空导弹阵地和集结地有多点爆炸，储油中心会连续爆燃并形成较长的黑烟柱，巡逻艇爆炸会激起水柱、喷雾和波纹。
- 最后一个目标摧毁后，计时和伤害立即停止，约 2.45 秒后显示战果。自动追尾镜头会轻微推近。开启系统「减少动态效果」可关闭镜头推近、冲击波折射和额外环境闪光。
- 效果采用三维位置、程序生成的粒子贴图和画面合成。低分辨率或小屏会降低烟雾采样和碎片数量，关闭折射以控制负载。弹道和爆炸均为娱乐用视觉近似。


## V6.0 单人战斗

先选机型与天气，点击红色「战斗任务」，选任务和难度，再点击「开始战斗」。原来的「开始飞行」仍进入非战斗模式。飞行中可从暂停菜单的「任务」重新进入战斗选择。

- 联合行动共 11 个目标。空中截击包含 Su-27、Su-31、F-14、F-15、F-5E 和 F-16。Su-31 是无武装特技靶机，其他五架会反击。海陆突击包含高射炮、防空导弹、储油中心、部队集结地和小型巡逻艇。储油中心和集结地是固定目标。
- 低、中、高三档改变同时活动的敌机数、干扰、敌人命中与伤害、攻击间隔和己方干扰冷却。摧毁全部目标获胜，机体耐久归零、坠毁或飞出空域则失败。
- 默认启用辅助巡航和自动选敌，追尾视角跟踪目标。按 H 切换巡航，手动操纵会解除巡航。手动时按方向提示接近或转向目标，炮艇手动使用侧炮时把目标置于左舷。可随时切回巡航。
- 空格或 J 开火，按住连射。T 切目标，R 切武器，K 释放干扰，P 暂停，C 切视角，N 查看目标地图。画面下方提供触控按钮，移动端建议横屏。大屏会显示 3D 目标识别窗。
- 武器均为无限弹药，保留射击间隔、距离和目标类别限制。目标不兼容时会尝试自动匹配，出现「距离过远」可按 T 或 R 另选。干扰会短暂保护机体，冷却时显示剩余秒数。
- 游戏为虚构的单人街机战斗。机型和代表性武器类别参考公开资料，各型挂载用示意模型表现。射程、锁定、弹道、命中、伤害及机动均为游戏参数，辅助模式放宽了射界。无限弹药菜单不代表真实飞机可同时携带全部武器。

| 选机 | 战斗配置 |
|---|---|
| F-16V | AIM-120、AIM-9X、AGM-65、AGM-84、M61A1 20 mm |
| AH-64 | AGM-114、Hydra 70、M230 30 mm |
| F-35 | 采用 F-35A，AIM-120、AIM-9X、GBU-31、GAU-22/A 25 mm |
| C-130 | 战斗模式以 AC-130J 炮艇为参考，添加左舷 GAU-23/A 30 mm、105 mm 榴弹炮、AGM-114、AGM-176 |
| IDF | 天剑 I、天剑 II、AIM-9P4、万剑弹、M61A1 20 mm |
| Su-27 | R-27R、R-73、S-8、GSh-30-1 30 mm |
| J-11B | PL-12、PL-8、低阻航弹、30 mm 机炮 |

### 公开资料

[F-16 升级机型](https://air.mnd.gov.tw/TW/Weapon/Weapon_Detail.aspx?CID=55&ID=88) · [AH-64](https://api.army.mil/e2/c/downloads/2020/09/22/160734b9/apache-v2.pdf) · [F-35A](https://www.tinker.af.mil/Portals/106/F35%20Facts.pdf) · [AC-130J](https://www.afsoc.af.mil/About-Us/Fact-Sheets/Display/Article/2547234/ac-130j-ghostrider/) · [IDF](https://air.mnd.gov.tw/TW/Weapon/Weapon_Detail.aspx?CID=55&ID=89) · [F-CK-1A](https://milavia.net/aircraft/ching-kuo/ching-kuo_specs.htm) · [Su-31](https://janes.migavia.com/rus/sukhoi/su-31.html)

## V5.0 天气和蒙皮

- 在选机页点「开始飞行」上方的天气图标，或在飞行设置中选择晴空、黄昏、雷暴、流云、阵雨、飘雪或暴雪。按 Y 循环切换。换任务会恢复该任务的默认天气。
- 想看雨滴，可先选雷暴，飞行时按 C 进座舱。座舱玻璃上的水滴会随气流拉伸滑移。雷暴包含短暂闪光和延迟雷声，开启系统的减少动态效果选项可关闭闪光。
- 降雪会影响远处山体的可见度、地表覆盖和飞机积冰。按 I 或点「除冰」降低积冰。天气在设备上模拟，不读取实时气象数据。
- 按 V 定格摄影。用日照滑杆、鼠标滚轮和拖动手势查看机身，点击右上角天气按钮可对比相同视角的不同天气。退出摄影保留所选天气，恢复原来的观察视角和日照方位。
- 七款机型使用独立的涂装参数。表面凹凸和光泽贴图共同表现铆钉、检修盖、擦痕及湿漆反射。WebGL 2 使用分层采样的云雾，兼容渲染使用全景和距离雾，效果有所差异。
- 建议先用「自适应」，设备性能充足时切换「高清」。低画质会减少部分粒子。远景地貌、座舱水珠折射、云和表面反射均为实时图形近似，游戏不用于飞行训练。

## 操作与本地试玩

- 电脑用方向键操作姿态，W / S 控制油门，C 切换座舱，P 暂停。
- 手机和平板使用触屏摇杆和油门滑杆。横屏可以获得更宽的视野。
- 浏览器需要支持 WebAssembly、Canvas 2D 和 ES 模块。优先使用 WebGL 2，兼容模式由 WebAssembly 渲染。
- 在解压目录运行 `python -m http.server 8000`，打开 http://localhost:8000 本地试玩。请通过 HTTP 或 HTTPS 访问。

## 数据与设计

- 地形采用 Mapzen / AWS Terrain Tiles，Terrarium 12 级，X 3956–3963、Y 2612–2619。数据来自全球高程资料，包括 USGS 和 NASA 的 SRTM、GMTED2010 等。https://registry.opendata.aws/terrain-tiles/ 和 https://github.com/tilezen/joerd/blob/master/docs/attribution.md
- 地形采用近似局部投影，使用了高度夸张、航场平整和细节扰动。机场和任务为虚构场景。地表材质由高程、坡向、遮蔽、植被、雪线与程序纹理生成。
- 新的谷底河道、局部海岸线和林地分布经过艺术调整。scenery.py 用 2048 × 2048 的高程数组生成地表、法线与覆盖率图，以及可平铺波场。biomes.mjs 生成 16 种植物与岩石图形。近景植被使用面向镜头的透明贴片。远处噪声、遮蔽和实拍纹理补充地表细节。
- 岩石、草叶和泥土的底纹来自 Poly Haven，以 CC0 提供。[Aerial Rocks 02](https://polyhaven.com/a/aerial_rocks_02)、[Leafy Grass](https://polyhaven.com/a/leafy_grass)、[Aerial Ground Rock](https://polyhaven.com/a/aerial_ground_rock)
- 河道、湖面、峡湾和外海采用不同波谱采样、流速和泡沫强度。反射使用地形高度和天空环境近似。WebGL 2 在云雾天气使用分层体采样。WebAssembly 兼容渲染使用天空全景、流动噪声与雾效。各场景均使用游戏光照和天气。
- 天空采用 Poly Haven 的 Kloofendal 48d Partly Cloudy (Pure Sky)，CC0。https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky
- 机模、涂装、座舱、界面与剧情为原创游戏设计。气动系数、开关、音响等为娱乐用途设计，不适用于真实飞行。

