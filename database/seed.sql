-- Seed data for FuelEU Maritime Compliance Platform
-- Based on KPIs dataset from requirements

-- Clear existing data
TRUNCATE TABLE pool_members, pools, bank_entries, ship_compliance, routes RESTART IDENTITY CASCADE;

-- Insert 5 sample routes from requirements
INSERT INTO routes (
    route_id,
    vessel_type,
    fuel_type,
    year,
    ghg_intensity,
    fuel_consumption,
    distance,
    total_emissions,
    is_baseline
) VALUES
    -- Route 1: Container ship with HFO, 2024
    ('R001', 'Container', 'HFO', 2024, 91.0, 5000, 12000, 4500, TRUE),
    
    -- Route 2: Bulk Carrier with LNG, 2024
    ('R002', 'BulkCarrier', 'LNG', 2024, 88.0, 4800, 11500, 4200, FALSE),
    
    -- Route 3: Tanker with MGO, 2024
    ('R003', 'Tanker', 'MGO', 2024, 93.5, 5100, 12500, 4700, FALSE),
    
    -- Route 4: RoRo with HFO, 2025
    ('R004', 'RoRo', 'HFO', 2025, 89.2, 4900, 11800, 4300, FALSE),
    
    -- Route 5: Container with LNG, 2025
    ('R005', 'Container', 'LNG', 2025, 90.5, 4950, 11900, 4400, FALSE);

-- Insert sample ship compliance records
-- Using target for 2025-2029: 89.33680 gCO2e/MJ
-- Energy in scope = fuel_consumption × 41,000 MJ/t (LCV)
-- CB = (target - actual) × energy_in_scope

INSERT INTO ship_compliance (
    ship_id,
    year,
    ghg_intensity_actual,
    ghg_intensity_target,
    energy_in_scope_mj,
    cb_gco2eq,
    is_verified
) VALUES
    -- Ship S001 (2025) - Deficit case
    ('S001', 2025, 91.0, 89.33680, 205000000, -341156000, TRUE),
    
    -- Ship S002 (2025) - Surplus case
    ('S002', 2025, 88.0, 89.33680, 196800000, 263093184, TRUE),
    
    -- Ship S003 (2025) - Deficit case
    ('S003', 2025, 93.5, 89.33680, 209100000, -871164368, TRUE),
    
    -- Ship S004 (2025) - Small surplus
    ('S004', 2025, 89.2, 89.33680, 200900000, 27465512, TRUE),
    
    -- Ship S005 (2025) - Small deficit
    ('S005', 2025, 90.5, 89.33680, 202950000, -236042640, TRUE);

-- Insert sample banking entries (surplus from previous years)
INSERT INTO bank_entries (
    ship_id,
    year,
    amount_gco2eq,
    amount_used,
    amount_available,
    status
) VALUES
    -- Ship S002 has banked surplus from 2024
    ('S002', 2024, 150000000, 0, 150000000, 'active'),
    
    -- Ship S004 has banked surplus from 2024
    ('S004', 2024, 50000000, 20000000, 30000000, 'active');

-- Insert a sample pool with members
INSERT INTO pools (
    pool_name,
    year,
    sum_initial_cb,
    sum_final_cb,
    is_valid,
    starter_company,
    verifier
) VALUES
    ('Pool-2025-Alpha', 2025, -158804312, -158804312, TRUE, 'Maritime Solutions Inc', 'DNV GL');

-- Insert pool members
INSERT INTO pool_members (
    pool_id,
    ship_id,
    cb_before,
    cb_after,
    allocation_delta
) VALUES
    (1, 'S002', 263093184, 0, -263093184),
    (1, 'S005', -236042640, -158804312, 77238328),
    (1, 'S004', 27465512, 0, -27465512);

-- Verification queries
SELECT 'Routes Count' as check_name, COUNT(*) as count FROM routes;
SELECT 'Ship Compliance Records' as check_name, COUNT(*) as count FROM ship_compliance;
SELECT 'Bank Entries' as check_name, COUNT(*) as count FROM bank_entries;
SELECT 'Pools' as check_name, COUNT(*) as count FROM pools;
SELECT 'Pool Members' as check_name, COUNT(*) as count FROM pool_members;

-- Display baseline route
SELECT route_id, vessel_type, fuel_type, year, ghg_intensity, is_baseline 
FROM routes 
WHERE is_baseline = TRUE;
