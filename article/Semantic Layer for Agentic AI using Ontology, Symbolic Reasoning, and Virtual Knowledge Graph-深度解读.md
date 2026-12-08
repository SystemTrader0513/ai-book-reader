# Semantic Layer for Agentic AI using Ontology, Symbolic Reasoning, and Virtual Knowledge Graph · 深度解读

**原文**　Don Simpson、Taylor Riggan、Chun Schiros，AWS Prescriptive Guidance。以提供的 PDF 为底本，下文页码对应原文目录。政策算例和工程评估是本文推演。[AWS 原文](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph.html)

## 1. 核心命题

**企业 Agent 的问答质量，取决于三个可以独立检查的环节：是否理解了业务词义，是否取齐了相关证据，是否正确应用了业务规则。** AWS 建议把这些环节做成共享语义层，由 LLM 理解自然语言和生成候选查询，由数据库计算，按需检索原文，并用形式化规则推导和校验。

产业背景是企业数据通常分散在库、仓、湖和文档中。「处理时长」可能被两支团队分别定义为审批时间减提交时间、结案时间减受理时间。再换一个模型，仍然需要有人决定本次采用哪个定义。同样，找到一段政策只是找到了证据候选，系统还要识别对应的产品、生效期及例外条款。原文将准确性、一致性、可解释性归为 ACE。这里的一致性尤其依赖同一口径、同一版本与同一查询范围。[原文 Summary、Introduction 与 State of the Art，第 1–8 页](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph.html)

## 2. 架构里真正有用的四个问题

| 问题 | 机制 | 产物或输出 |
|---|---|---|
| 业务词究竟指什么？ | 领域本体定义类、属性、关系和公理，指标库登记经过治理的计算口径 | 「理赔」「提交日期」「平均处理时长」的定义和表达式 |
| 事实在哪里、如何取到？ | R2RML 把关系数据映射为 RDF。VKG 服务接收 SPARQL，将可映射的部分下推为 SQL，并按架构设计合并物化图结果 | 可追溯的查询绑定、聚合和来源 |
| 哪段文档提供了依据？ | GraphRAG 先找相似片段，再沿词汇图扩展相关概念，回取原文 | 带文档和片段出处的候选证据 |
| 已知事实能推出什么，数据满足哪些约束？ | OWL 公理和规则引擎做推导，SHACL 校验给定数据图是否满足形状 | 推导事实、约束违规报告及依据 |

从高层架构图看，数据层提供源表与文档，知识层维护本体、映射和规则，智能层辅助归纳和维护本体，编排层按问题选择工具。接口层通过 MCP 暴露工具、通过 A2A 发现或委派给其他 Agent、通过 REST 支持应用集成与管理。权限、版本和审计横跨各层。MCP/A2A 解决调用和委派，调用者的业务词义仍由共享语义资产定义。[原文 Architecture，第 14–16 页；Knowledge Layer，第 56–68 页](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/knowledge-layer.html)

### 虚拟图和物化图为什么同时存在

- **虚拟部分**适合已有权威源、频繁更新的结构化事实。Ontop 运用映射和轻量本体把 SPARQL 改写为源库执行的 SQL。业务用户能按领域词汇查数据，源库仍承担查询负载。[Ontop 官方文档](https://ontop-vkg.org/guide/)
- **物化部分**适合经过审核的文档事实、跨域实体关联以及有复用价值的推导结果。原文把本体定义称为 T-Box，把实例事实称为 A-Box，建议把本体和部分实例、推导结果放在 Neptune。物化后要维护证据、刷新时效和撤回链路。[原文 Knowledge Layer，第 56–68 页](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/knowledge-layer.html)
- **词汇图**服务于发现证据。原文在这里保留文档片段、候选实体和抽取关系。验证且对齐本体的实体和关系才进入生产语义图。提取置信度可以帮助筛选，事实仍需结合原文做核实。[原文 GraphRAG 与 Information Extraction，第 76–89 页](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/data-layer.html)

## 3. 跑一遍完整因果链

下面用虚构政策和数字演示。问题是「华东区上月已审批理赔平均处理几天？是否超过承诺？」

1. **识别意图和消歧。** 将「处理几天」匹配到已登记的指标，解析上月以审批日期为准。若「华东区」可以指客户所在地或理赔处理机构，先澄清。若有工作日和自然日两套指标，同样要先选定口径。
2. **查结构化事实。** 将受治理的指标表达式放进查询，按本体属性连接提交日期、审批日期及地区，映射到源库计算。假设同一口径下查得 100 件、平均 6.2 个自然日。
3. **查政策证据。** GraphRAG 搜索政策，沿产品和地区关联找到相关段落。假设文档明确规定这批案件适用「月度平均最多 5 个自然日」，并能定位到生效版本及条款。
4. **做规则判断。** 只有在地区、产品、时间和单位都匹配后，才能得出平均值超出承诺 1.2 天。如果政策约束的是「每笔 5 天」，就需要用逐笔数据统计超时件数。如果无法确认条款适用范围，保留数值并把合规判断标为待核实。
5. **让结果可复核。** 记录指标版本、查询范围、样本量、源数据时点、政策版本与段落，以及实际触发的规则。用同一输入复算能检验计算链，业务人员核对定义与条款能检验语义链。

原文 Q&A Agent 的工具顺序与此对应。入口是 `ask`，内部可以按需调用 `intent_classification`、`generate_queries`、`execute_queries`、`graphrag_search` 和 `reasoning`。结构化事实、文档证据和推导按问题组合，已登记的指标可以直接复用计算表达式。[原文 Tool Catalog，第 17–28 页；Question & Answer Agent，第 94–102 页](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/orchestration-layer.html)

## 4. 建知识与用知识是两条生命周期

**建知识。** 原文把目录中的表、字段与血缘，业务词汇表、参考本体、样本以及 LLM 的候选概念结合起来，产生本体、公理、映射和校验约束草案。发布前由领域专家核定词义，测试真实源表映射，并运行一致性与约束检查。这里的审批同时控制业务定义和技术兼容性。举例，客户表的「客户」可能只包括活跃账户，另一系统则包括历史注销账户，字段同名也可能导致错误合并。[原文 Ontology Induction，第 48–55 页](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/intelligence-layer.html)

**用知识。** 原文描述了两种时间尺度。请求时对本次查出的子图做按需推理，适合需要结合源库事实的判断。图发生变动时触发连续推理，把可复用的结论写回。原文用 Neptune Streams、Lambda 和 SNS 组织后者。实现时要明确哪些源库变动会触发刷新，因为图数据库的变更流观察的是图写入。还需验证删除或规则更新能撤销受影响结论，并防止推导写回反复触发同一任务。[原文 Event-Driven Architecture 与 Symbolic Reasoning，第 62–68 页](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/knowledge-layer.html)

## 5. 证据支持到哪里，哪些地方要另行验收

| 文章主张或容易产生的理解 | 证据与验收边界 |
|---|---|
| 本体提高问答准确性 | 指南引用的研究在一个保险企业 SQL 基准上，报告 GPT-4 零样本直接查 SQL 的正确率为 16%，知识图谱表示为 54%。后续研究在同一基准考察本体检查及查询修复。将这些数字用于其他领域、模型或完整 AWS 架构，需要各自复测。 |
| 一个 SPARQL 可以查不同源 | Ontop 官方能力是针对关系源进行查询改写，支持 RDFS 与 OWL 2 QL。指南中的 Neptune 与异构源统一规划、权限透传及结果合并属于 VKG 服务整体职责。验收要覆盖跨源实体 ID、查询下推、部分失败、数据时间点和延迟。 |
| 规则通过即可视为事实正确 | OWL 的开放世界假设允许事实未知。例如，缺少审批日期无法仅凭 OWL 推出未审批。SHACL 可在指定数据图上报告必填字段缺失。推理或校验的成立范围依赖输入数据与规则，数据真实性需走来源和业务核验。 |
| 推理拿到新三元组就能写回 | 原文事件流程把 `CONSTRUCT` 与写入举例放在一起。标准 SPARQL `CONSTRUCT` 产生结果图，写回需独立的、有授权的 SPARQL Update 或应用写入。Ontop 官方 FAQ 将其定义为只读系统。 |
| 文档引用足以审计结论 | 引用证明证据出处。重演聚合或推导还需要存档查询、口径与规则版本、关联事实和数据时间点。来源权限也要覆盖检索、联邦执行以及结果合并，尤其应测试返回计数或推导关系时的权限边界。 |

[保险问答基准](https://arxiv.org/abs/2311.07509) · [本体查询检查论文](https://arxiv.org/abs/2405.11706) · [Ontop 官方文档](https://ontop-vkg.org/guide/) · [Ontop FAQ](https://ontop-vkg.org/guide/troubleshooting/faq.html) · [W3C OWL 2 Primer](https://www.w3.org/TR/owl2-primer/) · [W3C SHACL](https://www.w3.org/TR/shacl/) · [W3C SPARQL 查询规范](https://www.w3.org/TR/sparql11-query/)

## 6. 怎样判断哪些组件值得引入

以下是基于架构的工程推演。首先用同一批业务问题做对照，包括明确指标、歧义术语、跨源组合、政策例外和权限受限问题。以「现有的 SQL／BI 指标查询 + 文档检索」做基线，再逐步加入本体映射、GraphRAG 和规则，逐级比较答案正确率、缺证据时的处理、证据定位、P95 延迟和每问成本。对高影响错误单独记录，比如政策时效误判、把源超时当零结果，以及推导事实撤回后仍被引用。

- **指标口径频繁漂移**时，先测共享指标定义能否解决问题。对高度结构化的单域问答，指标库加受控 SQL 可以验证价值。
- **业务概念横跨多个源，底层结构经常变化**时，测本体映射能否降低重复接入和查询维护。跨源关联若缺少稳定实体标识，优先验证数据能否可靠对齐。
- **答案依赖多份文件或对象关系**时，用普通向量 RAG 作对照，测图扩展是否提高有效证据召回，同时观察它带来的噪声和延迟。
- **有必须重复执行、可明确表述的规则**时，再测符号推理或约束引擎。先覆盖边界输入、缺事实和规则版本切换，再考虑连续推理和派生事实物化。

## 7. 读完能回答的四个问题

**本体和知识图谱的关系？** 本体定义允许表达的概念、关系和部分逻辑语义。知识图谱承载具体事实，也可以包含或引用本体。例如「理赔由机构处理」定义关系，「案件 C123 由机构 A 处理」是实例断言。

**VKG 和 GraphRAG 是否都在查同一种图？** VKG 以本体和映射为依据执行结构化查询。GraphRAG 用向量相似度与图遍历寻找文档证据。前者适合精确筛选与聚合，后者适合定位条款和补充上下文。

**部署了本体后，Agent 哪一步仍会错？** 把「华东区」绑定到了错误属性，查询依然可能执行成功，规则也可能对这批错选数据给出正确推论。意图消歧、语义查询检查和业务答案验收需要各自覆盖。

**这篇文章最适合怎么读？** 先读知识层和 Q&A Agent 两节，看一次请求如何抵达数据与规则，再读本体归纳和治理，理解定义如何进入生产。技术选型章节可按实际数据形态和查询负载查阅。
