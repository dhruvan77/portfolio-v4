# Adding and changing content

Projects, certificates and achievements are files in `public/content/`. Add a folder, and it
appears in the galleries, panels and Classic Portfolio view. No code changes.

`npm run dev` picks up changes while it runs. `npm run build` always picks them up. Never edit
`src/data/generated/content.json`; it is rebuilt each time. If something is wrong (a missing
title, a bad date), the command stops and names the file.

The quickest way to add an item is to copy a similar folder, rename it and edit the JSON.
Use lowercase folder names with hyphens: the name is the item's ID.

---

## Add a project

```
public/content/projects/my-project/
  project.json
  01-home.webp              screenshots, shown in filename order
  02-dashboard.webp
  diagram-architecture.webp  files starting "diagram-" are shown as diagrams
```

```json
{
  "title": "My Project",
  "subtitle": "One short line",
  "description": "What it does, in a sentence or two.",
  "problem": "The problem it addresses.",
  "category": "Applied AI",
  "status": "in-progress",
  "statusLabel": "Working prototype",
  "role": "Solo project",
  "technologies": ["React", "Python"],
  "features": ["First feature.", "Second feature."],
  "links": {
    "live": "https://example.com",
    "github": "https://github.com/you/repo",
    "video": "https://example.com/demo"
  },
  "captions": { "01-home.webp": "Home page" },
  "order": 6
}
```

Only `title` and `description` are required. Leave out anything you don't have; its section or
button stays hidden.

- `status`: `completed`, `in-progress`, `prototype` or `concept`.
- `order`: lower numbers come first. Without it, a project goes to the end.
- `featured: false` moves a project behind all featured ones.
- The first **5** projects get a pedestal in the 3D Workshop. Every project appears in the gallery.
- `note`: a short caveat shown with the project.
- `"draft": true` hides it.

## Add a certificate

```
public/content/certificates/my-certificate/
  certificate.json
  certificate.pdf     the original file (.png or .jpg also work)
```

```json
{
  "title": "Certificate Title",
  "issuer": "Organisation",
  "platform": "Coursera",
  "type": "course",
  "status": "completed",
  "issueDate": "2026-12-01",
  "credentialUrl": "https://coursera.org/verify/XXXXXXXX",
  "description": "What it covered.",
  "skills": ["Topic one", "Topic two"]
}
```

Only `title` and `issuer` are required. The original file is kept untouched, and `preview.webp`
and `thumb.webp` are made from its first page. **If you replace the original, delete those two
files** so they are made again.

- `type`: `program` for a multi-course professional certificate or specialization, otherwise `course`.
- `status`: `completed` or `in-progress`. An in-progress item needs no file.
- `partOf`: the folder name of the programme a course belongs to, for example `google-ai-professional`.
- `courses`: on a programme, the list of course titles it contains.
- `issueDate`: `2026`, `2026-12` or `2026-12-01`.
- `shortTitle`: a shorter name for the navigation buttons.

When you finish something in progress, set `status` to `completed`, add `issueDate` and
`credentialUrl`, and drop the PDF into its folder.

## Add an achievement

Add an entry to `public/content/achievements.json`:

```json
{
  "title": "Second place at Example Hackathon",
  "kind": "Hackathon",
  "date": "2027",
  "description": "What you did.",
  "projectId": "my-project",
  "url": "https://example.com/results"
}
```

`title` and `kind` are required. Keep this list for hackathons, awards and presentations.
Ordinary course completions belong under certificates.

## Skills, experiments and profile

These are short, typed lists in `src/data/`:

| File | What to edit |
| --- | --- |
| `skills.ts` | Add a name to a building's `working`, `project` or `familiar` list. |
| `experiments.ts` | Add to `EXPERIMENTS`. Put any image in `public/content/` and give its path. |
| `profile.ts` | Name, status line, links, Story House rooms. |

To update the résumé, replace `public/Dhruvan_S_S_Resume.pdf` and keep the same name.

## Images

WebP, about 1600 px wide and under 700 KB, loads fastest. The build warns about larger files.
Check screenshots for personal details before adding them: everything in `public/` is public.

## Check your changes

```bash
npm test
npm run build
npm run preview
```
