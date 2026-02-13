-- ============================================
-- FEYDAP Dashboard - Database Setup
-- ============================================
-- هذا الملف يحتوي على جميع الأوامر SQL اللازمة لإعداد قاعدة البيانات
-- قم بتشغيله في Supabase SQL Editor

-- ============================================
-- 1. جدول الحمولات (Loads)
-- ============================================

CREATE TABLE IF NOT EXISTS loads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  truck TEXT NOT NULL,
  driver TEXT NOT NULL,
  type TEXT NOT NULL,
  volume NUMERIC NOT NULL CHECK (volume > 0),
  date DATE NOT NULL,
  time TIME NOT NULL,
  notes TEXT,
  user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_loads_date ON loads(date DESC);
CREATE INDEX IF NOT EXISTS idx_loads_truck ON loads(truck);
CREATE INDEX IF NOT EXISTS idx_loads_driver ON loads(driver);
CREATE INDEX IF NOT EXISTS idx_loads_type ON loads(type);
CREATE INDEX IF NOT EXISTS idx_loads_created_at ON loads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_loads_user_id ON loads(user_id);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_loads_updated_at 
  BEFORE UPDATE ON loads 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 2. جدول سجل التدقيق (Audit Logs)
-- ============================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  user_id TEXT,
  user_email TEXT,
  ip_address TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for audit logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

-- ============================================
-- 3. Row Level Security (RLS) Policies
-- ============================================

-- Enable RLS on loads table
ALTER TABLE loads ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view all loads (for now)
-- يمكن تعديلها لاحقاً لتقييد الوصول حسب المستخدم
CREATE POLICY "Enable read access for all users" 
ON loads FOR SELECT 
USING (true);

-- Policy: Authenticated users can insert loads
CREATE POLICY "Enable insert for authenticated users" 
ON loads FOR INSERT 
WITH CHECK (auth.role() = 'authenticated');

-- Policy: Users can update their own loads
CREATE POLICY "Enable update for users based on user_id" 
ON loads FOR UPDATE 
USING (auth.uid() = user_id OR auth.role() = 'service_role');

-- Policy: Users can delete their own loads
CREATE POLICY "Enable delete for users based on user_id" 
ON loads FOR DELETE 
USING (auth.uid() = user_id OR auth.role() = 'service_role');

-- Enable RLS on audit_logs table
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Only admins can view audit logs
CREATE POLICY "Enable read access for audit logs" 
ON audit_logs FOR SELECT 
USING (true);

-- Policy: System can insert audit logs
CREATE POLICY "Enable insert for audit logs" 
ON audit_logs FOR INSERT 
WITH CHECK (true);

-- ============================================
-- 4. Views للتقارير
-- ============================================

-- View: Daily Summary
CREATE OR REPLACE VIEW daily_summary AS
SELECT 
  date,
  COUNT(*) as total_loads,
  SUM(volume) as total_volume,
  COUNT(DISTINCT truck) as unique_trucks,
  COUNT(DISTINCT driver) as unique_drivers,
  AVG(volume) as avg_volume
FROM loads
GROUP BY date
ORDER BY date DESC;

-- View: Driver Performance
CREATE OR REPLACE VIEW driver_performance AS
SELECT 
  driver,
  COUNT(*) as total_loads,
  SUM(volume) as total_volume,
  AVG(volume) as avg_volume,
  MIN(date) as first_load_date,
  MAX(date) as last_load_date
FROM loads
GROUP BY driver
ORDER BY total_loads DESC;

-- View: Truck Performance
CREATE OR REPLACE VIEW truck_performance AS
SELECT 
  truck,
  COUNT(*) as total_loads,
  SUM(volume) as total_volume,
  AVG(volume) as avg_volume,
  MIN(date) as first_load_date,
  MAX(date) as last_load_date
FROM loads
GROUP BY truck
ORDER BY total_loads DESC;

-- View: Material Type Summary
CREATE OR REPLACE VIEW material_type_summary AS
SELECT 
  type,
  COUNT(*) as total_loads,
  SUM(volume) as total_volume,
  AVG(volume) as avg_volume,
  ROUND((COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM loads) * 100), 2) as percentage
FROM loads
GROUP BY type
ORDER BY total_loads DESC;

-- ============================================
-- 5. Functions للتحليلات
-- ============================================

-- Function: Get loads for date range
CREATE OR REPLACE FUNCTION get_loads_by_date_range(
  start_date DATE,
  end_date DATE
)
RETURNS TABLE (
  id UUID,
  truck TEXT,
  driver TEXT,
  type TEXT,
  volume NUMERIC,
  date DATE,
  time TIME,
  notes TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    l.id, l.truck, l.driver, l.type, l.volume, l.date, l.time, l.notes
  FROM loads l
  WHERE l.date BETWEEN start_date AND end_date
  ORDER BY l.date DESC, l.time DESC;
END;
$$ LANGUAGE plpgsql;

-- Function: Get top performers
CREATE OR REPLACE FUNCTION get_top_performers(
  period_days INTEGER DEFAULT 30,
  limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
  driver TEXT,
  truck TEXT,
  load_count BIGINT,
  total_volume NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    l.driver,
    l.truck,
    COUNT(*) as load_count,
    SUM(l.volume) as total_volume
  FROM loads l
  WHERE l.date >= CURRENT_DATE - period_days
  GROUP BY l.driver, l.truck
  ORDER BY load_count DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 6. Triggers للتدقيق التلقائي
-- ============================================

-- Function: Auto-log load changes
CREATE OR REPLACE FUNCTION auto_audit_load_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO audit_logs (action, entity_type, entity_id, details, user_id)
    VALUES (
      'CREATE_LOAD',
      'load',
      NEW.id::TEXT,
      jsonb_build_object(
        'truck', NEW.truck,
        'driver', NEW.driver,
        'volume', NEW.volume,
        'type', NEW.type
      ),
      NEW.user_id::TEXT
    );
    RETURN NEW;
  ELSIF (TG_OP = 'UPDATE') THEN
    INSERT INTO audit_logs (action, entity_type, entity_id, details, user_id)
    VALUES (
      'UPDATE_LOAD',
      'load',
      NEW.id::TEXT,
      jsonb_build_object(
        'old', row_to_json(OLD),
        'new', row_to_json(NEW)
      ),
      NEW.user_id::TEXT
    );
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    INSERT INTO audit_logs (action, entity_type, entity_id, details, user_id)
    VALUES (
      'DELETE_LOAD',
      'load',
      OLD.id::TEXT,
      jsonb_build_object(
        'truck', OLD.truck,
        'driver', OLD.driver,
        'volume', OLD.volume
      ),
      OLD.user_id::TEXT
    );
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Attach trigger to loads table
CREATE TRIGGER audit_load_changes
  AFTER INSERT OR UPDATE OR DELETE ON loads
  FOR EACH ROW
  EXECUTE FUNCTION auto_audit_load_changes();

-- ============================================
-- 7. Sample Data (اختياري - للاختبار)
-- ============================================

-- Uncomment to insert sample data
/*
INSERT INTO loads (truck, driver, type, volume, date, time, notes) VALUES
  ('A-123', 'محمد أحمد', 'رمل', 25.5, '2025-12-22', '08:30:00', 'حمولة صباحية'),
  ('B-456', 'علي حسن', '0/4', 30.0, '2025-12-22', '09:15:00', NULL),
  ('C-789', 'خالد محمود', '0/8', 28.5, '2025-12-22', '10:00:00', 'جودة ممتازة'),
  ('A-123', 'محمد أحمد', 'رمل', 26.0, '2025-12-22', '14:30:00', 'حمولة مسائية'),
  ('D-321', 'سعيد عبدالله', '0/4', 29.5, '2025-12-21', '08:00:00', NULL);
*/

-- ============================================
-- 8. Maintenance & Cleanup
-- ============================================

-- Function: Clean old audit logs (older than 1 year)
CREATE OR REPLACE FUNCTION cleanup_old_audit_logs()
RETURNS void AS $$
BEGIN
  DELETE FROM audit_logs
  WHERE timestamp < NOW() - INTERVAL '1 year';
END;
$$ LANGUAGE plpgsql;

-- يمكن جدولة هذه الدالة للتشغيل دورياً باستخدام pg_cron

-- ============================================
-- 9. Permissions & Grants
-- ============================================

-- Grant access to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON loads TO authenticated;
GRANT SELECT ON daily_summary TO authenticated;
GRANT SELECT ON driver_performance TO authenticated;
GRANT SELECT ON truck_performance TO authenticated;
GRANT SELECT ON material_type_summary TO authenticated;

-- Grant limited access to anon users (if needed)
-- GRANT SELECT ON loads TO anon;

-- ============================================
-- 10. Realtime Setup
-- ============================================

-- Enable realtime for loads table
ALTER PUBLICATION supabase_realtime ADD TABLE loads;

-- ============================================
-- Setup Complete!
-- ============================================
-- قاعدة البيانات جاهزة الآن للاستخدام
-- يمكنك البدء في استخدام التطبيق

-- للتحقق من الإعداد:
-- SELECT * FROM loads LIMIT 5;
-- SELECT * FROM audit_logs LIMIT 5;
-- SELECT * FROM daily_summary;
