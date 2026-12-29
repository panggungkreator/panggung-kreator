ALTER TABLE public.members
  ADD COLUMN is_mentor boolean NOT NULL DEFAULT false;

CREATE FUNCTION public.protect_member_mentor_tag()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Members can insert and update their own rows, so the tag requires a trusted write.
  IF current_user NOT IN ('postgres', 'service_role') THEN
    IF (TG_OP = 'INSERT' AND NEW.is_mentor)
      OR (TG_OP = 'UPDATE' AND NEW.is_mentor IS DISTINCT FROM OLD.is_mentor) THEN
      RAISE EXCEPTION 'Only the admin service can change the Mentor tag'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.protect_member_mentor_tag() FROM PUBLIC;

CREATE TRIGGER protect_member_mentor_tag
  BEFORE INSERT OR UPDATE OF is_mentor ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.protect_member_mentor_tag();
