# Tripora project setup

The screenshot at [`public/project-covers/tripora-homepage.webp`](../public/project-covers/tripora-homepage.webp) was captured from `https://tripora-phi-peach.vercel.app` at 1440×900 with Edge headless mode and converted to WebP (quality 84). It shows Tripora's live customer portal with cinematic destination imagery, destination discovery copy, and Google/email sign-in.

## One-time deployment

Apply the additive migration from the repository root with the normal Supabase CLI workflow:

```powershell
supabase link --project-ref <project-ref>
supabase db push
```

This creates the private `project-covers` bucket and its Admin-only upload/delete policies. It does not publish a project or upload the local asset.

## Publish Tripora through Admin CRM

1. Sign in as an active Admin and open `/dashboard/projects`.
2. Select **New project** and enter `Tripora` as the internal project title.
3. Set **Public category** to `Web Development` and **Display order** to `1`.
4. Set **Live website URL** to `https://tripora-phi-peach.vercel.app`.
5. Add the internal description if desired, then save the project.
6. In **Public portfolio**, enter:
   - Public title: `Tripora`
   - Public summary: `Tripora is a cinematic travel customer portal for discovering destinations and planning unforgettable journeys, with Google and email sign-in.`
7. Choose `public/project-covers/tripora-homepage.webp` in **Public project cover**, then upload it.
8. Publish the public copy. If Tripora came from an Editor submission, first approve that submission and publish the approved submission instead; Editors cannot publish.
9. Confirm the card appears first in the public Projects section and that **Explore Live Website** opens the URL in a new tab.

The workflow is repeatable: search for an existing Tripora project before creating another one. Unpublish from the same Public portfolio panel to remove it from the website without deleting the project or cover.
