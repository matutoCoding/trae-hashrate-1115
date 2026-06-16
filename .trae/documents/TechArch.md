## 1. 架构设计

```mermaid
flowchart TB
    subgraph "前端 React SPA"
        A["React Router 路由层"] --> B["页面层 Pages"]
        B --> C["组件层 Components"]
        C --> D["状态层 Zustand Store"]
        D --> E["Hooks / Utils 工具层"]
        E --> F["Mock 数据层 / Service"]
    end
    subgraph "数据"
        G["localStorage 持久化"]
        H["初始种子数据 Seed"]
    end
    F --> G
    H --> F
```

## 2. 技术描述
- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5
- **样式方案**：Tailwind CSS@3.4 + CSS Variables 主题系统
- **状态管理**：Zustand@4（全局状态，按领域切分 store）
- **路由**：React Router DOM@6
- **图标**：Lucide React
- **图表**：Recharts（轻量 React 图表库）
- **后端**：无后端，纯前端 Mock 数据 + localStorage 持久化
- **数据库**：无，使用 localStorage 存储业务数据

## 3. 路由定义
| Route | 页面组件 | 用途 |
|-------|---------|------|
| `/` | Dashboard | 仪表盘数据概览 |
| `/seats` | SeatSchedule | 座位排期 - 座位建档与排期 |
| `/seats/areas` | AreaManagement | 区域管理（子页面） |
| `/allocation` | AutoAllocation | 自动分配 - 订座与分配 |
| `/pricing` | PricingRules | 计费规则 - 价格策略配置 |
| `/bills` | BillManagement | 账单管理 - 账单列表与统计 |
| `/bills/:id` | BillDetail | 账单详情页 |

## 4. 数据模型

### 4.1 ER 图

```mermaid
erDiagram
    AREA ||--o{ SEAT : contains
    SEAT ||--o{ BOOKING : booked_by
    BOOKING ||--|| BILL : generates
    PRICING_RULE ||--o{ BILL : applied_by
    STUDENT ||--o{ BOOKING : makes

    AREA {
        string id PK
        string name
        string description
        int priority
        string colorTag
        datetime createdAt
    }

    SEAT {
        string id PK
        string seatNumber
        string areaId FK
        enum type "普通/靠窗/静音/VIP"
        enum status "启用/停用/维护"
        int x
        int y
        int row
        int col
        boolean isFixed "是否可做固定座"
        string fixedTenantId
        datetime createdAt
    }

    STUDENT {
        string id PK
        string name
        string phone
        string memberType
        int totalHours
        datetime createdAt
    }

    BOOKING {
        string id PK
        string studentId FK
        string[] seatIds
        enum mode "AUTO/MANUAL"
        date useDate
        string startTime "HH:mm"
        string endTime "HH:mm"
        int durationMinutes
        enum status "预订中/进行中/已完成/已取消"
        string allocationReason
        datetime createdAt
    }

    BILL {
        string id PK
        string bookingId FK
        string studentId
        decimal baseAmount
        decimal premiumAmount "时段溢价"
        decimal discountAmount
        decimal finalAmount
        enum pricingTier "起步价/正常计费/封顶价"
        string breakdown "JSON 计费明细"
        enum status "待付/已付/已退"
        string payMethod
        datetime paidAt
        datetime createdAt
    }

    PRICING_RULE {
        string id PK
        boolean isActive
        decimal basePrice "起步价"
        int baseMinutes "起步时长"
        decimal hourlyRate "单价/小时"
        int chargeUnitMinutes "计费粒度(分钟)"
        decimal capPrice "封顶价"
        int capMinutes "封顶时长"
        decimal peakSurcharge "高峰溢价系数 1.2=20%"
        string peakHours "[] 高峰时段区间"
        decimal weekendSurcharge "周末加价系数"
        decimal monthlyFixedPrice "固定座月租价"
        int boundaryGraceMinutes "边界宽限分钟"
        datetime updatedAt
    }
```

### 4.2 核心工具函数定义
```typescript
// 分配算法相关
type AllocationInput = {
  date: string;
  startTime: string;
  endTime: string;
  count: number;
  preferences?: {
    areaIds?: string[];
    seatTypes?: SeatType[];
    prioritizeContiguous?: boolean;
  };
};

type AllocationResult = {
  seatIds: string[];
  score: number; // 分配质量分
  reason: string;
};

// 计算函数
function findBestSeats(input: AllocationInput): AllocationResult;
function calculateBookingFee(durationMin: number, date: string, startTime: string, rule: PricingRule): FeeResult;
function isSeatAvailable(seatId: string, date: string, start: string, end: string): boolean;
function getContiguousGroups(availableSeats: Seat[]): Seat[][];
```

## 5. 前端目录结构

```
src/
├── components/
│   ├── layout/          # 布局组件（Sidebar、Header、CardContainer）
│   ├── seats/           # 座位相关组件（SeatGrid、SeatItem、ScheduleCalendar）
│   ├── allocation/      # 分配相关组件（BookingForm、AllocationResult）
│   ├── pricing/         # 计费相关组件（PriceSlider、RuleCard）
│   ├── bills/           # 账单相关组件（BillList、BillItem、FeeBreakdown）
│   └── common/          # 通用组件（Button、Modal、Table、StatCard、Chart）
├── pages/
│   ├── Dashboard.tsx
│   ├── SeatSchedule.tsx
│   ├── AreaManagement.tsx
│   ├── AutoAllocation.tsx
│   ├── PricingRules.tsx
│   ├── BillManagement.tsx
│   └── BillDetail.tsx
├── store/
│   ├── seatStore.ts     # 座位、区域
│   ├── bookingStore.ts  # 订座、分配
│   ├── pricingStore.ts  # 计费规则
│   └── billStore.ts     # 账单
├── hooks/
│   ├── useAllocation.ts # 分配算法 hook
│   ├── usePricing.ts    # 计费计算 hook
│   └── useStatistics.ts # 统计计算
├── utils/
│   ├── allocation.ts    # 择优分配算法实现
│   ├── pricing.ts       # 计费逻辑
│   ├── time.ts          # 时间处理工具
│   ├── seed.ts          # Mock 种子数据
│   └── storage.ts       # localStorage 封装
├── types/
│   └── index.ts         # 全局类型定义
├── App.tsx
├── main.tsx
└── index.css
```

## 6. 择优分配算法设计

### 6.1 分配策略优先级
1. **连续度优先**：多人预订时优先分配相邻座位（同行同列连续），避免碎片化
2. **区域负载均衡**：优先选择该时段累计占用率最低的区域，避免人挤在同一区
3. **座位类型偏好**：根据配置优先靠窗/静音/VIP
4. **使用率均衡**：同一区域内优先分配历史使用率较低的座位

### 6.2 评分机制
```
最终评分 = 连续度得分 × 0.4 + 区域均衡得分 × 0.25 + 座位均衡得分 × 0.2 + 类型偏好得分 × 0.15
```
- 连续度：n 人连续 = 1.0，每出现 1 处断裂 -0.2
- 区域均衡：区域占用率越低得分越高，线性归一化
- 座位均衡：单座位历史预订次数越少得分越高
- 类型偏好：匹配偏好类型 = 1.0，否则 = 0.6

### 6.3 计费边界处理
- **边界宽限时间**：15 分钟
  - 超出预订时长 ≤ 15min：不计额外费用
  - 超出 15~30min：按 0.5 小时计费
  - 超出 ≥ 30min：按整小时计费
- **起步价触发**：实际时长 ≤ 起步时长时，按起步价收取，不做任何时长折算
- **封顶价拦截**：计算出的基础费用 > 封顶价时，直接取封顶价，并在账单中标记 tier=封顶
