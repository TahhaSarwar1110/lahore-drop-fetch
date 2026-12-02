DROP POLICY IF EXISTS "Users can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "Admins and managers can create notifications" ON public.notifications;
CREATE POLICY "Users, admins and managers can create notifications"
ON public.notifications FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  OR (select public.has_role((select auth.uid()), 'admin'))
  OR (select public.has_role((select auth.uid()), 'manager'))
);