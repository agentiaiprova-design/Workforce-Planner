# Nursery Workforce Optimizer

## Overview

A professional web application for managing weekly shift schedules at a nursery (vivaio). The app allows managers to define workers, tasks, weekly requirements, and then automatically generate optimized shift schedules with a greedy balancing algorithm.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS (wouter for routing)
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

- **nursery-optimizer** (`/`): React frontend app
- **api-server** (`/api`): Express backend API

## Key Features

- Worker management with max weekly hours
- Configurable task types (e.g. Carico Camion, Potatura, Invasatura, Manutenzione Impianti)
- Weekly requirement grid (day × task → number of workers needed)
- Automatic schedule generation with greedy workload-balancing algorithm
- Manual override of assignments via dropdown selects
- WhatsApp export of the weekly schedule
- Real-time stats dashboard

## Database Schema

- `workers` — operai with name, max_hours_per_week, color
- `tasks` — mansioni with name, hours_per_shift, color
- `requirements` — fabbisogno (task_id, day_of_week, workers_needed)
- `schedule_entries` — generated/saved schedule (worker_id, task_id, day_of_week)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/nursery-optimizer run dev` — run frontend locally

## Algorithm

The schedule generation algorithm (`artifacts/api-server/src/lib/scheduler.ts`) uses a greedy approach:
1. For each requirement (task + day), sorted by day then task
2. Find available workers: not already assigned that day, and have enough remaining hours
3. Sort by workload ratio (assigned/max) ascending — most idle workers first
4. Assign up to `workersNeeded` workers
5. Track warnings when insufficient workers are available
