# YieldSphere — High-Precision Fixed-Income Pricing & Analytics Platform

YieldSphere is a deterministic bond valuation and fixed-income analytics platform developed for the **Yubi Engineering Campus Challenge (Problem 1)**. It brings together bond term-sheet processing, market-yield data, cash-flow generation, discounted-cash-flow valuation, yield-to-maturity solving, and portfolio risk analysis in one application.

The platform is designed to handle a range of fixed-income instrument conventions and provide transparent pricing outputs alongside supporting risk measures. Its web interface exposes the underlying functionality through a set of analytics views and REST APIs.

> **Data and simulation notice:** YieldSphere is an engineering demonstration that uses seeded synthetic bond instruments, simulated market yield curves, and simulated demand-elasticity data. It is not connected to Yubi's production infrastructure or to live market-data feeds. Outputs should be interpreted as results from the configured demonstration data and models, not as live investment quotes or recommendations.

---

## Contents

- [Platform Overview](#platform-overview)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Core Capabilities](#core-capabilities)
- [Financial Calculation Methodology](#financial-calculation-methodology)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Demo Accounts](#demo-accounts)
- [API Example](#api-example)
- [Testing and Benchmarks](#testing-and-benchmarks)
- [Configuration](#configuration)
- [Limitations and Assumptions](#limitations-and-assumptions)

---

## Platform Overview

YieldSphere combines a browser-based analytics workbench with a Python service layer and a quantitative pricing engine. Users can work with bond records, request valuations, inspect generated cash flows, review portfolio information, and examine how changes in yields affect bond risk measures.

The implementation includes:

- Bond instrument creation, retrieval, update, and deletion workflows.
- Batch bond-data ingestion through CSV files.
- Fixed-income valuation using discounted cash flows.
- Yield-to-maturity calculation using a numerical root-finding method.
- Support for multiple coupon frequencies, day-count conventions, calendars, and bond structures.
- Duration, DV01, convexity, and yield-shock analytics.
- Portfolio analytics and benchmark-related services.
- A simulated demand-elasticity module.
- Role-based access control and authenticated API endpoints.
- Interactive frontend views for INR and USD-oriented analysis.

## Architecture

The application is organized into a frontend, an API layer, application services, quantitative and analytics modules, a market-data subsystem, and persistent storage.

```mermaid
flowchart TB
    FE["Web Client\nReact 18 • TypeScript • Vite • Tailwind"]
    API["REST API\nFastAPI • Pydantic • Rate Limiting"]
    SVC["Application Services\nBond Records • Pricing • CSV • Portfolio"]
    ENG["Valuation Engine\nDay Counts • Calendars • Cash Flows\nDCF Pricing • YTM Solver • NumPy"]
    ANL["Analytics Modules\nDuration • DV01 • Convexity\nYield Shocks • Demand Elasticity"]
    MKT["Market Data Layer\nYield Curves • Discount Factors\nInterpolation • Synthetic Provider"]
    DB[("PostgreSQL 16 + Alembic\nSQLite for local development")]

    FE -->|HTTP / JSON| API
    API --> SVC
    SVC --> ENG
    SVC --> ANL
    SVC --> MKT
    SVC --> DB
```

### Request flow

1. A user interacts with the React-based workbench.
2. The frontend sends HTTP requests to the FastAPI endpoints.
3. API routes validate incoming data and delegate operations to application services.
4. Services coordinate bond records, market data, valuation, and analytics operations.
5. The relevant results are returned to the frontend as JSON responses.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend language | Python 3.12 |
| API framework | FastAPI 0.115.6 |
| Data validation | Pydantic 2.10.4 |
| Numerical computing | NumPy 2.2.1, SciPy 1.15.0 |
| ORM and migrations | SQLAlchemy 2.0.36, Alembic 1.14.0 |
| Database | PostgreSQL 16; SQLite supported for local development |
| Frontend | React 18.3.1, TypeScript 5.7.2 |
| Frontend tooling | Vite 6.0.6, Tailwind CSS 3.4.17 |
| Charts and visualization | Recharts 2.15.0 |
| Data fetching and forms | TanStack React Query 5.62.7, React Hook Form 7.54.2 |
| Testing | pytest, Hypothesis, HTTPX |
| Load testing | Locust |
| Infrastructure | Docker, Docker Compose, Nginx |

---

## Core Capabilities

### 1. Bond instrument management

The application provides services for managing bond records and their term-sheet information. The data model supports instrument characteristics used by the pricing and analytics workflows.

### 2. Bond valuation

The valuation engine generates scheduled bond cash flows and discounts them to calculate dirty and clean prices. Accrued interest is calculated as part of the pricing workflow.

### 3. Yield-to-maturity calculation

The platform solves for the yield consistent with a bond's price using a numerical root-finding approach. The solver reports convergence-related information and pricing residuals.

### 4. Risk and sensitivity analysis

The analytics layer calculates duration-based measures, DV01, convexity, and price responses under a set of yield shocks. These outputs help examine the sensitivity of bond valuations to interest-rate changes.

### 5. Portfolio and benchmark services

Application services include portfolio analytics and benchmark-related functionality, bringing instrument-level information into broader analysis workflows.

### 6. CSV data processing

Bond records can be ingested in batches through CSV-based workflows. The repository includes a sample dataset containing 15 synthetic bonds.

### 7. Demand-elasticity simulation

A separate analytical module estimates price elasticity of demand using simulated demand inputs. This is a demonstration capability and is not based on observed live-market demand.

---

## Financial Calculation Methodology

### 1. Day-count conventions

The engine supports multiple methods for calculating year fractions between dates:

- **ACT/ACT ISDA:** Splits a date interval across calendar years, using 366 days for leap years and 365 days for common years.
- **ACT/ACT ICMA:** Uses coupon reference periods in accordance with the ICMA approach, including quasi-coupon decomposition for long stubs.
- **ACT/360**
- **ACT/365F**
- **30/360 US:** NASD-style convention with an end-of-February rule.
- **30E/360:** Eurobond basis.

### 2. Cash-flow schedule generation

The schedule engine supports the following coupon frequencies:

- Annual
- Semiannual
- Quarterly
- Monthly
- Zero-coupon

Supported bond structures include fixed-rate, zero-coupon, floating-rate (benchmark plus spread in basis points), and linear or custom amortizing structures.

Schedule handling also includes irregular first and last coupon periods, business-day adjustment rules, and calendar options:

- Business-day rules: `UNADJUSTED`, `FOLLOWING`, `MODIFIED_FOLLOWING`, `PRECEDING`
- Calendars: `US_GOVT`, `TARGET`, `INDIA_INR`, `NONE`

### 3. Discounted cash-flow pricing

The pricing module discounts each scheduled cash flow using the applicable yield and time fraction. It maintains decimal-based input and output handling, applies `ROUND_HALF_UP` at output, and enforces the clean-price relationship:

\[
P_{\text{clean}} = P_{\text{dirty}} - AI
\]

where `AI` represents accrued interest.

### 4. Yield-to-maturity solver

The YTM module uses `scipy.optimize.brentq` with adaptive bracketing. It also exposes solver information such as iteration count, convergence status, and pricing residual.

### 5. Risk analytics and yield shocks

The risk module includes:

- Macaulay Duration
- Modified Duration
- Dollar Duration
- Analytical and central-difference DV01
- Convexity
- Eight yield-shock scenarios spanning -200 to +200 basis points

### 6. Demand elasticity

The demand-elasticity module calculates price elasticity of demand:

\[
PED = \frac{\%\Delta Q}{\%\Delta P}
\]

The implementation includes guards for zero price changes and zero base demand. Its demand inputs are simulated rather than sourced from live market activity.

---

## Repository Structure

```text
YieldSphere/
├── src/                       # Public Python engine facade
├── tests/                     # Root-level evaluation and end-to-end tests
├── backend/
│   ├── app/
│   │   ├── api/               # FastAPI v1 routes and authentication endpoints
│   │   ├── analytics/         # Duration, convexity, DV01, portfolio, elasticity
│   │   ├── core/              # Configuration, security, logging and exceptions
│   │   ├── database/          # SQLAlchemy setup, sessions and synthetic seeder
│   │   ├── engine/            # Day counts, calendars, cash flows, pricing and YTM
│   │   ├── market/            # Yield curves, interpolation and synthetic provider
│   │   ├── models/            # ORM models
│   │   ├── schemas/           # Pydantic schemas
│   │   ├── services/          # Business logic and CSV ingestion
│   │   └── utils/             # Decimal precision and validation utilities
│   ├── migrations/            # Alembic database migrations
│   ├── tests/                 # Backend unit, property and API tests
│   └── requirements.txt       # Backend Python dependencies
├── frontend/                  # React, TypeScript and Vite application
├── benchmarks/                # Pricing benchmarks and Locust test
├── sample_data/
│   └── bonds.csv              # Synthetic sample bond dataset
├── docs/                       # Technical defense and audit documentation
├── Dockerfile                 # Standalone full-stack container build
├── docker-compose.yml         # PostgreSQL, backend and frontend stack
├── pyproject.toml             # Root pytest configuration
├── Makefile
├── SUBMISSION.md
└── README.md
```

---

## Getting Started

There are two supported ways to run the application:

- **Docker-based setup:** Runs the configured multi-service stack with PostgreSQL.
- **Local development setup:** Runs the backend and frontend separately, using SQLite for the backend database.

### Prerequisites

For local development, install:

- Python 3.12
- Node.js and npm
- `uv` Python package manager

For the Docker setup, install Docker Desktop with Docker Compose support.

### Option A — Docker Compose

From the repository root, create the environment file:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux**
```bash
cp .env.example .env
```

Start the configured services:

```bash
docker compose up --build
```

The README's Docker configuration is intended to start PostgreSQL, apply database migrations, seed demonstration data, and run the application services.

When the services are ready, the configured endpoints are:

- Frontend: http://localhost:3000
- API documentation: http://localhost:8000/docs

To stop the services:

```bash
docker compose down
```

> The `make run` shortcut is also defined by the repository's Makefile. On Windows, if `make` is not installed, use `docker compose up --build` from the repository root instead.

### Option B — Local development without Docker

This option uses SQLite and runs the backend and frontend in separate terminals.

#### 1. Set up the backend

Open PowerShell at the repository root and enter the backend directory:

```powershell
cd backend
```

Create a virtual environment:

```powershell
uv venv --python 3.12 .venv
```

Install the backend dependencies:

```powershell
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
```

Configure SQLite for the current PowerShell session:

```powershell
$env:DATABASE_URL = "sqlite:///./bondx_local.db"
```

Apply database migrations:

```powershell
.\.venv\Scripts\alembic.exe upgrade head
```

Start the API server:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Keep this terminal open while using the application.

> The SQLite database filename above retains the existing implementation's local filename. It can be renamed in the code and configuration later, but changing it here alone would not rename other references in the application.

#### 2. Set up the frontend

Open a second terminal at the repository root:

```powershell
cd frontend
```

Install frontend packages:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Vite prints the local frontend address in the terminal. Open the exact URL shown there (commonly `http://localhost:5173`).

Keep this terminal open as well.

#### 3. Stop local development servers

Press `Ctrl + C` in the frontend terminal, then press `Ctrl + C` in the backend terminal.

> **Frontend API configuration:** The frontend must be configured to send API requests to the backend at `http://localhost:8000`. If the page loads but API requests fail, check the frontend's API base URL and CORS configuration. The exact environment-variable name depends on the implementation in the frontend source.

---

## Demo Accounts

The repository's seed process defines the following demonstration role-based accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@bondx.io` | `Admin@BondX2026` |
| Quant Analyst | `quant@bondx.io` | `Quant@BondX2026` |
| Viewer | `viewer@bondx.io` | `Viewer@BondX2026` |

These are the existing seeded credentials from the implementation. The `bondx.io` email domain is intentionally retained here so the documented login details continue to match the current seed configuration.

Use these accounts only in the local demonstration environment. Replace demonstration credentials and configure secure secrets before any deployment beyond local testing.

---

## API Example

The backend exposes versioned REST endpoints under:

```text
/api/v1/
```

Interactive API documentation is available at:

http://localhost:8000/docs

### Calculate a bond price

The pricing endpoint accepts a bond identifier:

**Endpoint**

```http
POST /api/v1/pricing/calculate
```

**Example request**

```json
{
  "bond_id": 1
}
```

**Example using curl**

```bash
curl -X POST http://localhost:8000/api/v1/pricing/calculate \
  -H "Content-Type: application/json" \
  -d '{"bond_id": 1}'
```

A successful pricing response includes fields such as:

- `clean_price`
- `dirty_price`
- `accrued_interest`
- `ytm`
- `macaulay_duration`
- `modified_duration`
- `dv01`
- `convexity`
- `latency_ms`
- Discounted cash-flow details
- An explanatory result field

The request succeeds only when the referenced bond is present in the configured database and the relevant API service is running.

---

## Testing and Benchmarks

### Run the test suite

From the repository root, after creating the backend virtual environment and installing dependencies:

```powershell
.\backend\.venv\Scripts\python.exe -m pytest -v
```

The project documentation describes a suite of 50 tests covering unit tests, Hypothesis/property-based tests, role-based access control, adversarial cases, and HTTPX API tests. The number of passing tests should be confirmed by running the suite in the current environment.

### Run the pricing benchmark

```powershell
.\backend\.venv\Scripts\python.exe .\benchmarks\pricing_benchmark.py
```

The benchmark script evaluates workloads ranging from 100 to 50,000 bonds.

### Run the Locust load test

```powershell
.\backend\.venv\Scripts\locust.exe -f benchmarks/load_test.py --host http://localhost:8000 --headless -u 50 -r 10 -t 30s
```

Run the load test only after the backend is available at the specified host.

### Recorded local benchmark results

The repository's supplied benchmark summary reports the following measurements:

| Workload | Reference (ms) | Reference (/s) | Optimized (ms) | Optimized (/s) | Speedup | Maximum price difference |
|---:|---:|---:|---:|---:|---:|---:|
| 100 | 47.60 | 2,101.0 | 56.99 | 1,754.7 | 0.84x | `0.00e+00` |
| 1,000 | 477.19 | 2,095.6 | 89.88 | 11,125.5 | 5.31x | `0.00e+00` |
| 10,000 | 15,326.48 | 652.5 | 1,378.50 | 7,254.3 | 11.12x | `0.00e+00` |
| 50,000 | 26,870.60 | 1,860.8 | 2,027.70 | 24,658.5 | 13.25x | `0.00e+00` |

**Reported test environment:** Windows 11, Python 3.12.16, Intel64 16 logical CPUs, and 15.68 GB RAM.

These are recorded benchmark figures supplied with the project. Re-run the benchmark on your own machine before presenting them as measurements from your current environment.

---

## Configuration

The `.env.example` file documents the application's environment settings, including:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Database connection string |
| `APP_ENV` | Application environment |
| `CORS_ORIGINS` | Permitted frontend origins |
| `RATE_LIMIT_REQUESTS_PER_MINUTE` | API request-rate limit |
| `MAX_CSV_UPLOAD_BYTES` | Maximum accepted CSV upload size |
| `MAX_CSV_ROWS` | Maximum number of CSV rows accepted |
| `DEFAULT_OUTPUT_PRECISION` | Default numeric output precision |

For local SQLite development, set `DATABASE_URL` in the backend terminal as shown in the local setup instructions.

---

## Limitations and Assumptions

- Callable and puttable flags (`is_callable`, `is_puttable`) are stored with bond term-sheet information, but option-adjusted valuation methods such as lattice-based pricing and OAS are not implemented. The current valuation approach uses deterministic maturity cash flows.
- When `ACT/ACT_ICMA` is invoked without schedule context, the implementation uses a notional reference period based on `(12 // freq)` months.
- Seeded yield curves and demand-elasticity inputs are synthetic simulations. They should not be treated as live market observations.
- Benchmark figures are environment-dependent and should be reproduced before being used as current performance claims.
- The demo credentials are intended for demonstration only and should not be used for a production deployment.

---

## Project Note

YieldSphere is intended as an engineering demonstration of fixed-income pricing, financial convention handling, quantitative analytics, and full-stack application development. Its results depend on the supplied instrument terms, configured market inputs, and implemented calculation assumptions.
