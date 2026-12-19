alter table public.transactions
  add column whatsapp_notification_status text
    check (whatsapp_notification_status in ('queued', 'failed', 'not_configured')),
  add column whatsapp_notification_id text;

create function public.settle_membership_payment(
  p_transaction_id uuid,
  p_source text,
  p_referrer_id uuid
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  settled_at timestamptz := now();
  paying_member_id uuid;
  paid_package_id uuid;
  target_tier text;
  current_status text;
begin
  update public.transactions as tx
  set status = 'paid',
      paid_at = settled_at,
      metadata = (case when jsonb_typeof(tx.metadata) = 'object' then tx.metadata else '{}'::jsonb end)
        || jsonb_build_object('settled_by', p_source, 'settled_at', settled_at)
  where tx.id = p_transaction_id and tx.status = 'pending'
  returning tx.member_id, tx.package_id into paying_member_id, paid_package_id;

  if not found then
    select status into current_status from public.transactions where id = p_transaction_id;
    return coalesce(current_status, 'not_found');
  end if;

  select tier into target_tier from public.packages where id = paid_package_id;

  update public.members
  set payment_status = 'paid',
      membership_tier = coalesce(target_tier, 'membership'),
      tier_changed_at = settled_at,
      tier_changed_by = null,
      referred_by = coalesce(p_referrer_id, referred_by),
      referred_by_member_id = coalesce(p_referrer_id, referred_by_member_id)
  where id = paying_member_id;

  if not found then
    raise exception 'Member for transaction % was not found', p_transaction_id;
  end if;

  return 'settled';
end;
$$;

revoke execute on function public.settle_membership_payment(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.settle_membership_payment(uuid, text, uuid) to service_role;
