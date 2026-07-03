-- Seed 10 devices for tracker_maintenance
-- Run against your local PostgreSQL database: tracker_maintenance

INSERT INTO devices (code, name, description, location, status, is_deleted, create_at, update_at)
VALUES
  ('DEV-001', 'Air Conditioner Unit A1',    'Central AC unit for main office floor 1',         'Building A - Floor 1',    'AVAILABLE',   false, NOW(), NOW()),
  ('DEV-002', 'Air Conditioner Unit A2',    'Central AC unit for main office floor 2',         'Building A - Floor 2',    'AVAILABLE',   false, NOW(), NOW()),
  ('DEV-003', 'Backup Generator BG-01',     'Emergency diesel generator 150kVA',               'Basement - Room B01',     'AVAILABLE',   false, NOW(), NOW()),
  ('DEV-004', 'Elevator ELV-01',            'Main passenger elevator - capacity 10 people',    'Building A - Lobby',      'AVAILABLE',   false, NOW(), NOW()),
  ('DEV-005', 'Elevator ELV-02',            'Freight elevator - capacity 1000kg',              'Building B - Lobby',      'MAINTENANCE', false, NOW(), NOW()),
  ('DEV-006', 'Fire Suppression System FS-01', 'Automatic sprinkler and alarm system zone 1', 'Building A - All Floors', 'AVAILABLE',   false, NOW(), NOW()),
  ('DEV-007', 'UPS Power System UPS-01',    'Uninterruptible power supply 20kVA server room', 'Server Room - Floor 3',   'AVAILABLE',   false, NOW(), NOW()),
  ('DEV-008', 'CCTV Control Panel CP-01',   'Main surveillance control panel 64 channels',     'Security Room - Floor 1', 'AVAILABLE',   false, NOW(), NOW()),
  ('DEV-009', 'Water Pump WP-01',           'Main water supply pump 50HP',                    'Basement - Pump Room',    'BROKEN',      false, NOW(), NOW()),
  ('DEV-010', 'Industrial Chiller CH-01',   'Water-cooled chiller unit 200 tons for HVAC',    'Rooftop - Zone R1',       'AVAILABLE',   false, NOW(), NOW())
ON CONFLICT (code) DO NOTHING;

-- Verify
SELECT id, code, name, location, status FROM devices ORDER BY id;
