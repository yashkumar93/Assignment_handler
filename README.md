# Assignment_handler

## Study chat on Cloudflare Workers

For local development, use Node 24 and `npm run dev`. Student chat persists in a local SQLite file under `.wrangler/local`. Students connected to the same dev server share that room. A deployed Worker uses the shared `ROOM` Durable Object. Both verify student sessions against Supabase. For local AI inference, set `CLOUDFLARE_ACCOUNT_ID` and a Workers AI-enabled `CLOUDFLARE_API_TOKEN` in the ignored `.env`, then restart Vite. Only the dev server reads these credentials.

The Worker serves the Vite build and handles same-origin POST requests to `/api/chat`. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for both the Vite build and the Worker runtime using the same Supabase project. Use the existing Worker service name in `wrangler.jsonc` when deploying to an existing site. The config declares the Workers AI and per-student rate-limit bindings. Deploy with `npx wrangler deploy` from an authenticated Cloudflare environment. To exercise the API locally, use Wrangler dev with the same runtime variables and access to Workers AI.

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
