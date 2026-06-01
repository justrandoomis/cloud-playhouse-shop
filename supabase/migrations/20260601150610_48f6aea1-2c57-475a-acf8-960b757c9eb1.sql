-- Backfill phone numbers in profiles from auth.users email pattern (xxxxxxxxxx@phone.local)
UPDATE public.profiles p
SET phone = '0' || split_part(u.email, '@', 1)
FROM auth.users u
WHERE u.id = p.user_id
  AND u.email LIKE '%@phone.local'
  AND (p.phone IS NULL OR p.phone = '');

-- Update handle_new_user to also populate phone from email pattern
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_phone text;
BEGIN
  IF new.email LIKE '%@phone.local' THEN
    v_phone := '0' || split_part(new.email, '@', 1);
  ELSE
    v_phone := new.phone;
  END IF;

  INSERT INTO public.profiles (user_id, full_name, phone)
  VALUES (new.id, new.raw_user_meta_data ->> 'full_name', v_phone);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, 'user');

  RETURN new;
END;
$function$;