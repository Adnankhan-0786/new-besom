// Where the pages get their data. One switch for every page.
//   true:  ask the FastAPI backend (backend/). The backend itself reads backend/.env:
//          USE_SAMPLE_DATA=true gives its own sample data, false reads the Oracle database.
//          The backend must be running (see docs/README.md, "How to run").
//   false: sample rows made in the browser (src/api/*Sample.js); no backend needed at all.
export const USE_BACKEND = true
