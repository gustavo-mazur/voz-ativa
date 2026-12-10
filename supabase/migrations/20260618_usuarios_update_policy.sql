DROP POLICY IF EXISTS "usuario_atualiza_proprio_perfil" ON public.usuarios;
CREATE POLICY "usuario_atualiza_proprio_perfil" ON public.usuarios
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
