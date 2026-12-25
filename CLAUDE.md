# NovaWrite (naqashthaheem.com)

- `frontend/`: React, Vite, Tailwind. `backend/`: Laravel, PostgreSQL. A push to `main` deploys.
- Before writing or changing any content (blog, community, scheduled), read `docs/content-rules.md`. The daily community case also follows `docs/daily-case.md`, the weekly article `docs/weekly-blog.md`.
- Live texts are changed with a plan in `backend/database/plans`, the workflow "Database Management" (`update-posts-*`, `review-cases-*`) and its check, apply and undo actions. Never edit live texts by hand.
- Tests: `cd backend && vendor/bin/phpunit` (needs `APP_KEY`), `cd frontend && npx playwright test --trace off`.
- This repository is public: no passwords, private addresses or customer data, also not in logs.
