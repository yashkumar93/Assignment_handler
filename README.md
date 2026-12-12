# Assignment_handler

## Vercel and Supabase

Use Vercel's Vite preset with the repository root, build command `npm run build`, and output `dist`. The study assistant uses Groq through the Node function at `api/chat.js`. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and the server-only `GROQ_API_KEY` in the Vercel project and redeploy after changing them. For local development, set the same variables in `.env.local` and restart Vite.

Apply `supabase-schema.sql` in the target Supabase project. Student sessions, profiles, classroom links, shared messages, pins, and the per-student AI request limit use this database. For local development run `npm install` and `npm run dev`.

## Classroom link posting

Apply `supabase-schema.sql` in the Supabase SQL Editor to enforce instructor-only writes. With no instructor selected, all portal accounts can only read links.

The portal uses administrator-provisioned usernames and passwords. Give the instructor an account with their email address as its username. When ready, replace the example email below and run this in the SQL Editor. It requires exactly one matching active account and grants access to that account alone.

```sql
INSERT INTO private.class_link_instructor (student_id)
VALUES ((
  SELECT id FROM public.students
  WHERE is_active AND lower(btrim(username)) = lower(btrim('instructor@example.com'))
))
ON CONFLICT (singleton) DO UPDATE SET student_id = excluded.student_id;
```

The instructor sees the posting controls after signing in or refreshing the portal.

## Project design skills

The project keeps its design skills in `.agents/skills/` and records their versions in `skills-lock.json`.

- Component polish, motion decisions, and responsive feedback. [Emil design engineering](.agents/skills/emil-design-eng/SKILL.md)
- Visual direction, typography, and layout. [Frontend design](.agents/skills/frontend-design/SKILL.md)
- Interaction flows, loading states, and user feedback. [Interaction design](.agents/skills/interaction-design/SKILL.md)
- Motion audits and implementation plans. [Improve animations](.agents/skills/improve-animations/SKILL.md)
