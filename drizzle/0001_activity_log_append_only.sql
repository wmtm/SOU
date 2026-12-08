-- The activity log is append-only: rows can never be updated, and only demo rows
-- (created while exploring the demo) can be deleted, when the demo is reset.
CREATE OR REPLACE FUNCTION activity_log_guard() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'activity_log is append-only: UPDATE is forbidden';
  END IF;
  IF TG_OP = 'DELETE' AND OLD.demo IS NOT TRUE THEN
    RAISE EXCEPTION 'activity_log is append-only: only demo entries may be deleted';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
DROP TRIGGER IF EXISTS activity_log_guard_trg ON activity_log;
--> statement-breakpoint
CREATE TRIGGER activity_log_guard_trg
  BEFORE UPDATE OR DELETE ON activity_log
  FOR EACH ROW EXECUTE FUNCTION activity_log_guard();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION activity_log_no_truncate() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'activity_log is append-only: TRUNCATE is forbidden';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
DROP TRIGGER IF EXISTS activity_log_no_truncate_trg ON activity_log;
--> statement-breakpoint
CREATE TRIGGER activity_log_no_truncate_trg
  BEFORE TRUNCATE ON activity_log
  FOR EACH STATEMENT EXECUTE FUNCTION activity_log_no_truncate();
