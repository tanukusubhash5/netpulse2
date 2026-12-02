# NetPulse

NetPulse is a FastAPI and SQLite API with a React dashboard for viewing network
device inventory.

## Run the backend

From the project root:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/seed_devices.py
python -m uvicorn app.main:app --reload
```

The API is available at `http://127.0.0.1:8000`; interactive API documentation
is at `http://127.0.0.1:8000/docs`.

## Run the dashboard

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally
`http://localhost:5173`). The Vite development server proxies `/devices` to the
local API.

## Tests and production build

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -q
cd frontend
npm run build
```

The seed script inserts the 15 demo devices if they are missing and safely
skips them on subsequent runs.
