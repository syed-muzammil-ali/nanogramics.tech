# Website agent

The homepage opens the existing receptionist in a centered dialog. The website
keeps its existing pages, portfolio, POS and project form.

For local use, run `npm start` from this website directory and visit
`http://127.0.0.1:4173`. The local website uses server-side Gemini settings
in `.env.local`. The local SQLite directory can be set with
`RECEPTIONIST_SQLITE_DIR` to share leads with the receptionist dashboard.

For deployment, configure `AI_PROVIDER`, `GEMINI_API_KEY`, and
`GEMINI_MODEL` in the hosting project's environment. Use
`RECEPTIONIST_DATABASE_URL` for a persistent PostgreSQL database and run
`node scripts/setup-receptionist-db.mjs` with that variable set. The schema
creates the agent's leads, conversations, services and notifications tables.
Point the separate receptionist dashboard's `DATABASE_URL` at the same database
to view those leads. The website will decline submissions if persistent storage
is missing on Vercel.

Email notifications additionally require `RESEND_API_KEY`,
`LEAD_NOTIFICATION_EMAIL` and `LEAD_NOTIFICATION_FROM`. Without them, leads
are saved for dashboard review without an email.

The generated browser and server bundles are committed with the site. To
rebuild them after editing the receptionist source, run
`npm run website:build -- "C:\\nanogramics.tech"` from the
`business-receptionist` project.
