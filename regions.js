export const D = Math.PI / 180
export const E = 27.2
const {cos: C, sin: S} = Math
const add = (a, b) => a.map((v, i) => v + b[i])
const sub = (a, b) => a.map((v, i) => v - b[i])
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const mul = (a, k) => a.map(x => x * k)
export const route = (x, z, h) => [x * E, h, z * E]
export function axes(a, p = 0, b = 0) {
  let r = [C(a), 0, S(a)], u = [-S(a) * S(p), C(p), C(a) * S(p)], f = [S(a) * C(p), S(p), -C(a) * C(p)]
  return [add(mul(r, C(b)), mul(u, -S(b))), add(mul(u, C(b)), mul(r, S(b))), f]
}
export const place = (org, ax, x, y, z) => add(org, add(mul(ax[0], x), add(mul(ax[1], y), mul(ax[2], -z))))

const milfordField = [615 * E, 16.24, 1258 * E]
const milfordStrip = -22.5 * D
const milfordAxes = axes(milfordStrip)
const runMilford = (d, y = 2.3, x = 0) => place(milfordField, milfordAxes, x, y, d)

const tokyoField = [1002.84 * E, 16.24, 631.28 * E]
const tokyoStrip = -22.58 * D
const tokyoAxes = axes(tokyoStrip)
const runTokyo = (d, y = 2.3, x = 0) => place(tokyoField, tokyoAxes, x, y, d)

const shanghaiField = [1752.86 * E, 16.24, 1273.26 * E]
const shanghaiStrip = -16.6 * D
const shanghaiAxes = axes(shanghaiStrip)
const runShanghai = (d, y = 2.3, x = 0) => place(shanghaiField, shanghaiAxes, x, y, d)

const taipeiField = [1125.90 * E, 16.24, 1005.82 * E]
const taipeiStrip = -82.81 * D
const taipeiAxes = axes(taipeiStrip)
const runTaipei = (d, y = 2.3, x = 0) => place(taipeiField, taipeiAxes, x, y, d)

const bjField=[41114,34.24,8087],bjStrip=-6.83*D,bjAxes=axes(bjStrip)
const runBJ=(d,y=2.3)=>place(bjField,bjAxes,0,y,d)
export const regions = [
  {
    id: 0,
    key: 'milford',
    name: '新西兰 · 米尔福德峡湾',
    shortName: '米尔福德峡湾',
    loading: '正在载入新西兰南岛',
    airportLabel: '机场',
    hasStory: true,
    assets: {land: 'alps.jpg', heights: 'height.png', relief: 'relief.jpg'},
    field: milfordField,
    strip: milfordStrip,
    fieldAxes: milfordAxes,
    deckY: 18.55,
    hangarPos: [374 * E, 1970, 1064 * E],
    missions: [
      {name: '峡湾穿越', blurb: '沿米尔福德峡湾飞过 6 个航点，在雪岭上空冲线。', sky: 0, start: route(374, 1064, 1620), heading: 121, points: [route(495, 1132, 1640), route(610, 1200, 1670), route(697, 1338, 1700), route(843, 1388, 1980), route(950, 1450, 2360), route(1080, 1540, 2550)]},
      {name: '风暴巡航', blurb: '穿越降雨与风切变。留意积冰，使用除冰开关保持升力。', sky: 2, start: route(1190, 1620, 2930), heading: 308, points: [route(1040, 1510, 2940), route(912, 1380, 2670), route(760, 1340, 2300), route(618, 1260, 1870), route(504, 1130, 1430)]},
      {name: '冷舱起飞', blurb: '在互动座舱中唤醒飞机，离开跑道后穿过两个爬升航点。', sky: 0, start: runMilford(1120), heading: -22.5, points: [runMilford(-1690, 230), route(467, 1104, 1280)]},
      {name: '黄昏着陆', blurb: '沿跑道中心线进场，轻柔接地并在跑道末端前刹停。', sky: 1, start: runMilford(-2770, 134), heading: 157.5, points: [runMilford(-760, 2)]},
      {name: '自由飞行', blurb: '探索约 56 × 56 公里的山海地图。点击小地图，自行编排航线。', sky: 0, start: route(446, 1080, 2370), heading: 112, points: []}
    ],
    landscapes: [
      {name: '河谷低飞', start: route(675, 1358, 106), heading: 341, sunAngle: -143, sky: 0},
      {name: '镜湖巡游', start: route(1054, 480, 193), heading: 172, sunAngle: 7, sky: 3},
      {name: '海岸落日', start: route(235, 836, 152), heading: 30, sunAngle: -93, sky: 1},
      {name: '雪岭航拍', start: route(830, 1160, 2550), heading: 141, sunAngle: -44, sky: 0},
      {name: '林梢掠影', start: route(659.28, 1334.58, 61), heading: 346, sunAngle: 231, sky: 0},
      {name: '峭壁回湾', start: route(462.5, 1153.78, 764), heading: 131, sunAngle: 16, sky: 0}
    ],
    battle: {
      center: [7400, 27700],
      start: [7400, 1230, 23300],
      startAc130: [7400, 1230, 24500],
      pads: [[5650, 29300], [8020, 31100], [10000, 28100], [5620, 27100], [8580, 25150]],
      airOrigin: [7660, 25000]
    }
  },
  {
    id: 1,
    key: 'tokyo',
    name: '日本 · 东京湾',
    shortName: '东京湾',
    loading: '正在载入东京湾空域',
    airportLabel: '羽田机场',
    hasStory: false,
    assets: {land: 'tokyo-alps.jpg', heights: 'tokyo-height.png', relief: 'tokyo-relief.jpg'},
    field: tokyoField,
    strip: tokyoStrip,
    fieldAxes: tokyoAxes,
    deckY: 18.55,
    hangarPos: [1085 * E, 780, 770 * E],
    missions: [
      {name: '东京湾穿越', blurb: '自台场北湾出发，掠过羽田、横滨、海萤与木更津，直抵富津岬与横须贺。', sky: 0, start: route(960, 360, 620), heading: 168, points: [route(1065, 650, 560), route(800, 960, 580), route(1235, 1005, 620), route(1420, 1265, 700), route(1040, 1595, 760), route(660, 1650, 820)]},
      {name: '太平洋风暴', blurb: '顶风穿越浦贺水道雷雨带，经横须贺、富津、海萤与横滨湾返回羽田。', sky: 2, start: route(860, 1620, 1180), heading: 12, points: [route(710, 1480, 1100), route(1055, 1430, 1020), route(1250, 1040, 880), route(860, 910, 760), route(1045, 640, 620)]},
      {name: '羽田冷舱起飞', blurb: '在羽田机场 34R 跑道完成冷舱启动，离地后沿东京湾北向爬升。', sky: 0, start: runTokyo(1120), heading: -22.58, points: [runTokyo(-1690, 230), route(940, 315, 760)]},
      {name: '羽田黄昏着陆', blurb: '沿羽田 16L 跑道中心线在落日海面进场，轻柔接地并刹停。', sky: 1, start: runTokyo(-2770, 134), heading: 157.42, points: [runTokyo(-760, 2)]},
      {name: '东京湾自由飞行', blurb: '自由探索约 56 × 56 公里真实东京湾卫星地貌。点击小地图规划航线。', sky: 0, start: route(1120, 820, 920), heading: 318, points: []}
    ],
    landscapes: [
      {name: '羽田低空通场', start: route(1045, 720, 125), heading: 336, sunAngle: -40, sky: 0},
      {name: '台场彩虹湾', start: route(940, 395, 165), heading: 12, sunAngle: -115, sky: 0},
      {name: '海萤跨海桥', start: route(1240, 1020, 145), heading: 25, sunAngle: 20, sky: 3},
      {name: '横滨港落日', start: route(660, 1035, 155), heading: 285, sunAngle: -85, sky: 1},
      {name: '横须贺军港', start: route(720, 1620, 210), heading: 245, sunAngle: 15, sky: 0},
      {name: '房总海岸高空', start: route(1360, 1420, 880), heading: 340, sunAngle: -50, sky: 0}
    ],
    battle: {
      center: [38600, 33600],
      start: [38600, 1200, 29200],
      startAc130: [38600, 1200, 30400],
      pads: [[39576, 32232], [40936, 34544], [41072, 30600], [38352, 36584], [35768, 33048]],
      airOrigin: [38600, 31000]
    }
  },
  {
    id: 2,
    key: 'shanghai',
    name: '中国 · 上海',
    shortName: '上海',
    loading: '正在载入上海空域',
    airportLabel: '浦东机场',
    hasStory: false,
    assets: {land: 'shanghai-alps.jpg', heights: 'shanghai-height.png', relief: 'shanghai-relief.jpg'},
    field: shanghaiField,
    strip: shanghaiStrip,
    fieldAxes: shanghaiAxes,
    deckY: 18.55,
    hangarPos: [15250, 430, 23180],
    missions: [
      {name: '陆家嘴穿越', blurb: '自吴淞口长江口出发，沿黄浦江掠过外滩万国建筑群、陆家嘴三件套与东方明珠，经迪士尼至浦东东岸与长兴岛。', sky: 0, start: route(690, 310, 560), heading: 186, points: [[16100, 520, 23900], [16300, 650, 25200], route(1170, 1270, 600), route(1720, 1080, 660), route(1460, 640, 700), route(1280, 340, 760)]},
      {name: '东海台风', blurb: '顶风穿越东海台风雷雨带，经横沙岛、浦东海岸与黄浦江返回上海市中心。', sky: 2, start: route(1820, 480, 1120), heading: 232, points: [route(1680, 860, 1040), route(1420, 1180, 960), route(980, 1060, 860), [16900, 740, 24400], route(680, 420, 620)]},
      {name: '浦东冷舱起飞', blurb: '在浦东机场 34R 跑道完成冷舱启动，离地后沿长江口北向爬升。', sky: 0, start: runShanghai(1120), heading: -16.6, points: [runShanghai(-1690, 230), route(1320, 960, 820)]},
      {name: '浦东黄昏着陆', blurb: '沿浦东 16L 跑道中心线在落日余晖中进场，轻柔接地并刹停。', sky: 1, start: runShanghai(-2770, 134), heading: 163.4, points: [runShanghai(-760, 2)]},
      {name: '上海自由飞行', blurb: '沿苏州河飞向外滩，再转向东方明珠与陆家嘴三件套。核心区按地图轮廓建模，多数楼高为估算值。点击小地图规划航线。', sky: 0, start: [15200, 520, 22900], heading: 152, points: []}
    ],
    landscapes: [
      {name: '陆家嘴三件套', start: [15140, 338, 23930], heading: 98, sunAngle: -45, sky: 0},
      {name: '外滩租界区', start: [16370, 190, 24990], heading: 334, sunAngle: -105, sky: 0},
      {name: '苏州河口', start: [14450, 178, 23325], heading: 92, sunAngle: -24, sky: 0},
      {name: '人民广场', start: [12600, 300, 25350], heading: 76, sunAngle: -42, sky: 0},
      {name: '北外滩夜航', start: [18120, 360, 23380], heading: 254, sunAngle: 66, sky: 1},
      {name: '浦东机场通场', start: route(1720, 1410, 165), heading: 344, sunAngle: -35, sky: 0},
      {name: '吴淞口长江', start: route(740, 310, 210), heading: 112, sunAngle: 20, sky: 3},
      {name: '长兴岛海湾', start: route(1280, 450, 260), heading: 80, sunAngle: 15, sky: 0},
      {name: '东海落日高空', start: route(1580, 1120, 920), heading: 290, sunAngle: -88, sky: 1}
    ],
    battle: {
      center: [16450, 23850],
      start: [16450, 1180, 19800],
      startAc130: [16450, 1180, 20800],
      pads: [[16400, 22650], [18250, 23850], [19100, 22450], [14200, 24800], [15850, 24100]],
      airOrigin: [16450, 21200]
    }
  },
  {
    id: 3,
    key: 'taipei',
    name: '中国 · 台北',
    shortName: '台北',
    loading: '正在载入台北空域',
    airportLabel: '松山机场',
    hasStory: false,
    assets: {land: 'taipei-alps.jpg', heights: 'taipei-height.png', relief: 'taipei-relief.jpg'},
    field: taipeiField,
    strip: taipeiStrip,
    fieldAxes: taipeiAxes,
    deckY: 18.55,
    hangarPos: [30880, 440, 30420],
    missions: [
      {name: '台北盆地穿越', blurb: '自信义东侧出发，掠过台北 101、中正纪念堂、总统府与圆山大饭店，沿淡水河经关渡直抵台湾海峡。', sky: 0, start: [34200, 560, 31450], heading: 274, points: [[31800, 540, 31150], [27100, 480, 30950], [27980, 520, 26500], [21100, 560, 21300], [16400, 620, 15900], [18200, 720, 10800]]},
      {name: '台湾海峡风暴', blurb: '顶风穿越淡水河口雷雨锋面，经关渡大桥、圆山、松山机场返回信义核心区。', sky: 2, start: [14500, 1120, 13500], heading: 136, points: [[19200, 1020, 18500], [24200, 920, 23800], [28000, 840, 26400], [30600, 760, 27500], [31800, 680, 31100]]},
      {name: '松山冷舱起飞', blurb: '在台北松山机场 28 跑道完成冷舱启动，离地后掠过圆山向淡水河方向爬升。', sky: 0, start: runTaipei(1120), heading: -82.81, points: [runTaipei(-1690, 230), [24500, 760, 26200]]},
      {name: '松山黄昏着陆', blurb: '沿松山机场 10 跑道中心线在落日余晖中越过基隆河进场，轻柔接地并刹停。', sky: 1, start: runTaipei(-2770, 134), heading: 97.19, points: [runTaipei(-760, 2)]},
      {name: '台北自由飞行', blurb: '自由探索约 56 × 56 公里真实台北盆地、阳明山与 3D 台北 101 天际线。点击小地图规划航线。', sky: 0, start: [29400, 620, 29800], heading: 125, points: []}
    ],
    landscapes: [
      {name: '信义101大楼', key:'101', start: [30250, 315, 31000], heading: 92, sunAngle: -42, sky: 0},
      {name: '中正纪念堂', key:'liberty', start: [26000, 235, 30445], heading: 118, sunAngle: -30, sky: 0},
      {name: '车站与新光塔', key:'station', start: [25510, 285, 29550], heading: 101, sunAngle: -34, sky: 0},
      {name: '双馆与市府', key:'arena', start: [29500, 270, 28830], heading: 129, sunAngle: 36, sky: 0},
      {name: '大安森林公园', key:'daan', start: [28260, 355, 32600], heading: 39, sunAngle: -18, sky: 0},
      {name: '圆山大饭店', key:'hotel', start: [28350, 190, 27550], heading: 344, sunAngle: -15, sky: 0},
      {name: '松山机场通场', key:'songshan', start: [32400, 165, 27580], heading: 277, sunAngle: -35, sky: 0},
      {name: '淡水河口落日', key:'river', start: [18800, 240, 18200], heading: 315, sunAngle: -88, sky: 1},
      {name: '阳明山俯瞰', key:'mountain', start: [29200, 1180, 20600], heading: 168, sunAngle: 25, sky: 3},
      {name:'台北大巨蛋',key:'dome',start:[30912,180,30711],heading:56,sunAngle:-29,sky:0},
      {name:'自由广场与两厅院',key:'square',start:[26934,155,30928],heading:118,sunAngle:-31,sky:0},
      {name:'台北故宫博物院',key:'museum',start:[30323,243,24318],heading:342,sunAngle:7,sky:0},
      {name:'总统府双庭院',key:'office',start:[26997,146,30789],heading:287,sunAngle:-20,sky:0},
      {name:'圆山忠烈祠',key:'shrine',start:[28642,201,26959],heading:5,sunAngle:9,sky:0},
      {name:'信义暮色',key:'dusk',start:[31498,354,31989],heading:35,sunAngle:70,sky:1},
      {name:'关渡大桥',key:'guandu',start:[20451,157,21668],heading:55,sunAngle:-34,sky:0},
      {name:'西门町街灯',key:'ximen',start:[26254,125,30639],heading:332,sunAngle:75,sky:1},
      {name:'大直桥与基隆河',key:'dazhi',start:[29308,182,26666],heading:79,sunAngle:-34,sky:0}
    ],
    battle: {
      center: [25400, 25200],
      start: [25400, 1180, 20800],
      startAc130: [25400, 1180, 21900],
      pads: [[25130, 24558], [29870, 26220], [24525, 27549], [27853, 28435], [20563, 19584]],
      airOrigin: [25400, 22600]
    }
  },
  {
    id:4,key:'beijing',name:'中国 · 北京',shortName:'北京',loading:'正在载入北京空域',
    airportLabel:'首都机场',hasStory:false,assets:{land:'beijing-alps.jpg',heights:'beijing-height.png',relief:'beijing-relief.jpg'},
    field:bjField,strip:bjStrip,fieldAxes:bjAxes,deckY:36.55,hangarPos:[30080,360,28370],
    missions:[
      {name:'长安街向东',blurb:'从复兴门上空沿长安街向东，经天安门、建国门和国贸桥，转向奥林匹克公园。',sky:0,start:[21000,360,28370],heading:88,points:[[24020,320,28260],[25758,290,28236],[29045,310,28160],[31225,345,28170],[33570,620,28150],[33000,710,23050],[25600,540,18900]]},
      {name:'中轴线巡游',blurb:'从天坛向北，穿过前门、故宫和景山，飞向鸟巢与水立方。',sky:1,start:[27200,450,33050],heading:349,points:[[27085,365,30955],[25790,340,29190],[25748,280,27951],[25700,295,26680],[25530,380,23800],[25430,340,18800],[25280,570,15800]]},
      {name:'首都机场起飞',blurb:'从首都机场西跑道向北起飞，转向西山。',sky:0,start:runBJ(1120),heading:-6.83,points:[runBJ(-1690,255),[33500,920,4300],[13200,1300,6740],[6200,1420,16900]]},
      {name:'首都机场着陆',blurb:'从北侧进近首都机场 18R 跑道。',sky:0,start:runBJ(-2770,134),heading:173.17,points:[runBJ(-760,2)]},
      {name:'北京自由飞行',blurb:'探索国贸、老城、奥林匹克公园与西山。在小地图上规划航线。',sky:0,start:[29880,410,28550],heading:74,points:[]}
    ],
    landscapes:[
      {name:'国贸与中国尊',key:'cbd',start:[29750,320,28215],heading:83,sunAngle:-38,sky:0},
      {name:'故宫中轴线',key:'axis',start:[25790,209,28800],heading:357,sunAngle:-27,sky:0},
      {name:'天坛祈年殿',key:'temple',start:[27090,166,31860],heading:359,sunAngle:-32,sky:0},
      {name:'鸟巢与水立方',key:'olympic',start:[26000,232,19900],heading:335,sunAngle:-32,sky:0},
      {name:'国贸桥低空',start:[29820,181,28170],heading:90,sunAngle:-25,sky:0},
      {name:'北海与景山',start:[23850,240,26430],heading:92,sunAngle:-53,sky:0},
      {name:'国家大剧院',key:'opera',start:[24050,177,28650],heading:86,sunAngle:-42,sky:0},
      {name:'三元桥',start:[29500,260,21800],heading:130,sunAngle:30,sky:0},
      {name:'颐和园昆明湖',start:[15740,190,19630],heading:342,sunAngle:-32,sky:0},
      {name:'中央电视塔',start:[16530,356,27460],heading:77,sunAngle:-45,sky:0},
      {name:'西山远眺',start:[4280,1220,21200],heading:106,sunAngle:-25,sky:0},
      {name:'银河 SOHO',key:'galaxy',start:[29080,182,27170],heading:321,sunAngle:-37,sky:0},
      {name:'东三环夜景',key:'night',start:[32280,480,29410],heading:332,sunAngle:86,sky:1},
      {name:'西四环世纪城',key:'century',start:[16080,249,23780],heading:19,sunAngle:-29,sky:0},
      {name:'双井百环家园',key:'baihuan',start:[31720,230,31050],heading:348,sunAngle:-42,sky:0},
      {name:'世贸天阶',key:'place',start:[29980,180,27261],heading:91,sunAngle:-62,sky:0},
      {name:'首都机场 T2',key:'t2',start:[41480,236,9650],heading:59,sunAngle:-30,sky:0},
      {name:'首都机场 T3',key:'t3',start:[44440,269,13050],heading:353,sunAngle:-29,sky:0},
      {name:'午门与内金水河',key:'wumen',start:[25703,148,27198],heading:176,sunAngle:-17,sky:0},
      {name:'德胜门箭楼',key:'desheng',start:[23918,158,23246],heading:135,sunAngle:47,sky:0},
      {name:'圜丘与回音壁',key:'altar',start:[27117,180,32108],heading:357,sunAngle:-21,sky:0},
      {name:'工体远眺国贸',key:'gongti',start:[29450,264,25070],heading:136,sunAngle:-39,sky:0}
    ],
    battle:{inland:true,center:[38500,33800],start:[38500,1200,29300],startAc130:[38500,1200,29900],pads:[[37200,33500],[40000,34600],[39000,33000],[36700,35100],[40500,32600]],airOrigin:[38500,31100]}
  }
]

let current = 0
export const getRegion = (id = current) => regions[id] || regions[0]
export const setActiveRegion = id => { current = regions[id] ? id : 0; return regions[current] }
export const getField = (id = current) => getRegion(id).field
export const getStrip = (id = current) => getRegion(id).strip
export const getFieldAxes = (id = current) => getRegion(id).fieldAxes
export const getDeckY = (id = current) => getRegion(id).deckY
export const runPos = (d, y = 2.3, x = 0, id = current) => place(getField(id), getFieldAxes(id), x, y, d)
export const localPos = (pos, id = current) => getFieldAxes(id).map(v => dot(sub(pos, getField(id)), v))
