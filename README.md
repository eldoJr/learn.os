# LearnOS

Learning management system: instructors build courses, videos, assignments and quizzes; students enroll, learn and earn certificates. AI features run on NVIDIA NIM.

**Stack:** Next.js (apps/web), Express + Prisma (apps/api), Supabase Postgres and Storage, Redis, NVIDIA NIM.

## Setup

```bash
npm install
docker compose up -d redis                 # local Redis
cp apps/api/.env.example apps/api/.env     # fill in Supabase, NVIDIA values
cp apps/web/.env.example apps/web/.env.local
cd apps/api && npx prisma generate && npx prisma migrate dev --name init && npm run db:seed
npm run dev:api    # http://localhost:4000
npm run dev:web    # http://localhost:3000
```

## Status

- [x] Phase 1: scaffold, Prisma schema, auth (register, login, refresh rotation, logout, roles)
- [x] Phase 2: courses, lessons, video upload, enrollment, progress
- [x] Phase 3: quizzes and assignments
- [x] Phase 4: certificates (PDF and public verification)
- [x] Phase 5: AI (quiz generation, summaries, recommendations)
- [ ] Phase 6: web UI, deployment

API reference: [docs/API.md](docs/API.md)
