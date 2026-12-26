-- Penataan ulang struktur sidebar Admin CMS (privilege_groups & privilege_items)
-- Mempertahankan seluruh ID eksisting agar relasi RBAC (admin_role_permissions) tetap utuh.

DO $$
DECLARE
  v_grp_membership uuid;
  v_grp_akademi uuid;
  v_grp_komunitas uuid;
  v_grp_cms uuid;
  v_grp_analytics uuid;
  v_grp_system uuid;
  v_actions_all uuid[];
  v_actions_ve uuid[];
BEGIN
  SELECT coalesce(array_agg(id), '{}'::uuid[])
  INTO v_actions_all
  FROM public.privilege_actions
  WHERE slug IN ('view', 'create', 'edit', 'delete');

  SELECT coalesce(array_agg(id), '{}'::uuid[])
  INTO v_actions_ve
  FROM public.privilege_actions
  WHERE slug IN ('view', 'edit');

  -- 1. Perbarui nama, urutan & status grup
  UPDATE public.privilege_groups SET name = 'MEMBERSHIP & KEUANGAN', sort_order = 1, status = 'active'
  WHERE upper(name) IN ('DATA CENTER', 'MEMBERSHIP & KEUANGAN')
  RETURNING id INTO v_grp_membership;

  UPDATE public.privilege_groups SET name = 'AKADEMI & KELAS', sort_order = 2, status = 'active'
  WHERE upper(name) IN ('AKADEMI', 'AKADEMI & KELAS')
  RETURNING id INTO v_grp_akademi;

  UPDATE public.privilege_groups SET name = 'KOMUNITAS', sort_order = 3, status = 'active'
  WHERE upper(name) = 'KOMUNITAS'
  RETURNING id INTO v_grp_komunitas;

  UPDATE public.privilege_groups SET name = 'KONTEN (CMS)', sort_order = 4, status = 'active'
  WHERE upper(name) IN ('CMS', 'KONTEN (CMS)')
  RETURNING id INTO v_grp_cms;

  UPDATE public.privilege_groups SET name = 'ANALYTICS', sort_order = 5, status = 'active'
  WHERE upper(name) = 'ANALYTICS'
  RETURNING id INTO v_grp_analytics;

  UPDATE public.privilege_groups SET name = 'SYSTEM', sort_order = 6, status = 'active'
  WHERE upper(name) = 'SYSTEM'
  RETURNING id INTO v_grp_system;

  -- 2. MEMBERSHIP & KEUANGAN
  IF v_grp_membership IS NOT NULL THEN
    UPDATE public.privilege_items SET group_id = v_grp_membership, name = 'Member', sort_order = 1, status = 'active' WHERE href = '/admin/members';
    UPDATE public.privilege_items SET group_id = v_grp_membership, name = 'Pembayaran', href = '/admin/payment', icon_name = 'credit-card', sort_order = 2, status = 'active' WHERE slug = 'confirmation';
    UPDATE public.privilege_items SET group_id = v_grp_membership, name = 'Paket Membership', sort_order = 3, status = 'active' WHERE href = '/admin/packages';
    UPDATE public.privilege_items SET group_id = v_grp_membership, name = 'Voucher', sort_order = 4, status = 'active' WHERE href = '/admin/voucher';
    UPDATE public.privilege_items SET group_id = v_grp_membership, name = 'Affiliate Payout', sort_order = 6, status = 'active' WHERE href = '/admin/affiliate-payout';
    UPDATE public.privilege_items SET status = 'inactive' WHERE href IN ('/admin/transactions') OR (href = '/admin/payment' AND slug = 'payment');

    IF NOT EXISTS (SELECT 1 FROM public.privilege_items WHERE href = '/admin/referral') THEN
      INSERT INTO public.privilege_items (group_id, name, href, icon_name, slug, sort_order, status, available_actions)
      VALUES (v_grp_membership, 'Kode Referral', '/admin/referral', 'gift', 'referral', 5, 'active', v_actions_all);
    END IF;
  END IF;

  -- 3. AKADEMI & KELAS
  IF v_grp_akademi IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.privilege_items WHERE href = '/admin/workshop') THEN
      INSERT INTO public.privilege_items (group_id, name, href, icon_name, slug, sort_order, status, available_actions)
      VALUES (v_grp_akademi, 'Workshop & Kelas', '/admin/workshop', 'ticket', 'acara', 1, 'active', v_actions_all);
    ELSE
      UPDATE public.privilege_items SET group_id = v_grp_akademi, name = 'Workshop & Kelas', sort_order = 1, status = 'active' WHERE href = '/admin/workshop';
    END IF;
    UPDATE public.privilege_items SET group_id = v_grp_akademi, name = 'Mentoring', sort_order = 2, status = 'active' WHERE href = '/admin/mentoring';
    UPDATE public.privilege_items SET group_id = v_grp_akademi, name = 'Resources', sort_order = 3, status = 'active' WHERE href = '/admin/resources';
  END IF;

  -- 4. KOMUNITAS
  IF v_grp_komunitas IS NOT NULL THEN
    UPDATE public.privilege_items SET group_id = v_grp_komunitas, name = 'Kegiatan Mingguan', sort_order = 1, status = 'active' WHERE href = '/admin/acara';
    UPDATE public.privilege_items SET group_id = v_grp_komunitas, name = 'Venue', sort_order = 2, status = 'active' WHERE href = '/admin/venue';
    UPDATE public.privilege_items SET group_id = v_grp_komunitas, name = 'Partner', sort_order = 3, status = 'active' WHERE href = '/admin/partner';
    UPDATE public.privilege_items SET group_id = v_grp_komunitas, name = 'Feedback', sort_order = 4, status = 'active' WHERE href = '/admin/feedback';
    UPDATE public.privilege_items SET group_id = v_grp_komunitas, name = 'Rekap Absensi', sort_order = 5 WHERE href = '/admin/attendance';
  END IF;

  -- 5. KONTEN (CMS)
  IF v_grp_cms IS NOT NULL THEN
    UPDATE public.privilege_items SET group_id = v_grp_cms, name = 'Kelola Galeri', sort_order = 1, status = 'active' WHERE href = '/admin/galeri';
    UPDATE public.privilege_items SET group_id = v_grp_cms, name = 'Landing Komunitas', sort_order = 2, status = 'active' WHERE href = '/admin/cms-komunitas';
    UPDATE public.privilege_items SET group_id = v_grp_cms, name = 'Landing Akademi', sort_order = 3, status = 'active' WHERE href = '/admin/cms-akademi';
    UPDATE public.privilege_items SET group_id = v_grp_cms, name = 'Media Library', sort_order = 4, status = 'active' WHERE href = '/admin/media';
  END IF;

  -- 6. ANALYTICS
  IF v_grp_analytics IS NOT NULL THEN
    UPDATE public.privilege_items SET group_id = v_grp_analytics, name = 'Revenue', sort_order = 1, status = 'active' WHERE href = '/admin/revenue';
    UPDATE public.privilege_items SET group_id = v_grp_analytics, name = 'Funnel', sort_order = 2 WHERE href = '/admin/funnel';
    UPDATE public.privilege_items SET group_id = v_grp_analytics, name = 'Aktivitas', sort_order = 3 WHERE href = '/admin/aktivitas';
  END IF;

  -- 7. SYSTEM
  IF v_grp_system IS NOT NULL THEN
    UPDATE public.privilege_items SET group_id = v_grp_system, name = 'Admin Users', sort_order = 1, status = 'active' WHERE href = '/admin/admins';
    UPDATE public.privilege_items SET group_id = v_grp_system, name = 'Roles & Permissions', sort_order = 2, status = 'active' WHERE href = '/admin/roles';
    UPDATE public.privilege_items SET group_id = v_grp_system, name = 'Activity Logs', sort_order = 3, status = 'active' WHERE href = '/admin/logs';

    IF NOT EXISTS (SELECT 1 FROM public.privilege_items WHERE href = '/admin/settings') THEN
      INSERT INTO public.privilege_items (group_id, name, href, icon_name, slug, sort_order, status, available_actions)
      VALUES (v_grp_system, 'Settings', '/admin/settings', 'settings', 'system', 4, 'active', v_actions_ve);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.privilege_items WHERE href = '/admin/sidebar-layout') THEN
      INSERT INTO public.privilege_items (group_id, name, href, icon_name, slug, sort_order, status, available_actions)
      VALUES (v_grp_system, 'Atur Sidebar', '/admin/sidebar-layout', 'panel-left', 'system', 5, 'active', v_actions_ve);
    END IF;
  END IF;
END $$;
