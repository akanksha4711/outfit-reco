## Frontend

Simple React UI for the backend APIs:
- `GET /health`
- `GET /recommendations?base_sku=...`

### Run

In one terminal:

```bash
cd backend
npm run dev
```

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open the Vite URL (usually `http://localhost:5173`).

### API base / proxy

- In dev, requests to `/api/*` are proxied to `http://localhost:8000` (see `vite.config.ts`).
- In prod, set `VITE_API_BASE` (for example: `https://your-backend.example.com`).


