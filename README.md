# FuelEU Maritime Backend

Backend API for the FuelEU Maritime Compliance Platform built with Node.js, TypeScript, PostgreSQL, and Hexagonal Architecture.

## 🏗️ Architecture

This project follows **Hexagonal Architecture (Ports & Adapters / Clean Architecture)** to ensure separation of concerns and maintainability.

```
src/
├── core/                    # Business logic (framework-agnostic)
│   ├── domain/             # Entities & Value Objects
│   ├── application/        # Use Cases
│   └── ports/              # Interfaces (contracts)
│       ├── inbound/        # API contracts
│       └── outbound/       # Repository contracts
├── adapters/               # External implementations
│   ├── inbound/
│   │   └── http/          # Express controllers
│   └── outbound/
│       └── postgres/      # PostgreSQL repositories
├── infrastructure/         # Framework & tools setup
│   ├── db/                # Database connection
│   └── server/            # Express server
├── shared/                # Shared utilities
│   ├── constants.ts       # FuelEU constants
│   └── formulas.ts        # Core calculation formulas
└── index.ts               # Application entry point
```

## 📋 Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

## 🚀 Getting Started

### 1. Install Dependencies

```powershell
npm install
```

### 2. Setup Environment Variables

Copy `.env.example` to `.env` and configure:

```powershell
Copy-Item .env.example .env
```

Edit `.env`:

```env
NODE_ENV=development
PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=fueleu_maritime
DB_USER=postgres
DB_PASSWORD=your_password

API_PREFIX=/api/v1
```

### 3. Setup Database

Make sure PostgreSQL is running, then create the database:

```powershell
# Using psql
psql -U postgres -c "CREATE DATABASE fueleu_maritime;"
```

### 4. Run Migrations

Create database tables:

```powershell
npm run db:migrate
```

### 5. Seed Database

Populate with sample data:

```powershell
npm run db:seed
```

### 6. Start Development Server

```powershell
npm run dev
```

The server will start on `http://localhost:3000`

## 🧪 Testing

### Prerequisites for Integration Tests

**Important:** Integration tests require PostgreSQL to be running.

**Start PostgreSQL on Windows:**
```powershell
# Start PostgreSQL service
net start postgresql-x64-18

# Verify connection
"C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d fueleu_maritime
```

### Running Tests

**Run all tests:**
```powershell
npm test
```

**Run specific test suite:**
```powershell
# Run only unit tests (formulas)
npm test -- formulas.test.ts

# Run only API integration tests (requires PostgreSQL)
npm test -- api.integration.test.ts
```

**Run tests in watch mode:**
```powershell
npm run test:watch
```

**View test coverage:**
```powershell
npm test -- --coverage
# Open coverage report: coverage/index.html
```

### Test Results

✅ **Unit Tests:** 30/30 passing (formulas)  
⚠️ **Integration Tests:** 9/16 passing without database, 16/16 with PostgreSQL running

**Known Issue:** If you see `ECONNREFUSED 127.0.0.1:5432`, ensure PostgreSQL is running before running integration tests.

## 📦 Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm test` | Run all tests with coverage |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Check code style |
| `npm run lint:fix` | Fix code style issues |
| `npm run format` | Format code with Prettier |
| `npm run db:migrate` | Run database migrations |
| `npm run db:seed` | Seed database with sample data |

## 🔗 API Endpoints

### Routes
- `GET /api/v1/routes` - Get all routes
- `POST /api/v1/routes/:id/baseline` - Set route as baseline
- `GET /api/v1/routes/comparison` - Compare routes with baseline

### Compliance
- `GET /api/v1/compliance/cb` - Get compliance balance
- `GET /api/v1/compliance/adjusted-cb` - Get adjusted CB (after banking)

### Banking
- `GET /api/v1/banking/records` - Get banking records
- `POST /api/v1/banking/bank` - Bank positive CB
- `POST /api/v1/banking/apply` - Apply banked surplus

### Pooling
- `POST /api/v1/pools` - Create a compliance pool

## 🧮 Core Calculations

### Compliance Balance (CB)
```
CB = (Target_GHGIE - Actual_GHGIE) × Energy_in_scope
```

- Positive CB = Surplus (better than target)
- Negative CB = Deficit (worse than target)

### Target GHG Intensity (2025-2029)
```
Target = 89.3368 gCO2eq/MJ (2% reduction from 91.16)
```

### Energy in Scope
```
Energy = Fuel_consumption (tonnes) × 41,000 MJ/tonne
```

## 📊 Database Schema

### Tables

1. **routes** - Route data with GHG intensity
2. **ship_compliance** - Computed compliance balance records
3. **bank_entries** - Banked surplus records
4. **pools** - Compliance pool registry
5. **pool_members** - Pool member allocations

## 🔒 Business Rules

### Banking (Article 20)
- Only positive CB can be banked
- Banked surplus can be applied to future deficits

### Pooling (Article 21)
- Sum of initial CBs must be ≥ 0
- Deficit ship cannot exit with increased deficit
- Positive/zero CB ship cannot exit with deficit

## 🛠️ Technology Stack

- **Runtime**: Node.js v18+
- **Language**: TypeScript (strict mode)
- **Framework**: Express.js
- **Database**: PostgreSQL with `pg`
- **Validation**: Zod
- **DI**: tsyringe
- **Testing**: Jest + Supertest
- **Code Quality**: ESLint + Prettier

## 📝 Development Notes

- All calculations use 5-decimal precision
- TypeScript strict mode is enabled
- No framework dependencies in `core/` layer
- Dependency injection for all repositories

## 📄 License

MIT
