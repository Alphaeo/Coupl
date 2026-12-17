// Suppression du compte (exigée par Google Play). Supprime l'utilisateur ; si son partenaire n'est
// plus là, supprime aussi le couple, ses données et ses documents.
import { withSupabase } from 'npm:@supabase/server@1';

export default {
  fetch: withSupabase({ auth: 'user' }, async (_req, ctx) => {
    const { data: { user } } = await ctx.supabase.auth.getUser();
    if (!user) return Response.json({ error: 'non connecté' }, { status: 401 });
    const admin = ctx.supabaseAdmin;

    const { data: me } = await admin.from('members').select('couple_id').eq('user_id', user.id).maybeSingle();
    if (me) {
      const { count } = await admin.from('members').select('user_id', { count: 'exact', head: true }).eq('couple_id', me.couple_id);
      if (count === 1) {
        // ponytail: lists up to 1000 files; a couple with more keeps the extra orphan files.
        const { data: files } = await admin.storage.from('documents').list(me.couple_id, { limit: 1000 });
        if (files?.length) await admin.storage.from('documents').remove(files.map((f) => `${me.couple_id}/${f.name}`));
        await admin.from('couples').delete().eq('id', me.couple_id); // cascade: every row of the couple
      }
    }
    // members.user_id cascades from auth.users; their expenses stay for the partner with paid_by = null (009_hardening.sql).
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }),
};
