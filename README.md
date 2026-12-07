# MDM Suite

Meter Data Management dashboard for the ESCOMs of Karnataka: login page (raw WebGL map) and the signed-in dashboard.
Written in React with hand-drawn SVG charts; no chart or animation library.
Production builds run on Preact's React-compatible runtime to stay small; see `vite.config.js` to switch back.

## How to run

The app has two parts. Each one runs in its own terminal window and both must stay open.

| Part | What it is | Address |
|---|---|---|
| Frontend | the pages you see (React, Vite) | http://localhost:5173 |
| Backend | reads the database and sends the data (Python, FastAPI) | http://localhost:8000 |

You need **Node.js** (for the frontend) and **Python 3.12 or newer** (for the backend).
The commands below are for Windows PowerShell or Command Prompt, run in the project folder.

### First time only

    cd D:\BESCOM
    npm install
    python -m venv .venv
    .venv\Scripts\python -m pip install -r backend\requirements.txt

`npm install` downloads the frontend packages into `node_modules`.
The two `python` lines make a private Python folder `.venv` and install FastAPI, uvicorn and oracledb into it.
`backend\.env` already exists with dummy values (a copy of `backend\.env.example`).

### Every time

Terminal 1, the backend:

    cd D:\BESCOM
    .venv\Scripts\python -m uvicorn backend.main:app --port 8000

Wait for `Uvicorn running on http://127.0.0.1:8000`.

Terminal 2, the frontend:

    cd D:\BESCOM
    npm run dev

Or run both from one terminal with `npm start` (it needs `.venv` from the first-time steps).

Then open http://localhost:5173, sign in, and choose **Consumer**, **Daily Demand** or **Load Utilisation** in the menu.
To stop either part, press `Ctrl + C` in its terminal.

### Where the data comes from

The pages always ask the backend (`USE_BACKEND = true` in `src/config/api.js`, one switch for every page),
so **both parts must be running**. The backend then decides, from `backend\.env`:

- `USE_SAMPLE_DATA=true` (as delivered): no database needed. The pages show a "Sample data" tag.
  Consumer: only account ID **123** or meter number **456** is found. Demand and Load: a few BESCOM areas
  with made-up numbers.
- `USE_SAMPLE_DATA=false`: reads the Oracle database (see the next section).

To look at the pages without starting the backend at all, set `USE_BACKEND = false` in `src/config/api.js`:
the browser then makes its own sample data.

### Connecting your database

All database details go in **one file: `D:\BESCOM\backend\.env`**. Nothing else needs to change, and
the frontend never sees these values.

1. Connect to the company VPN, if the database needs it.
2. Open `backend\.env` in a text editor and change these four lines (keep the names, change only the part after `=`):

       USE_SAMPLE_DATA=false
       ORACLE_USER=your_db_user
       ORACLE_PASSWORD=your_db_password
       ORACLE_DSN=server:1521/database_service_name

   - `ORACLE_USER` / `ORACLE_PASSWORD`: the database login, the same as the old Datvis backend. A **read-only** user is best.
   - `ORACLE_DSN`: the server, the port (usually 1521) and the **database name** (Oracle service name), written
     `server:port/service_name`. Example shape: `10.x.x.x:1521/MDMDB`.
   - No quotes and no spaces around `=`.
3. Save the file. Stop the backend (`Ctrl + C`) and start it again: it reads `.env` only when it starts.
4. Open http://localhost:8000/api/health:
   - `"database": "connected"`: it works. Open the pages; the "Sample data" tag is gone.
   - `"Could not connect to the database (CODE)"`: look the code up in the table below. The backend window
     has the full message. The page itself never shows the server address or the password.

`backend\.env` holds the password: never commit it, send it or paste it into a chat. It is listed in `.gitignore`.
To go back to sample data, set `USE_SAMPLE_DATA=true` and restart the backend.

### Checking the backend

- http://localhost:8000/api/health: is the backend up, and can it reach the database?
- http://localhost:8000/docs: every backend address, and a form to try each one.

| Address | Page | What it returns |
|---|---|---|
| `/api/consumer/timeline?account_id=&meter_no=&from_date=&to_date=` | Consumer | failures and restorations per meter per day (Datvis consumer query) |
| `/api/hierarchy` | Demand, Load | every circle, division and subdivision, for the filters |
| `/api/demand/daily?date=&circle=&division=&subdivision=` | Demand | meters over contract demand per subdivision (Datvis query 5) |
| `/api/load/daily?date=&circle=&division=&subdivision=` | Load | consumers and total consumption per subdivision (Datvis query 6) |

Demand and Load each run their query twice: for the chosen date and the day before (to show the change).

### When something goes wrong

| What you see | What to do |
|---|---|
| A page says "Could not reach the server" | Terminal 1 (backend) is not running, or it stopped with an error. Start it again and read the error. |
| `python` is not recognised | Install Python and tick "Add python.exe to PATH" in the installer. |
| `npm` is not recognised | Install Node.js (LTS). |
| Port 8000 or 5173 is already in use | Another copy is still running, maybe the old Datvis backend. Close it, or start the backend with `--port 8001` and the frontend with `$env:MDM_API="http://127.0.0.1:8001"; npm run dev` |
| `DPY-6005` or `DPY-6000` (cannot connect) | VPN off, or the server or port in `ORACLE_DSN` is wrong. |
| `ORA-01017` | Wrong `ORACLE_USER` or `ORACLE_PASSWORD`. |
| `ORA-12514` | Wrong database name (the part after `/` in `ORACLE_DSN`). |
| `ORACLE_USER, ORACLE_PASSWORD and ORACLE_DSN must be set` | One of the three lines in `backend\.env` is empty. |
| `DLL load failed ... Application Control policy has blocked this file` | Windows blocked a newer oracledb. `backend\requirements.txt` pins 26.1.0; run `.venv\Scripts\python -m pip install -r backend\requirements.txt` again. |
| `ORA-00942: table or view does not exist` | The database user cannot see `KR_CONSUMER_MTR_MASTER`, `CISADM.MDM_EVENT` or `CISADM.MDM_LP`. Use the same user as the old backend. |
| Demand or Load is slow | Their queries read `CISADM.MDM_LP`, a big table, for the chosen day and the day before. They already read only those two days (see `backend\queries\area.py`). Choose one circle instead of all, or ask the DBA for an index on `MDM_LP (DAYPROFILE_DATE)`. |
| `DPY-4024` / call timeout | The query ran longer than `QUERY_TIMEOUT_SECONDS` in `backend\.env` (180 is suggested). Raise it and restart the backend. |

### Other frontend commands

    npm run build     # production files in dist/
    npm run preview   # serve dist/ locally, also forwards /api to the backend

## Folders

    src/
    ├─ main.jsx                 starts the app in the browser
    ├─ entry-server.jsx         renders the login page at build time
    ├─ App.jsx                  signed out: Login page. Signed in: the dashboard
    │
    ├─ pages/                   one folder per page
    │  ├─ Login/
    │  │  ├─ LoginPage.jsx, LoginPage.css
    │  │  └─ components/        parts used only on this page: LoginForm, KarnatakaMap
    │  ├─ Home/
    │  │  ├─ HomePage.jsx, HomePage.css
    │  │  └─ components/        NetworkFountain, HomeCharts, DiscomFilter, LevelSwitch
    │  ├─ Consumer/
    │  │  ├─ ConsumerPage.jsx, ConsumerPage.css
    │  │  └─ components/        ConsumerSearch, ConsumerProfile, EventStats, DailyEvents,
    │  │                        EfficiencyRatio, FailureCalendar, DailyRecords
    │  ├─ Demand/
    │  │  ├─ DemandPage.jsx
    │  │  └─ components/        AreaDrill (donut: where it happened), ChangeBoard (this date vs the day before)
    │  └─ Load/
    │     ├─ LoadPage.jsx
    │     └─ components/        MetersVsUse (consumers vs consumption), AvgSplit (per consumer vs the average)
    │
    ├─ layouts/AppLayout/       frame around every signed-in page
    │  └─ Header/  Sidebar/  Footer/
    ├─ components/              parts used by more than one page
    │  ├─ Breadcrumb/
    │  ├─ AreaSearch/           Circle / Division / Subdivision + date search panel (Demand, Load)
    │  ├─ area/                 StatRibbon, AreaTable, area.css: result parts of Demand and Load
    │  ├─ charts/               ChartCard, LineChart, BarList, DonutChart, Tooltip
    │  └─ icons/                shared line icons
    ├─ routes/                  routes.js (page list), AppRoutes.jsx (router)
    ├─ api/                     auth.js (login), dashboard.js (Home data), consumer.js and area.js
    │                           (page data from the query rows), consumerSample.js and areaSample.js
    │                           (browser sample data, loaded only when USE_BACKEND is false)
    ├─ config/                  api.js (backend or browser sample: one switch), app name, menu, ESCOMs, colours
    ├─ hooks/                   small reusable React hooks
    ├─ utils/                   number and date formatting
    └─ styles/                  tokens.css (colours), global.css (base styles)

    backend/                    FastAPI, Python
    ├─ main.py                  starts the backend, lists the routers
    ├─ config.py                reads backend/.env
    ├─ db.py                    Oracle connection pool
    ├─ .env.example             every setting, with dummy values (copy to .env)
    ├─ requirements.txt         Python packages
    ├─ routers/                 web addresses: health.py, consumer.py, area.py (hierarchy, demand, load)
    ├─ services/                runs the queries and returns their rows
    ├─ queries/                 the SQL: consumer.py, area.py (Datvis queries 5 and 6)
    └─ sample_data.py           rows with the same columns as the real queries, for running without the database

    public/                     fonts and images, served as they are
    scripts/prerender.mjs       puts the login page and its CSS inside index.html
    scripts/start.mjs           npm start: runs the backend and the frontend together

## Rules for new code

- **A page** gets its own folder in `src/pages/`, named in PascalCase: `pages/Meters/MetersPage.jsx`.
- **A part used by one page** goes in that page's `components/` folder.
  When a second page needs it, move it to `src/components/`.
- **One component per folder**, with its CSS beside it under the same name:
  `DiscomFilter/DiscomFilter.jsx` and `DiscomFilter/DiscomFilter.css`.
- **Imports:** `./` for files in the same folder, `@/` (the `src` folder) for everything else:
  `import ChartCard from '@/components/charts/ChartCard.jsx'`. No `../../`.
- **Names:** components and pages in PascalCase (`HomePage.jsx`), hooks start with `use`
  (`useHashRoute.js`), other files in camelCase (`format.js`).
- **Data** is fetched only in `src/api/`. Pages call those functions; they never call `fetch` themselves.
- **A page shows only what its query returns.** Write the SQL in `backend/queries/` first, then design the page
  around those columns. Sample data in `backend/sample_data.py` must have the same columns as the query.
- **Colours** come from `src/styles/tokens.css` and `src/config/`, not typed into components.

## Demo login

    username  bescomuser1
    password  user123

## Adding a page

1. Create `src/pages/Meters/MetersPage.jsx` (and `MetersPage.css` if it needs styles).
2. Add one line to `src/routes/routes.js`:

       '/meters': { title: 'Meters', page: lazy(() => import('@/pages/Meters/MetersPage.jsx')) },

3. Add it to the side menu in `src/config/navigation.js`:

       { path: '/meters', label: 'Meters', icon: 'home' },

The page opens at `#/meters` and loads only when someone opens it.

## Before going live

1. Replace the body of `src/api/auth.js` with your login API. It only knows the demo account now.
2. Replace the functions in `src/api/dashboard.js` with backend calls. Home charts are labelled "Sample" until then.
3. Set `USE_SAMPLE_DATA=false` and the real values in `backend/.env` (see "Sample data or the real database").
4. Turn on gzip or brotli on the server that hosts `dist/`, and have it forward `/api` to the backend.

## Slow networks

Data saver, 2G and weak devices get a still map, no blur and no web font.
Add `?lite` to the URL to see that version.
#   n e w - b e s o m  
 