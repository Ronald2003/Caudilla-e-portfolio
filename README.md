# Student Portfolio Master Template

Make a fresh copy of this folder for every student. For client #2, name the copy `Francis E Reyes E-porfolio`. Keep this master folder as your clean copy.

To set up a portfolio with Codex, open a fresh copy as the workspace and send **“Start a new student portfolio.”** Codex uses `AGENTS.md` to ask for the student details, theme, coursework, and media.

## Set up a client

1. Open `content.js`. Replace the sample name, brand, introduction, bio, course, and subject. The name updates the homepage, About page, browser title, and footer.
2. Replace the entries in `activities` and `recitations`. The Activities page follows the order in the file. Give each activity a unique ID such as `lesson-plan` using lowercase letters, numbers, and hyphens. Activities have separate pages with About and Reflection tabs. Use an empty array (`[]`) when there are no entries yet.
3. Put the student's photos and optional homepage music in `assets/`. Set `profile.photo` to a path like `./assets/profile.jpg`. Use the `photo` field on individual entries for their own images. Keep the field as `''` to show a placeholder. Set `profile.audio` to a path such as `./assets/music.mp3` to enable the Home music button.
4. Edit `theme.css` for the colors, fonts, and Home background. To use a background image, put it in `assets/` and set `--hero-background: url('./assets/background.jpg');`. The included theme starts with Rubie's scrapbook layout and a generic gradient. CSS layout and interaction styles are in `styles.css`.
5. Preview all five pages and open an activity. Check the photos, reflection, and mobile menu before publishing.

Home, Subject Overview, Activities, Recitation, and About the Author share the same navigation and work with back and forward in the browser.

## Run locally

Open PowerShell in your client copy and run `npm run dev` with Node.js installed. Open `http://127.0.0.1:5173`. If that port is in use, run `$env:PORT=5174` before starting and use port 5174 in the browser.

## Deploy

For a fresh client, deploy the client copy as a new static Vercel project. The public files are `index.html`, `app.js`, `content.js`, `styles.css`, `theme.css`, and `assets/`. Keep them at the top level of the upload. For later updates, run `npx vercel link` in that client's copy and select their existing project, then run `npx vercel deploy --prod`. Use a separate Vercel project per client.

The included fonts and icons have licenses in `assets/fonts/` and `assets/icons/`.
