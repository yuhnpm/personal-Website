export type ProjectVisualKind = "flow" | "structure";

export type Project = {
  slug: string;
  code: string;
  title: string;
  category: string;
  dateLabel: string;
  role: string;
  summary: string;
  context: string;
  challenge: string;
  visual: ProjectVisualKind;
  tags: string[];
  steps: { number: string; title: string; description: string }[];
  deliverables: string[];
  reflection: string;
};

export type ArticleSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type Article = {
  slug: string;
  date: string;
  dateTime: string;
  category: string;
  readingMinutes: number;
  title: string;
  description: string;
  tags: string[];
  sections: ArticleSection[];
};

export const projects: Project[] = [
  {
    slug: "defect-judgement",
    code: "CASE / AI PRODUCT",
    title: "缺陷智能判别工作台",
    category: "AI 产品",
    dateLabel: "产品方案 · 工作流设计",
    role: "产品规划 / 流程设计",
    summary:
      "围绕缺陷信息的识别、判断、复核与归档，梳理人机协同的工作流程与关键决策点。",
    context:
      "缺陷处置包含信息录入、辅助判断、人工复核和结果归档等环节。设计重点是让每一步的输入、输出和责任边界清楚衔接。",
    challenge:
      "如何把模型建议放进真实处置流程，让使用者理解判断依据、保留必要的人工确认，并能顺着上下文完成后续操作？",
    visual: "flow",
    tags: ["流程设计", "AI 应用", "人机协同"],
    steps: [
      {
        number: "01",
        title: "还原处置流程",
        description:
          "围绕缺陷信息从进入系统到形成归档结果的过程，梳理参与角色、关键状态和需要传递的信息。",
      },
      {
        number: "02",
        title: "明确人机分工",
        description:
          "把模型输出定位为辅助信息，为人工复核保留清楚的查看、补充、修改和确认入口。",
      },
      {
        number: "03",
        title: "组织页面状态",
        description:
          "按工作进度呈现已完成内容、当前处理节点和待处理事项，避免用户在多个页面之间反复寻找上下文。",
      },
      {
        number: "04",
        title: "定义验证问题",
        description:
          "从信息是否充分、判断是否可理解、复核是否顺畅等维度检查方案，并为后续现场反馈留出调整空间。",
      },
    ],
    deliverables: ["端到端流程梳理", "关键状态与交互说明", "人工复核节点设计"],
    reflection:
      "AI 产品的体验需要同时解释系统做了什么，以及使用者接下来能做什么。把判断依据和处理状态放在合适的位置，能让人机协同更容易被理解和复核。",
  },
  {
    slug: "station-operations",
    code: "CASE / FIELD NOTES",
    title: "站端设备运维体验",
    category: "体验设计",
    dateLabel: "现场场景 · 信息架构",
    role: "场景梳理 / 信息架构",
    summary:
      "从巡视、设备信息和缺陷处置等现场任务出发，探索更顺手的信息组织与操作路径。",
    context:
      "现场人员需要在任务执行过程中查看设备状态、历史记录和待处理事项。信息如果只按系统模块组织，容易打断当前任务。",
    challenge:
      "如何让页面围绕现场任务组织信息，让人员在巡视过程中快速确认设备、了解异常，并继续完成记录？",
    visual: "structure",
    tags: ["现场调研", "信息架构", "体验优化"],
    steps: [
      {
        number: "01",
        title: "从任务开始",
        description:
          "先梳理巡视、设备查看和缺陷跟进等典型任务，明确用户进入页面时最需要解决的问题。",
      },
      {
        number: "02",
        title: "整理信息层级",
        description:
          "把设备状态、待处理缺陷和巡视记录放进可辨认的层级，减少跨模块查找带来的上下文切换。",
      },
      {
        number: "03",
        title: "连接任务与记录",
        description:
          "让任务入口、设备详情和结果记录保持连续，帮助使用者在处理后回到当前工作进度。",
      },
    ],
    deliverables: ["任务场景梳理", "页面信息结构", "关键路径与状态示意"],
    reflection:
      "现场体验的改进不一定来自增加功能，也可能来自信息出现的时机和位置。先理解任务，再决定页面如何分组，能让界面更贴近实际工作节奏。",
  },
];

export const articles: Article[] = [
  {
    slug: "defect-workflow",
    date: "2026.12",
    dateTime: "2026-12",
    category: "产品方法",
    readingMinutes: 5,
    title: "从现场问题到可验证需求：梳理缺陷处置流程",
    description: "先还原工作现场，再把模糊诉求整理成可以讨论和验证的问题。",
    tags: ["需求分析", "工作流", "现场调研"],
    sections: [
      {
        heading: "先描述现场发生了什么",
        paragraphs: [
          "讨论需求时，团队很容易从一个具体功能开始：增加字段、调整按钮，或者补充一条提醒。但这些表达往往只呈现了局部诉求，还没有说明用户在什么情境下遇到问题。",
          "把问题放回现场，可以先记录任务从哪里开始、由谁参与、需要哪些信息、在哪里发生停顿，以及最后要留下什么结果。这样的描述能帮助团队围绕同一个场景讨论。",
        ],
      },
      {
        heading: "把流程拆成可观察的节点",
        paragraphs: [
          "流程图的价值不在于画得复杂，而在于看清信息和责任如何流动。每个节点都可以用输入、处理动作、输出和下一位参与者来描述。",
        ],
        bullets: [
          "输入：用户此时掌握的资料和上下文。",
          "动作：用户或系统需要完成的判断与处理。",
          "输出：后续环节能够继续工作的结果或状态。",
        ],
      },
      {
        heading: "把模糊诉求改写成可验证的问题",
        paragraphs: [
          "当流程被拆开后，可以把“操作不方便”转成更具体的问题，例如：用户是否需要重复录入相同信息？在做出判断前能否找到必要依据？处理完成后是否知道下一步由谁负责？",
          "这些问题可以通过流程走查、原型评审或现场反馈来验证。此时再讨论界面和功能，团队就有了共同的判断依据。",
        ],
      },
      {
        heading: "让需求保持可迭代",
        paragraphs: [
          "需求文档可以保留问题来源、当前假设和待验证事项。方案落地后，再把反馈回到对应流程节点中更新。这样一来，文档记录的不只是最终结论，也保留了结论形成的过程。",
        ],
      },
    ],
  },
  {
    slug: "human-review-in-ai-products",
    date: "2026.11",
    dateTime: "2026-11",
    category: "AI 产品",
    readingMinutes: 4,
    title: "把人工复核放进 AI 产品的正确位置",
    description: "判断哪些步骤交给模型，哪些关键决定应留给使用者。",
    tags: ["AI 产品", "人机协同", "交互设计"],
    sections: [
      {
        heading: "从任务风险和使用场景出发",
        paragraphs: [
          "讨论人工复核时，重点不是简单地增加一个确认按钮，而是先理解模型输出会影响什么任务、用户如何使用结果，以及错误判断可能带来什么后续影响。",
          "不同任务需要不同的确认方式。对于需要专业判断或留痕的环节，用户需要看到充分上下文，并知道系统建议如何影响下一步。",
        ],
      },
      {
        heading: "让建议可理解、可操作",
        paragraphs: [
          "当系统给出建议时，界面应明确展示建议内容、关联信息和当前处理状态。用户还需要能够补充信息、修正结果或暂缓处理，而不是只面对一个无法解释的结论。",
        ],
        bullets: [
          "区分系统建议与人工确认后的结果。",
          "展示支持判断的关键信息，并提供查看上下文的路径。",
          "为修正、补充和暂缓处理提供清楚的操作入口。",
        ],
      },
      {
        heading: "让复核融入工作流",
        paragraphs: [
          "复核既要出现在合适的时间点，也要和任务状态、责任人及后续操作连在一起。处理完成后，用户应能理解结果是否已生效，下一步需要由谁继续跟进。",
        ],
      },
      {
        heading: "用反馈持续调整边界",
        paragraphs: [
          "通过记录用户修改、退回和暂缓处理的情况，团队可以发现模型建议与实际工作之间的差异。反馈用于优化产品流程时，应保持来源清楚，并避免把未经确认的判断直接当成事实。",
        ],
      },
    ],
  },
  {
    slug: "information-architecture-for-operations",
    date: "2026.10",
    dateTime: "2026-10",
    category: "设计笔记",
    readingMinutes: 4,
    title: "用清楚的信息结构降低台账的阅读成本",
    description: "从任务、设备和状态三个线索，组织高密度业务信息。",
    tags: ["信息架构", "业务系统", "设计笔记"],
    sections: [
      {
        heading: "先找到用户当前的阅读目标",
        paragraphs: [
          "台账通常承载大量记录，用户打开页面时却不一定想阅读全部信息。有人在找当前任务，有人在确认设备状态，也有人需要判断哪些事项还未处理。",
          "把这些目标分清楚，有助于确定页面应该先呈现什么，以及哪些信息适合放在详情层级。",
        ],
      },
      {
        heading: "使用稳定的组织线索",
        paragraphs: [
          "任务、设备和状态可以作为三个互补的组织线索：任务说明当前要做什么，设备帮助定位对象，状态呈现事情进展到哪里。",
        ],
        bullets: [
          "用任务入口承接当前工作，而不是只罗列系统模块。",
          "保持设备名称、类型和标识在列表与详情中的一致。",
          "用明确的状态词表达待办、处理中和已完成等差异。",
        ],
      },
      {
        heading: "控制列表中的信息密度",
        paragraphs: [
          "列表中优先放置能够帮助用户定位和判断的信息，其余内容放到详情或展开区域。通过对齐、分组和留白建立阅读顺序，比压缩字号来容纳更多字段更容易扫读。",
        ],
      },
      {
        heading: "用真实任务检查结构",
        paragraphs: [
          "设计完成后，可以请用户沿着实际任务查找记录、确认状态并进入下一步。观察他们是否需要反复返回、是否误读状态，通常比单独检查字段完整性更能发现结构问题。",
        ],
      },
    ],
  },
];
