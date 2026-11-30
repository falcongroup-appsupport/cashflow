login details
Admin
applicationsupportengineer@gmail.com
FalconAdmin@123456

manager
manager@gmail.com
Manager@123

accountant
"email": "Accountant@gmail.com", 
"password": "Accountant@123456" 

managementt@gmail.com
management@123




# CashFlowApp — Enterprise Treasury & Cash Flow Management Platform

A high-performance corporate treasury and multi-entity cash flow management system built with **React 19**, **Vite 8**, **Tailwind CSS v4**, and modern browser Web APIs. Engineered for multi-company conglomerates to unify daily liquidity planning, bank reconciliations, standing instructions (SI), cheque management, wire transfers, and role-based approval workflows.

---

## 📑 Table of Contents

- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Project File Structure](#-project-file-structure)
- [Role-Based Access Control (RBAC)](#-role-based-access-control-rbac)
- [Domain Modules](#-domain-modules)
- [Audio & Voice Announcement Engine](#-audio--voice-announcement-engine)
- [Getting Started](#-getting-started)
- [Building for Production](#-building-for-production)

---

## 🚀 Key Features

- **Four-Tier Role Governance**: Distinct experiences for `ACCOUNTANT`, `MANAGER`, `ADMIN`, and `MANAGEMENT` roles with strict read-only lockouts for executive personas.
- **Daily Cash Report & Liquidity Cockpit**: Month-by-month inflow/outflow grid across operating entities, with inline editing for managers and instant Excel exports.
- **SI Auto-Debit Reminder Drawer**: Slide-out portal sidebar with cascading entry animations, same-day clearance alerts, and direct register navigation.
- **Live Auditory & Voice Synthesis**: Zero-asset Web Audio ascending melody bell chime for pending approvals and Web Speech API announcements for critical auto-debit milestones.
- **Enterprise User Management**: Interactive toggle switches for instant activation/deactivation, role assignment, and directory sync.
- **Financial Registers Suite**: Comprehensive registers for Cheques (PDC/CDC), Telegraphic Transfers (TT), Inter-Company Settlements (IC), Standing Instructions (SI), GL & Bank Balance reconciliations, and Projected Salaries.
- **Multi-Tier Excel Generation**: High-fidelity `.xlsx` export engine with two-tier accounting headers, entity groupings, and formatted currencies.
- **Adaptive Dark Mode**: Standardized off-white (`#FAF9F5`) and deep slate (`#141923`) palettes with automatic table contrast brightening.

---

## 🛠 Technology Stack

| Layer | Technology | Version | Description |
| :--- | :--- | :--- | :--- |
| **Framework** | [React](https://react.dev/) | `^19.3.0` | UI component tree with Concurrent Mode |
| **Bundler** | [Vite](https://vite.dev/) | `^8.3.0` | Lightning-fast HMR and ESM build pipeline |
| **Routing** | [React Router DOM](https://reactrouter.com/) | `^7.18.0` | Client routing, nested layouts, and route guards |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) | `^4.3.0` | Atomic utility styling with `@tailwindcss/vite` |
| **Icons** | [Lucide React](https://lucide.dev/) | `^1.76.0` | Crisp SVG stroke icons |
| **Spreadsheets** | [ExcelJS](https://github.com/exceljs/exceljs) | `^4.4.0` | Multi-tier formatted Excel reporting |
| **Audio Synthesis** | Web Audio API | Native | Tone-synthesized ascending chime without audio files |
| **Speech Engine** | Web Speech API | Native | Browser-native speech synthesizer for alerts |
| **HTTP Client** | [Axios](https://axios-http.com/) | `^1.21.0` | API communication with interceptors and JWT auth |

---

## 📁 Project File Structure

```text
cashflowapp/
├── public/                               # Static assets and browser favicons
├── src/
│   ├── app/                              # Core application initialization
│   │   ├── config/
│   │   │   └── navigation.js             # Role-based sidebar navigation definitions
│   │   ├── App.jsx                       # Root application component & providers
│   │   └── router.jsx                    # React Router configuration & route guards
│   ├── assets/                           # Logos, illustrations, background graphics
│   │   ├── logo.png                      # Corporate application logo
│   │   └── loginbackground.png           # Authentication screen backdrop
│   ├── layouts/                          # App shell scaffolding
│   │   ├── DashboardLayout.jsx           # Main layout with Header and Sidebar
│   │   └── components/
│   │       ├── Header.jsx                # Top bar: breadcrumbs, theme switch, notification popover
│   │       └── Sidebar.jsx               # Responsive role-aware navigation drawer
│   ├── modules/                          # Domain-driven feature modules
│   │   ├── auth/                         # Authentication & session management
│   │   │   ├── api/                      # Login, logout, profile APIs
│   │   │   ├── context/                  # AuthContext and token management
│   │   │   ├── guards/                   # RoleGuard, ProtectedRoute, GuestRoute
│   │   │   ├── hooks/                    # useAuth hook
│   │   │   ├── pages/                    # LoginPage
│   │   │   └── utils/                    # JWT token parser and session helpers
│   │   ├── cheque-register/              # Cheques (PDC / CDC) tracking
│   │   │   ├── api/                      # Cheque CRUD and approval endpoints
│   │   │   ├── components/               # Cheque tables, filters, status indicators
│   │   │   ├── pages/                    # ChequeRegisterPage, CompanyChequesPage
│   │   │   └── utils/                    # Clearance date calculators
│   │   ├── gl-bank-balance/              # ERP General Ledger vs. Bank Reconciliation
│   │   │   ├── api/                      # Balance fetch and discrepancy endpoints
│   │   │   ├── components/               # Reconciliation grid, balance cards
│   │   │   └── pages/                    # GlBankBalancePage
│   │   ├── ic-settlement/                # Inter-Company settlements & netting
│   │   │   ├── api/                      # Settlement CRUD and verification APIs
│   │   │   ├── components/               # Netting ledger, settlement cards
│   │   │   ├── pages/                    # IcSettlementPage, CompanySettlementsPage
│   │   │   └── utils/                    # Settlement calculations
│   │   ├── manager-approval/             # Manager Cockpit & Daily Cash Flow Report
│   │   │   ├── api/                      # Approval actions and daily cash APIs
│   │   │   ├── components/
│   │   │   │   ├── DailyCashReportCompanyRows.jsx   # Collapsible company/bank rows
│   │   │   │   ├── DailyCashReportTableFooter.jsx   # Grand total summary bar
│   │   │   │   ├── DailyCashReportTableHeader.jsx   # Two-tier column headings
│   │   │   │   └── SiAutoDebitReminderDrawer.jsx    # SI reminder edge tab & slide-out portal drawer
│   │   │   ├── constants/                # Field keys, initial totals, column schemas
│   │   │   └── pages/
│   │   │       ├── DailyCashReportPage.jsx          # Daily cash inflow/outflow grid
│   │   │       └── ManagerDashboardPage.jsx         # Verification queue & KPIs
│   │   ├── projected-salary/             # Projected payroll analysis & cash forecasting
│   │   │   ├── api/                      # Salary schedule endpoints
│   │   │   ├── components/               # Payroll forecast cards
│   │   │   └── pages/                    # ProjectedSalaryPage
│   │   ├── register-master/              # Master Data (Companies & Bank Accounts)
│   │   │   ├── api/                      # Master data CRUD endpoints
│   │   │   ├── components/               # Entity forms, bank account modals
│   │   │   └── pages/                    # RegisterMasterPage
│   │   ├── si-auto-debit/                # Standing Instructions & Vehicle Loans
│   │   │   ├── api/                      # Loan agreements and installment schedules
│   │   │   ├── components/               # Agreement cards, maturity timelines
│   │   │   └── pages/                    # SiAutoDebitPage
│   │   ├── tt-register/                  # Telegraphic Transfers & Wire Disbursements
│   │   │   ├── api/                      # Wire transfer and BPV tracking endpoints
│   │   │   ├── components/               # Transfer ledger tables
│   │   │   ├── pages/                    # TtRegisterPage, CompanyTtPage
│   │   │   └── utils/                    # Currency and wire formatting
│   │   ├── user-management/              # System administration & user directory
│   │   │   ├── api/                      # User CRUD, role update, status toggle APIs
│   │   │   ├── components/               # UserModal, status toggle switches, metrics
│   │   │   └── pages/                    # UserManagementPage
│   │   └── common/                       # Shared fallbacks and utilities
│   │       └── pages/                    # UnderConstructionPage, NotFoundPage
│   ├── shared/                           # Reusable cross-cutting modules
│   │   ├── api/                          # Axios instance, baseURL, interceptors
│   │   ├── components/
│   │   │   ├── company/                  # Company badges and entity dropdowns
│   │   │   ├── feedback/                 # Toast notifications and spinners
│   │   │   ├── forms/                    # Input, Select, Checkbox, SearchBar
│   │   │   ├── modals/                   # GlobalModal, RecordPreview, ConfirmDialog
│   │   │   ├── tables/                   # TableWrapper, Pagination
│   │   │   └── ui/                       # Button, Badge, Card, KpiCard, StatBox
│   │   ├── context/                      # Global React Context providers
│   │   │   ├── MasterDataContext.jsx     # Master entity and bank account caches
│   │   │   ├── NotificationContext.jsx   # Real-time bell chimes & speech queue
│   │   │   └── ThemeContext.jsx          # Light / dark theme toggle and persistence
│   │   └── utils/                        # Pure utility functions
│   │       ├── cn.js                     # Tailwind class merge helper (clsx)
│   │       ├── excelExport.js            # Multi-tier ExcelJS formatting utility
│   │       ├── formatCurrency.js         # Currency and number formatters (AED, USD)
│   │       ├── sound.js                  # Web Audio API ascending tone synthesizer
│   │       └── voiceAnnouncement.js      # Web Speech API voice alert broadcaster
│   ├── styles/                           # Global styles
│   │   └── index.css                     # Tailwind v4 directives & theme variables
│   └── main.jsx                          # React DOM application mount point
├── PROJECT_ARCHITECTURE_AND_FRONTEND_DESCRIPTION.md # Detailed architecture document
├── README.md                             # Project overview and technical documentation
├── package.json                          # Project dependencies and npm scripts
└── vite.config.js                        # Vite bundler configuration
```

---

## 🔐 Role-Based Access Control (RBAC)

The application partitions features across four specialized roles:

| Module / Feature | `ACCOUNTANT` | `MANAGER` | `ADMIN` | `MANAGEMENT` |
| :--- | :---: | :---: | :---: | :---: |
| **Cheque Register** | Entry & Edit | Verify & Approve | Read-Only Preview | Hidden |
| **TT Register** | Entry & Edit | Verify & Approve | Read-Only Preview | Hidden |
| **IC Settlement** | Entry & Edit | Verify & Approve | Read-Only Preview | Hidden |
| **SI Auto Debit** | Entry & Edit | Verify & Approve | Read-Only Preview | Hidden |
| **GL & Bank Balance** | Entry & Edit | Reconcile | Read-Only Preview | Hidden |
| **Register Master** | Full Access | Full Access | View Only | Hidden |
| **Manager Dashboard** | Hidden | Full Access | Hidden | Hidden |
| **Daily Cash Report** | Hidden | Inline Editing | Read-Only View | Read-Only View |
| **SI Reminder Drawer**| Hidden | Interactive | Interactive | Interactive |
| **User Management** | Hidden | Hidden | Full Admin | Full Admin |
| **Excel Exporting** | Enabled | Enabled | Enabled | Enabled |

---

## 🔔 Audio & Voice Announcement Engine

The platform incorporates intelligent auditory feedback using zero-dependency browser APIs:

1. **Ascending Bell Chime (`sound.js`)**:
   - Synthesizes a three-tone chord ($G_5 \rightarrow C_6 \rightarrow E_6$) via browser `AudioContext`.
   - Plays automatically upon login or manual refresh strictly when unapproved transactions require managerial review.
2. **Web Speech Announcements (`voiceAnnouncement.js`)**:
   - Synthesizes spoken vocal alerts when standing instruction payments are due on the current day or when accountants alter previously approved records.
   - Built-in speech synthesis toggle controls in the Header notification drawer.

---

## 🚦 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher (or pnpm/yarn)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/your-org/cashflowapp.git
   cd cashflowapp
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the local development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.

---

## 📦 Building for Production

To create an optimized production build:

```bash
npm run build
```

To preview the production bundle locally:

```bash
npm run preview
```

---

## 📄 License & Confidentiality

Internal corporate application proprietary to the enterprise treasury organization. All rights reserved.
