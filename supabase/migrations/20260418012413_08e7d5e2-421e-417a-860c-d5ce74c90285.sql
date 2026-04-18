
-- 1. user_roles: prevent self-grant of admin
CREATE POLICY "Only admins can insert roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 2. notifications: tighten insert + add user read/update for own
DROP POLICY IF EXISTS "Authenticated can insert notifications" ON public.notifications;

CREATE POLICY "Users can insert own notifications"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own notifications"
ON public.notifications
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
ON public.notifications
FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

-- 3. bookmarks: explicit WITH CHECK on insert
DROP POLICY IF EXISTS "Users manage own bookmarks" ON public.bookmarks;

CREATE POLICY "Users view own bookmarks"
ON public.bookmarks
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users insert own bookmarks"
ON public.bookmarks
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own bookmarks"
ON public.bookmarks
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own bookmarks"
ON public.bookmarks
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 4. handle_new_user: hard-code 'student' role (prevent privilege escalation via signup metadata)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, name, email, register_number)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email,
    NEW.raw_user_meta_data->>'register_number'
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student');
  RETURN NEW;
END;
$function$;

-- 5. Materials bucket: make private and restrict to authenticated
UPDATE storage.buckets SET public = false WHERE id = 'materials';

DROP POLICY IF EXISTS "Anyone can view materials" ON storage.objects;
DROP POLICY IF EXISTS "Public can view materials" ON storage.objects;

CREATE POLICY "Authenticated can view materials"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'materials');

-- Ensure admin upload/manage policies exist on storage for materials
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Admins can upload materials'
  ) THEN
    CREATE POLICY "Admins can upload materials"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'materials' AND public.has_role(auth.uid(), 'admin'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Admins can update materials'
  ) THEN
    CREATE POLICY "Admins can update materials"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (bucket_id = 'materials' AND public.has_role(auth.uid(), 'admin'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Admins can delete materials'
  ) THEN
    CREATE POLICY "Admins can delete materials"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (bucket_id = 'materials' AND public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;
