from fastapi import FastAPI

app = FastAPI(title="Accountable")


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}
