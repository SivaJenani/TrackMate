-- Read-only check after applying 20261215000100_private_user_data.sql.
-- Expect eight rows, RLS enabled, no anonymous access and owner rules
-- matching the migration. Inspect the per-operation policies as well.
with expected(name) as (
  values ('users'), ('user_settings'), ('tasks'), ('goals'),
         ('milestones'), ('habits'), ('habit_logs'), ('notifications')
)
select e.name as table_name,
       c.relrowsecurity as rls_enabled,
       has_table_privilege('anon', c.oid, 'SELECT, INSERT, UPDATE, DELETE') as anonymous_access,
       p.qual as owner_read_rule,
       p.with_check as owner_write_rule,
       (select string_agg(distinct cmd, ', ' order by cmd)
          from pg_policies
         where schemaname = 'public' and tablename = e.name
           and permissive = 'PERMISSIVE'
           and roles && array['authenticated','public']::name[]) as allowed_operations
  from expected e
  left join pg_class c on c.oid = to_regclass('public.' || e.name)
  left join pg_policies p on p.schemaname = 'public' and p.tablename = e.name
    and p.policyname = 'trackmate_owner' and p.permissive = 'RESTRICTIVE'
    and p.cmd = 'ALL' and 'authenticated' = any(p.roles)
 order by e.name;
