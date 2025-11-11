-- FuelEU Maritime Compliance Database Schema

-- Drop existing tables if they exist
DROP TABLE IF EXISTS pool_members CASCADE;
DROP TABLE IF EXISTS pools CASCADE;
DROP TABLE IF EXISTS bank_entries CASCADE;
DROP TABLE IF EXISTS ship_compliance CASCADE;
DROP TABLE IF EXISTS routes CASCADE;

-- Routes table: stores route data with GHG intensity and fuel consumption
CREATE TABLE routes (
    id SERIAL PRIMARY KEY,
    route_id VARCHAR(50) UNIQUE NOT NULL,
    vessel_type VARCHAR(100) NOT NULL,
    fuel_type VARCHAR(50) NOT NULL,
    year INTEGER NOT NULL,
    ghg_intensity DECIMAL(10, 5) NOT NULL, -- gCO2e/MJ
    fuel_consumption DECIMAL(12, 5) NOT NULL, -- tonnes
    distance DECIMAL(12, 5) NOT NULL, -- km
    total_emissions DECIMAL(12, 5) NOT NULL, -- tonnes CO2e
    is_baseline BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ship compliance table: stores computed compliance balance records
CREATE TABLE ship_compliance (
    id SERIAL PRIMARY KEY,
    ship_id VARCHAR(50) NOT NULL,
    year INTEGER NOT NULL,
    ghg_intensity_actual DECIMAL(10, 5) NOT NULL, -- gCO2e/MJ
    ghg_intensity_target DECIMAL(10, 5) NOT NULL, -- gCO2e/MJ
    energy_in_scope_mj DECIMAL(20, 5) NOT NULL, -- MJ
    cb_gco2eq DECIMAL(20, 5) NOT NULL, -- gCO2e (can be negative)
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(ship_id, year)
);

-- Bank entries table: stores banked surplus records
CREATE TABLE bank_entries (
    id SERIAL PRIMARY KEY,
    ship_id VARCHAR(50) NOT NULL,
    year INTEGER NOT NULL, -- Year when surplus was banked
    amount_gco2eq DECIMAL(20, 5) NOT NULL, -- Banked amount (positive)
    amount_used DECIMAL(20, 5) DEFAULT 0, -- Amount already applied
    amount_available DECIMAL(20, 5) NOT NULL, -- Remaining available
    status VARCHAR(20) DEFAULT 'active', -- active, fully_used, cancelled
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pools table: registry of compliance pools
CREATE TABLE pools (
    id SERIAL PRIMARY KEY,
    pool_name VARCHAR(100),
    year INTEGER NOT NULL,
    sum_initial_cb DECIMAL(20, 5) NOT NULL, -- Sum of all initial CBs
    sum_final_cb DECIMAL(20, 5) NOT NULL, -- Sum after allocation (should equal initial)
    is_valid BOOLEAN DEFAULT TRUE,
    starter_company VARCHAR(100),
    verifier VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pool members table: tracks CB allocations per ship in a pool
CREATE TABLE pool_members (
    id SERIAL PRIMARY KEY,
    pool_id INTEGER NOT NULL REFERENCES pools(id) ON DELETE CASCADE,
    ship_id VARCHAR(50) NOT NULL,
    cb_before DECIMAL(20, 5) NOT NULL, -- Initial CB before pooling
    cb_after DECIMAL(20, 5) NOT NULL, -- Final CB after allocation
    allocation_delta DECIMAL(20, 5) NOT NULL, -- cb_after - cb_before
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(pool_id, ship_id)
);

-- Indexes for performance
CREATE INDEX idx_routes_year ON routes(year);
CREATE INDEX idx_routes_vessel_type ON routes(vessel_type);
CREATE INDEX idx_routes_fuel_type ON routes(fuel_type);
CREATE INDEX idx_routes_is_baseline ON routes(is_baseline);

CREATE INDEX idx_ship_compliance_ship_year ON ship_compliance(ship_id, year);
CREATE INDEX idx_bank_entries_ship_year ON bank_entries(ship_id, year);
CREATE INDEX idx_bank_entries_status ON bank_entries(status);

CREATE INDEX idx_pools_year ON pools(year);
CREATE INDEX idx_pool_members_pool_id ON pool_members(pool_id);
CREATE INDEX idx_pool_members_ship_id ON pool_members(ship_id);

-- Comments for documentation
COMMENT ON TABLE routes IS 'Stores route data with GHG intensity and fuel consumption metrics';
COMMENT ON TABLE ship_compliance IS 'Computed compliance balance records per ship per year';
COMMENT ON TABLE bank_entries IS 'Banked surplus records that can be applied to future deficits';
COMMENT ON TABLE pools IS 'Registry of compliance pools for CB sharing between ships';
COMMENT ON TABLE pool_members IS 'Individual ship allocations within a pool';

COMMENT ON COLUMN routes.ghg_intensity IS 'Greenhouse Gas Intensity in gCO2e/MJ';
COMMENT ON COLUMN ship_compliance.cb_gco2eq IS 'Compliance Balance: (target - actual) × energy_in_scope';
COMMENT ON COLUMN bank_entries.amount_available IS 'Remaining amount that can still be applied';
COMMENT ON COLUMN pool_members.allocation_delta IS 'Change in CB due to pooling (cb_after - cb_before)';
