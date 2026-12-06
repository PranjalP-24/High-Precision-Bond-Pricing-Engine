# YieldSphere — Fixed-Income Pricing & Analytics Platform

# Submission Header: Problem 1 – High-Precision Bond Pricing Engine

- **Candidate Name**: `Pranjal Pandey`
- **Institution Name**: `VIT Bhopal University`
- **Roll Number**: `23BAI11001`
- **GitHub Repository Link**: `https://github.com/PranjalP-24/High-Precision-Bond-Pricing-Engine`
- **Target Commit Hash**: `15c53621e11672672c14a73a7add57efeacf1c1b`

## 1. Problem Definition

Institutional fixed-income desks require a reliable and high-performance pricing engine capable of handling complex bond structures, yield curves, contractual conventions, precise day-count calculations, irregular coupon schedules, yield-to-maturity (YTM) computation, interest-rate risk analysis, and demand elasticity modelling.

The system must maintain deterministic pricing behaviour, minimize numerical discrepancies, support high-volume batch processing, and isolate individual record failures without interrupting an entire pricing operation.

## 2. Solution Approach with Use Case

**YieldSphere** is a modular-monolith platform designed to provide a comprehensive fixed-income pricing and analytics workflow. It combines a deterministic quantitative engine (`backend/app/engine/`, exposed through `src/`), risk and elasticity analytics (`backend/app/analytics/`), a replaceable synthetic market-data layer (`backend/app/market/`), database persistence, JWT-based role access control, and a 13-view React and TypeScript workbench.

Analysts can authenticate securely, price bonds in INR or USD, inspect generated cash flows, calculate YTM, evaluate interest-rate shocks of up to ±200 basis points, explore simulated demand elasticity, and process multiple bonds through CSV-based bulk pricing with individual row-level error handling.

The platform brings bond valuation, portfolio analysis, market simulation, and risk measurement together in a unified interface.

## 3. User Interface Design

The React, TypeScript, Tailwind CSS, and Recharts application (`App.tsx`) provides an interactive financial analytics workbench.

Its interface includes:

- A fluted-glass, obsidian-aurora themed landing page (`LandingPage.tsx`).
- JWT-based Login and Registration functionality with role presets.
- Global currency switching between INR (₹) and USD ($).
- Dedicated URL routes across 13 workbench views:
  1. Overview
  2. Bond Pricing
  3. Bond Explorer
  4. Portfolio Analytics
  5. Cash Flow Analysis
  6. Yield Curve
  7. Risk Analytics
  8. Market Simulation
  9. Demand Elasticity
  10. Bulk Pricing
  11. Benchmarks
  12. History
  13. Settings & Access

The dashboard is designed to make pricing outputs, portfolio metrics, and risk indicators accessible through interactive visualizations. Synthetic market data and simulated demand curves are explicitly identified to distinguish them from live market information.

## 4. System Architecture & Technical Approach

### Quantitative Pricing Engine

The pricing engine separates contractual cash-flow calculations using Python's `Decimal` type from numerical discounting using `float64` through `price_bond_raw`. `ROUND_HALF_UP` is applied at output boundaries to maintain consistent monetary rounding.

It supports:

- Six day-count conventions: `ACT/ACT_ISDA`, `ACT/ACT_ICMA` (Rule 251), `ACT/360`, `ACT/365F`, `30/360_US` with February end-of-month handling, and `30E/360`.
- Four payment calendars: `US_GOVT`, `TARGET`, `INDIA_INR`, and `NONE`.
- Fixed-rate, zero-coupon, floating-rate, and amortizing bond structures.
- Annual, semiannual, quarterly, and monthly payment frequencies.
- Irregular first- and last-coupon stubs.

### YTM and Risk Analytics

The platform uses `scipy.optimize.brentq` with adaptive bracketing for YTM root-finding over the valid yield domain.

It calculates key fixed-income risk measures, including:

- Macaulay Duration
- Modified Duration
- Dollar Duration
- DV01 using finite differences
- Discrete Convexity

These measures help analysts understand bond price sensitivity to changes in interest rates.

### Vectorized Batch Pricing Engine

The optimized batch implementation, `price_batch_optimized`, improves throughput by caching structural schedules and organizing cash flows and period exponents into contiguous `np.float64` matrices.

It performs vectorized discounting using `np.power` and `np.einsum`, reducing repeated computation and improving performance for large pricing workloads.

### API, Authentication, and Persistence

The backend uses FastAPI, Pydantic v2, SQLAlchemy 2.0, and Alembic migrations, with PostgreSQL 16 as the primary database and SQLite support for standalone local execution.

Security and access management include:

- PBKDF2-HMAC-SHA256 password hashing.
- HS256 JWT authentication.
- Role-based access control with `ADMIN`, `QUANT_ANALYST`, and `VIEWER` roles.
- Database-backed persistence and migration management.

## 5. Invariants, Concurrency & Edge Conditions

A suite of 50 automated tests, comprising pytest unit tests, Hypothesis property-based tests, HTTPX API tests, and adversarial security tests, validates the platform's core behaviour.

### Financial and Numerical Invariants

The test suite verifies:

- Deterministic pricing results.
- Bond price monotonicity with respect to yield.
- Coupon bond par-price consistency.
- Dirty Price = Clean Price + Accrued Interest.
- Zero-coupon bond pricing correctness.
- Principal and amortization reconciliation.
- Bond maturity boundary conditions.
- YTM recovery with an error below \(10^{-7}\).
- Rejection of invalid numerical inputs such as `NaN` and `Inf`.
- Batch record isolation, ensuring an individual failure does not terminate the entire batch.
- Portfolio market-value reconciliation.
- Leap-year day-count accuracy, including `2024-02-29`.
- Long-maturity calculations covering 50-year bonds.
- February end-of-month date-handling accuracy.

### Security and Adversarial Testing

Security tests cover:

- `401` responses for unauthenticated requests.
- `403` responses for unauthorized role access.
- Rejection of expired and tampered JWT tokens.
- Parameterized SQL query protection against SQL-injection attempts.
- Zero-division safeguards in demand-elasticity calculations.

Together, these tests help establish the correctness, reliability, and security of the pricing and analytics workflows.

## 6. Empirical Benchmarks & Performance Metrics

Performance was measured locally on Windows 11 using Python 3.12.16, an Intel64 processor with 16 logical CPUs, and 15.68 GB RAM.

The benchmark results were generated using `benchmarks/pricing_benchmark.py` with a synthetic fixed-rate workload covering multiple conventions.

| Workload | Reference Total | Optimized Total | Optimized Throughput | Speedup | Maximum Price Difference |
|---|---:|---:|---:|---:|---:|
| 100 bonds | 47.60 ms | 56.99 ms | 1,754.7 bonds/s | 0.84x | `0.00e+00` |
| 1,000 bonds | 477.19 ms | 89.88 ms | 11,125.5 bonds/s | 5.31x | `0.00e+00` |
| 10,000 bonds | 15,326.48 ms | 1,378.50 ms | 7,254.3 bonds/s | 11.12x | `0.00e+00` |
| 50,000 bonds | 26,870.60 ms | 2,027.70 ms | 24,658.5 bonds/s | 13.25x | `0.00e+00` |

During the 50,000-bond benchmark run, the observed single-bond latency percentiles were:

- **p50:** 0.3059 ms
- **p95:** 1.7467 ms
- **p99:** 2.4568 ms
- **Memory usage:** 171.91 MB RSS

The results demonstrate that vectorized processing provides substantial throughput improvements for medium and large workloads, while maintaining the same reported prices as the scalar reference implementation.

## 7. Trade-Off Analysis & Scalability Limits

### Decimal Precision vs. Float64 Performance

YieldSphere uses `Decimal` for contractual cash-flow calculations and monetary boundaries, while applying `float64` for numerical discounting.

This hybrid approach provides a balance between monetary precision and computational efficiency. In the 50,000-bond benchmark, the optimized implementation achieved a reported speedup of more than 13x, with a maximum observed price difference of `0.00e+00` against the scalar reference.

### Small-Batch Processing Overhead

For smaller workloads, vectorization introduces additional matrix-packing overhead.

At \(N=100\), the optimized implementation achieved 0.84x speedup, with approximately 9 ms of additional overhead. The performance advantage becomes significant at \(N \geq 1,000\), where vectorized computation outweighs the initial packing cost.

### Scalability Bottlenecks

At approximately 10x scale, two areas are expected to become more significant performance constraints:

- Synchronous database audit writes through `PricingCalculation`.
- Pure-Python `datetime.date` operations during schedule generation.

Potential improvements include batched asynchronous audit ingestion, Cython or Rust-based date stepping, and deploying multiple Uvicorn workers behind a load balancer.

These improvements provide a potential path for scaling the platform while preserving the existing modular architecture.

## 8. AI Assistance Audit Log

### AI Tools and Development Assistance

Google Gemini, accessed through the Antigravity IDE coding assistant, was used during development for scaffolding, quantitative implementation drafting, test generation, and React UI development.

AI-generated suggestions were reviewed, tested, and corrected where necessary rather than being accepted without validation.

### Defects Identified and Resolved

**1. YTM Solver Test Boundary Assumption**

In `test_ytm_solver.py`, an AI-generated test assumed that `target_price=1e9` would exceed the Brent solver's valid search bracket and therefore raise `ConvergenceError`.

However, for \(m=2\), the discount factor \((1+y/2)^{-t}\) approaches infinity as \(y\) approaches \(-2\) from above. Consequently, the solver's lower bound of `-m + 1e-4` can support prices of approximately \(10^{30}\).

The test was corrected to use genuinely out-of-range target prices (`1e50` and `1e-12`) to validate the intended error-handling behaviour.

**2. TypeScript Environment and Dependency Issues**

The frontend build encountered two issues:

- `tsc -b` reported `TS2339` for `import.meta.env`.
- `npm install` rejected the specified `@types/react-dom@18.3.14` dependency.

These were resolved by adding the appropriate `vite-env.d.ts` declarations and updating the dependency version to `18.3.7`.

**3. Tailwind Utility Layer Issue**

The custom `.bondx-workbench-bg` class was not being processed as expected because it was defined outside Tailwind's `@layer utilities` block.

The class was moved into the correct utility layer to ensure that Tailwind processes and generates the intended styling.

### Validation Approach

AI assistance was treated as a development aid rather than a substitute for engineering validation. Identified issues were investigated through code inspection, dependency checks, and test execution before being incorporated into the project.