-- ==============================================================================
-- Deskflow — Optional Development Seed Script
-- Replace :OWNER_UUID with an actual user UUID from auth.users after signing up.
-- Example: select id, email from auth.users limit 5;
-- ==============================================================================

do $$
declare
  v_owner_id uuid := '00000000-0000-0000-0000-000000000000'; -- <-- Replace with your auth.users.id
  v_ws_id uuid;
  v_client_1 uuid;
  v_client_2 uuid;
  v_client_3 uuid;
  v_proj_1 uuid;
  v_proj_2 uuid;
  v_proj_3 uuid;
begin
  if v_owner_id = '00000000-0000-0000-0000-000000000000' then
    raise notice 'Skipping seed: replace v_owner_id with a real auth.users UUID.';
    return;
  end if;

  insert into public.workspaces (owner_id, name, brand_color, custom_subdomain, plan_tier)
  values (v_owner_id, 'Northstar Studio', '#2563eb', 'northstar', 'agency')
  returning id into v_ws_id;

  insert into public.clients (workspace_id, name, email, company_name)
  values (v_ws_id, 'Elena Vance', 'elena@luminahealth.io', 'Lumina Health')
  returning id into v_client_1;

  insert into public.clients (workspace_id, name, email, company_name)
  values (v_ws_id, 'Marcus Chen', 'marcus@kinetix.dev', 'Kinetix Labs')
  returning id into v_client_2;

  insert into public.clients (workspace_id, name, email, company_name)
  values (v_ws_id, 'Sofia Alvarez', 'sofia@solsticecoffee.com', 'Solstice Coffee')
  returning id into v_client_3;

  insert into public.projects (workspace_id, client_id, title, status, progress_pct)
  values (v_ws_id, v_client_1, 'Brand Identity & Web Relaunch', 'action_needed', 67)
  returning id into v_proj_1;

  insert into public.projects (workspace_id, client_id, title, status, progress_pct)
  values (v_ws_id, v_client_2, 'Developer Docs & Design System', 'on_track', 50)
  returning id into v_proj_2;

  insert into public.projects (workspace_id, client_id, title, status, progress_pct)
  values (v_ws_id, v_client_3, 'Q4 Packaging Refresh', 'completed', 100)
  returning id into v_proj_3;

  insert into public.milestones (project_id, title, is_completed, sort_order) values
    (v_proj_1, 'Discovery & Positioning', true, 1),
    (v_proj_1, 'Logo System & Typography', true, 2),
    (v_proj_1, 'Marketing Site Wireframes', false, 3);

  insert into public.deliverables (project_id, title, file_url, file_name, mime_type, version, status) values
    (v_proj_1, 'Primary Logo Suite & Color Palette', 'https://example.com/logo-suite-v2.pdf', 'logo-suite-v2.pdf', 'application/pdf', 2, 'approved'),
    (v_proj_1, 'Homepage & Pricing Wireframes', 'https://example.com/wireframes-v1.pdf', 'wireframes-v1.pdf', 'application/pdf', 1, 'pending_review');

  insert into public.invoices (project_id, client_id, invoice_number, description, amount_cents, currency, due_date, status, auto_chase_enabled) values
    (v_proj_1, v_client_1, 'INV-1042', 'Deposit — Brand & Web Relaunch (50%)', 450000, 'usd', current_date - 20, 'paid', false),
    (v_proj_1, v_client_1, 'INV-1048', 'Milestone 2 — Design Phase', 320000, 'usd', current_date - 4, 'overdue', true),
    (v_proj_2, v_client_2, 'INV-1051', 'Design System Sprint 1', 280000, 'usd', current_date + 3, 'sent', true);

  insert into public.activity_logs (project_id, actor_name, actor_role, message) values
    (v_proj_1, 'Elena Vance', 'client', 'Approved "Primary Logo Suite & Color Palette" (v2)'),
    (v_proj_1, 'Northstar Studio', 'agency', 'Uploaded "Homepage & Pricing Wireframes" (v1) for review'),
    (v_proj_1, 'Deskflow Auto-Chase', 'system', 'Sent polite 3-day overdue reminder for INV-1048');
end $$;
