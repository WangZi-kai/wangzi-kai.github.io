/* ============================================================
   数据层：五册 → 章 → 模型
   所有模型只有一个主归属；links 只存目标 id，不复制模型。
   ============================================================ */

const VOLUMES = [
  {
    id: 'bx1',
    name: '必修第一册',
    short: '必修一',
    chapters: [
      {
        name: '第一章 物质及其变化',
        models: [
          {
            id: 'bx1-colloid', section: '第一节 物质的分类及转化',
            name: '胶体分散系与丁达尔效应',
            types: ['分散系'], required: false,
            params: [
              ['分散质粒子', '溶液 <1 nm；胶体 1–100 nm；浊液 >100 nm'],
              ['体系性质', '胶体是介稳体系'],
              ['丁达尔效应', '胶粒对光线进行散射：胶体出现可见光路和散射点；溶液几乎不散射、无明显光路；浊液浑浊不透光，光被阻挡'],
              ['三层对照', '上层溶液 / 中层胶体（光路放大）/ 下层浊液；三条入射光分别对照'],
              ['散射规律', '胶体层内：同一束光、相同粒子数，粒径越大，散射光柱越亮、散射点越明显'],
              ['模型口径', '三层同时对照，胶体粒径—散射为定性示意；浊液按“浑浊不透光、强反射/阻挡”示意，不按真实比例；暗色背景仅用于衬托光路']
            ],
            pitfall: '胶体不是“胶状物”；溶液、胶体、浊液的本质区别是分散质粒子大小。丁达尔效应可区分胶体与溶液，但不能据此判断胶体一定是某类物质。胶体可见光路来自胶粒对光线的散射，不是胶体本身“会发光”。',
            note: '本模型按从上到下三层同时对照：上层溶液几乎不散射、无明显光路；中层胶体把光路区域放大，胶粒对光线进行散射，形成可见光路和散射点；下层浊液浑浊不透光，激光被迎光面阻挡/反射。暗色背景仅用于衬托光路。不涉及胶粒带电、聚沉等选必内容。',
            builder: 'colloid', args: {},
            links: []
          },
          {
            id: 'bx1-hydration', section: '第二节 离子反应',
            name: 'NaCl 溶解与水合离子示意',
            types: ['分散系'], required: false,
            params: [
              ['Na⁺ 水合', '水分子 O 朝向 Na⁺'],
              ['Cl⁻ 水合', '水分子 H 朝向 Cl⁻'],
              ['电离条件', '溶于水或熔融，不需通电'],
              ['模型口径', '水分子个数与取向为示意']
            ],
            pitfall: '水合离子不是新化合物；电离不是通电才发生。不要画成固定个数水分子“包裹”离子，教材只要求示意水合作用。',
            note: '本模型是水合作用示意，不写水合数。',
            builder: 'hydration', args: {},
            links: []
          }
        ]
      },
      {
        name: '第四章 物质结构 元素周期律',
        models: [
          {
            id: 'bx1-atom', section: '第一节 原子结构与元素周期表',
            name: '原子结构示意（Na、Cl 的核外电子分层排布）',
            types: ['原子结构'], required: true,
            params: [
              ['Na 电子排布', '2、8、1'],
              ['Cl 电子排布', '2、8、7'],
              ['电子层', 'K、L、M，能量由内到外升高'],
              ['模型口径', '电子层球壳为示意，不是电子运动轨迹']
            ],
            pitfall: '电子层是示意，不是行星轨道；不要把电子层画成确定轨迹。原子轨道形状（s、p）是选必2 内容，本册不展开。',
            note: '本册只要求核外电子分层排布；电子云与原子轨道见选必2。',
            builder: 'atomShells', args: {},
            links: ['xb2-orbitals']
          },
          {
            id: 'bx1-ionic', section: '第三节 化学键',
            name: '离子键与 NaCl 晶体局部',
            types: ['化学键', '晶体'], required: true,
            params: [
              ['离子排列', 'Na⁺、Cl⁻ 交替排列'],
              ['配位数', '每个离子最近邻异种离子 6 个'],
              ['离子键本质', '阴、阳离子之间的静电作用'],
              ['化学式', 'NaCl 表示离子个数比 1∶1']
            ],
            pitfall: '离子键是静电作用，不是共用电子对；NaCl 化学式表示离子个数比，不是分子式；晶体中不存在 NaCl 分子。配位数 6，不要与 CsCl 的 8 混。',
            note: '本模型只做 3×3×3 局部晶体，用于说明离子键与配位数；晶胞与均摊法见选必2。',
            builder: 'ionNaCl', args: {},
            links: ['xb2-nacl']
          },
          {
            id: 'bx1-covalent', section: '第三节 化学键',
            name: '共价键的形成（H₂、HCl）',
            types: ['化学键'], required: true,
            params: [
              ['H₂', 'H—H，非极性共价键'],
              ['HCl', 'H—Cl，共用电子对偏向 Cl'],
              ['共价键本质', '原子间通过共用电子对形成的相互作用'],
              ['模型口径', '电子云为示意']
            ],
            pitfall: '不要提前讲杂化；HCl 中电子对偏向 Cl，但“键有极性≠分子有极性”留到选必2 深化。共价键不是简单的“电子云接触”。',
            note: '本册只要求共价键的形成与电子式；σ/π 键、杂化见选必2。',
            builder: 'covalent', args: {},
            links: ['xb2-sigma-ethylene']
          }
        ]
      }
    ]
  },
  {
    id: 'bx2',
    name: '必修第二册',
    short: '必修二',
    chapters: [
      {
        name: '第五章 化工生产中的重要非金属元素',
        models: [
          {
            id: 'bx2-sio4', section: '第三节 无机非金属材料',
            name: 'SiO₂ 晶体网络片段（硅氧四面体共顶点连接）',
            types: ['晶体'], required: false,
            params: [
              ['化学式', 'SiO₂ 表示 Si∶O = 1∶2 的原子个数比，不是分子式'],
              ['基本结构单元', 'SiO₄ 四面体：Si 位于中心，4 个 O 位于顶点'],
              ['连接方式', '相邻四面体共用顶点氧（每个 O 被 2 个四面体共用）'],
              ['Si 配位数', '4'],
              ['模型口径', '3 个 SiO₄ 四面体的局部片段；端氧在晶体中继续与 Si 相连（示意）']
            ],
            pitfall: 'SiO₂ 不是分子式，不能读成“一个硅加两个氧的分子”；SiO₄ 也不是孤立单元，必须通过共用氧连成空间网状。不要把四面体画成平面正方形，也不要把每个 O 都当成分属某一个 Si。',
            note: '本模型显示 3 个 SiO₄ 四面体共顶点连接：Si 为 4 配位、O 为 2 配位；共用氧由两个四面体分摊，所以 1 个 Si 对应 2 个 O，Si∶O = 1∶2。完整空间网状与 12 元环见选必2。',
            builder: 'sio2fragment', args: {},
            links: ['xb2-sio2']
          }
        ]
      },
      {
        name: '第七章 有机化合物',
        models: [
          {
            id: 'bx2-methane', section: '第一节 认识有机化合物',
            name: '甲烷的正四面体结构',
            types: ['有机立体', '分子构型'], required: true,
            params: [
              ['空间构型', '正四面体'],
              ['键角', '109°28′'],
              ['4 个 C—H 键', '完全等同'],
              ['结构证明', '二氯甲烷只有一种结构']
            ],
            pitfall: '甲烷不是平面正方形；不要画成 90°。球棍模型的比例不代表真实原子大小；四个氢原子在空间上完全等同。',
            note: '本模型是甲烷主模型；选必2 的 sp³ 杂化、选必3 的烷烃只做关联。',
            builder: 'organic', args: { variant: 'methane', demo: 'substitution' },
            links: ['xb2-sp3', 'xb3-butane']
          },
          {
            id: 'bx2-ethylene', section: '第二节 乙烯与有机高分子材料（第1课时 乙烯）',
            name: '乙烯的平面结构与双键',
            types: ['有机立体', '分子构型'], required: true,
            params: [
              ['空间构型', '平面形，6 个原子共平面'],
              ['键角', '约 120°'],
              ['C=C', '不能自由旋转'],
              ['键的组成', '1 个 σ 键 + 1 个 π 键（细节在选必2）']
            ],
            pitfall: '乙烯不是直线形；双键不能自由旋转，这是顺反异构的前提。必修二不展开杂化与 π 键，不要提前把 π 键讲成“第二根棍”。',
            note: '本模型是乙烯主模型；σ/π 键与 sp² 杂化见选必2，顺反异构见选必3。',
            builder: 'organic', args: { variant: 'ethylene' },
            links: ['xb2-sp2', 'xb2-sigma-ethylene', 'xb3-butene']
          },
          {
            id: 'bx2-benzene', section: '第二节 乙烯与有机高分子材料（第2课时 烃）',
            name: '苯的平面正六边形结构（含大 π 键）',
            types: ['有机立体', '分子构型'], required: true,
            params: [
              ['空间构型', '平面正六边形，12 个原子共平面'],
              ['6 个 C—C 键', '完全相同，不画单双键交替'],
              ['键的特征', '介于单键和双键之间的独特键'],
              ['大 π 键', '6 个 p 轨道侧面重叠，电子离域；默认显示，可关闭'],
              ['模型口径', '离域 π 电子云为示意，只表示“电子不属于某一个 C—C”']
            ],
            pitfall: '禁止把苯画成单双键交替；苯环不是“三个双键”。苯使溴水褪色是萃取，不是加成反应。离域 π 电子的细节在选必2 深化。',
            note: '默认显示上下两个离域 π 电子云环（大 π 键，示意）；点“大 π 键”可关闭，关闭后仍是平面正六边形、6 个 C—C 键完全等同，不画单双键交替。',
            builder: 'organic', args: { variant: 'benzene', demo: 'delocal' },
            links: ['xb2-sp2']
          },
          {
            id: 'bx2-ethanol', section: '第三节 乙醇与乙酸',
            name: '乙醇分子结构',
            types: ['有机立体'], required: true,
            params: [
              ['分子式', 'C₂H₅OH'],
              ['官能团', '羟基 —OH'],
              ['分子形状', '四面体—锯齿形，不是直线'],
              ['反应部位', '与钠反应断 O—H 键']
            ],
            pitfall: '与钠反应断 O—H 键，不是所有氢都活泼；乙醇不是碱。不要把它画成直线分子；羟基是官能团，不是“氢氧根”。',
            note: '本模型是乙醇主模型；选必3 的醇只做关联，不重复建模。',
            builder: 'organic', args: { variant: 'ethanol', demo: 'bond' },
            links: []
          },
          {
            id: 'bx2-acetic', section: '第三节 乙醇与乙酸',
            name: '乙酸分子结构',
            types: ['有机立体'], required: true,
            params: [
              ['分子式', 'CH₃COOH'],
              ['官能团', '羧基 —COOH'],
              ['羧基组成', '含 C=O 与 O—H'],
              ['酯化反应', '酸脱羟基、醇脱氢']
            ],
            pitfall: '酸性来自 O—H 电离，不是 C=O；酯化反应断 C—O 键；羧基不要与醛基混淆。',
            note: '本模型是乙酸主模型；选必3 的羧酸只做关联，不重复建模。',
            builder: 'organic', args: { variant: 'aceticAcid', demo: 'bond' },
            links: []
          }
        ]
      }
    ]
  },
  {
    id: 'xb1',
    name: '选择性必修1 化学反应原理',
    short: '选必1',
    chapters: [
      {
        name: '第四章 化学反应与电能',
        models: [
          {
            id: 'xb1-galvanic', section: '第一节 原电池',
            name: '铜锌双液原电池（盐桥 / 阴离子交换膜）',
            types: ['电极装置'], required: true,
            params: [
              ['连接方式', '可切换：盐桥（KCl）／阴离子交换膜（阴膜）／断开'],
              ['负极反应', 'Zn − 2e⁻ → Zn²⁺；Zn²⁺ 进入 ZnSO₄ 溶液'],
              ['正极反应', 'Cu²⁺ + 2e⁻ → Cu；Cu²⁺ 在铜电极表面得电子沉积'],
              ['电子流向', '经导线由 Zn → Cu，不进入溶液'],
              ['盐桥', '两端浸入液面以下；K⁺ 移向 CuSO₄ 侧、Cl⁻ 移向 ZnSO₄ 侧'],
              ['离子交换膜', '阴离子交换膜（阴膜）只允许阴离子通过：SO₄²⁻ 由 CuSO₄ 侧穿膜进入 ZnSO₄ 侧；Zn²⁺、Cu²⁺ 不穿膜、不混合'],
              ['浓度变化', 'c(Zn²⁺) 增大、c(Cu²⁺) 减小（离子数目与浓度条为示意）'],
              ['能量转化', '化学能 → 电能']
            ],
            pitfall: '电子不通过溶液；盐桥不是导线。原电池的正极是阴极、发生还原；装置比例与溶液体积为示意。Cu²⁺ 是在铜电极表面得电子，不是“铜离子跑到锌片上”。盐桥和膜的作用都是闭合回路、平衡电荷，但膜有选择性：本模型选用阴离子交换膜（阴膜），只让 SO₄²⁻ 等阴离子通过，Zn²⁺、Cu²⁺ 留各自一侧、不混合；若改用阳膜，Zn²⁺、Cu²⁺ 等金属阳离子会穿膜迁移、导致两室溶液混合。',
            note: '盐桥两端从杯口伸入液面以下；切换到阴离子交换膜（阴膜）时装置变为单槽双室，中间是一张只允许阴离子通过的阴膜，SO₄²⁻ 由 CuSO₄ 侧穿膜进入 ZnSO₄ 侧，Zn²⁺、Cu²⁺ 留在各自一室、不穿膜混合。若改用阳膜，Zn²⁺、Cu²⁺ 等金属阳离子会穿膜迁移而混合。两种连接方式下都有电子、离子迁移、浓度条与沉积的动画，速度和数量为示意。',
            builder: 'galvanic', args: {},
            links: []
          },
          {
            id: 'xb1-electrolysis', section: '第二节 电解池',
            name: '电解 CuCl₂ 溶液装置',
            types: ['电极装置'], required: true,
            params: [
              ['阳极', '石墨（黑灰色），接电源正极；Cl⁻ 失电子生成 Cl₂'],
              ['阴极', '石墨（黑灰色），接电源负极；Cu²⁺ 得电子析出 Cu'],
              ['离子颜色', 'Cu²⁺ 蓝色；Cl⁻ 无色（模型用浅灰白小球示意）'],
              ['产物颜色', 'Cl₂ 为黄绿色气体；阴极析出的 Cu 为红色'],
              ['电子流向', '电源负极 → 阴极；阳极 → 电源正极'],
              ['能量转化', '电能 → 化学能']
            ],
            pitfall: '电解池阳极接电源正极、阴极接电源负极；与原电池“正/负极”命名相反。电子不进入溶液，离子在溶液中迁移；Cl₂ 在液面逸出，Cu 只在浸入液面以下的阴极析出。不要把 Cl⁻ 画成绿色或黄色的离子球——Cl⁻ 本身无色，黄绿色的是 Cl₂ 气体。',
            note: '装置与电极反应为示意；电极材料、溶液体积不按真实比例。离子颜色按教材口径：Cu²⁺ 蓝色、Cl⁻ 无色（浅灰白仅为了看得见）、Cl₂ 黄绿色、析出 Cu 红色。气泡升到液面后逸出，不在液面以上贴附电极。',
            builder: 'electrolysis', args: {},
            links: []
          },
          {
            id: 'xb1-corrosion', section: '第三节 金属的腐蚀与防护',
            name: '钢铁吸氧腐蚀与析氢腐蚀示意',
            types: ['电极装置'], required: false,
            params: [
              ['水膜', '金属表面覆盖一层水膜（电解质溶液薄膜），半透明显示，可用滑块调厚度/亮度'],
              ['吸氧腐蚀', '中性/弱酸性：O₂ + 2H₂O + 4e⁻ → 4OH⁻；O₂ 被消耗、OH⁻ 生成'],
              ['析氢腐蚀', '酸性：2H⁺ + 2e⁻ → H₂↑；H⁺ 得电子生成 H₂ 气泡'],
              ['主要方式', '钢铁腐蚀以吸氧腐蚀为主'],
              ['模型口径', '水膜、微电池为示意']
            ],
            pitfall: '不要把两种腐蚀条件混；析氢腐蚀不是所有酸性条件都发生。防护方法（牺牲阳极、外加电流、涂层）不在本模型展开。水膜是电解质溶液薄膜，不是“纯水不导电”的借口——正是水膜里的离子让微电池闭合。',
            note: '本模型用“吸氧/析氢”两个实例切换，展示钢铁表面的微电池示意；水膜一眼可见并可调厚度，析氢生成 H₂ 气泡、吸氧消耗 O₂ 并生成 OH⁻。',
            builder: 'corrosion', args: {},
            examples: [
              { id: 'oxygen', label: '吸氧腐蚀' },
              { id: 'hydrogen', label: '析氢腐蚀' }
            ],
            links: []
          }
        ]
      }
    ]
  },
  {
    id: 'xb2',
    name: '选择性必修2 物质结构与性质',
    short: '选必2',
    chapters: [
      {
        name: '第一章 原子结构与性质',
        models: [
          {
            id: 'xb2-orbitals', section: '第一节 原子结构',
            name: 's、p 电子云与原子轨道（点密度 / 轮廓）',
            types: ['原子结构'], required: true,
            params: [
              ['s 轨道', '球形；点越密表示电子出现概率越大'],
              ['p 轨道', '哑铃形；pₓ、p_y、p_z 互相垂直，能量相同'],
              ['两种表示', '电子云图（点密度） / 轮廓图（约 90% 概率界面）'],
              ['轨道数', '每个能级 1 个 s 轨道；p 能级 3 个 p 轨道'],
              ['轨道表示式', 'N：2p³ 分占 3 个轨道；Cr：3d⁵4s¹ 半充满特例'],
              ['重要提醒', '电子云不是电子运动轨迹；点密不代表电子数多']
            ],
            pitfall: '轨道不是电子运动轨迹；s 轨道无方向、p 轨道有方向。哑铃的两瓣是同一个轨道的两个部分，不是两个轨道；两个表示可切换对照。Cr 的 3d⁵4s¹ 是洪特规则特例，不扩展其他例外。',
            note: '可切换电子云、轮廓或两者对照；下方 2D 图补充 N 的 2p³ 分占与 Cr 的 3d⁵4s¹ 半充满特例。',
            builder: 'orbitals', args: {},
            links: ['bx1-atom']
          }
        ]
      },
      {
        name: '第二章 分子结构与性质',
        models: [
          {
            id: 'xb2-sp', section: '第二节 分子的空间结构',
            name: 'sp 杂化轨道（C₂H₂、BeCl₂）',
            types: ['杂化轨道'], required: true,
            params: [
              ['参与杂化的轨道', '1 个 s + 1 个 p'],
              ['杂化轨道数', '2 个 sp 杂化轨道'],
              ['空间取向', '直线形，180°'],
              ['未杂化 p 轨道', '2 个，互相垂直；可形成 2 个 π 键'],
              ['未杂化 p 中的电子', 'C 的 2p_y、2p_z 各剩 1 个单电子（用 ↑ 标出）；Be 的 2p 为空轨道'],
              ['实例', 'C₂H₂、BeCl₂']
            ],
            pitfall: '杂化轨道只用于 σ 键或容纳孤对；未杂化 p 用于 π 键。BeCl₂ 是直线形，不是 V 形；C₂H₂ 有 2 个 π 键。不要把未杂化 p 轨道画成“没有电子”的空轨道——C 的 p_y、p_z 各还有 1 个单电子。',
            note: '切换实例可对照 C₂H₂ 与 BeCl₂；青绿色为 sp 杂化轨道，紫色为未杂化 p 轨道，橙色 ↑ 标出未杂化 p 中的单电子。C₂H₂ 的 p_y、p_z 各 1 个单电子；BeCl₂ 中 Be 的 2p 确实为空（无电子），标注“空轨道”。',
            builder: 'hybrid', args: { kind: 'sp' },
            examples: [
              { id: 'c2h2', label: 'C₂H₂' },
              { id: 'becl2', label: 'BeCl₂' }
            ],
            links: ['xb2-sigma-acetylene']
          },
          {
            id: 'xb2-sp2', section: '第二节 分子的空间结构',
            name: 'sp² 杂化轨道（BF₃、C₂H₄、苯）',
            types: ['杂化轨道'], required: true,
            params: [
              ['参与杂化的轨道', '1 个 s + 2 个 p'],
              ['杂化轨道数', '3 个 sp² 杂化轨道'],
              ['空间取向', '平面三角形，120°'],
              ['未杂化 p 轨道', '1 个，垂直于分子平面'],
              ['实例', 'BF₃、C₂H₄、苯']
            ],
            pitfall: 'BF₃ 中 B 的 p 轨道为空；乙烯 π 键由 p 肩并肩形成；苯是离域 π，必修二只讲“独特键”。不要把 sp² 画成平面正方形。',
            note: '青绿色为 sp² 杂化轨道，紫色为未杂化 p；苯实例只显示 p 轨道与离域 π 示意。',
            builder: 'hybrid', args: { kind: 'sp2' },
            examples: [
              { id: 'bf3', label: 'BF₃' },
              { id: 'c2h4', label: 'C₂H₄' },
              { id: 'benzene', label: '苯' }
            ],
            links: ['bx2-benzene', 'xb2-sigma-ethylene']
          },
          {
            id: 'xb2-sp3', section: '第二节 分子的空间结构',
            name: 'sp³ 杂化轨道（CH₄、NH₃、H₂O）',
            types: ['杂化轨道'], required: true,
            params: [
              ['参与杂化的轨道', '1 个 s + 3 个 p'],
              ['杂化轨道数', '4 个 sp³ 杂化轨道'],
              ['空间取向', '四面体，109°28′'],
              ['孤对电子', 'NH₃ 1 对、H₂O 2 对（各占 1 个 sp³）'],
              ['实际键角', 'CH₄ 109°28′；NH₃ 107°；H₂O 105°'],
              ['实例', 'CH₄、NH₃、H₂O']
            ],
            pitfall: '杂化轨道数=价层电子对数（含孤对）；分子构型只看原子、不看孤对。H₂O 的 VSEPR 是四面体、分子是 V 形。',
            note: '本模型与 VSEPR 模型互相印证；青绿为成键 sp³ 轨道，品红为容纳孤对的 sp³ 轨道。',
            builder: 'hybrid', args: { kind: 'sp3' },
            examples: [
              { id: 'ch4', label: 'CH₄' },
              { id: 'nh3', label: 'NH₃' },
              { id: 'h2o', label: 'H₂O' }
            ],
            links: ['xb2-vsepr-ch4', 'xb2-vsepr-nh3', 'xb2-vsepr-h2o']
          },
          {
            id: 'xb2-sigma-ethylene', section: '第一节 共价键',
            name: '乙烯的 σ 键与 π 键',
            types: ['σ/π 键'], required: true,
            params: [
              ['C=C 组成', '1 个 σ 键 + 1 个 π 键'],
              ['σ 键', 'sp²–sp² 头碰头'],
              ['π 键', 'p–p 肩并肩'],
              ['旋转性', 'π 键不能自由旋转']
            ],
            pitfall: '双键不是两个相同的键；σ 键可旋转、π 键不能；π 电子云在键轴上下。必修二不展开 π 键细节。',
            note: '本模型是乙烯键的深化模型；乙烯分子主模型在必修二。',
            builder: 'sigmaPi', args: { variant: 'ethylene' },
            links: ['bx2-ethylene']
          },
          {
            id: 'xb2-sigma-acetylene', section: '第一节 共价键',
            name: '乙炔的 σ 键与 π 键',
            types: ['σ/π 键'], required: true,
            params: [
              ['C≡C 组成', '1 个 σ 键 + 2 个 π 键'],
              ['σ 键', 'sp–sp 头碰头'],
              ['π 键', '两组 p–p 肩并肩，互相垂直'],
              ['空间构型', '直线形，180°']
            ],
            pitfall: '三键不是三个相同的键；乙炔是直线形；sp 杂化不是 sp²。两个 π 键互相垂直，不是重合的。',
            note: '乙炔的直线形与三键在此模型显示；选必3 炔烃只做关联。',
            builder: 'sigmaPi', args: { variant: 'acetylene' },
            links: []
          },
          {
            id: 'xb2-vsepr-becl2', section: '第二节 分子的空间结构',
            name: 'BeCl₂ 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'BeCl₂'], ['中心原子', 'Be'], ['价层电子对数', '2'], ['孤电子对数', '0'], ['VSEPR 电子对构型', '直线形'], ['分子构型', '直线形'], ['键角', '180°'], ['杂化类型', 'sp']],
            pitfall: '不要画成 V 形；Be 只有 2 对电子。VSEPR 模型与分子构型在这里相同，但仍要分开标注。',
            builder: 'vsepr', args: { geometry: 'linear', ligands: 2, lone: 0, central: 'Be', ligand: 'Cl', bondOrder: 1, angle: '180°', vsepr: '直线形', shape: '直线形', ep: 2, lp: 0 },
            links: ['xb2-sp']
          },
          {
            id: 'xb2-vsepr-bf3', section: '第二节 分子的空间结构',
            name: 'BF₃ 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'BF₃'], ['中心原子', 'B'], ['价层电子对数', '3'], ['孤电子对数', '0'], ['VSEPR 电子对构型', '平面三角形'], ['分子构型', '平面三角形'], ['键角', '120°'], ['杂化类型', 'sp²']],
            pitfall: '不是三角锥；B 无孤对；三个 B—F 键等同。BF₃ 中 B 的未杂化 p 轨道为空。',
            builder: 'vsepr', args: { geometry: 'trigonal', ligands: 3, lone: 0, central: 'B', ligand: 'F', bondOrder: 1, angle: '120°', vsepr: '平面三角形', shape: '平面三角形', ep: 3, lp: 0 },
            links: ['xb2-sp2', 'xb2-polar-bf3nh3']
          },
          {
            id: 'xb2-vsepr-ch4', section: '第二节 分子的空间结构',
            name: 'CH₄ 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'CH₄'], ['中心原子', 'C'], ['价层电子对数', '4'], ['孤电子对数', '0'], ['VSEPR 电子对构型', '正四面体形'], ['分子构型', '正四面体形'], ['键角', '109°28′'], ['杂化类型', 'sp³']],
            pitfall: '不是平面正方形；四个 C—H 键等同。VSEPR 模型与分子构型相同，但不要因此把其他四面体电子对模型都当成四面体分子。',
            builder: 'vsepr', args: { geometry: 'tetra', ligands: 4, lone: 0, central: 'C', ligand: 'H', bondOrder: 1, angle: '109°28′', vsepr: '正四面体形', shape: '正四面体形', ep: 4, lp: 0 },
            links: ['xb2-sp3', 'bx2-methane']
          },
          {
            id: 'xb2-vsepr-nh3', section: '第二节 分子的空间结构',
            name: 'NH₃ 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'NH₃'], ['中心原子', 'N'], ['价层电子对数', '4（3 对成键 + 1 对孤对）'], ['孤电子对数', '1'], ['VSEPR 电子对构型', '四面体形（理想键角 109°28′，即约 109.5°）'], ['分子构型', '三角锥形'], ['键角', '约 107°（孤对电子排斥使键角压缩）'], ['杂化类型', 'sp³']],
            pitfall: 'VSEPR 模型是四面体形，分子构型是三角锥形；孤对电子占一个顶点，把键角从 109°28′ 压缩到约 107°。关闭“孤对电子”后模型切到分子构型，键角必须仍是约 107°，不能变回 109°28′。',
            note: 'VSEPR 模型（含孤对）固定标 109°28′，分子构型固定标约 107°；两者用不同的键角弧和标签分开显示，切换孤对显示不会让键角“随便变”。',
            builder: 'vsepr', args: { geometry: 'tetra', ligands: 3, lone: 1, central: 'N', ligand: 'H', bondOrder: 1, angle: '107°', vsepr: '四面体形', shape: '三角锥形', ep: 4, lp: 1 },
            links: ['xb2-sp3']
          },
          {
            id: 'xb2-vsepr-h2o', section: '第二节 分子的空间结构',
            name: 'H₂O 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'H₂O'], ['中心原子', 'O'], ['价层电子对数', '4（2 对成键 + 2 对孤对）'], ['孤电子对数', '2'], ['VSEPR 电子对构型', '四面体形（理想键角 109°28′，即约 109.5°）'], ['分子构型', 'V 形'], ['键角', '约 105°（两对孤对电子排斥使键角压缩）'], ['杂化类型', 'sp³']],
            pitfall: 'VSEPR 模型是四面体形，分子构型是 V 形；两对孤对电子把键角压缩到约 105°。不要把 VSEPR 模型直接当分子构型展示；关闭“孤对电子”后键角必须仍是约 105°。',
            note: 'VSEPR 模型（含孤对）固定标 109°28′，分子构型固定标约 105°；切换孤对显示时只改变孤对与电子对骨架的显隐，不改变分子构型的键角。',
            builder: 'vsepr', args: { geometry: 'tetra', ligands: 2, lone: 2, central: 'O', ligand: 'H', bondOrder: 1, angle: '105°', vsepr: '四面体形', shape: 'V 形', ep: 4, lp: 2 },
            links: ['xb2-sp3', 'xb2-polar-co2h2o']
          },
          {
            id: 'xb2-vsepr-co2', section: '第二节 分子的空间结构',
            name: 'CO₂ 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'CO₂'], ['中心原子', 'C'], ['价层电子对数', '2'], ['孤电子对数', '0'], ['VSEPR 电子对构型', '直线形'], ['分子构型', '直线形'], ['键角', '180°'], ['杂化类型', 'sp']],
            pitfall: '不是 V 形；C=O 是极性键，但分子直线对称、整体非极性。与 SO₂ 对比时不要混。',
            builder: 'vsepr', args: { geometry: 'linear', ligands: 2, lone: 0, central: 'C', ligand: 'O', bondOrder: 2, angle: '180°', vsepr: '直线形', shape: '直线形', ep: 2, lp: 0 },
            links: ['xb2-polar-co2h2o']
          },
          {
            id: 'xb2-vsepr-so2', section: '第二节 分子的空间结构',
            name: 'SO₂ 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'SO₂'], ['中心原子', 'S'], ['价层电子对数', '3（2 对成键 + 1 对孤对）'], ['孤电子对数', '1'], ['VSEPR 电子对构型', '平面三角形'], ['分子构型', 'V 形'], ['键角', '约 120°（教材未给精确值）'], ['杂化类型', 'sp²']],
            pitfall: '不是直线；VSEPR 平面三角形≠分子 V 形。与 CO₂ 对比：CO₂ 无孤对、直线；SO₂ 有 1 对孤对、V 形。',
            builder: 'vsepr', args: { geometry: 'trigonal', ligands: 2, lone: 1, central: 'S', ligand: 'O', bondOrder: 2, angle: '约 120°', vsepr: '平面三角形', shape: 'V 形', ep: 3, lp: 1 },
            links: ['xb2-vsepr-co2']
          },
          {
            id: 'xb2-vsepr-pcl5', section: '第二节 分子的空间结构',
            name: 'PCl₅ 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'PCl₅'], ['中心原子', 'P'], ['价层电子对数', '5'], ['孤电子对数', '0'], ['VSEPR 电子对构型', '三角双锥形'], ['分子构型', '三角双锥形'], ['键角', '赤道面 120°；轴向—赤道 90°'], ['杂化类型', 'sp³d']],
            pitfall: '不是平面五边形；轴向键与赤道向键不等价（教材图示）。高中不展开 Berry 假旋转。',
            builder: 'vsepr', args: { geometry: 'tbp', ligands: 5, lone: 0, central: 'P', ligand: 'Cl', bondOrder: 1, angle: '90° / 120°', vsepr: '三角双锥形', shape: '三角双锥形', ep: 5, lp: 0 },
            links: []
          },
          {
            id: 'xb2-vsepr-sf6', section: '第二节 分子的空间结构',
            name: 'SF₆ 的 VSEPR 模型与分子构型',
            types: ['VSEPR', '分子构型'], required: true,
            params: [['分子', 'SF₆'], ['中心原子', 'S'], ['价层电子对数', '6'], ['孤电子对数', '0'], ['VSEPR 电子对构型', '八面体形'], ['分子构型', '八面体形'], ['键角', '90°'], ['杂化类型', 'sp³d²']],
            pitfall: '不是平面六边形；6 个 S—F 键等同；S 无孤对。八面体不是“两个三角锥拼起来”的平面图。',
            builder: 'vsepr', args: { geometry: 'octa', ligands: 6, lone: 0, central: 'S', ligand: 'F', bondOrder: 1, angle: '90°', vsepr: '八面体形', shape: '八面体形', ep: 6, lp: 0 },
            links: []
          },
          {
            id: 'xb2-hbond-water', section: '第三节 分子结构与物质的性质',
            name: '水分子间氢键（局部水簇示意）',
            types: ['氢键'], required: true,
            params: [['氢键表示', 'O—H···O（虚线）'], ['氢键数', '局部只画 1—2 条，示意'], ['方向性', 'O—H···O 近似直线'], ['冰中', '每个水分子周围 4 个水分子（完整网络见冰晶体模型）']],
            pitfall: '氢键不是共价键；不要把 O—H···O 画成 H—O 共价键。水分子间氢键使沸点反常，但氢键不属于化学键。本模型是局部水簇，不要当成冰的完整四面体网络。',
            note: '本模型是局部水簇示意：只显示 3 个水分子和 1—2 条氢键（虚线），不是冰中的完整四面体氢键网络；完整网络见“冰晶体与冰中氢键网络”。',
            builder: 'hbond', args: { variant: 'water' },
            links: ['xb2-ice']
          },
          {
            id: 'xb2-hbond-hfnh3', section: '第三节 分子结构与物质的性质',
            name: 'HF、NH₃ 分子间氢键',
            types: ['氢键'], required: true,
            params: [
              ['HF 氢键', 'F—H···F（虚线），给体方向近似直线，约 180°'],
              ['受体 F 处', 'H···F—H 受孤对电子方向控制，呈 V 形，模型约 120°（示意）'],
              ['NH₃ 氢键', 'N—H···N'],
              ['沸点比较', 'HF > HCl；NH₃ > PH₃'],
              ['方向性', '有方向性、饱和性']
            ],
            pitfall: '氢键有方向性、饱和性；HF 可形成链状/环状结构。不要与共价键混，也不要写成“H 键就是氢键”。氢键画在 H 与受体 F 之间，不是任意两个 F 之间连一条线。注意区分两个角度：F—H···F（在 H 处）近直线；受体 F 处 H···F—H 因孤对电子方向呈 V 形，不是一条直线。',
            note: '两个实例并排显示；HF 用虚线表示 F—H···F，在 H 处标出约 180°；在受体 F 处标出 H···F—H 约 120° 的 V 形，说明孤对电子对氢键方向的影响；NH₃ 以其中一根 N—H 指向相邻 N 的孤对电子。',
            builder: 'hbond', args: { variant: 'hfnh3' },
            links: []
          },
          {
            id: 'xb2-polar-co2h2o', section: '第三节 分子结构与物质的性质',
            name: '分子极性对照（CO₂ 与 H₂O）',
            types: ['分子极性'], required: true,
            params: [
              ['键的极性', 'C=O 是极性键；O—H 是极性键'],
              ['CO₂ 分子极性', '非极性分子：两条 C=O 极性等大反向，相互抵消'],
              ['H₂O 分子极性', '极性分子：V 形，两条 O—H 极性不能抵消'],
              ['核心结论', '键有极性 ≠ 分子有极性，要看空间构型是否对称']
            ],
            pitfall: 'CO₂ 中 C=O 是极性键，但分子直线对称、正负电中心重合，整体非极性；H₂O 键角 105°，不对称，整体极性。键有极性不代表分子一定有极性。',
            builder: 'polarity', args: { variant: 'co2h2o' },
            note: '蓝色箭头由正端指向负端，表示键的极性方向；红色箭头表示分子整体极性方向，只画在极性分子一侧。',
            links: ['xb2-vsepr-co2', 'xb2-vsepr-h2o']
          },
          {
            id: 'xb2-polar-bf3nh3', section: '第三节 分子结构与物质的性质',
            name: '分子极性对照（BF₃ 与 NH₃）',
            types: ['分子极性'], required: true,
            params: [
              ['键的极性', 'B—F 是极性键；N—H 是极性键'],
              ['BF₃ 分子极性', '非极性分子：平面三角形，三条 B—F 极性对称抵消'],
              ['NH₃ 分子极性', '极性分子：三角锥形，三条 N—H 极性不能抵消'],
              ['核心结论', '键有极性 ≠ 分子有极性，对称构型可抵消键的极性']
            ],
            pitfall: 'BF₃ 不是三角锥；NH₃ 有孤对、结构不对称，整体极性。对称结构可抵消键极性。',
            builder: 'polarity', args: { variant: 'bf3nh3' },
            note: '蓝色箭头由正端指向负端，表示键的极性方向；红色箭头表示分子整体极性方向，只画在极性分子一侧。',
            links: ['xb2-vsepr-bf3', 'xb2-vsepr-nh3']
          },
          {
            id: 'xb2-chiral', section: '第三节 分子结构与物质的性质',
            name: '手性分子与对映体（以乳酸为例）',
            types: ['有机立体', '手性'], required: true,
            params: [['手性碳', '连 —H、—OH、—CH₃、—COOH 四个不同基团'], ['对映体', '互为镜像，不能重合'], ['教材深度', '不展开 R/S 命名'], ['模型口径', '球棍示意']],
            pitfall: '手性碳必须连 4 个不同基团；对映体不是同一种分子。不要写 D/L、R/S（超出教材）；不要把手性碳与普通四面体碳混。',
            note: '手性概念在选必2 首次系统出现，故乳酸主模型放本册；选必3 只做关联。',
            builder: 'chirality', args: {},
            links: []
          }
        ]
      },
      {
        name: '第三章 晶体结构与性质',
        models: [
          {
            id: 'xb2-nacl', section: '第三节 金属晶体与离子晶体',
            name: 'NaCl 型晶胞与均摊法',
            types: ['晶胞', '晶体'], required: true,
            params: [['晶胞类型', '面心立方'], ['Na⁺', '4 个'], ['Cl⁻', '4 个'], ['配位数', '6'], ['均摊', '8×1/8 + 6×1/2 = 4；12×1/4 + 1 = 4']],
            pitfall: '不要数成 8 个；顶点 1/8、棱 1/4、面心 1/2、体心 1。Na⁺ 与 Cl⁻ 的位置可以互换，但各为 4 个。',
            note: '点「均摊法」→「均摊法演示」，按顶点、棱心、面心、体心逐步查看共用晶胞数、贡献分数与晶胞内的实际数目。',
            builder: 'cell', args: { variant: 'nacl' },
            links: ['bx1-ionic']
          },
          {
            id: 'xb2-cscl', section: '第三节 金属晶体与离子晶体',
            name: 'CsCl 型晶胞与均摊法',
            types: ['晶胞', '晶体'], required: true,
            params: [['晶胞类型', 'CsCl 型'], ['Cs⁺', '1 个'], ['Cl⁻', '1 个'], ['配位数', '8'], ['均摊', '8×1/8 = 1；1×1 = 1']],
            pitfall: 'CsCl 型不是体心立方堆积（两种不同离子）；配位数 8 不是 6；不要与 NaCl 混。',
            note: '点「均摊法」→「均摊法演示」，按顶点、体心逐步查看共用晶胞数与贡献。',
            builder: 'cell', args: { variant: 'cscl' },
            links: ['bx1-ionic']
          },
          {
            id: 'xb2-dryice', section: '第二节 分子晶体与共价晶体',
            name: '干冰晶胞与分子堆积',
            types: ['晶胞', '晶体'], required: true,
            params: [['晶胞类型', '面心立方'], ['CO₂ 分子数', '4 个'], ['每个 CO₂ 周围', '12 个 CO₂'], ['均摊', '8×1/8 + 6×1/2 = 4'], ['作用力', '分子间范德华力']],
            pitfall: 'CO₂ 分子位于顶点/面心，不是 C、O 各自占位；干冰是分子晶体，不是共价晶体。分子取向为示意。',
            note: '点「均摊法」→「均摊法演示」，按顶点、面心逐步查看 CO₂ 分子的共用情况；分子取向为示意。',
            builder: 'cell', args: { variant: 'dryice' },
            links: []
          },
          {
            id: 'xb2-ice', section: '第二节 分子晶体与共价晶体',
            name: '冰晶体与冰中氢键网络',
            types: ['晶体', '氢键'], required: true,
            params: [['每个水分子周围', '4 个水分子'], ['氢键', 'O—H···O'], ['结构', '四面体氢键网络'], ['模型口径', '局部网络示意']],
            pitfall: '氢键不是共价键；按教材“每个水分子周围 4 个水分子”表述，不夸大。冰密度小于水的原因不展开计算。',
            note: '本模型同时承担“冰中氢键网络”的展示；氢键条目不再重复建模。',
            builder: 'ice', args: {},
            links: ['xb2-hbond-water']
          },
          {
            id: 'xb2-diamond', section: '第二节 分子晶体与共价晶体',
            name: '金刚石晶胞与空间网状结构',
            types: ['晶胞', '晶体'], required: true,
            params: [['C 原子数', '8 个'], ['配位数', '4'], ['杂化', 'sp³'], ['键角', '109°28′'], ['最小环', '6 元环'], ['均摊', '8×1/8 + 6×1/2 + 4 = 8']],
            pitfall: '不是 4 个；不是分子晶体；每个 C 与 4 个 C 相连；最小环是 6 元环，不是 8 元环。',
            note: '面心立方 + 4 个内部碳原子；点「均摊法」→「均摊法演示」逐步查看顶点、面心、内部碳的贡献。',
            builder: 'cell', args: { variant: 'diamond' },
            links: ['bx2-sio4']
          },
          {
            id: 'xb2-graphite', section: '第三节 金属晶体与离子晶体',
            name: '石墨的层状结构',
            types: ['晶体'], required: true,
            params: [['层内', 'sp² 杂化，键角 120°'], ['每个 C', '被 3 个六元环共用'], ['每个六元环', '平均含 2 个 C'], ['层间', '范德华力'], ['模型口径', '层间距放大示意']],
            pitfall: '石墨不能简单归为分子晶体；层内共价键、层间范德华力。不要画成金刚石状空间网状；层间距为示意，不写精确值。',
            note: '本模型是层状结构示意，不做晶胞均摊；层间距按显示需要放大。',
            builder: 'graphite', args: {},
            links: []
          },
          {
            id: 'xb2-sio2', section: '第二节 分子晶体与共价晶体',
            name: '二氧化硅晶体的空间网状结构',
            types: ['晶体'], required: true,
            params: [['Si 配位数', '4'], ['O 配位数', '2'], ['Si∶O', '1∶2'], ['最小环', '12 元环（6 Si + 6 O）'], ['结构', '空间网状']],
            pitfall: '不是分子晶体；SiO₂ 不是单个分子；最小环不是 6 元环；SiO₄ 四面体通过共用氧连接。本模型是网络示意，不做晶胞均摊。',
            note: '硅氧四面体基本单元见必修二；本模型只显示空间网状与 12 元环。',
            builder: 'sio2net', args: {},
            links: ['bx2-sio4']
          },
          {
            id: 'xb2-c60', section: '第二节 分子晶体与共价晶体',
            name: 'C₆₀ 分子与分子晶体堆积',
            types: ['晶体'], required: true,
            params: [['C 原子数', '60'], ['环', '12 个五边形 + 20 个六边形'], ['每个 C', '与 3 个 C 相连'], ['晶体类型', '分子晶体'], ['作用力', '分子间范德华力']],
            pitfall: 'C₆₀ 是分子，不是共价晶体；每个 C 不是 4 配位；不要与石墨层状结构混。单个 C₆₀ 不是晶体，分子如何堆积见“C₆₀ 分子晶体密堆积”。',
            note: 'C₆₀ 分子由截角二十面体构成；本模型看单个分子，多个分子按面心立方排列见“C₆₀ 分子晶体密堆积（面心立方）”。',
            builder: 'c60', args: {},
            links: ['xb2-c60-fcc']
          },
          {
            id: 'xb2-c60-fcc', section: '第二节 分子晶体与共价晶体',
            name: 'C₆₀ 分子晶体密堆积（面心立方）',
            types: ['晶胞', '晶体'], required: true,
            params: [
              ['晶胞类型', '面心立方'],
              ['每个晶胞的 C₆₀', '8×1/8 + 6×1/2 = 4 个'],
              ['作用力', '分子间范德华力（分子晶体）'],
              ['视图', '可切换单分子 / 晶胞 / 抽层'],
              ['模型口径', '分子按球示意，C₆₀ 内部结构见 C₆₀ 分子模型']
            ],
            pitfall: 'C₆₀ 分子晶体中分子之间只有范德华力，不是共价键；不要把 C₆₀ 当成原子密堆积去数配位数，也不要把每个 C 当成 4 配位。只看一个球不是晶体，必须看到多个分子的堆积。',
            note: '切换“单分子 / 晶胞 / 抽层”：单分子看 C₆₀ 本身；晶胞看面心立方排列与分子间范德华力，可按均摊法数出 4 个 C₆₀；抽层把 z 方向三层拉开，便于看密堆积层序。',
            builder: 'c60fcc', args: {},
            links: ['xb2-c60', 'xb2-dryice']
          },
          {
            id: 'xb2-simple', section: '第三节 金属晶体与离子晶体',
            name: '简单立方堆积',
            types: ['金属堆积', '晶体'], required: true,
            params: [['配位数', '6'], ['空间利用率', '约 52%'], ['是否最密', '不是最密堆积'], ['晶胞原子数', '8×1/8 = 1']],
            pitfall: '不是体心立方；配位数 6 不是 8；52% 不是 68%。',
            note: '球半径缩小以便观察晶胞；配位数与空间利用率按教材数值。',
            builder: 'metal', args: { variant: 'simple' },
            links: []
          },
          {
            id: 'xb2-bcc', section: '第三节 金属晶体与离子晶体',
            name: '体心立方堆积',
            types: ['金属堆积', '晶体'], required: true,
            params: [['配位数', '8'], ['空间利用率', '68%'], ['是否最密', '不是最密堆积'], ['晶胞原子数', '8×1/8 + 1 = 2']],
            pitfall: '不要标“最密堆积”；68% 不是 74%；配位数 8 不是 12。',
            note: '球半径缩小以便观察晶胞与体心原子；配位数与空间利用率按教材数值。',
            builder: 'metal', args: { variant: 'bcc' },
            links: []
          },
          {
            id: 'xb2-hcp', section: '第三节 金属晶体与离子晶体',
            name: '六方最密堆积',
            types: ['金属堆积', '晶体'], required: true,
            params: [['堆积方式', '六方最密堆积（最密堆积之一）'], ['层序', 'ABAB…（第三层回到 A 位）'], ['配位数', '12（同层 6 + 上层 3 + 下层 3）'], ['空间利用率', '74.05%'], ['晶胞原子数', '12×1/6 + 2×1/2 + 3 = 6（六棱柱均摊）'], ['典型金属', '镁、锌、钛等']],
            pitfall: '不是 ABCABC；与面心立方最密堆积的配位数、利用率相同，但层序不同；不要画面心立方。',
            note: '3D 晶胞按六方最密堆积的真实相切半径和真实层间距显示，ABAB… 层序不变；拖动“层间距”只用于暂时观察层序，回到 0 即恢复相邻原子相切。六棱柱晶胞的顶点贡献为 1/6，属于拓展均摊，教材图示为主。',
            builder: 'metal', args: { variant: 'hcp' },
            links: []
          },
          {
            id: 'xb2-fcc', section: '第三节 金属晶体与离子晶体',
            name: '面心立方最密堆积',
            types: ['金属堆积', '晶体'], required: true,
            params: [['堆积方式', '面心立方最密堆积（最密堆积之一）'], ['层序', 'ABCABC…（第三层到 C 位，与第一层不同）'], ['配位数', '12（同层 6 + 上层 3 + 下层 3）'], ['空间利用率', '74.05%'], ['晶胞原子数', '8×1/8 + 6×1/2 = 4'], ['核间距与棱长', '相邻原子中心距 2r = √2a/2；面对角线 4r = √2a'], ['典型金属', '铜、银、金等']],
            pitfall: '不是 ABAB；面心立方最密堆积的晶胞是面心立方；不要与六方混。相邻原子沿面对角线相切；核间距是 2r = √2a/2，不是棱长 a。',
            note: '3D 晶胞按面心立方最密堆积的相切半径显示：顶点原子与面心原子沿面对角线相切，没有人为缩小球半径；拆解滑块只用于暂时观察内部位置，不改变实际相切关系和晶胞参数。知识卡中的“原子紧密接触”补充图用于对照核间距 2r = √2a/2、r = √2a/4 与棱长 a 的关系；图中只强调相邻原子相切，不代表空间利用率 100%。',
            builder: 'metal', args: { variant: 'fcc' },
            links: []
          },
          {
            id: 'xb2-complex-cu', section: '第四节 配合物与超分子',
            name: '[Cu(NH₃)₄]²⁺ 的配位键（硫酸四氨合铜）',
            types: ['配合物'], required: true,
            params: [['中心离子', 'Cu²⁺'], ['配体', '4 个 NH₃ 的 N'], ['配位数', '4'], ['空间构型', '平面正方形（教材图示，标注示意）']],
            pitfall: '配位键不是离子键；平面正方形不是四面体；不写键长/键角。构型以教材图示为准，标注“示意”。',
            note: '配合物构型为教材图示示意；不编造键长、键角。',
            builder: 'complex', args: { variant: 'cu' },
            links: []
          },
          {
            id: 'xb2-complex-ag', section: '第四节 配合物与超分子',
            name: '[Ag(NH₃)₂]⁺ 的配位键（银氨溶液）',
            types: ['配合物'], required: true,
            params: [['中心离子', 'Ag⁺'], ['配体', '2 个 NH₃'], ['配位数', '2'], ['空间构型', '直线形（教材图示，标注示意）']],
            pitfall: '配位数 2 不是 4；直线形；银氨溶液用于检验醛基。不要与 [Cu(NH₃)₄]²⁺ 的平面正方形混。',
            builder: 'complex', args: { variant: 'ag' },
            links: []
          },
          {
            id: 'xb2-complex-bio', section: '第四节 配合物与超分子',
            name: '血红素、叶绿素中的配位（示意）',
            types: ['配合物'], required: false,
            params: [['血红素', '卟啉环 N 与 Fe 配位'], ['叶绿素', '卟啉环 N 与 Mg 配位'], ['模型口径', '教材示意图，不标精确配位数与构型']],
            pitfall: '示意不能当精确模型；不编造配位数、键长；只说明“有配位键”。',
            note: '本模型只做生物大分子中配位键的示意，不展开结构化学细节。',
            builder: 'complex', args: { variant: 'bio' },
            links: []
          },
          {
            id: 'xb2-crown', section: '第四节 配合物与超分子',
            name: '18-冠醚-6 与 K⁺ 配位（示意）',
            types: ['配合物', '超分子'], required: false,
            params: [['大环', '18 元环：6 个 O、12 个 C'], ['K⁺ 配位', 'K⁺ 与 6 个 O 配位'], ['空腔', '冠醚空腔适配 K⁺'], ['模型口径', '大环构象示意，不写键长/键角']],
            pitfall: '不是所有冠醚都配 K⁺；配位数以教材图示为准；示意图不写键长、键角，也不把冠醚画成普通直链。',
            note: '本模型是原提示词“选做：冠醚”的超分子示意，只表示大环空腔与 K⁺ 的配位关系。',
            builder: 'macrocycle', args: { variant: 'crown' },
            links: []
          },
          {
            id: 'xb2-calix', section: '第四节 配合物与超分子',
            name: '杯酚与 Cs⁺ 包合（示意）',
            types: ['配合物', '超分子'], required: false,
            params: [['形状', '杯状空腔'], ['杯口', '酚羟基朝向杯口'], ['包合', 'Cs⁺ 位于空腔中'], ['模型口径', '示意，不写精确空腔尺寸']],
            pitfall: '不要把杯酚画成平面大环；不编造空腔尺寸、配位数；只表示“杯状空腔 + 包合”的超分子概念。',
            note: '本模型是原提示词“选做：杯酚”的超分子示意；具体杯[4]芳烃构象不展开。',
            builder: 'macrocycle', args: { variant: 'calix' },
            links: []
          }
        ]
      }
    ]
  },
  {
    id: 'xb3',
    name: '选择性必修3 有机化学基础',
    short: '选必3',
    chapters: [
      {
        name: '第二章 烃',
        models: [
          {
            id: 'xb3-butane', section: '第一节 烷烃',
            name: '正丁烷与异丁烷的碳骨架（同分异构）',
            types: ['有机立体'], required: true,
            params: [['分子式', 'C₄H₁₀'], ['正丁烷', '直链'], ['异丁烷', '2-甲基丙烷，支链'], ['沸点', '支链越多，沸点越低']],
            pitfall: '异丁烷不是“正丁烷的另一种画法”；同分异构体分子式相同、结构不同，不要与同系物混。',
            note: '本模型只显示碳骨架，便于对比同分异构；氢原子不画出，避免“数氢”干扰。',
            builder: 'organic', args: { variant: 'butaneSkeleton' },
            examples: [
              { id: 'butaneSkeleton', label: '正丁烷' },
              { id: 'isobutaneSkeleton', label: '异丁烷' }
            ],
            links: ['bx2-methane']
          },
          {
            id: 'xb3-butene', section: '第二节 烯烃 炔烃',
            name: '2-丁烯的顺反异构',
            types: ['有机立体'], required: true,
            params: [['顺-2-丁烯', '两个甲基在双键同侧'], ['反-2-丁烯', '两个甲基在双键异侧'], ['关键', 'C=C 不能自由旋转'], ['性质', '顺、反异构体是不同的物质']],
            pitfall: '单键可旋转、双键不能；顺反异构条件：双键两端每个碳连不同基团。不要把顺反当对映。',
            note: '切换“顺式/反式”观察双键两侧基团的相对位置；双键在模型中锁定，不能旋转。',
            builder: 'organic', args: { variant: 'cis', demo: 'butene' },
            examples: [
              { id: 'cis', label: '顺-2-丁烯' },
              { id: 'trans', label: '反-2-丁烯' }
            ],
            links: ['bx2-ethylene', 'xb2-chiral']
          }
        ]
      },
      {
        name: '第三章 烃的衍生物',
        models: [
          {
            id: 'xb3-acetaldehyde', section: '第三节 醛 酮',
            name: '乙醛分子结构',
            types: ['有机立体'], required: true,
            params: [['分子式', 'CH₃CHO'], ['官能团', '醛基 —CHO'], ['结构', '甲基与醛基相连'], ['特征反应', '银镜反应、与新制 Cu(OH)₂ 反应']],
            pitfall: '醛基不是 —COH；乙醛能发生银镜反应；不要与丙酮混。',
            builder: 'organic', args: { variant: 'acetaldehyde' },
            links: []
          },
          {
            id: 'xb3-ethylacetate', section: '第四节 羧酸 羧酸衍生物',
            name: '乙酸乙酯分子结构与水解演示',
            types: ['有机立体'], required: true,
            params: [
              ['分子式', 'CH₃COOCH₂CH₃'],
              ['官能团', '酯基 —COO—'],
              ['形成', '酯化反应：酸脱羟基、醇脱氢'],
              ['酸性水解', 'CH₃COOC₂H₅ + H₂O ⇌ CH₃COOH + C₂H₅OH（可逆）'],
              ['碱性水解', 'CH₃COOC₂H₅ + NaOH → CH₃COONa + C₂H₅OH（不可逆）'],
              ['演示', '同一组原子连续显示酯键断裂、成键和 H 转移，可播放 / 暂停 / 重置，并可切换酸性、碱性条件']
            ],
            pitfall: '酯基不是醚键；乙酸乙酯不是乙酸与乙醇的混合物；注意水解与皂化。酸性水解是可逆的（⇌），由 H₂O 参与；碱性水解生成乙酸钠和乙醇、不可逆（→），由 OH⁻ 参与、Na⁺ 为旁观离子。两种条件断的都是酯基中酰基碳与烷氧基氧之间的 C—O 键，不能把 Na⁺ 画成与碳成共价键。',
            note: '同一组原子连续显示水解过程，不中途淡出：水/OH⁻ 靠近酯基碳 → 酯基 C—O 断裂 → —OH 接到酯基碳、H 转向乙氧基 O → 生成乙酸（酸性）或乙酸根（碱性）和乙醇。酸性可逆、碱性不可逆；不表示真实机理与速率。',
            builder: 'organic', args: { variant: 'ethylAcetate', demo: 'hydrolysis' },
            links: ['bx2-acetic']
          }
        ]
      },
      {
        name: '第四章 生物大分子',
        models: [
          {
            id: 'xb3-glucose', section: '第一节 糖类',
            name: '葡萄糖的多羟基醛结构（示意）',
            types: ['生物大分子', '有机立体'], required: false,
            params: [['分子式', 'C₆H₁₂O₆'], ['结构', '多羟基醛：1 个醛基 + 5 个羟基'], ['第 1 个碳', '醛基 —CHO'], ['第 6 个碳', '—CH₂OH：只连 C5、1 个 O 和 2 个 H'], ['模型口径', '开链结构，构象示意，碳的价键完整']],
            pitfall: '葡萄糖不是“甜味剂”；环状结构不展开；示意图不冒充精确构象。第 6 个碳是 —CH₂OH（连着 2 个 H），不能只在碳上挂一根多余的键，也不能让同一个 H 同时连 C 和 O。',
            note: '只显示开链碳骨架与醛基、羟基；每个碳都补齐 4 个价键，没有悬空键。第 6 个碳为 —CH₂OH。',
            builder: 'organic', args: { variant: 'glucose' },
            links: []
          },
          {
            id: 'xb3-aminoacid', section: '第二节 蛋白质',
            name: '氨基酸（甘氨酸）结构',
            types: ['生物大分子', '有机立体'], required: false,
            params: [['官能团', '氨基 —NH₂、羧基 —COOH'], ['类型', 'α-氨基酸'], ['甘氨酸', 'R = H，无手性碳'], ['连接', '肽键 —CO—NH—']],
            pitfall: '氨基不是 —NH₃；氨基酸不是蛋白质；不要泛化“所有氨基酸都有手性”。',
            note: '甘氨酸是最简单的 α-氨基酸；只显示一个氨基酸，不展开肽链。',
            builder: 'organic', args: { variant: 'glycine' },
            links: []
          },
          {
            id: 'xb3-protein', section: '第二节 蛋白质',
            name: '蛋白质多肽链与二级结构（示意）',
            types: ['生物大分子'], required: false,
            params: [['连接方式', '肽键 —CO—NH—'], ['结构层次', '多肽链、二级结构'], ['模型口径', '示意，不表示真实折叠'], ['教材深度', '只要求示意图']],
            pitfall: '示意图不是精确结构；蛋白质变性不等同水解；不编造原子坐标。',
            note: '用彩色链段表示多肽链与二级结构，不表示真实原子位置。',
            builder: 'protein', args: {},
            links: ['xb2-hbond-water']
          },
          {
            id: 'xb3-dna', section: '第三节 核酸',
            name: 'DNA 双螺旋（示意）',
            types: ['生物大分子'], required: false,
            params: [['结构', '双螺旋'], ['碱基配对', 'A—T、G—C'], ['碱基对之间', '氢键，用虚线表示'], ['骨架', '磷酸—脱氧核糖，用实线表示'], ['模型口径', '示意，不表示精确参数']],
            pitfall: '示意不表示精确参数；不要画成单链；教材只要求示意图。碱基对之间是氢键（虚线），不要画成实线共价键；糖—磷酸骨架才是实线。',
            note: '两条糖—磷酸骨架用实线管道表示；中间的碱基对横杠改为虚线，表示碱基对之间的氢键（A—T、G—C）。',
            builder: 'dna', args: {},
            links: ['xb2-hbond-water']
          }
        ]
      },
      {
        name: '第五章 合成高分子',
        models: [
          {
            id: 'xb3-polyethylene', section: '第一节 合成高分子的基本方法',
            name: '聚乙烯链段（加聚）',
            types: ['高分子', '有机立体'], required: true,
            params: [['链节', '—CH₂—CH₂—（括号内）'], ['端基与括号', 'H—[CH₂—CH₂]ₙ—H；H—、—H 在括号外'], ['反应', '加聚反应：C=C 中的 π 键打开，单体相互加成'], ['小分子', '不脱去小分子'], ['高分子', '混合物，无固定相对分子质量'], ['模型口径', '链段示意']],
            pitfall: '聚乙烯不是“乙烯的简单堆积”；链段不是完整分子；不要画成小分子。加聚只发生加成、不脱去小分子（与缩聚的区别之一）。重复单元在括号内，端基和括号外连接键要在括号外标清楚。',
            note: '演示按三步进行：单体 CH₂=CH₂ → π 键打开（C=C 变 C—C）→ 相邻碳形成新的 C—C σ 键、链段增长；只显示链段，不表示整条高分子。H—[CH₂—CH₂]ₙ—H 中 H—、—H 是括号外端基。缩聚（脱小分子）见“缩聚反应”。',
            builder: 'polymer', args: {},
            links: ['bx2-ethylene', 'xb3-polycondensation']
          },
          {
            id: 'xb3-polycondensation', section: '第一节 合成高分子的基本方法',
            name: '缩聚反应（乙二酸 + 乙二醇 → 聚乙二酸乙二酯 + 水）',
            types: ['高分子', '有机立体'], required: true,
            params: [
              ['单体', '乙二酸 HOOC—COOH、乙二醇 HO—CH₂CH₂—OH'],
              ['反应类型', '缩聚反应：单体之间脱水，生成高分子和小分子'],
              ['脱去的小分子', 'H₂O'],
              ['重复单元', 'O—CH₂CH₂—O—CO—CO（括号内）'],
              ['端基与括号', 'H—[O—CH₂CH₂—O—CO—CO]ₙ—OH；H—、—OH 在括号外；按实际端基计脱去 (2n−1) 个 H₂O'],
              ['反应过程', '①乙二酸脱 —OH、乙二醇羟基脱 —H；②两者结合成 H₂O 脱去；③形成酯键，链段增长'],
              ['与加聚对比', '加聚只加成、不脱小分子；缩聚每形成一个酯键就脱去 1 个 H₂O']
            ],
            pitfall: '缩聚不是加聚：缩聚有副产物（H₂O 等小分子），链节的组成与单体不同；不要把聚酯写成聚乙烯式链节，也不要把 n 当成确定的聚合度（高分子是混合物）。',
            note: '播放时按三步进行：①乙二酸脱 —OH、乙二醇脱 —H（暖色高亮）；②两者结合成 H₂O 并脱去；③形成酯键、链段增长。下方并排显示加聚对照（只加成、无小分子生成）。聚乙二酸乙二酯的结构为示意：重复单元在括号内，H—、—OH 端基和括号外连接键标在括号外。',
            builder: 'polycondensation', args: {},
            links: ['xb3-polyethylene']
          }
        ]
      }
    ]
  }
];

const FILTERS = [
  { id: 'all', label: '全部类型', types: [] },
  { id: 'vsepr', label: 'VSEPR/分子构型', types: ['VSEPR', '分子构型'] },
  { id: 'hybrid', label: '杂化轨道', types: ['杂化轨道'] },
  { id: 'cell', label: '晶胞/晶体', types: ['晶胞', '晶体'] },
  { id: 'metal', label: '金属堆积', types: ['金属堆积'] },
  { id: 'organic', label: '有机立体', types: ['有机立体'] },
  { id: 'complex', label: '配合物', types: ['配合物'] },
  { id: 'supra', label: '超分子', types: ['超分子'] },
  { id: 'hbond', label: '氢键', types: ['氢键'] },
  { id: 'polar', label: '分子极性', types: ['分子极性'] },
  { id: 'sigma', label: 'σ/π 键', types: ['σ/π 键'] },
  { id: 'atom', label: '原子结构', types: ['原子结构'] },
  { id: 'electrode', label: '电极装置', types: ['电极装置'] },
  { id: 'disperse', label: '分散系', types: ['分散系'] },
  { id: 'polymer', label: '高分子', types: ['高分子'] },
  { id: 'bio', label: '生物大分子', types: ['生物大分子'] },
  { id: 'chiral', label: '手性', types: ['手性'] }
];

const CHECKLIST = [
  { text: 'H₂O 的 VSEPR 模型为四面体形、分子构型为 V 形，二者分开表述', target: 'xb2-vsepr-h2o' },
  { text: 'NH₃ 的 VSEPR 模型为四面体形、分子构型为三角锥形', target: 'xb2-vsepr-nh3' },
  { text: '杂化轨道只用于 σ 键和孤对电子；sp²/sp 显示未杂化 p 轨道', target: 'xb2-sp2' },
  { text: '苯未画成单双键交替，并按主归属册教材深度显示', target: 'bx2-benzene' },
  { text: '立方晶胞均摊数值正确：NaCl 各 4 个、CsCl 各 1 个、干冰 4 个 CO₂、金刚石 8 个 C', target: 'xb2-nacl' },
  { text: '六方最密堆积标 ABAB…，面心立方最密堆积标 ABCABC…；两种最密堆积的 3D 原子均按相切半径显示', target: 'xb2-hcp' },
  { text: '体心立方未标“最密堆积”，空间利用率 68%', target: 'xb2-bcc' },
  { text: '键角数值与教材一致，CH₄ > NH₃ > H₂O 有孤对电子排斥解释', target: 'xb2-vsepr-ch4' },
  { text: '顺反异构显示双键不能自由旋转；手性分子显示对映体不能重合', target: 'xb3-butene' },
  { text: '配合物构型以教材图示为准，不确定处标注“示意”', target: 'xb2-complex-cu' },
  { text: '五册导航固定，每个模型只有一个主归属，跨册只做链接不复制', target: 'bx2-methane' },
  { text: '选择性必修1 未强行凑模型', target: 'xb1-galvanic' },
  { text: '没有教材未讲授的大学公式或编造参数', target: 'xb2-polar-co2h2o' },
  { text: '金属堆积全表：简单立方 6/52%、体心 8/68%、六方 12/74.05%、面心 12/74.05%', target: 'xb2-simple' },
  { text: '冰中每个水分子周围 4 个水分子，不夸大氢键数', target: 'xb2-ice' },
  { text: '键有极性不代表分子一定有极性，对称构型可抵消', target: 'xb2-polar-bf3nh3' },
  { text: '石墨层状/层间作用；金刚石、SiO₂ 空间网状；干冰分子晶体', target: 'xb2-graphite' },
  { text: '原子轨道 s/p 轮廓是示意，不称“电子运动轨迹”', target: 'xb2-orbitals' },
  { text: 'N 的 2p³ 分占 3 个轨道；Cr 的 3d⁵4s¹ 按半充满特例表示', target: 'xb2-orbitals' },
  { text: 'σ 键头碰头、π 键肩并肩；π 键不能自由旋转', target: 'xb2-sigma-ethylene' },
  { text: '有机几何：甲烷正四面体、乙烯平面、乙炔直线、苯平面正六边形', target: 'bx2-methane' },
  { text: 'SiO₂ 标注“表示 Si∶O = 1∶2 的比例，不是单个分子”，并显示至少 3 个 SiO₄ 四面体共顶点连接', target: 'bx2-sio4' },
  { text: '苯默认显示大 π 键（离域 π 键），关闭后仍是平面正六边形、不画单双键交替', target: 'bx2-benzene' },
  { text: '原电池：Zn²⁺ 进入溶液、Cu²⁺ 在铜电极表面得电子沉积、盐桥中 K⁺ 与 Cl⁻ 迁移方向正确，并有浓度变化示意', target: 'xb1-galvanic' },
  { text: '电解 CuCl₂：Cu²⁺ 蓝色、Cl⁻ 无色（浅灰白示意）、Cl₂ 黄绿色、析出 Cu 红色、石墨电极黑灰色', target: 'xb1-electrolysis' },
  { text: '腐蚀模型水膜一眼可见并可调厚度；析氢生成 H₂ 气泡，吸氧消耗 O₂ 并生成 OH⁻', target: 'xb1-corrosion' },
  { text: 'sp 模型中未杂化 p（尤其 p_y）标出单电子，并与 sp 杂化轨道区分', target: 'xb2-sp' },
  { text: 'NH₃ 分子构型标约 107°、H₂O 标约 105°；关闭孤对电子后键角不会变回 109°28′', target: 'xb2-vsepr-nh3' },
  { text: '水分子模型是局部水簇（1—2 条虚线氢键），冰晶体才是完整四面体网络', target: 'xb2-hbond-water' },
  { text: 'HF 的 F—H···F 用虚线表示（H 处约 180°），受体 F 处 H···F—H 约 120° 呈 V 形，体现孤对电子方向与氢键方向性', target: 'xb2-hbond-hfnh3' },
  { text: 'C₆₀ 分子晶体显示面心立方密堆积与分子间范德华力，可切单分子 / 晶胞 / 抽层', target: 'xb2-c60-fcc' },
  { text: '乙酸乙酯水解 3D 连续显示断键/成键，模型不中途消失；酸性可逆，碱性由 OH⁻ 参与且不可逆，Na⁺ 不画共价键', target: 'xb3-ethylacetate' },
  { text: '葡萄糖第 6 个碳为 —CH₂OH，只连 C5、1 个 O 和 2 个 H，所有碳价键无悬空', target: 'xb3-glucose' },
  { text: 'DNA 碱基对横杠为虚线（氢键），糖—磷酸骨架为实线', target: 'xb3-dna' },
  { text: '缩聚模型可播放，能看出脱去小分子 H₂O 与重复单元，端基/连接键在括号外，并与加聚并排对照', target: 'xb3-polycondensation' },
  { text: '原电池可在盐桥与阴离子交换膜（阴膜）之间切换；阴膜只让 SO₄²⁻ 通过，Zn²⁺、Cu²⁺ 不混合', target: 'xb1-galvanic' },
  { text: '加聚演示能看出 C=C 的 π 键打开、单体加成、链段增长（不脱小分子），端基 H—、—H 标在括号外', target: 'xb3-polyethylene' },
  { text: 'C₆₀ 分子晶体的均摊法与其它晶胞一致：逐步高亮顶点/面心并显示相邻晶胞虚线框，合计 4 个', target: 'xb2-c60-fcc' }
];

/* 选必3 中“只在相关位置做关联、不重复建模”的入口 */
const CROSS_LINKS = [
  { volumeId: 'xb3', chapterName: '第二章 烃', target: 'bx2-methane', depth: '本册只讲同系物、同分异构、命名；结构看必修第二册' },
  { volumeId: 'xb3', chapterName: '第二章 烃', target: 'bx2-ethylene', depth: '本册只讲加成、加聚、顺反异构；杂化与 π 键看选必2' },
  { volumeId: 'xb3', chapterName: '第二章 烃', target: 'xb2-sigma-acetylene', depth: '本册只讲炔烃加成；直线形与三键细节看选必2' },
  { volumeId: 'xb3', chapterName: '第二章 烃', target: 'bx2-benzene', depth: '本册只讲芳香烃性质；平面正六边形与独特键看必修第二册' },
  { volumeId: 'xb3', chapterName: '第二章 烃', target: 'xb2-sigma-ethylene', depth: '本册只讲加成/加聚；σ/π 键看选必2' },
  { volumeId: 'xb3', chapterName: '第三章 烃的衍生物', target: 'bx2-ethanol', depth: '本册只讲醇的取代、消去、氧化；结构看必修第二册' },
  { volumeId: 'xb3', chapterName: '第三章 烃的衍生物', target: 'bx2-acetic', depth: '本册只讲羧酸及衍生物；结构看必修第二册' },
  { volumeId: 'xb3', chapterName: '第三章 烃的衍生物', target: 'xb2-chiral', depth: '本册只识别手性碳、说明对映体不能重合；不展开 R/S' }
];
