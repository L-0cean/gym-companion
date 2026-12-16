/* 专属动作知识库与平替映射（自动维护，43项） */
(function (root) {
  const DB = {
  "杠铃卧推": {
    "shortName": "杠铃卧推",
    "muscleGroup": "胸 · 三头/前束",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 180,
    "holdTimerSec": null,
    "flashCue": "全握斜掌压大鱼际 · 沉肩夹背轻轻掰杠",
    "myInsights": [
      "全握斜掌握（虎口微内转把杆压在大鱼际/掌根线，手背呈微钝角 160°–170° 属正常中立位），绝不半握或向后折腕",
      "热身组即练习『沉肩＋想象把杠铃朝脚方向轻轻掰弯（肩外旋）』锁紧背阔肌底座，解决升重后找不到胸发力感与晃动",
      "大重量每拍下放前蓄气稳住腹压、推起顶端微停换气；务必调好安全护杠高度，一旦肩痛立即停组"
    ],
    "coreBiomechanics": [
      "大臂与躯干呈约 45°–60° 斜角（勿外展成 90° T字顶肩），底部小臂垂直于地面，触胸落点稳定在下胸/剑突附近",
      "双脚全掌踩实地面向后下方蹬稳，臀部与上背肩胛全程贴紧凳面（挺胸不挺腰、臀不离凳桥起）",
      "推起时想『手肘向前上方推拢』，顶端接近伸直即可，避免猛烈撞击锁死肘关节"
    ],
    "quickTags": [
      "护杠到位",
      "全握斜掌稳固",
      "有人保护"
    ],
    "substitutes": [
      {
        "id": "器械推胸（私教版）",
        "label": "器械推胸（卡最后一格）",
        "reason": "卧推架排队时平替",
        "tagValue": "替：器械推胸(卡最后一格)"
      },
      {
        "id": "平板哑铃卧推",
        "label": "平板哑铃卧推",
        "reason": "自由重量平替",
        "tagValue": "替：平板哑铃卧推"
      }
    ],
    "barWeight": 20,
    "barLabel": "空杆20"
  },
  "胸托划船": {
    "shortName": "胸托划船",
    "muscleGroup": "上背 · 背阔/菱形肌",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "胸贴垫不挺腰 · 四指如钩肩胛先收肘后拉",
    "myInsights": [
      "胸口全程贴稳胸垫（省去下背支撑消耗，可稳定追踪绝对水平拉力量），记住『挺胸不是挺腰』，沉肩不耸肩",
      "四指像钩子一样勾牢握把、绝不死命攥紧（防止小臂与二头提前酸胀抢力），与上肢B绳索划船分开记重",
      "融合私教结课真传：启动先让肩胛骨回旋后缩，再想『用手肘往身后拉』；末组保持呼吸节奏，不靠胸口弹离垫子借力"
    ],
    "coreBiomechanics": [
      "调整座椅高度使胸垫顶在胸骨中下段，拉起时肩带下沉后缩，避免上斜方肌耸肩代偿",
      "离心回放控制 2 秒，允许肩胛骨顺滑前伸打开充分拉伸中上背，底部不猛砸配重片"
    ],
    "quickTags": [
      "习惯胸托机·中立握",
      "习惯胸托机·宽握",
      "另一坐姿划船机"
    ],
    "substitutes": [
      {
        "id": "单手哑铃俯身划船",
        "label": "单手哑铃俯身划船（结课优选）",
        "reason": "胸托机占用时最佳单侧支撑平替",
        "tagValue": "替：单手哑铃俯身划船"
      },
      {
        "id": "绳索水平划船（私教版）",
        "label": "坐姿绳索水平划船（窄V把）",
        "reason": "胸托机排队时水平拉平替",
        "tagValue": "替：绳索水平划船(窄V把)"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "哑铃侧平举": {
    "shortName": "哑铃侧平举",
    "muscleGroup": "肩中束",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "头回正不前探 · 肩胛平面向两侧远处平伸",
    "myInsights": [
      "已固定前移至『胸托划船后、高位下拉前』执行，成功避开连续 6 组拉类后的握力与肩带疲劳",
      "每次正式组前先用每手 2kg 做 1 组轻试热身确认无弹响无刺痛；小哑铃跳档跨度大（4→6kg），务必稳满 3×15 无痛再升档",
      "私教两大纠偏铁律：① 头部回正绝不往前探颈（否则上斜方肌立刻接管酸紧）；② 顶端想把哑铃『向两侧墙壁远处伸』而非耸肩上提",
      "手不死攥哑铃，手背与小臂成一直线或手腕微垂，绝不向上翻腕"
    ],
    "coreBiomechanics": [
      "双膝微屈、髋部微折使上身前倾约 10°–15°，双臂在肩胛骨平面（微朝身前 20°–30°）抬起，最大化肩峰下无撞击空间",
      "抬至大臂接近水平（肩高附近无痛范围）即可，下放控制 2 秒不完全贴腿泄力"
    ],
    "quickTags": [
      "2kg轻试无痛",
      "肩胛平面微前倾",
      "前移至划船后"
    ],
    "substitutes": [],
    "barWeight": null,
    "barLabel": null
  },
  "高位下拉（中立／宽握）": {
    "shortName": "高位下拉",
    "muscleGroup": "背阔肌 · 大圆肌",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "四指如钩不死捏 · 沉肩把肘垂直插向裤兜",
    "myInsights": [
      "实战发现馆内『靠里机器』比『靠外机器』滑轮手感略轻，每次务必点选标签区分靠里/靠外机与握法！",
      "大拇指包稳或舒适钩握、四指如钩挂住横杆勿死抓（防第 2 组小臂提前酸胀），谨记『挺胸不是挺腰』，抬头不缩颈",
      "第一拍肩胛向后下方下沉回旋，第二拍只想着『把两侧手肘垂直往下插向裤兜』（不是往斜后方甩做成扩胸）",
      "回程受控约 2 秒伸展手臂，允许肩胛骨自然上旋上移充分拉长背阔肌，但在最顶端不完全松肩被配重拽到耳旁"
    ],
    "coreBiomechanics": [
      "压腿垫卡紧大腿固定骨盆，下拉至锁骨/上胸高度时躯干仅微后倾 10°–15°，禁止大幅后仰靠体重硬拽",
      "宽握时手肘顺自然平面下走，绝不强行把肘往前死拧引发肩弹响；若肩不适随时切换更省前臂的中立对握"
    ],
    "quickTags": [
      "靠里机·宽握正握",
      "靠外机·宽握正握",
      "靠里机·中立对握",
      "靠外机·中立对握"
    ],
    "substitutes": [
      {
        "id": "辅助引体向上",
        "label": "辅助引体向上",
        "reason": "下拉机排队时同平面垂直拉平替",
        "tagValue": "替：辅助引体向上"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "绳索三头下压（双手绳索）": {
    "shortName": "绳索三头下压",
    "muscleGroup": "肱三头肌",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "全握稳腕锁死大臂 · 伸肘到底自然微拧分绳",
    "myInsights": [
      "私教正式升级版（发力与腕稳定远优于旧版单侧台球式后伸）：双手全握球头上方，手腕全程坚挺中立不折腕",
      "上身微前倾，两侧大臂像钉在肋骨旁一样垂直地面完全锁定，靠伸肘把绳索向下压，绝不靠压肩晃身体借力",
      "到底端时前臂顺势微旋让绳端向正下方略向两侧自然分开（私教口令『向下拧』收紧三头，勿强扭手腕或把肘往后甩）",
      "末组若出现拉不完全程则停在当前重量巩固标准锁定，打满 2×15 全程高质量再升一档"
    ],
    "coreBiomechanics": [
      "肘关节作为唯一活动铰链，回程慢放至小臂与大臂略小于 90° 即可，大臂不随配重上抬前移",
      "不同龙门架滑轮倍比阻力差异明显，换机台时先拉 1–2 下确认手感并在标签备注"
    ],
    "quickTags": [
      "双手绳索球头",
      "靠里龙门架",
      "靠外龙门架",
      "V型硬把"
    ],
    "substitutes": [
      {
        "id": "哑铃颈后臂屈伸",
        "label": "哑铃颈后臂屈伸／俯身臂屈伸",
        "reason": "绳索龙门架拥挤排队时平替",
        "tagValue": "替：哑铃臂屈伸"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "普通哑铃弯举": {
    "shortName": "普通哑铃弯举",
    "muscleGroup": "肱二头肌",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "左手起手单手轮流 · 锁大臂稳手腕不甩腰",
    "myInsights": [
      "第 5 轮实战关键结论：左手偏弱且双手齐举极易蓄力甩腰，务必『左手起手、单手轮流做』，右手严格跟左手做同次数！",
      "握铃可顺生理携物角自然微内扣，但手腕全程保持中立坚挺，绝不主动向上猛勾腕/卷腕借力",
      "自主训练只需 2 组 × 10–12 次高质量机械张力（RIR 2–3），绝不照搬私教课 5kg 连做 30/25/20 次的纯烧灼力竭模式"
    ],
    "coreBiomechanics": [
      "沉肩挺胸，大臂贴近躯干两侧固定不大幅前摆，避免三角肌前束接管负荷",
      "离心下放控制约 2 秒直至手臂接近完全伸直，充分拉长二头肌下端肌腱"
    ],
    "quickTags": [
      "左手起手·单手轮流",
      "双手同步站姿",
      "坐姿哑铃弯举"
    ],
    "substitutes": [
      {
        "id": "哑铃锤式弯举",
        "label": "哑铃锤式弯举",
        "reason": "手腕疲劳时改中立握保护腕关节",
        "tagValue": "替：哑铃锤式弯举"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "Pallof Press": {
    "shortName": "Pallof 抗旋前推",
    "muscleGroup": "核心抗旋转 · 腹斜肌",
    "unitType": "band",
    "weightStep": 0,
    "repStep": 1,
    "repUnit": "次/侧",
    "restWarmupSec": 30,
    "restWorkSec": 60,
    "holdTimerSec": null,
    "flashCue": "骨盆肋骨正对前方 · 慢推慢回抵抗旋转",
    "myInsights": [
      "上肢 A 末尾短平快核心补充（仅 1 组 × 10 次/侧），没带弹力带可直接在龙门架调胸口高度轻绳索完成",
      "若当天训练加排队已接近 85–90 分钟或明显打哈欠疲劳，按时间红线果断跳过，不事后补组"
    ],
    "coreBiomechanics": [
      "侧对锚点双脚与肩同宽微屈膝，骨盆与肋骨下压锁定正对前方，双手将把柄从胸前缓慢水平推直并停顿 1–2 秒",
      "核心价值在于『抵抗被拉向锚点侧的旋转力矩』，肩膀下沉不耸肩，双侧各做满规定次数"
    ],
    "quickTags": [
      "黄色弹力带",
      "蓝色弹力带",
      "轻绳索抗旋"
    ],
    "substitutes": [
      {
        "id": "平板支撑",
        "label": "平板支撑（骨盆微后倾 40s）",
        "reason": "未带弹力带且龙门架排队时快速平替",
        "tagValue": "替：平板支撑40s"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "杠铃深蹲": {
    "shortName": "杠铃深蹲",
    "muscleGroup": "股四头 · 臀大肌/核心",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 180,
    "holdTimerSec": null,
    "flashCue": "全掌三点踩实蓄腹压 · 胸盆叠放可控蹲起",
    "myInsights": [
      "每次必按 20→30→40kg 逐级热身唤醒动作轨迹，调好安全护杠高度；出杠站稳后大口吸气蓄满腹压再下蹲，复位顶端微停换气",
      "胸廓与骨盆保持自然上下叠放（绝不把挺胸做成挺腰反弓），下蹲至大腿接近平行地面且每组深度一致的可控位置",
      "主项坚持 RIR 2–3 稳扎稳打（不以练到虚脱或大汗淋漓衡量效果），打满 3×6 且动作稳健即按 +2.5kg 稳步突破"
    ],
    "coreBiomechanics": [
      "双脚全掌三点（脚跟、第一跖骨球、第五跖骨球）死死抓地，膝盖顺脚尖方向外展推进，严禁起身时膝内扣",
      "髋部与膝盖同步解锁下沉、同步发力蹬起，避免臀部先抬起把深蹲变成早安式弯腰硬顶"
    ],
    "quickTags": [
      "护杠到位",
      "高杠位全掌踩稳",
      "深蹲架A",
      "深蹲架B"
    ],
    "substitutes": [
      {
        "id": "哈克深蹲",
        "label": "哈克深蹲",
        "reason": "深蹲架长时间排队时主项级复合平替",
        "tagValue": "替：哈克深蹲"
      },
      {
        "id": "高脚杯哑铃深蹲",
        "label": "高脚杯哑铃深蹲",
        "reason": "无架可用或技术恢复日轻中负重平替",
        "tagValue": "替：高脚杯哑铃深蹲"
      },
      {
        "id": "倒蹬腿举机",
        "label": "倒蹬腿举机",
        "reason": "深蹲架与哈克机均占用时平替",
        "tagValue": "替：倒蹬腿举机"
      }
    ],
    "barWeight": 20,
    "barLabel": "空杆20"
  },
  "原地分腿蹲（私教版）": {
    "shortName": "原地分腿蹲",
    "muscleGroup": "股四头 · 臀中大肌/单腿稳定",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次/腿",
    "restWarmupSec": 60,
    "restWorkSec": 150,
    "holdTimerSec": null,
    "flashCue": "弱侧起手固定站位 · 躯干垂直上下不前冲",
    "myInsights": [
      "私教定型版：前后固定站位（不占过道、极易标准化），前脚全脚掌踩实，后脚跟抬起仅用前脚掌蹬地支撑",
      "下蹲像坐电梯一样让骨盆与躯干『整体垂直向下沉』，严禁重心失控猛往前扑；起身靠前脚全脚掌（尤其脚跟与足弓）踩地推起",
      "左右发力感受不同时由『弱侧起手先做』、强侧做同次数即可（无需额外补徒手组）；严格只做 2 组 × 8–10 次/腿 @ RIR 2–3，绝不照搬私教课 5×15 共 150 次虚脱模式！"
    ],
    "coreBiomechanics": [
      "双脚左右横向保持与髋同宽（像踩在两条平行铁轨上，勿踩成一条直线独木桥以免左右摇晃），骨盆正对前方不歪斜",
      "允许前膝随垂直下沉自然适度前移、躯干微前倾约 10°–15° 以更好募集臀腿协同发力"
    ],
    "quickTags": [
      "弱侧起手·双手哑铃",
      "徒手找平衡",
      "壶铃双侧持握"
    ],
    "substitutes": [
      {
        "id": "保加利亚分腿蹲",
        "label": "保加利亚分腿蹲（后脚架凳）",
        "reason": "希望更大单腿髋膝行程时进阶替换",
        "tagValue": "替：保加利亚分腿蹲"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "俯卧腿弯举": {
    "shortName": "俯卧腿弯举",
    "muscleGroup": "腘绳肌（屈膝）",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "骨盆紧贴垫不翘臀 · 屈膝收紧慢放离心",
    "myInsights": [
      "上勾屈膝时保持胸腹与骨盆死死贴紧垫面（绝对不要撅屁股借力），慢放离心感受大腿后侧拉长",
      "支持『半轮动态突破』：上半轮（下肢A）干净打满 2×12 后，下半轮（下肢B）可直接升重一格；下肢B排在 3 组重 RDL 后若次数略回落至 10–11 次属完全正常，不必强行借力",
      "俯卧机故障时直接切坐姿腿弯举，务必点选标签区分机型（两机阻力曲线不同，重量绝不混算）"
    ],
    "coreBiomechanics": [
      "膝关节中心对准器械旋转轴，脚踝滚垫调至跟腱上方小腿远端，勾脚尖（踝背屈）可进一步强化腓肠肌协同屈膝力",
      "离心回放控制 2–3 秒至膝盖接近伸直但保留微屈张力，防止超伸弹震膝后囊"
    ],
    "quickTags": [
      "俯卧腿弯举机",
      "坐姿腿弯举机",
      "半轮动态突破"
    ],
    "substitutes": [
      {
        "id": "坐姿腿弯举",
        "label": "坐姿腿弯举",
        "reason": "俯卧腿弯举机故障或占用时等价替换",
        "tagValue": "替：坐姿腿弯举机"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "史密斯机单腿提踵（垫高）／替代提踵": {
    "shortName": "史密斯单腿提踵",
    "muscleGroup": "小腿腓肠肌 · 比目鱼肌",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次/腿",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "前掌垫高禁弹震 · 上2秒停1秒慢放3秒",
    "myInsights": [
      "馆内无站姿提踵机，已确立『史密斯机＋前脚掌踩稳垫高片/踏板单腿提踵』为主力方案，按『空杆 20kg + 实际加片』总重同机追踪",
      "严格执行慢节奏：上提 2 秒 → 顶峰停顿挤压 1 秒 → 下放 2–3 秒充分拉开脚跟，绝对禁止在底部靠跟腱弹性弹震借力！",
      "与腿弯举同样执行『半轮动态突破』：下肢 A 稳满 2×15/腿后，下肢 B 可直接两侧微加片突破"
    ],
    "coreBiomechanics": [
      "工作腿膝盖保持自然伸直但微解锁，大脚趾球（第一跖骨头）踩稳发力垂直上顶，防止脚踝向外侧翻拐",
      "悬空脚轻搭支撑脚踝后方，出发与收杠时双脚站稳转动史密斯挂钩确保安全"
    ],
    "quickTags": [
      "史密斯机·前掌垫片",
      "平地单手哑铃垫片",
      "腿举机单腿提踵",
      "腿举机双腿提踵"
    ],
    "substitutes": [
      {
        "id": "单手哑铃垫片单腿提踵",
        "label": "单手哑铃垫片单腿提踵",
        "reason": "史密斯机排队时零等待自由重量平替",
        "tagValue": "替：哑铃垫片单腿提踵"
      },
      {
        "id": "腿举机提踵",
        "label": "腿举机提踵（单腿／双腿）",
        "reason": "刚做完腿举或史密斯机占用时顺手平替",
        "tagValue": "替：腿举机提踵"
      }
    ],
    "barWeight": 20,
    "barLabel": "史密斯杆20"
  },
  "下斜板卷腹": {
    "shortName": "下斜板卷腹",
    "muscleGroup": "腹直肌",
    "unitType": "level",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "下背贴板只卷上背 · 肩快触板即起不躺平",
    "myInsights": [
      "按斜板孔位格数记录（如填『5格』＋次数）；第 5 轮核心答疑定锤：下背尽量贴住板面，只把上背卷起约 30°–45°（胸廓找骨盆），绝不像旁人那样直背完全坐起贴大腿（那是髂腰肌屈髋代偿且增大腰椎压力）！",
      "离心慢放至『肩胛骨快碰到板面即停』并立刻卷起下一个，绝对不要完全躺平贴板泄力，让腹直肌全程处于持续灼烧张力",
      "自重稳满 3×15 后可调陡一格斜板坡度，或双手在胸前轻抱 2.5–5kg 小杠铃片进阶（双手勿抱头硬掰脖子）"
    ],
    "coreBiomechanics": [
      "腹直肌解剖起止于胸廓与耻骨（不跨髋关节），真正的腹肌向心收缩是脊柱胸腰段屈曲而非髋关节折叠坐起",
      "卷起时呼气收紧肋骨下沉，下巴微收留一拳距离，颈部与腰椎全程舒适无挤压痛"
    ],
    "quickTags": [
      "5格坡度·自重",
      "倒数第2孔·自重",
      "4格坡度·自重",
      "胸前抱2.5kg片"
    ],
    "substitutes": [
      {
        "id": "仰卧反向卷腹",
        "label": "地面仰卧反向卷腹",
        "reason": "下斜板占满或腰背疲劳时温和腹肌平替",
        "tagValue": "替：仰卧反向卷腹"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "平板支撑": {
    "shortName": "平板支撑",
    "muscleGroup": "腹横肌 · 腹直肌抗伸展",
    "unitType": "sec",
    "weightStep": 0,
    "repStep": 5,
    "repUnit": "秒",
    "restWarmupSec": 45,
    "restWorkSec": 60,
    "holdTimerSec": 40,
    "flashCue": "夹臀骨盆微后倾 · 肋骨下压腹肌全接管",
    "myInsights": [
      "第 5 轮实战验证最核心秘诀：采用私教教的『骨盆微后倾』版——主动夹臀、微卷尾骨，让臀部比纯直线微高 2–3cm（既彻底杜绝塌腰压腰椎，也绝非撅成山峰偷懒）",
      "配合肋骨下压朝肚脐收拢，能切断腰椎韧带被动挂靠，让腹直肌与深层腹横肌 100% 接管负荷（撑到 40 秒即感觉腹部压力极大正是高效发力的铁证！）",
      "质量远重于盲目拼时长：一旦后程撑不住出现塌腰或憋气发抖立即停表，腰或肩不适即停"
    ],
    "coreBiomechanics": [
      "双肘位于肩关节正下方，前臂主动推地撑满上背（肩胛骨微前伸不塌陷），脚尖蹬地与双肘形成向中间对拉的张力感",
      "全程保持短促均匀的腹式抗阻呼吸，不完全屏住呼吸"
    ],
    "quickTags": [
      "骨盆微后倾版",
      "肋骨下压稳腹",
      "标准地面版"
    ],
    "substitutes": [
      {
        "id": "四点支撑抬膝（Bear Plank）",
        "label": "四点支撑抬膝（Bear Plank 25s）",
        "reason": "前臂疲劳时换短力臂高激活抗伸展支撑",
        "tagValue": "替：Bear Plank"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "器械肩推（私教版）": {
    "shortName": "器械肩推",
    "muscleGroup": "肩前中束 · 三头",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "全握稳腕小臂垂直 · 无痛轻试RIR3-4",
    "myInsights": [
      "座椅高度：坐稳后握把落在下巴至耳垂高度（手肘在握把正下方、起手大臂略低于肩且肩无拉扯），调好后记下孔位格数",
      "上肢 B 首项趁精力最充沛练肩推技术：正式组前必做 2kg 招财猫肩旋转＋5/10kg 轻试热身确认完全无痛，目标 RIR 3–4 保守稳进、无痛第一！",
      "全握包紧握把，手腕坚挺中立绝不后翻；谨记私教口令『手肘略向内收（不往正侧 90° 外撇）、小臂始终垂直地面向上推』",
      "挺胸稳腹绝不靠大幅挺腰后仰变成上斜推胸；起始沉肩，但推过头顶时必须允许肩胛骨自然向上旋转"
    ],
    "coreBiomechanics": [
      "调整座椅使握把起始高度约与下巴/锁骨平齐（勿调太低导致底部肩前囊过度牵拉），手肘始终位于手腕正下方",
      "若当天固定器械轨迹令肩部有丝毫卡顿或不适，立即无缝切换前置中立握双哑铃推举（二选一不叠加，重量不直接换算）"
    ],
    "quickTags": [
      "习惯肩推机·全握",
      "习惯肩推机·对握",
      "5/10kg轻试无痛"
    ],
    "substitutes": [
      {
        "id": "前置中立握双哑铃推举",
        "label": "前置中立握双哑铃推举",
        "reason": "器械排队或固定轨迹肩部不适时首选无痛平替",
        "tagValue": "替：前置中立双哑铃肩推"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "绳索水平划船（私教版）": {
    "shortName": "绳索水平划船",
    "muscleGroup": "中背菱形肌 · 背阔肌",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "上半身静止如雕塑 · 挺胸收肩胛拉向小腹",
    "myInsights": [
      "私教结课专场确立第一铁律：『现阶段上半身尽可能像雕塑一样纹丝不动』！保持挺胸抬头（不挺腰），绝不为冲重量前后摇摆借力",
      "双手握窄距对握 V 把『偏上半部』（避免握太低导致拉动时耸肩），四指如钩不死攥，稳稳把 V 把拉向小腹/肚脐而非胸口",
      "启动时先感受双侧肩胛骨主动向脊柱中间后缩，再由大臂贴紧躯干、手肘向身后带动，末端挤压背部 1 秒",
      "不同绳索机台滑轮倍比手感差异很大，务必点选标签记录当次机台，与上肢 A 胸托划船分开追踪"
    ],
    "coreBiomechanics": [
      "双脚踩实踏板、膝盖微屈不锁死，坐直后维持约 5°–10° 固定微后倾角并收紧腹核心锁住骨盆",
      "离心回程上半身依然保持静止不前扑，手臂受控前伸允许肩胛骨自然打开拉伸菱形肌"
    ],
    "quickTags": [
      "习惯机台·窄V把",
      "另一机台·窄V把",
      "上半身完全静止"
    ],
    "substitutes": [
      {
        "id": "单手哑铃俯身划船",
        "label": "单手哑铃俯身划船（结课最爱）",
        "reason": "绳索机拥挤或强化单侧背感的第一黄金平替",
        "tagValue": "替：单手哑铃俯身划船"
      },
      {
        "id": "胸托划船",
        "label": "胸托划船",
        "reason": "绳索与哑铃区均拥挤时器械水平拉平替",
        "tagValue": "替：胸托划船"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "器械推胸（私教版）": {
    "shortName": "器械推胸",
    "muscleGroup": "胸大肌 · 三头/前束",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "握把卡最后一格 · 挺胸沉肩手肘水平前推",
    "myInsights": [
      "第 4 轮实战关键发现：把该机型『握把调节卡到最后一格』胸大肌起始拉伸与发力感最明显！固定同机同格位追踪",
      "正式组前先做 1 组 `15kg × 10` 热身找准卧推同款夹胸发力感；排在两次背部拉类之间，刚好给握力与背阔肌提供恢复窗口",
      "像卧推一样把胸向前挺、肩向后下收稳贴椅背，严禁耸肩或挺腰；全握稳腕，想『用手肘水平向前推拢』，肘部保持水平绝不向下掉肘！",
      "自主训练仅精炼做 2 组 × 8–12 次 @ RIR 2–3，不把私教辅助强推或单次 10 组力竭当作基线"
    ],
    "coreBiomechanics": [
      "调整座椅高度使握把对准中下胸线，大臂与躯干呈约 45°–70° 夹角（掉肘会变成前束斜推，抬肘过高易夹肩）",
      "推至肘关节接近伸直即停（不猛撞锁死），回放慢控 2–3 秒保持肩胛后缩贴背不前耸"
    ],
    "quickTags": [
      "握把卡最后一格",
      "同机标准格",
      "15kg热身已做"
    ],
    "substitutes": [
      {
        "id": "平板哑铃卧推",
        "label": "平板哑铃卧推",
        "reason": "推胸机被占时自由重量胸推平替",
        "tagValue": "替：平板哑铃卧推"
      },
      {
        "id": "史密斯机上斜卧推",
        "label": "史密斯机上斜卧推",
        "reason": "私教已找准发力感的上胸替代方案",
        "tagValue": "替：史密斯机上斜卧推"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "高位下拉／辅助引体（二选一）": {
    "shortName": "下拉／辅助引体",
    "muscleGroup": "背阔肌 · 上背肌群",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "沉肩钩握肘垂直下拉 · 标记靠里或靠外机",
    "myInsights": [
      "严格二选一做 3 组（绝不叠加）：做高位下拉目标 8–12 次，做辅助引体目标 5–8 次；已实测 40kg 助力引体能完成且发力感与下拉形成极好互补",
      "选高位下拉时必点标签区分『靠里机（略轻）／靠外机』与『宽握／中立对握』（中立对握更省前臂，与上肢 A 宽握分开记重）",
      "下拉坚持四指如钩不死抓、挺胸沉肩不挺腰，肩胛先下沉回旋再由手肘垂直往下插向裤兜；辅助引体则收紧核心控制身体不前后晃"
    ],
    "coreBiomechanics": [
      "辅助引体机注意『配重数值越大＝托举助力越大＝实际越轻』，进阶方向是打满 3×8 后逐步减小助力配重迈向自重引体",
      "无论下拉还是引体，底部充分收缩腋下背阔肌，回程受控伸展手臂允许肩胛自然上旋拉伸"
    ],
    "quickTags": [
      "靠里机·宽握正握",
      "靠里机·中立对握",
      "靠外机·宽握正握",
      "40kg辅助引体",
      "35kg辅助引体"
    ],
    "substitutes": [
      {
        "id": "辅助引体向上",
        "label": "切换：辅助引体向上（5–8次）",
        "reason": "二选一专项突破闭链引体模式",
        "tagValue": "选：辅助引体向上"
      },
      {
        "id": "高位下拉（中立／宽握）",
        "label": "切换：高位下拉（8–12次）",
        "reason": "二选一专注垂直拉背阔肌稳定渐进",
        "tagValue": "选：高位下拉"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "哑铃反向飞鸟": {
    "shortName": "哑铃反向飞鸟",
    "muscleGroup": "肩后束 · 中上背",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "头回正掌心相对 · 后束驱动微屈肘斜后展",
    "myInsights": [
      "第 2–4 轮实战关键纠偏：改内旋握法（掌心朝后）易缩窄肩峰空间导致卡住感，固定采用最舒适无痛的『中立握（掌心相对）』！",
      "正式组前必用每手 2kg 轻试 6–8 次找准无痛轨迹；小哑铃跳档跨度大（4→6kg），一旦耸肩借力宁可退回慢放，先稳满 3×15 再升重",
      "头颈自然回正绝不往前探头，微屈肘固定角度，想『用三角肌后束把大臂向两侧斜后方远处推开』，绝不靠猛夹肩胛骨或甩腰完成"
    ],
    "coreBiomechanics": [
      "髋铰链俯身至躯干接近平行地面（或胸口轻靠上斜凳消除下背负担），肩膀下沉远离耳朵",
      "展开至大臂接近躯干平面即可（超过躯干过多易转为菱形肌死夹肩胛），慢速受控回落保持后束张力"
    ],
    "quickTags": [
      "掌心相对(中立握)",
      "2kg轻试无痛",
      "上斜凳胸托版"
    ],
    "substitutes": [],
    "barWeight": null,
    "barLabel": null
  },
  "哑铃锤式弯举": {
    "shortName": "哑铃锤式弯举",
    "muscleGroup": "肱肌 · 肱桡肌/二头",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "左手起手掌心相对 · 肘贴肋骨稳腕不甩动",
    "myInsights": [
      "为背肩重点加量腾出总时间，上肢 B 锤式弯举仅高效精做 1 组 × 8–12 次（RIR 2–3，不追求力竭）",
      "实战确认左手明显比右手吃力（双手同举左手很勉强）：务必『左手起手单手轮流做』，左手做几个右手就做几个，严禁甩腰借力",
      "全程保持掌心相对（中立锤式握），手腕坚挺不上下折腕，重点强化二头深层肱肌与小臂肱桡肌厚度"
    ],
    "coreBiomechanics": [
      "沉肩直立，大臂贴紧身体侧面垂直地面，仅以肘关节做屈伸铰链运动",
      "顶峰微停半秒，离心慢放 2 秒完全伸展肘关节，同时提升拉类动作的握持耐力底座"
    ],
    "quickTags": [
      "左手起手·单手轮流",
      "双手同步中立握"
    ],
    "substitutes": [
      {
        "id": "普通哑铃弯举",
        "label": "普通哑铃弯举",
        "reason": "同器械旋后握替代",
        "tagValue": "替：普通哑铃弯举"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "死虫式（手臂身侧）": {
    "shortName": "死虫式",
    "muscleGroup": "深层核心 · 腰盆抗伸展",
    "unitType": "bodyweight",
    "weightStep": 0,
    "repStep": 1,
    "repUnit": "次/侧",
    "restWarmupSec": 30,
    "restWorkSec": 60,
    "holdTimerSec": null,
    "flashCue": "腰背死死贴紧地面 · 呼气慢伸腿绝不拱腰",
    "myInsights": [
      "手臂贴身侧版对肩关节完全零压力！上肢 B 核心只选做 1 组（死虫式、Bear Plank 或平板支撑三选一即可，不必重复叠加）",
      "全程把下背部压实地面不留空隙，呼气肋骨下沉同时缓慢向前下方伸出单腿，一旦腰部开始拱起离地立即减小腿下放幅度",
      "若训练时间紧迫或已满 85 分钟，按恢复优先原则直接跳过"
    ],
    "coreBiomechanics": [
      "仰卧屈髋屈膝各 90°（小腿平行地面），主动微卷骨盆压平腰椎生理空隙后再启动交替伸腿",
      "动作越慢越有效（伸出 2–3 秒、收回 2 秒），严禁屏气或快速乱蹬腿"
    ],
    "quickTags": [
      "手臂贴身侧标准版",
      "对侧手脚同步版"
    ],
    "substitutes": [
      {
        "id": "四点支撑抬膝（Bear Plank）",
        "label": "四点支撑抬膝（Bear Plank 25s）",
        "reason": "瑜伽垫区拥挤或不愿躺地时等长抗伸展平替",
        "tagValue": "替：Bear Plank"
      },
      {
        "id": "平板支撑",
        "label": "平板支撑（骨盆微后倾 40s）",
        "reason": "快速抗伸展核心二选一平替",
        "tagValue": "替：平板支撑"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "俯卧撑（可选）": {
    "shortName": "俯卧撑（可选）",
    "muscleGroup": "胸大肌 · 三头/前锯肌",
    "unitType": "bodyweight",
    "weightStep": 0,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "躯干成板不塌腰 · 大臂斜45°受控推起",
    "myInsights": [
      "纯可选加餐动作（不计入每轮 61 组基础工作量）：仅在精力充沛、肩部零不适且时间宽裕时做 1–2 组 × 6–10+ 次 @ RIR ≥ 3",
      "当天已完成器械推胸，一旦感到肩累、时间超标或开始打哈欠，直接果断省略，绝不模仿私教课末硬顶 20 次力竭！"
    ],
    "coreBiomechanics": [
      "双手略宽于肩全掌撑地，夹臀收腹使头、背、臀、脚跟连成刚性直线（不塌腰不撅臀），大臂与身体呈 45°–60° 夹角",
      "胸部受控下降至接近地面，推起顶端顺势推满肩胛（激活前锯肌稳固肩带）"
    ],
    "quickTags": [
      "地面标准自重",
      "上斜扶凳减重",
      "精力充沛选做"
    ],
    "substitutes": [],
    "barWeight": null,
    "barLabel": null
  },
  "杠铃罗马尼亚硬拉": {
    "shortName": "杠铃 RDL",
    "muscleGroup": "腘绳肌 · 臀大肌/后链",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 180,
    "holdTimerSec": null,
    "flashCue": "屁股向后顶杠贴腿 · 小腿垂直顶端不顶腰",
    "myInsights": [
      "下肢 B 唯一重型髋铰链主项（已取消山羊挺身防下背疲劳重叠）：膝微屈固定、小腿近似垂直，脑子里只想着『用屁股水平向后顶墙』而非弯腰往下够！",
      "杠铃全程紧贴大腿与小腿前侧滑行，下放至大腿后侧腘绳肌明显拉紧且腰背平直即停；髋伸站直即停，最顶端严禁继续挺肚子向前顶腰反弓",
      "50kg 以上末组常出现『腿还有劲、手快抓不住滑杠』：正式组直接戴防滑手套（或助力带）稳握，别让握力卡住后链力量突破！"
    ],
    "coreBiomechanics": [
      "起杠站稳后沉肩收紧背阔肌（把杠拉贴大腿防前飘增加腰椎剪切力），大口蓄气建立刚性腹压后再启动髋后移",
      "双脚全掌均匀踩地（重心在足中偏脚跟），严禁为了杠铃碰地面而牺牲腰椎中立弓背"
    ],
    "quickTags": [
      "戴手套稳握",
      "徒手正握",
      "助力带辅助"
    ],
    "substitutes": [
      {
        "id": "哑铃罗马尼亚硬拉",
        "label": "哑铃罗马尼亚硬拉",
        "reason": "杠铃架全部占用时同模式髋铰链平替",
        "tagValue": "替：哑铃RDL"
      }
    ],
    "barWeight": 20,
    "barLabel": "空杆20"
  },
  "股四头辅助（三选一）": {
    "shortName": "股四头辅助(三选一)",
    "muscleGroup": "股四头肌 · 臀腿协同",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "优先哈克踩稳踏板 · 背贴紧垫底部禁弹震",
    "myInsights": [
      "下肢 B 严格三选一仅做 2 组（绝不叠加）：当前主力固定『哈克深蹲（8–10次）』，若排队则切『倒蹬腿举（8–10次）』或『坐姿腿屈伸（10–15次）』，必点标签记明机型！",
      "哈克机靠背固定了整个躯干，省去自由杠铃深蹲的核心稳定消耗，因此负重明显大于自由深蹲（如哈克 70–80kg vs 深蹲 57.5kg）属完全正常的生物力学现象",
      "脚全掌踩稳踏板、下背与臀部全程紧贴靠垫，受控下蹲至固定深度，底部绝不弹震借力"
    ],
    "coreBiomechanics": [
      "哈克深蹲与倒蹬腿举属髋膝复合蹲类（兼顾股四头与臀），坐姿腿屈伸属纯膝伸展孤立股四头，三者杠杆与配重不可直接换算",
      "蹬起顶端膝关节保留微屈张力，严禁在大重量下咔哒超伸锁死膝盖"
    ],
    "quickTags": [
      "哈克深蹲",
      "倒蹬腿举机",
      "坐姿腿屈伸"
    ],
    "substitutes": [
      {
        "id": "哈克深蹲",
        "label": "选用：哈克深蹲（8–10次）",
        "reason": "当前主力复合股四头训练机型",
        "tagValue": "哈克深蹲"
      },
      {
        "id": "倒蹬腿举机",
        "label": "选用：倒蹬腿举机（8–10次）",
        "reason": "哈克深蹲机占用时复合蹲类平替",
        "tagValue": "替：倒蹬腿举机"
      },
      {
        "id": "坐姿腿屈伸",
        "label": "选用：坐姿腿屈伸（10–15次）",
        "reason": "RDL后下背或全身较累时零脊柱压力孤立平替",
        "tagValue": "替：坐姿腿屈伸"
      }
    ],
    "barWeight": 0,
    "barLabel": "纯挂片"
  },
  "前臂支撑罗马椅举膝": {
    "shortName": "罗马椅前臂举膝",
    "muscleGroup": "下腹腹直肌 · 骨盆控制",
    "unitType": "bodyweight",
    "weightStep": 0,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "沉肩撑稳卷骨盆 · 慢放3秒防惯性摆荡",
    "myInsights": [
      "已能轻松稳满 3×15：进阶关键不是做更快更多，而是『主动把骨盆向上卷起（膝盖找胸口）』并放慢离心下放 2–3 秒控制在 10–15 次高质量收缩",
      "排在重型 RDL 之后手部与前臂常感压力较大；若当天手酸握不稳或肩带不适，直接一键切换地面『仰卧反向卷腹』，下腹刺激完全等价且零手部负担！"
    ],
    "coreBiomechanics": [
      "双前臂压实软垫、主动沉肩推撑（严禁耸肩把体重死挂在肩关节囊上），后背贴稳靠垫防止前后晃荡借惯性",
      "仅抬大腿至水平主要练髂腰肌，只有继续向上微卷尾骨离开靠垫才能真正充分缩短腹直肌下段"
    ],
    "quickTags": [
      "罗马椅前臂支撑",
      "慢放3秒离心",
      "改仰卧反向卷腹"
    ],
    "substitutes": [
      {
        "id": "仰卧反向卷腹",
        "label": "地面仰卧反向卷腹",
        "reason": "RDL后手部前臂疲劳或肩不适时零握力首选平替",
        "tagValue": "替：仰卧反向卷腹"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "侧平板支撑": {
    "shortName": "侧平板支撑",
    "muscleGroup": "腹内外斜肌 · 腰方肌",
    "unitType": "sec",
    "weightStep": 0,
    "repStep": 5,
    "repUnit": "秒/侧",
    "restWarmupSec": 45,
    "restWorkSec": 60,
    "holdTimerSec": 45,
    "perSideHold": true,
    "flashCue": "肘在肩正下成直线 · 右侧不适立即改屈膝",
    "myInsights": [
      "检查支撑侧手肘是否严格位于肩膀正下方（肘偏外会形成斜推剪切力，极易引发侧背近腋下拉扯感）",
      "实战安全红线：此前右侧支撑曾出现侧背靠近手臂处轻微拉扯不适（左臂完全正常）；一旦右侧仍有拉扯感，右侧立即改做『屈膝侧平板』或『仰卧侧向触踝』，无痛优先绝不硬撑！"
    ],
    "coreBiomechanics": [
      "头、胸廓、骨盆与双腿连成一条刚性垂直平面（骨盆不前倾撅臀也不下掉），前臂主动推地沉肩稳住肩胛",
      "双脚可上下叠放或前后错开踩地增加稳定基底，全程保持自然呼吸撑满目标秒数"
    ],
    "quickTags": [
      "直腿标准版",
      "右侧改屈膝侧平板",
      "右侧改仰卧触踝"
    ],
    "substitutes": [
      {
        "id": "屈膝侧平板／仰卧侧向触踝",
        "label": "屈膝侧平板／仰卧侧向触踝",
        "reason": "右侧支撑出现侧背拉扯不适时无痛安全替代",
        "tagValue": "替：屈膝侧平板/侧向触踝"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "单手哑铃俯身划船": {
    "shortName": "单手哑铃划船",
    "muscleGroup": "背阔肌 · 中背菱形肌",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次/侧",
    "restWarmupSec": 45,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "底端肩胛挂身前 · 先回旋肩胛再贴身向后划",
    "myInsights": [
      "2026-11-06 私教毕业专场最惊艳动作！一手一膝稳撑平凳形成三角底座，彻底解放腰椎压力，单侧背部收缩感甚至明显优于双手俯身划船",
      "底端持铃手自然下垂，让肩胛骨不用力『挂在身前』充分拉长背阔肌",
      "启动严格执行结课真传：先动肩胛骨向脊柱后方回旋收拢，紧接着大臂贴紧身体向后上方（腰际）划起；手指如钩挂住哑铃，绝不死攥出青筋！"
    ],
    "coreBiomechanics": [
      "支撑侧手掌置于肩正下方、脊柱保持水平中立不扭转，弱侧起手先做 8–12 次/侧 @ RIR 2–3",
      "划动轨迹呈弧线朝同侧髋/腰兜走（而非垂直耸肩拉向胸口），慢放 2 秒还原"
    ],
    "quickTags": [
      "单手单膝撑凳",
      "三点扶架弓步支撑",
      "弱侧起手"
    ],
    "substitutes": [
      {
        "id": "绳索水平划船（私教版）",
        "label": "切回：坐姿绳索水平划船",
        "reason": "绳索机空出时切回原计划动作",
        "tagValue": "绳索水平划船"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": 14,
    "fallbackReps": 10,
    "fallbackHint": "11-06结课私教体感极佳 · 建议每手 12–16 kg 起试"
  },
  "平板哑铃卧推": {
    "shortName": "平板哑铃卧推",
    "muscleGroup": "胸大肌 · 三头/前束",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "全握稳腕沉肩夹背 · 大臂45°受控推拢",
    "myInsights": [
      "杠铃卧推架与推胸机均排队时的黄金自由重量平替（注意记录『每手哑铃 kg』，不与杠铃总重直接换算）",
      "延续私教推胸核心：挺胸沉肩贴紧凳面（不挺腰），全握稳腕，大臂与躯干保持 45°–60° 斜角，想『用手肘向上向内推拢胸肌』"
    ],
    "coreBiomechanics": [
      "起铃与收铃借大腿顶送躺下/坐起，绝不在躺姿肩外展极限直接往两侧丢重哑铃防拉伤肩前囊",
      "底部哑铃下放至胸侧略有温和拉伸感即推起，顶端两铃靠近但不猛撞泄力"
    ],
    "quickTags": [
      "每手哑铃记重",
      "大臂45°护肩"
    ],
    "substitutes": [
      {
        "id": "杠铃卧推",
        "label": "切回：杠铃卧推",
        "reason": "卧推架空出时切回力量主项",
        "tagValue": "杠铃卧推"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": 14,
    "fallbackReps": 10,
    "fallbackHint": "按当前卧推45kg实力 · 建议每手 14–16 kg 起试"
  },
  "史密斯机上斜卧推": {
    "shortName": "史密斯上斜卧推",
    "muscleGroup": "胸大肌上束 · 前束/三头",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "挺胸收肩不耸肩 · 落上胸锁骨下稳推不撞锁",
    "myInsights": [
      "私教胸课已建立良好上胸发力感！当坐姿器械推胸排队时可做 2 组 × 8–12 次 @ RIR 2–3 平替（二选一不叠加）",
      "史密斯导轨固定且配重与自由杠铃不同，务必独立从轻重量试起，把胸挺起、肩向后下收稳不耸肩"
    ],
    "coreBiomechanics": [
      "上斜凳调至约 30°（勿超过 45° 否则主要由肩前束接管），调整凳位使横杆垂直落在锁骨下方 3–5cm 上胸处",
      "底部小臂垂直地面，推起接近伸直即停，调好史密斯限位卡扣保安全"
    ],
    "quickTags": [
      "30°上斜凳",
      "限位卡扣到位",
      "按加片总重记"
    ],
    "substitutes": [
      {
        "id": "器械推胸（私教版）",
        "label": "切回：器械推胸（私教版）",
        "reason": "推胸机空出时切回原计划动作",
        "tagValue": "器械推胸"
      }
    ],
    "barWeight": 20,
    "barLabel": "史密斯杆20"
  },
  "辅助引体向上": {
    "shortName": "辅助引体向上",
    "muscleGroup": "背阔肌 · 上背/核心协调",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "沉肩启动身体不晃 · 手肘垂直下拉过下巴",
    "myInsights": [
      "迈向长期目标『标准自重引体向上』的专项桥梁！第 4 轮末已实测 40kg 助力能顺利拉起，闭链拉动体感与高位下拉形成绝佳互补",
      "注意记录的是『器械助力配重 kg』（数字越小代表助力越少、实力越强！），上肢 B 若选做则做 3 组 × 5–8 次 @ RIR 2–3，不与下拉叠加",
      "握法延续下拉心得：四指勾牢不死攥，先沉肩启动肩胛下回旋，再把肘垂直拉向肋骨两侧"
    ],
    "coreBiomechanics": [
      "双膝跪稳助力垫、夹臀收腹保持躯干刚性不摆荡，拉至下巴过杠高度微停，慢放 2–3 秒到底充分伸展背阔肌",
      "下器械时先让助力垫完全回到最高点再单脚踏稳踏板，防止配重垫突然弹起"
    ],
    "quickTags": [
      "40kg助力·宽握",
      "40kg助力·中立对握",
      "35kg助力·进阶"
    ],
    "substitutes": [
      {
        "id": "高位下拉（中立／宽握）",
        "label": "切回：高位下拉",
        "reason": "辅助引体机占用时切回高位下拉",
        "tagValue": "高位下拉"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": 40,
    "fallbackReps": 8,
    "fallbackHint": "12-08曾用 40kg 助力试做 · 目标 3×5–8"
  },
  "哑铃颈后臂屈伸": {
    "shortName": "哑铃臂屈伸",
    "muscleGroup": "肱三头肌（长头）",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "大臂贴耳固定朝上 · 肋骨收住纯伸肘发力",
    "myInsights": [
      "绳索龙门架排队时的三头备选平替（推荐坐姿双手共托一只哑铃做颈后臂屈伸，比旧版 4kg 单手俯身后伸更稳定、对三头长头拉伸更足）",
      "务必先用轻重量确认肩肘完全无痛无弹响；若过头姿势肩紧不适，可改俯身双手/单手哑铃臂屈伸并在标签注明，版本分开记重"
    ],
    "coreBiomechanics": [
      "坐直收紧腹核心抑制肋骨外翻挺腰，大臂夹在耳侧朝上相对固定，仅屈肘把哑铃缓慢下放至脑后，再靠三头收缩伸直小臂",
      "手腕保持中立稳定托牢哑铃内盘，下放与推起全程避开后脑勺"
    ],
    "quickTags": [
      "双手共托单哑铃",
      "单手俯身臂屈伸"
    ],
    "substitutes": [
      {
        "id": "绳索三头下压（双手绳索）",
        "label": "切回：双手绳索三头下压",
        "reason": "绳索机空出时切回发力感最佳首选",
        "tagValue": "双手绳索三头下压"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": 6,
    "fallbackReps": 12,
    "fallbackHint": "10-19曾做每手4kg×16/16 · 现建议每手 6 kg 起试"
  },
  "哈克深蹲": {
    "shortName": "哈克深蹲",
    "muscleGroup": "股四头肌 · 臀大肌",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "背臀贴紧靠垫 · 全掌踩稳受控到底不弹震",
    "myInsights": [
      "下肢 B『股四头辅助三选一』当前头号主力（2 组 × 8–10 次 @ RIR 2–3）！已从 40kg 一路稳健突破至 70kg+ 仍游刃有余",
      "靠背锁稳了躯干，省去自由杠铃深蹲核心平衡负担，负重高于自由深蹲属正常现象；按双侧加片总重同机一致追踪",
      "双脚全掌踩稳踏板中下部，受控下蹲至大腿与踏板平行或略深，底部绝对禁止弹震借力，收杠务必确认安全把手扣死"
    ],
    "coreBiomechanics": [
      "全程保持下背与骶骨紧贴背垫（不蹲到骨盆卷起离开靠垫），膝盖严格顺脚尖方向推进不内扣",
      "蹬起顶端保留膝关节微屈，绝对禁止大重量下锁死超伸膝关节"
    ],
    "quickTags": [
      "哈克深蹲机",
      "双侧加片总重",
      "安全扣已锁"
    ],
    "substitutes": [
      {
        "id": "倒蹬腿举机",
        "label": "倒蹬腿举机",
        "reason": "哈克深蹲机被占时同属复合蹲类平替",
        "tagValue": "替：倒蹬腿举机"
      },
      {
        "id": "坐姿腿屈伸",
        "label": "坐姿腿屈伸",
        "reason": "RDL后下背疲劳时纯孤立股四头平替",
        "tagValue": "替：坐姿腿屈伸"
      }
    ],
    "barWeight": 0,
    "barLabel": "纯挂片"
  },
  "高脚杯哑铃深蹲": {
    "shortName": "高脚杯深蹲",
    "muscleGroup": "股四头肌 · 核心抗前倾",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "胸前托铃沉肩蓄腹压 · 蹲至大腿平行地面",
    "myInsights": [
      "早期私教下肢课用 20kg 哑铃练过约 3 组：非常适合深蹲架满员应急，或久未练腿用来唤醒髋膝协调与竖直躯干",
      "正确理解私教提示『大小腿约 90°（大腿平行地面）即可』：这是保证骨盆不眨眼塌腰的阶段控制目标，每组保持深度一致即可"
    ],
    "coreBiomechanics": [
      "双手虎口向上在胸骨前紧贴托住单只哑铃一端（手肘朝下微内收，哑铃贴近胸口勿前悬拉扯下背）",
      "蓄气稳住腹压，双膝顺脚尖外展，蹲至大腿平行地面后全掌踩地稳健推起"
    ],
    "quickTags": [
      "胸前双手托单铃",
      "可控平行深度"
    ],
    "substitutes": [
      {
        "id": "杠铃深蹲",
        "label": "切回：杠铃深蹲",
        "reason": "深蹲架空出时切回主项",
        "tagValue": "杠铃深蹲"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": 20,
    "fallbackReps": 10,
    "fallbackHint": "私教课曾用 20 kg 哑铃 · 建议 20–24 kg × 10–12"
  },
  "保加利亚分腿蹲": {
    "shortName": "保加利亚分腿蹲",
    "muscleGroup": "臀大肌 · 股四头/单腿稳定",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次/腿",
    "restWarmupSec": 60,
    "restWorkSec": 150,
    "holdTimerSec": null,
    "flashCue": "弱侧起手重心在后髋前脚 · 垂直下沉不前冲",
    "myInsights": [
      "第 1 周自主曾做徒手与 5kg×8/腿：因后脚架高在平凳上，单腿负荷比例与平衡难度高于原地分腿蹲，切换时先从徒手或小哑铃试重",
      "同样坚持『弱侧起手先做』、只做 2 组 × 8–10 次/腿 @ RIR 2–3，把 85% 以上重心放在前脚全脚掌，后脚背仅轻搭凳边防滑"
    ],
    "coreBiomechanics": [
      "前脚站距可先坐在凳边伸直腿定位脚跟落点，起身微调使底部大腿接近平行、躯干自然微前倾 15° 左右",
      "前膝对准第二脚趾方向稳定跟踪不内扣，后脚绝对不要猛蹬凳面抢发力"
    ],
    "quickTags": [
      "弱侧起手·徒手",
      "弱侧起手·每手哑铃",
      "单手扶架稳平衡"
    ],
    "substitutes": [
      {
        "id": "原地分腿蹲（私教版）",
        "label": "切回：原地分腿蹲（私教版）",
        "reason": "切回更易标准化渐进的原地分腿蹲",
        "tagValue": "原地分腿蹲"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "倒蹬腿举机": {
    "shortName": "倒蹬腿举机",
    "muscleGroup": "股四头肌 · 臀大肌",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "下背臀部死贴靠垫 · 膝对脚尖顶端不锁死",
    "myInsights": [
      "下肢 B『股四头辅助三选一』经典备选（第 1 周曾做 40–50kg×10）：仅做 2 组 × 8–10 次 @ RIR 2–3，与哈克深蹲、腿屈伸分开记重不叠加",
      "安全第一铁律：下放深度以下背和骶骨『绝对不卷起离开靠垫』为红线（下背一旦卷离垫面极易在负重下挤压腰椎间盘）！"
    ],
    "coreBiomechanics": [
      "双脚与肩同宽全掌踩稳踏板中部，蹬起顶端膝关节必须保留微屈，绝对禁止锁死超伸膝盖；收组必须确认两侧安全限位栓挂牢后再松腿",
      "双手握紧座椅两侧扶手将臀背拉贴在坐垫上，离心下放 2 秒不弹底"
    ],
    "quickTags": [
      "45°倒蹬腿举机",
      "水平坐姿腿举机",
      "安全栓已扣牢"
    ],
    "substitutes": [
      {
        "id": "哈克深蹲",
        "label": "切换：哈克深蹲",
        "reason": "哈克机空出时切回主力选项",
        "tagValue": "哈克深蹲"
      },
      {
        "id": "坐姿腿屈伸",
        "label": "切换：坐姿腿屈伸",
        "reason": "改用纯孤立股四头训练",
        "tagValue": "替：坐姿腿屈伸"
      }
    ],
    "barWeight": 0,
    "barLabel": "纯挂片"
  },
  "坐姿腿弯举": {
    "shortName": "坐姿腿弯举",
    "muscleGroup": "腘绳肌（长头更高拉伸）",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "大腿压垫锁紧 · 背贴椅背慢放离心不弹震",
    "myInsights": [
      "第 3 轮曾因俯卧机故障实测 25→27.5kg×12 顺畅平替！务必点选标签标明『坐姿腿弯举机』，不与俯卧腿弯举机重量直接混算",
      "坐姿髋关节屈曲约 90°，腘绳肌在髋端已被预先拉长，生理力学研究证实对腘绳肌肥大刺激极佳，务必把大腿上方压腿垫卡紧锁死！"
    ],
    "coreBiomechanics": [
      "调好靠背使膝关节正对器械转轴，踝垫置于跟腱上方，后背与臀部贴紧靠背不前滑",
      "勾腿到底停顿半秒，离心慢放 2–3 秒充分感受大腿后侧拉伸，不猛放撞击配重片"
    ],
    "quickTags": [
      "坐姿腿弯举机",
      "压腿垫卡紧"
    ],
    "substitutes": [
      {
        "id": "俯卧腿弯举",
        "label": "切回：俯卧腿弯举",
        "reason": "俯卧机恢复可用时切回常规追踪机型",
        "tagValue": "俯卧腿弯举机"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "单手哑铃垫片单腿提踵": {
    "shortName": "哑铃垫片单腿提踵",
    "muscleGroup": "小腿腓肠肌 · 足踝稳定",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次/腿",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "前掌垫片扶稳墙架 · 上2秒停1秒慢放3秒",
    "myInsights": [
      "第 1 轮下肢 A 实测单手 6kg×15/15/腿顺畅达标！无需场馆台阶，找一片薄杠铃片垫在前脚掌下即可获得完整离心拉伸幅度",
      "同侧手持哑铃、另一只手轻扶深蹲架/墙面稳住平衡（仅平衡不借力上拉），史密斯机有人排队时随时零等待开练"
    ],
    "coreBiomechanics": [
      "前脚掌大脚趾球踩稳垫片边缘，严格执行上 2 秒、顶峰停 1 秒、慢放 2–3 秒至脚跟轻触地面前，严禁弹震",
      "弱侧腿先做 10–15 次，两腿无缝交替或微歇完成"
    ],
    "quickTags": [
      "前掌垫杠铃片",
      "平地扶架单手哑铃"
    ],
    "substitutes": [
      {
        "id": "史密斯机单腿提踵（垫高）／替代提踵",
        "label": "切回：史密斯机单腿提踵",
        "reason": "史密斯机空出时切回常规负重追踪版本",
        "tagValue": "史密斯机·前掌垫片"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "腿举机提踵": {
    "shortName": "腿举机提踵",
    "muscleGroup": "小腿腓肠肌",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "膝微屈绝不超伸锁死 · 慢放拉满顶峰停1秒",
    "myInsights": [
      "第 1 轮下肢 B 实测双腿 40→50kg×15 轻松顺手！后续做腿举机提踵可直接改『单腿 25–30kg × 10–15/腿』（或双腿升至 60–70kg），在标签标明单/双腿",
      "最重要安全红线：全程必须挂上腿举机最底端安全限位栓，且前脚掌踩踏板下缘时确保鞋底干燥防滑脱！"
    ],
    "coreBiomechanics": [
      "膝关节保持极轻微解锁（绝不完全反向超伸卡死膝盖），仅靠踝关节跖屈把踏板推远并停顿 1 秒",
      "缓慢回放 2–3 秒感受小腿与跟腱充分拉伸，禁止在底部快速弹震"
    ],
    "quickTags": [
      "腿举机·单腿提踵",
      "腿举机·双腿提踵",
      "安全栓全程挂护"
    ],
    "substitutes": [
      {
        "id": "史密斯机单腿提踵（垫高）／替代提踵",
        "label": "切回：史密斯机单腿提踵",
        "reason": "切回主力史密斯单腿提踵",
        "tagValue": "史密斯机·前掌垫片"
      }
    ],
    "barWeight": 0,
    "barLabel": "纯挂片"
  },
  "仰卧反向卷腹": {
    "shortName": "仰卧反向卷腹",
    "muscleGroup": "下腹腹直肌 · 骨盆后倾控制",
    "unitType": "bodyweight",
    "weightStep": 0,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 75,
    "holdTimerSec": null,
    "flashCue": "零握力负担 · 卷起尾骨离地慢放不砸腰",
    "myInsights": [
      "下肢 B 做完大重量 RDL 后若手部/前臂酸胀或罗马椅支撑肩不适，直接用本动作平替罗马椅举膝——完全零握力零肩部负担，下腹刺激百分百到位！",
      "关键在『卷尾骨』而非甩大腿：把膝盖朝胸口/下巴方向卷起，让臀部和骶尾骨真正离开瑜伽垫 3–5cm，慢放 3 秒一节节贴回地面"
    ],
    "coreBiomechanics": [
      "仰卧双手轻扶身侧地面或头后固定支撑物，全程保持屈膝约 90° 锁死角度",
      "下放底部大腿回到垂直地面附近（腰背仍紧贴垫面）即启动下一次卷起，不要把脚放太低导致腰椎反弓悬空"
    ],
    "quickTags": [
      "地面瑜伽垫版",
      "手扶身后稳固物",
      "慢放3秒离心"
    ],
    "substitutes": [
      {
        "id": "前臂支撑罗马椅举膝",
        "label": "切回：前臂支撑罗马椅举膝",
        "reason": "手部与肩带舒适时切回罗马椅举膝",
        "tagValue": "罗马椅前臂支撑"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": "自重",
    "fallbackReps": 12,
    "fallbackHint": "自重慢放骨盆微卷 12–15 次"
  },
  "前置中立握双哑铃推举": {
    "shortName": "前置中立哑铃推举",
    "muscleGroup": "肩前束 · 中束/三头",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "下巴前掌心相对 · 小臂垂直地面向上推",
    "myInsights": [
      "源自私教早期圆筒中立握推举的自主改良版（曾稳做每手 4kg×14/14）：掌心相对中立握对肩峰下空间最友好，是器械肩推不适或排队时的第一无痛平替！",
      "注意区分版本：这是『下巴/脸前起始中立握』，不与早期『身体两侧大力士起始（6kg）』或『圆筒总重（5kg）』或『器械肩推（20kg）』直接换算重量",
      "目标同样保持 RIR 3–4 无痛第一，双手全握稳腕，前臂始终垂直地面，想『手肘朝天花板推起』"
    ],
    "coreBiomechanics": [
      "优选有靠背的直立哑铃凳坐姿执行（减少腰背反弓代偿），挺胸收腹肋骨下沉",
      "手肘处于身前肩胛骨平面（约 30°–45° 内收），推过头顶时允许肩胛骨自然上旋，慢放回下巴高度"
    ],
    "quickTags": [
      "坐姿靠背·掌心相对",
      "站姿核心收紧",
      "轻试无痛"
    ],
    "substitutes": [
      {
        "id": "器械肩推（私教版）",
        "label": "切回：器械肩推（私教版）",
        "reason": "肩推机空出且肩部舒适时切回主力版本",
        "tagValue": "器械肩推"
      }
    ],
    "barWeight": null,
    "barLabel": null
  },
  "哑铃罗马尼亚硬拉": {
    "shortName": "哑铃 RDL",
    "muscleGroup": "腘绳肌 · 臀大肌",
    "unitType": "kg",
    "weightStep": 1,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 60,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "哑铃贴腿臀向后推 · 腰背平直顶端不顶腰",
    "myInsights": [
      "杠铃架全部满员时的同模式髋铰链平替（记录『每手哑铃 kg』，不与杠铃 RDL 总重直接混算）",
      "发力铁律与杠铃版完全一致：膝微屈固定、小腿近似垂直，靠『屁股向后顶墙』带动哑铃贴着大腿前外侧滑下，站直即停绝不向前顶腰"
    ],
    "coreBiomechanics": [
      "双手持铃置于大腿前外侧（约 45° 斜角握向），沉肩收紧背阔肌防止哑铃向前飘离身体拉扯腰椎",
      "下放至腘绳肌强烈拉伸且脊柱仍完全平直的位置（通常小腿上中段），臀腘协同推髋站直"
    ],
    "quickTags": [
      "每手哑铃记重",
      "戴手套/助力带稳握"
    ],
    "substitutes": [
      {
        "id": "杠铃罗马尼亚硬拉",
        "label": "切回：杠铃罗马尼亚硬拉",
        "reason": "杠铃空出时切回下肢B重型力量主项",
        "tagValue": "杠铃RDL"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": 18,
    "fallbackReps": 10,
    "fallbackHint": "按杠铃RDL水平 · 建议每手 18–20 kg × 8–10 起试"
  },
  "坐姿腿屈伸": {
    "shortName": "坐姿腿屈伸",
    "muscleGroup": "股四头肌（股直肌孤立）",
    "unitType": "kg",
    "weightStep": 2.5,
    "repStep": 1,
    "repUnit": "次",
    "restWarmupSec": 45,
    "restWorkSec": 120,
    "holdTimerSec": null,
    "flashCue": "膝轴对准转轴 · 顶峰停1秒慢放不甩腿",
    "myInsights": [
      "下肢 B『股四头辅助三选一』中的纯孤立零脊柱压力选项（2 组 × 10–15 次 @ RIR 2–3）：若当天重型 RDL 后下背或全身较疲惫、或哈克/腿举均排队，直接选它！",
      "坐姿髋屈位能专门强化深蹲/哈克较少充分收缩的股直肌，重量与哈克/腿举独立记录，绝不盲目上大重量猛踢猛甩"
    ],
    "coreBiomechanics": [
      "调整靠背前后位置使膝关节外侧正对器械圆盘旋转轴，脚踝垫置于脚背上方小腿下端，双手握把把臀背拉紧贴座",
      "平稳伸膝至完全伸直并在顶峰挤压股四头肌停顿 1 秒，离心慢放 2 秒不砸配重"
    ],
    "quickTags": [
      "坐姿腿屈伸机",
      "顶峰停顿1秒"
    ],
    "substitutes": [
      {
        "id": "哈克深蹲",
        "label": "切换：哈克深蹲",
        "reason": "哈克机空出且精力充沛时切回复合蹲类",
        "tagValue": "哈克深蹲"
      },
      {
        "id": "倒蹬腿举机",
        "label": "切换：倒蹬腿举机",
        "reason": "切换复合腿举模式",
        "tagValue": "替：倒蹬腿举机"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": 30,
    "fallbackReps": 12,
    "fallbackHint": "建议 25–35 kg × 12–15 摸底（RIR 2–3）"
  },
  "四点支撑抬膝（Bear Plank）": {
    "shortName": "四点支撑 Bear Plank",
    "muscleGroup": "深层核心 · 前锯肌稳肩",
    "unitType": "sec",
    "weightStep": 0,
    "repStep": 5,
    "repUnit": "秒",
    "restWarmupSec": 30,
    "restWorkSec": 60,
    "holdTimerSec": 25,
    "flashCue": "膝离地2厘米悬停 · 腰背平直呼吸稳腹压",
    "myInsights": [
      "上肢 B『死虫式』官方无痛高效率平替（1 组 × 20–30 秒即可）：不占大面积躺地空间，对肩关节零夹挤压力还能顺带激活前锯肌稳固肩胛！",
      "秘诀是双膝只轻轻抬离地面『2–3 厘米（塞进一张纸的高度）』静态悬停——膝盖抬越高越省力偷懒，越贴近地面腹横肌抗伸展张力越强"
    ],
    "coreBiomechanics": [
      "双手置于肩正下方、双膝置于髋正下方（四足跪姿90°），脚尖踩地推起双膝微离地，头、背、骨盆水平如桌面（背上像放了一杯水不洒）",
      "双手推地撑满上背不塌肩，肋骨下沉保持平缓均匀呼吸，满 25–30 秒高质量收工"
    ],
    "quickTags": [
      "膝离地2cm标准版",
      "25–30秒静态"
    ],
    "substitutes": [
      {
        "id": "死虫式（手臂身侧）",
        "label": "切回：死虫式（手臂身侧）",
        "reason": "切回仰卧动态抗伸展核心",
        "tagValue": "死虫式"
      },
      {
        "id": "平板支撑",
        "label": "切换：平板支撑（骨盆微后倾）",
        "reason": "切换前臂平板支撑",
        "tagValue": "替：平板支撑"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": null,
    "fallbackReps": 25,
    "fallbackHint": "抗伸展平替 · 膝离地2cm保持 25–30 秒"
  },
  "屈膝侧平板／仰卧侧向触踝": {
    "shortName": "屈膝侧平板／侧向触踝",
    "muscleGroup": "腹斜肌（无痛减压版）",
    "unitType": "sec",
    "weightStep": 0,
    "repStep": 5,
    "repUnit": "秒/侧",
    "restWarmupSec": 30,
    "restWorkSec": 60,
    "holdTimerSec": 35,
    "flashCue": "缩短力臂消除右侧拉扯 · 侧腹收缩全程无痛",
    "myInsights": [
      "专为解决『直腿侧平板右侧支撑时侧背近腋下拉扯不适』设计的安全无痛方案！可左侧照常直腿、右侧切屈膝侧平板（30–45秒），或双侧直接做仰卧侧向触踝",
      "屈膝侧平板通过下侧膝盖着地缩短了近一半重力力臂，大幅减轻肩背悬吊剪切力，同时让侧腹斜肌依然能纯净发力；若肩背仍不想承重，直接躺地做侧向触踝（计时 30–35 秒或慢控 15 次/侧）"
    ],
    "coreBiomechanics": [
      "屈膝侧平板：肘在肩正下方，双膝向后屈曲 90° 叠放，以肘与下侧膝盖为支点把髋顶起，头、胸、髋、膝在正面与侧面均成一直线",
      "仰卧侧向触踝：仰卧屈膝踩地、上背微卷离地（下背贴垫），靠左右侧腹交替收缩水平侧屈去轻触同侧脚踝，颈部放松不硬掰"
    ],
    "quickTags": [
      "屈膝侧平板(右侧无痛)",
      "双侧屈膝侧平板",
      "仰卧侧向触踝(零压肩)"
    ],
    "substitutes": [
      {
        "id": "侧平板支撑",
        "label": "切回：直腿侧平板支撑",
        "reason": "双侧完全无拉扯不适时切回标准直腿版",
        "tagValue": "直腿标准版"
      }
    ],
    "barWeight": null,
    "barLabel": null,
    "fallbackWeight": null,
    "fallbackReps": 35,
    "fallbackHint": "无痛侧腹平替 · 建议 30–40 秒/侧"
  }
};
  root.EXERCISES_DB = DB;
  if (typeof module !== 'undefined' && module.exports) module.exports = DB;
})(typeof window !== 'undefined' ? window : globalThis);
