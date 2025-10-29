-- Data Import System Migration
-- Complete schema rewrite with exact specifications
-- All column names are lowercase with underscores

-- ==============================================
-- DROP EXISTING TABLES (if they exist)
-- ==============================================
DROP TABLE IF EXISTS public.sales CASCADE;
DROP TABLE IF EXISTS public.deliveries CASCADE;
DROP TABLE IF EXISTS public.inventory CASCADE;
DROP TABLE IF EXISTS public.complaints CASCADE;
DROP TABLE IF EXISTS public.staff CASCADE;
DROP TABLE IF EXISTS public.drivers CASCADE;

-- ==============================================
-- ENUMS
-- ==============================================

-- Drop existing types if they exist
DROP TYPE IF EXISTS public.cylinder_type_enum CASCADE;
DROP TYPE IF EXISTS public.payment_mode_enum CASCADE;
DROP TYPE IF EXISTS public.delivery_status_enum CASCADE;
DROP TYPE IF EXISTS public.complaint_type_enum CASCADE;
DROP TYPE IF EXISTS public.complaint_status_enum CASCADE;
DROP TYPE IF EXISTS public.staff_role_enum CASCADE;
DROP TYPE IF EXISTS public.source_dataset CASCADE;
DROP TYPE IF EXISTS public.import_status CASCADE;
DROP TYPE IF EXISTS public.audit_action CASCADE;

-- Cylinder types
CREATE TYPE public.cylinder_type_enum AS ENUM (
  '14.2KG',
  '19KG',
  'Commercial',
  'Domestic',
  'Others'
);

-- Payment modes
CREATE TYPE public.payment_mode_enum AS ENUM (
  'CASH',
  'UPI',
  'CARD',
  'NETBANKING',
  'WALLET',
  'OTHER'
);

-- Delivery statuses
CREATE TYPE public.delivery_status_enum AS ENUM (
  'BOOKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'FAILED'
);

-- Complaint types
CREATE TYPE public.complaint_type_enum AS ENUM (
  'DELAY',
  'LEAKAGE',
  'BILLING',
  'QUALITY',
  'BEHAVIOUR',
  'OTHER'
);

-- Complaint statuses
CREATE TYPE public.complaint_status_enum AS ENUM (
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
  'REJECTED'
);

-- Staff roles
CREATE TYPE public.staff_role_enum AS ENUM (
  'ADMIN',
  'EMPLOYEE',
  'DELIVERY_AGENT',
  'CSR',
  'TECHNICIAN'
);

-- Source dataset for imports
CREATE TYPE public.source_dataset AS ENUM (
  'sales',
  'deliveries',
  'inventory',
  'complaints',
  'staff',
  'drivers'
);

-- Import status
CREATE TYPE public.import_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed',
  'partial'
);

-- Audit action
CREATE TYPE public.audit_action AS ENUM (
  'insert',
  'update',
  'delete',
  'import_start',
  'import_finish',
  'import_error',
  'link_miss'
);

-- ==============================================
-- CANONICAL TABLES
-- ==============================================

-- 1. Sales table
CREATE TABLE public.sales (
  sale_id TEXT PRIMARY KEY,
  date TIMESTAMPTZ NOT NULL,
  consumer_id_masked TEXT NOT NULL,
  cylinder_type cylinder_type_enum NOT NULL,
  quantity NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  sale_amount NUMERIC(12, 2) NOT NULL CHECK (sale_amount >= 0),
  payment_mode payment_mode_enum,
  distributor_id_masked TEXT,
  agent_id_masked TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Deliveries table
CREATE TABLE public.deliveries (
  delivery_id TEXT PRIMARY KEY,
  booking_date TIMESTAMPTZ,
  delivery_date TIMESTAMPTZ,
  status delivery_status_enum NOT NULL,
  otp_verified BOOLEAN DEFAULT FALSE,
  location TEXT,
  delivery_agent_id_masked TEXT,
  delivery_route_id TEXT,
  feedback_rating INTEGER CHECK (feedback_rating IS NULL OR (feedback_rating >= 1 AND feedback_rating <= 5)),
  consumer_id_masked TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Inventory table
CREATE TABLE public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date TIMESTAMPTZ NOT NULL,
  batch_id TEXT NOT NULL,
  cylinder_type cylinder_type_enum NOT NULL,
  initial_qty INTEGER CHECK (initial_qty IS NULL OR initial_qty >= 0),
  received INTEGER DEFAULT 0 CHECK (received >= 0),
  issued INTEGER DEFAULT 0 CHECK (issued >= 0),
  available INTEGER CHECK (available IS NULL OR available >= 0),
  safety_rechecked BOOLEAN DEFAULT FALSE,
  agent_id_masked TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  -- Check constraint: initial_qty + received - issued >= 0
  CHECK (
    initial_qty IS NULL OR 
    received IS NULL OR 
    issued IS NULL OR 
    (initial_qty + received - issued >= 0)
  )
);

-- 4. Complaints table
CREATE TABLE public.complaints (
  complaint_id TEXT PRIMARY KEY,
  consumer_id_masked TEXT NOT NULL,
  date_received TIMESTAMPTZ NOT NULL,
  complaint_type complaint_type_enum NOT NULL,
  description TEXT,
  status complaint_status_enum NOT NULL,
  resolution_date TIMESTAMPTZ CHECK (
    resolution_date IS NULL OR 
    resolution_date >= date_received
  ),
  handling_agent_id_masked TEXT,
  feedback TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Staff table
CREATE TABLE public.staff (
  staff_id_masked TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role staff_role_enum NOT NULL,
  date_joined DATE,
  phone_masked TEXT,
  aadhaar_masked TEXT,
  email_masked TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Drivers table
CREATE TABLE public.drivers (
  driver_id_masked TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  license_no_masked TEXT,
  vehicle_no TEXT,
  phone_masked TEXT,
  date_joined DATE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Import jobs table
DROP TABLE IF EXISTS public.import_jobs CASCADE;
CREATE TABLE public.import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  source_dataset source_dataset NOT NULL,
  file_sha256 TEXT NOT NULL,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  status import_status DEFAULT 'pending',
  rows_inserted INTEGER DEFAULT 0,
  rows_updated INTEGER DEFAULT 0,
  rows_skipped INTEGER DEFAULT 0,
  errors JSONB DEFAULT '[]'::jsonb,
  actor_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- INDEXES
-- ==============================================

-- Sales indexes
CREATE INDEX idx_sales_consumer_date ON public.sales(consumer_id_masked, date);
CREATE INDEX idx_sales_cylinder_date ON public.sales(cylinder_type, date);
CREATE INDEX idx_sales_date ON public.sales(date);
CREATE INDEX idx_sales_agent ON public.sales(agent_id_masked) WHERE agent_id_masked IS NOT NULL;
CREATE INDEX idx_sales_distributor ON public.sales(distributor_id_masked) WHERE distributor_id_masked IS NOT NULL;

-- Deliveries indexes
CREATE INDEX idx_deliveries_consumer_date ON public.deliveries(consumer_id_masked, delivery_date) WHERE consumer_id_masked IS NOT NULL;
CREATE INDEX idx_deliveries_status_date ON public.deliveries(status, delivery_date);
CREATE INDEX idx_deliveries_booking_date ON public.deliveries(booking_date) WHERE booking_date IS NOT NULL;
CREATE INDEX idx_deliveries_delivery_date ON public.deliveries(delivery_date) WHERE delivery_date IS NOT NULL;
CREATE INDEX idx_deliveries_agent ON public.deliveries(delivery_agent_id_masked) WHERE delivery_agent_id_masked IS NOT NULL;
CREATE INDEX idx_deliveries_route ON public.deliveries(delivery_route_id) WHERE delivery_route_id IS NOT NULL;

-- Inventory indexes
CREATE INDEX idx_inventory_date_type ON public.inventory(date, cylinder_type);
CREATE INDEX idx_inventory_batch ON public.inventory(batch_id) WHERE batch_id IS NOT NULL;
CREATE INDEX idx_inventory_agent ON public.inventory(agent_id_masked) WHERE agent_id_masked IS NOT NULL;
CREATE INDEX idx_inventory_date ON public.inventory(date);

-- Complaints indexes
CREATE INDEX idx_complaints_consumer_date ON public.complaints(consumer_id_masked, date_received);
CREATE INDEX idx_complaints_status ON public.complaints(status);
CREATE INDEX idx_complaints_type ON public.complaints(complaint_type);
CREATE INDEX idx_complaints_agent ON public.complaints(handling_agent_id_masked) WHERE handling_agent_id_masked IS NOT NULL;
CREATE INDEX idx_complaints_date_received ON public.complaints(date_received);

-- Staff indexes
CREATE INDEX idx_staff_role_active ON public.staff(role, active);
CREATE INDEX idx_staff_active ON public.staff(active);

-- Drivers indexes
CREATE INDEX idx_drivers_active ON public.drivers(active);
CREATE INDEX idx_drivers_vehicle ON public.drivers(vehicle_no) WHERE vehicle_no IS NOT NULL;

-- Import jobs indexes
CREATE INDEX idx_import_jobs_dataset_sha256 ON public.import_jobs(source_dataset, file_sha256);
CREATE INDEX idx_import_jobs_status ON public.import_jobs(status);
CREATE INDEX idx_import_jobs_actor ON public.import_jobs(actor_id) WHERE actor_id IS NOT NULL;
CREATE INDEX idx_import_jobs_created ON public.import_jobs(created_at DESC);

-- ==============================================
-- TRIGGERS FOR UPDATED_AT
-- ==============================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to normalize email (lowercase)
CREATE OR REPLACE FUNCTION public.normalize_email_column()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.email_masked IS NOT NULL THEN
    NEW.email_masked = LOWER(TRIM(NEW.email_masked));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to normalize vehicle_no (uppercase, strip spaces)
CREATE OR REPLACE FUNCTION public.normalize_vehicle_no_column()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.vehicle_no IS NOT NULL THEN
    NEW.vehicle_no = UPPER(REPLACE(TRIM(NEW.vehicle_no), ' ', ''));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_sales_updated_at ON public.sales;
CREATE TRIGGER update_sales_updated_at
  BEFORE UPDATE ON public.sales
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_deliveries_updated_at ON public.deliveries;
CREATE TRIGGER update_deliveries_updated_at
  BEFORE UPDATE ON public.deliveries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_inventory_updated_at ON public.inventory;
CREATE TRIGGER update_inventory_updated_at
  BEFORE UPDATE ON public.inventory
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_complaints_updated_at ON public.complaints;
CREATE TRIGGER update_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_staff_updated_at ON public.staff;
CREATE TRIGGER update_staff_updated_at
  BEFORE UPDATE ON public.staff
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_drivers_updated_at ON public.drivers;
CREATE TRIGGER update_drivers_updated_at
  BEFORE UPDATE ON public.drivers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Email normalization trigger for staff
DROP TRIGGER IF EXISTS normalize_staff_email ON public.staff;
CREATE TRIGGER normalize_staff_email
  BEFORE INSERT OR UPDATE ON public.staff
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_email_column();

-- Vehicle number normalization trigger for drivers
DROP TRIGGER IF EXISTS normalize_drivers_vehicle_no ON public.drivers;
CREATE TRIGGER normalize_drivers_vehicle_no
  BEFORE INSERT OR UPDATE ON public.drivers
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_vehicle_no_column();

-- ==============================================
-- ROW LEVEL SECURITY
-- ==============================================

-- Enable RLS on all tables
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins can manage sales" ON public.sales;
DROP POLICY IF EXISTS "Employees can view sales" ON public.sales;
DROP POLICY IF EXISTS "Admins can manage deliveries" ON public.deliveries;
DROP POLICY IF EXISTS "Employees can view deliveries" ON public.deliveries;
DROP POLICY IF EXISTS "Admins can manage inventory" ON public.inventory;
DROP POLICY IF EXISTS "Employees can view inventory" ON public.inventory;
DROP POLICY IF EXISTS "Admins can manage complaints" ON public.complaints;
DROP POLICY IF EXISTS "Employees can view complaints" ON public.complaints;
DROP POLICY IF EXISTS "Admins can manage staff" ON public.staff;
DROP POLICY IF EXISTS "Employees can view staff" ON public.staff;
DROP POLICY IF EXISTS "Admins can manage drivers" ON public.drivers;
DROP POLICY IF EXISTS "Employees can view drivers" ON public.drivers;
DROP POLICY IF EXISTS "Admins can manage import_jobs" ON public.import_jobs;

-- RLS Policies for Sales
CREATE POLICY "Admins can manage sales"
  ON public.sales FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view sales"
  ON public.sales FOR SELECT
  USING (public.has_role(auth.uid(), 'employee') OR public.has_role(auth.uid(), 'admin'));

-- RLS Policies for Deliveries
CREATE POLICY "Admins can manage deliveries"
  ON public.deliveries FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view deliveries"
  ON public.deliveries FOR SELECT
  USING (public.has_role(auth.uid(), 'employee') OR public.has_role(auth.uid(), 'admin'));

-- RLS Policies for Inventory
CREATE POLICY "Admins can manage inventory"
  ON public.inventory FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view inventory"
  ON public.inventory FOR SELECT
  USING (public.has_role(auth.uid(), 'employee') OR public.has_role(auth.uid(), 'admin'));

-- RLS Policies for Complaints
CREATE POLICY "Admins can manage complaints"
  ON public.complaints FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view complaints"
  ON public.complaints FOR SELECT
  USING (public.has_role(auth.uid(), 'employee') OR public.has_role(auth.uid(), 'admin'));

-- RLS Policies for Staff
CREATE POLICY "Admins can manage staff"
  ON public.staff FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view staff"
  ON public.staff FOR SELECT
  USING (public.has_role(auth.uid(), 'employee') OR public.has_role(auth.uid(), 'admin'));

-- RLS Policies for Drivers
CREATE POLICY "Admins can manage drivers"
  ON public.drivers FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view drivers"
  ON public.drivers FOR SELECT
  USING (public.has_role(auth.uid(), 'employee') OR public.has_role(auth.uid(), 'admin'));

-- RLS Policies for Import Jobs
CREATE POLICY "Admins can manage import_jobs"
  ON public.import_jobs FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ==============================================
-- HELPER FUNCTIONS FOR ANALYTICS
-- ==============================================

-- Function to calculate delivery lead time in hours
CREATE OR REPLACE FUNCTION public.delivery_lead_time_hours(
  booking_dt TIMESTAMPTZ,
  delivery_dt TIMESTAMPTZ
)
RETURNS NUMERIC AS $$
BEGIN
  IF booking_dt IS NULL OR delivery_dt IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN EXTRACT(EPOCH FROM (delivery_dt - booking_dt)) / 3600;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to check if delivery is on-time (<= 48 hours)
CREATE OR REPLACE FUNCTION public.is_delivery_ontime(
  booking_dt TIMESTAMPTZ,
  delivery_dt TIMESTAMPTZ
)
RETURNS BOOLEAN AS $$
BEGIN
  IF booking_dt IS NULL OR delivery_dt IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN delivery_lead_time_hours(booking_dt, delivery_dt) <= 48;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to calculate complaint resolution time in hours
CREATE OR REPLACE FUNCTION public.complaint_resolution_time_hours(
  received_dt TIMESTAMPTZ,
  resolved_dt TIMESTAMPTZ
)
RETURNS NUMERIC AS $$
BEGIN
  IF received_dt IS NULL OR resolved_dt IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN EXTRACT(EPOCH FROM (resolved_dt - received_dt)) / 3600;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Note: Audit logs table should already exist from previous migrations
-- If it doesn't, ensure it has columns: user_id, entity_type, entity_id, action, diff, details, created_at
